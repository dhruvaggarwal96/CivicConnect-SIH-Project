import json

from PIL import Image, UnidentifiedImageError
from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from django.db.models import Sum
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_GET, require_http_methods

from Authentication.views import PIN_PATTERN, PHONE_PATTERN, citizen_from_request, response_error
from Posts.models import Problem

MAX_PROFILE_PHOTO_BYTES = 5 * 1024 * 1024
DEFAULT_PAGE_SIZE = 20
MAX_PAGE_SIZE = 50


def read_json(request):
    try:
        payload = json.loads(request.body)
    except (json.JSONDecodeError, UnicodeDecodeError):
        return None
    return payload if isinstance(payload, dict) else None


def authenticated_citizen(request):
    citizen, _ = citizen_from_request(request)
    if citizen is None:
        return None, response_error("Authentication credentials were not provided or are invalid.", status=401)
    return citizen, None


def profile_data(citizen, request):
    photo_url = request.build_absolute_uri(citizen.profile_photo.url) if citizen.profile_photo else None
    post_stats = citizen.reported_problems.aggregate(total_upvotes=Sum("upvote_count"))
    return {
        "id": citizen.id,
        "first_name": citizen.first_name,
        "middle_name": citizen.middle_name,
        "last_name": citizen.last_name,
        "full_name": citizen.full_name,
        "email": citizen.email,
        "phone": citizen.phone,
        "postal_pin": citizen.postal_pin,
        "profile_photo_url": photo_url,
        "stats": {
            "reported_problem_count": citizen.reported_problems.count(),
            "total_upvotes": post_stats["total_upvotes"] or 0,
        },
    }


def public_profile_data(citizen, request):
    """Expose only the reporter details appropriate for another citizen to see."""
    post_stats = citizen.reported_problems.aggregate(total_upvotes=Sum("upvote_count"))
    return {
        "id": citizen.id,
        "full_name": citizen.full_name,
        "profile_photo_url": request.build_absolute_uri(citizen.profile_photo.url) if citizen.profile_photo else None,
        "stats": {
            "reported_problem_count": citizen.reported_problems.count(),
            "solved_problem_count": citizen.reported_problems.filter(status=Problem.Status.SOLVED).count(),
            "total_upvotes": post_stats["total_upvotes"] or 0,
        },
    }


def post_data(problem, request):
    return {
        "id": problem.id,
        "category": problem.category,
        "category_label": problem.get_category_display(),
        "description": problem.description,
        "image_url": request.build_absolute_uri(problem.photo.url) if problem.photo else None,
        "latitude": float(problem.latitude),
        "longitude": float(problem.longitude),
        "area_postal_pin": problem.area_postal_pin,
        "city": problem.city,
        "status": problem.status,
        "status_label": problem.get_status_display(),
        "upvote_count": problem.upvote_count,
        "reported_at": problem.created_at.isoformat(),
    }


def page_arguments(request):
    try:
        page = int(request.GET.get("page", 1))
        page_size = int(request.GET.get("page_size", DEFAULT_PAGE_SIZE))
    except ValueError:
        return None, None, "Page and page_size must be whole numbers."
    if page < 1:
        return None, None, "Page must be at least 1."
    if not 1 <= page_size <= MAX_PAGE_SIZE:
        return None, None, f"page_size must be between 1 and {MAX_PAGE_SIZE}."
    return page, page_size, None


