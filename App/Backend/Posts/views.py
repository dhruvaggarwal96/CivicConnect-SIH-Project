import json
import logging

from PIL import Image, UnidentifiedImageError
from django.db import IntegrityError, transaction
from django.db.models import F
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_GET, require_POST

from Authentication.views import PIN_PATTERN, citizen_from_request, response_error

from .geolocation import parse_coordinates, problems_within_radius
from .models import Problem, ProblemUpvote
from .duplicate_detection import find_similar_problems

MATCH_RADIUS_METRES = 15
MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024
logger = logging.getLogger(__name__)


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


def nearby_matches(latitude, longitude, description=""):
    """Find nearby reports whose context is similar to the proposed report."""
    matches = problems_within_radius(latitude, longitude, MATCH_RADIUS_METRES)
    if not description.strip():
        return matches
    # The popup lists the most-supported reports first, with distance breaking ties.
    return sorted(
        find_similar_problems(description, matches),
        key=lambda item: (-item[0].upvote_count, item[1]),
    )


def problem_data(problem, request, *, distance_metres=None, has_upvoted=None):
    image_url = request.build_absolute_uri(
        problem.photo.url) if problem.photo else None
    payload = {
        "id": problem.id,
        "category": problem.category,
        "category_label": problem.get_category_display(),
        "description": problem.description,
        "image_url": image_url,
        "latitude": float(problem.latitude),
        "longitude": float(problem.longitude),
        "area_postal_pin": problem.area_postal_pin,
        "city": problem.city,
        "status": problem.status,
        "status_label": problem.get_status_display(),
        "upvote_count": problem.upvote_count,
        "reported_at": problem.created_at.isoformat(),
    }
    if distance_metres is not None:
        payload["distance_metres"] = round(distance_metres, 2)
    if has_upvoted is not None:
        payload["has_upvoted"] = has_upvoted
    return payload


@require_GET
def problem_detail(request, problem_id):
    """Return the full citizen-safe representation for a feed detail screen."""
    citizen, error_response = authenticated_citizen(request)
    if error_response:
        return error_response

    try:
        problem = Problem.objects.select_related(
            "reported_by").get(pk=problem_id)
    except Problem.DoesNotExist:
        return response_error("Problem not found.", status=404)

    has_upvoted = ProblemUpvote.objects.filter(
        problem=problem, citizen=citizen).exists()
    payload = problem_data(problem, request, has_upvoted=has_upvoted)
    payload["reporter"] = {
        "id": problem.reported_by_id,
        "full_name": problem.reported_by.full_name,
        "profile_photo_url": (
            request.build_absolute_uri(problem.reported_by.profile_photo.url)
            if problem.reported_by.profile_photo
            else None
        ),
    }
    return JsonResponse({"problem": payload})


def valid_image(photo):
    if photo is None:
        return "A problem photo is required."
    if photo.size > MAX_IMAGE_SIZE_BYTES:
        return "Photo must be 10 MB or smaller."

    try:
        image = Image.open(photo)
        image.verify()
    except (UnidentifiedImageError, OSError):
        return "Upload a valid image file."
    finally:
        photo.seek(0)
    return None


@csrf_exempt
@require_POST
def nearby_problems(request):
    """Return contextually similar problem previews within fifteen metres."""
    citizen, error_response = authenticated_citizen(request)
    if error_response:
        return error_response

    payload = read_json(request)
    if payload is None:
        return response_error("Request body must be a JSON object.")

    latitude, longitude, coordinate_error = parse_coordinates(
        payload.get("latitude"), payload.get("longitude"))
    if coordinate_error:
        return response_error(coordinate_error)

    matches = nearby_matches(
        latitude,
        longitude,
        payload.get("description", "") if isinstance(
            payload.get("description", ""), str) else "",
    )
    logger.info(
        "Nearby duplicate check returned %d similar report(s)", len(matches))
    problem_ids = [problem.id for problem, _ in matches]
    upvoted_ids = set(
        ProblemUpvote.objects.filter(
            citizen=citizen, problem_id__in=problem_ids).values_list("problem_id", flat=True)
    )
    previews = [
        problem_data(problem, request, distance_metres=distance,
                     has_upvoted=problem.id in upvoted_ids)
        for problem, distance in matches
    ]
    return JsonResponse({"radius_metres": MATCH_RADIUS_METRES, "problems": previews})


@csrf_exempt
@require_POST
def create_problem(request):
    """Create a new report after the citizen chooses to post it anyway."""
    citizen, error_response = authenticated_citizen(request)
    if error_response:
        return error_response

    image_error = valid_image(request.FILES.get("photo"))
    if image_error:
        return response_error(image_error, errors={"photo": image_error})

    capture_source = request.POST.get("capture_source")
    if capture_source != "live_camera":
        return response_error(
            "Photo must be captured with the live camera.",
            errors={"capture_source": "Use the value live_camera."},
        )

    latitude, longitude, coordinate_error = parse_coordinates(
        request.POST.get("latitude"), request.POST.get("longitude")
    )
    if coordinate_error:
        return response_error(coordinate_error)

    description = request.POST.get("description", "").strip()
    category = request.POST.get("category", "")
    submitted_area_pin = request.POST.get("area_postal_pin")
    area_postal_pin = citizen.postal_pin if submitted_area_pin is None else submitted_area_pin.strip()
    city = " ".join(request.POST.get("city", "").split())
    errors = {}
    if len(description) < 5:
        errors["description"] = "Description must contain at least 5 characters."
        print("stage-1")
    if len(description) > 2000:
        errors["description"] = "Description cannot exceed 2000 characters."
        print("stage-12")
    if category not in Problem.Category.values:
        errors["category"] = f"Choose one of: {', '.join(Problem.Category.values)}."
        print("stage-13")
    # if not PIN_PATTERN.fullmatch(area_postal_pin):
    #     errors["area_postal_pin"] = "Area postal PIN must contain exactly 6 digits."
    #     print("Aread-postal-pin-error:", area_postal_pin)
    #     print("stage-14")
    if not 2 <= len(city) <= 100:
        errors["city"] = "City must contain between 2 and 100 characters."
        print("stage-15")
    if errors:
        print("stage-16")
        return response_error("Problem data is invalid.", errors=errors)

    problem = Problem.objects.create(
        reported_by=citizen,
        photo=request.FILES["photo"],
        description=description,
        category=category,
        latitude=latitude,
        longitude=longitude,
        area_postal_pin=area_postal_pin,
        city=city,
    )
    return JsonResponse(
        {"detail": "Problem reported successfully.",
            "problem": problem_data(problem, request)},
        status=201,
    )


@csrf_exempt
@require_POST
def upvote_problem(request, problem_id):
    """Add one upvote to a nearby report, once per citizen."""
    citizen, error_response = authenticated_citizen(request)
    if error_response:
        return error_response

    try:
        with transaction.atomic():
            problem = Problem.objects.select_for_update().get(pk=problem_id)
            upvote, created = ProblemUpvote.objects.get_or_create(
                problem=problem, citizen=citizen)
            if created:
                Problem.objects.filter(pk=problem.pk).update(
                    upvote_count=F("upvote_count") + 1)
                problem.refresh_from_db(fields=["upvote_count"])
    except Problem.DoesNotExist:
        return response_error("Problem not found.", status=404)
    except IntegrityError:
        return response_error("This citizen has already upvoted the problem.", status=409)

    if not created:
        return response_error("This citizen has already upvoted the problem.", status=409)

    return JsonResponse(
        {
            "detail": "Problem upvoted successfully.",
            "problem": problem_data(problem, request, has_upvoted=True),
        }
    )