@csrf_exempt
@require_http_methods(["GET", "PATCH"])
def my_profile(request):
    citizen, error_response = authenticated_citizen(request)
    if error_response:
        return error_response

    if request.method == "GET":
        return JsonResponse({"profile": profile_data(citizen, request)})

    payload = read_json(request)
    if payload is None:
        return response_error("Request body must be a JSON object.")

    editable_fields = {"first_name", "middle_name", "last_name", "email", "phone", "postal_pin"}
    supplied_fields = editable_fields.intersection(payload)
    if not supplied_fields:
        return response_error("Provide at least one editable profile field.")

    cleaned = {}
    errors = {}
    for field in ("first_name", "middle_name", "last_name", "email", "phone", "postal_pin"):
        if field in supplied_fields:
            value = payload[field]
            cleaned[field] = value.strip() if isinstance(value, str) else ""

    if "first_name" in supplied_fields and not cleaned["first_name"]:
        errors["first_name"] = "First name cannot be empty."
    if "last_name" in supplied_fields and not cleaned["last_name"]:
        errors["last_name"] = "Last name cannot be empty."
    if "email" in supplied_fields:
        cleaned["email"] = cleaned["email"].lower()
        try:
            validate_email(cleaned["email"])
        except ValidationError:
            errors["email"] = "Enter a valid email address."
        else:
            from Authentication.models import Citizen

            if Citizen.objects.exclude(pk=citizen.pk).filter(email=cleaned["email"]).exists():
                errors["email"] = "An account with this email already exists."
    if "phone" in supplied_fields and not PHONE_PATTERN.fullmatch(cleaned["phone"]):
        errors["phone"] = "Enter a valid phone number with 7 to 15 digits."
    if "postal_pin" in supplied_fields and not PIN_PATTERN.fullmatch(cleaned["postal_pin"]):
        errors["postal_pin"] = "Postal PIN must contain exactly 6 digits."
    if errors:
        return response_error("Profile data is invalid.", errors=errors)

    for field, value in cleaned.items():
        setattr(citizen, field, value)
    citizen.save()
    return JsonResponse({"detail": "Profile updated successfully.", "profile": profile_data(citizen, request)})


@csrf_exempt
@require_http_methods(["POST"])
def update_profile_photo(request):
    citizen, error_response = authenticated_citizen(request)
    if error_response:
        return error_response

    photo = request.FILES.get("photo")
    if photo is None:
        return response_error("A profile photo is required.", errors={"photo": "Required."})
    if photo.size > MAX_PROFILE_PHOTO_BYTES:
        return response_error("Profile photo must be 5 MB or smaller.", errors={"photo": "Too large."})

    try:
        image = Image.open(photo)
        image.verify()
    except (UnidentifiedImageError, OSError):
        return response_error("Upload a valid image file.", errors={"photo": "Invalid image."})
    finally:
        photo.seek(0)

    citizen.profile_photo = photo
    citizen.save()
    return JsonResponse({"detail": "Profile photo updated successfully.", "profile": profile_data(citizen, request)})


@require_GET
def my_posts(request):
    citizen, error_response = authenticated_citizen(request)
    if error_response:
        return error_response

    sort = request.GET.get("sort", "recent")
    if sort not in {"recent", "most_upvoted"}:
        return response_error("sort must be recent or most_upvoted.")

    page, page_size, page_error = page_arguments(request)
    if page_error:
        return response_error(page_error)

    posts = citizen.reported_problems.all()
    if sort == "most_upvoted":
        posts = posts.order_by("-upvote_count", "-created_at")
    else:
        posts = posts.order_by("-created_at")

    total = posts.count()
    start = (page - 1) * page_size
    end = start + page_size
    return JsonResponse(
        {
            "sort": sort,
            "page": page,
            "page_size": page_size,
            "total": total,
            "has_next_page": end < total,
            "posts": [post_data(problem, request) for problem in posts[start:end]],
        }
    )


@require_GET
def citizen_profile(request, citizen_id):
    """Return a citizen's public reporting record without exposing their contact details."""
    _, error_response = authenticated_citizen(request)
    if error_response:
        return error_response

    from Authentication.models import Citizen

    try:
        citizen = Citizen.objects.get(pk=citizen_id)
    except Citizen.DoesNotExist:
        return response_error("Citizen not found.", status=404)

    page, page_size, page_error = page_arguments(request)
    if page_error:
        return response_error(page_error)

    posts = citizen.reported_problems.order_by("-created_at")
    total = posts.count()
    start = (page - 1) * page_size
    end = start + page_size
    return JsonResponse(
        {
            "profile": public_profile_data(citizen, request),
            "page": page,
            "page_size": page_size,
            "total": total,
            "has_next_page": end < total,
            "posts": [post_data(problem, request) for problem in posts[start:end]],
        }
    )
