import json
from datetime import timedelta

from django.db import transaction
from django.db.models import Count, Min, Q, Sum, Value
from django.db.models.functions import Coalesce, Lower, TruncDate
from django.http import JsonResponse
from django.utils import timezone
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_GET, require_http_methods, require_POST

from Authentication.models import Citizen
from Authentication.views import authenticate_citizen, citizen_from_request, issue_token, response_error
from Posts.models import Problem, ProblemStatusUpdate

DEFAULT_PAGE_SIZE = 20
MAX_PAGE_SIZE = 100
DEFAULT_MAP_LIMIT = 250
MAX_MAP_LIMIT = 1_000


def read_json(request):
    try:
        payload = json.loads(request.body)
    except (json.JSONDecodeError, UnicodeDecodeError):
        return None
    return payload if isinstance(payload, dict) else None


def municipal_user_from_request(request):
    citizen, _ = citizen_from_request(request)
    if citizen is None:
        return None, response_error("Authentication credentials were not provided or are invalid.", status=401)
    if not citizen.is_staff:
        return None, response_error("Municipal Corporation access is required.", status=403)
    return citizen, None


def municipal_user_data(citizen):
    return {
        "id": citizen.id,
        "full_name": citizen.full_name,
        "email": citizen.email,
        "is_superuser": citizen.is_superuser,
    }


def page_arguments(request, *, default_page_size=DEFAULT_PAGE_SIZE, maximum=MAX_PAGE_SIZE):
    try:
        page = int(request.GET.get("page", 1))
        page_size = int(request.GET.get("page_size", default_page_size))
    except ValueError:
        return None, None, "page and page_size must be whole numbers."
    if page < 1:
        return None, None, "page must be at least 1."
    if not 1 <= page_size <= maximum:
        return None, None, f"page_size must be between 1 and {maximum}."
    return page, page_size, None


def filtered_problems(request):
    """Apply dashboard filters shared by list and Leaflet marker requests."""
    queryset = Problem.objects.select_related("reported_by", "assigned_to")
    status = request.GET.get("status")
    category = request.GET.get("category")
    city = request.GET.get("city", "").strip()
    area_postal_pin = request.GET.get("area_postal_pin", "").strip()
    search = request.GET.get("search", "").strip()

    if status and status not in Problem.Status.values:
        return None, response_error(f"status must be one of: {', '.join(Problem.Status.values)}.")
    if category and category not in Problem.Category.values:
        return None, response_error(f"category must be one of: {', '.join(Problem.Category.values)}.")
    if len(city) > 100:
        return None, response_error("city cannot exceed 100 characters.")
    if area_postal_pin and (len(area_postal_pin) != 6 or not area_postal_pin.isdigit()):
        return None, response_error("area_postal_pin must contain exactly 6 digits.")
    if len(search) > 100:
        return None, response_error("search cannot exceed 100 characters.")

    if status:
        queryset = queryset.filter(status=status)
    if category:
        queryset = queryset.filter(category=category)
    if city:
        queryset = queryset.filter(city__iexact=city)
    if area_postal_pin:
        queryset = queryset.filter(area_postal_pin=area_postal_pin)
    if search:
        queryset = queryset.filter(
            Q(description__icontains=search)
            | Q(city__icontains=search)
            | Q(reported_by__full_name__icontains=search)
            | Q(reported_by__email__icontains=search)
        )
    return queryset, None


def municipal_problem_data(problem, request):
    assigned_to = municipal_user_data(
        problem.assigned_to) if problem.assigned_to else None
    return {
        "id": problem.id,
        "category": problem.category,
        "category_label": problem.get_category_display(),
        "description": problem.description,
        "image_url": request.build_absolute_uri(problem.photo.url) if problem.photo else None,
        "latitude": float(problem.latitude),
        "longitude": float(problem.longitude),
        "city": problem.city,
        "area_postal_pin": problem.area_postal_pin,
        "status": problem.status,
        "status_label": problem.get_status_display(),
        "municipal_note": problem.municipal_note,
        "upvote_count": problem.upvote_count,
        "reported_at": problem.created_at.isoformat(),
        "updated_at": problem.updated_at.isoformat(),
        "resolved_at": problem.resolved_at.isoformat() if problem.resolved_at else None,
        "reported_by": {
            "id": problem.reported_by_id,
            "full_name": problem.reported_by.full_name,
            "email": problem.reported_by.email,
            "phone": problem.reported_by.phone,
        },
        "assigned_to": assigned_to,
    }


def status_history_data(status_update):
    return {
        "id": status_update.id,
        "status": status_update.status,
        "status_label": status_update.get_status_display(),
        "note": status_update.note,
        "updated_at": status_update.created_at.isoformat(),
        "updated_by": municipal_user_data(status_update.updated_by) if status_update.updated_by else None,
    }


def category_breakdown():
    labels = dict(Problem.Category.choices)
    return [
        {
            "category": row["category"],
            "category_label": labels[row["category"]],
            "problem_count": row["problem_count"],
            "solved_problem_count": row["solved_problem_count"],
            "total_upvotes": row["total_upvotes"],
        }
        for row in (
            Problem.objects.values("category")
            .annotate(
                problem_count=Count("id"),
                solved_problem_count=Count(
                    "id", filter=Q(status=Problem.Status.SOLVED)),
                total_upvotes=Coalesce(Sum("upvote_count"), Value(0)),
            )
            .order_by("-problem_count", "category")
        )
    ]


def activity_trend(days):
    end_date = timezone.localdate()
    start_date = end_date - timedelta(days=days - 1)
    reports_by_day = {
        row["day"]: row["count"]
        for row in (
            Problem.objects.filter(created_at__date__gte=start_date)
            .annotate(day=TruncDate("created_at"))
            .values("day")
            .annotate(count=Count("id"))
        )
    }
    solved_by_day = {
        row["day"]: row["count"]
        for row in (
            Problem.objects.filter(resolved_at__date__gte=start_date)
            .annotate(day=TruncDate("resolved_at"))
            .values("day")
            .annotate(count=Count("id"))
        )
    }
    return [
        {
            "date": (start_date + timedelta(days=offset)).isoformat(),
            "reported": reports_by_day.get(start_date + timedelta(days=offset), 0),
            "solved": solved_by_day.get(start_date + timedelta(days=offset), 0),
        }
        for offset in range(days)
    ]


@csrf_exempt
@require_POST
def municipal_login(request):
    """Log in only an account marked as Municipal Corporation staff."""
    payload = read_json(request)
    if payload is None:
        return response_error("Request body must be a JSON object.")
    email = payload.get("email")
    password = payload.get("password")
    if not isinstance(email, str) or not isinstance(password, str) or not email or not password:
        return response_error("Email and password are required.")

    citizen = authenticate_citizen(email, password)
    if citizen is None:
        return response_error("Invalid email or password.", status=401)
    if not citizen.is_staff:
        return response_error("This account is not authorized for the Municipal Corporation portal.", status=403)

    return JsonResponse(
        {
            "detail": "Municipal Corporation login successful.",
            "token": issue_token(citizen),
            "municipal_user": municipal_user_data(citizen),
        }
    )


@require_GET
def municipal_me(request):
    citizen, error_response = municipal_user_from_request(request)
    if error_response:
        return error_response
    return JsonResponse({"municipal_user": municipal_user_data(citizen)})


@require_GET
def dashboard(request):
    """Provide the summary and chart-ready data needed by the React dashboard."""
    _, error_response = municipal_user_from_request(request)
    if error_response:
        return error_response

    try:
        days = int(request.GET.get("days", 30))
    except ValueError:
        return response_error("days must be a whole number.")
    if not 7 <= days <= 365:
        return response_error("days must be between 7 and 365.")

    summary = Problem.objects.aggregate(
        total_problem_count=Count("id"),
        reported_problem_count=Count(
            "id", filter=Q(status=Problem.Status.REPORTED)),
        in_progress_problem_count=Count(
            "id", filter=Q(status=Problem.Status.IN_PROGRESS)),
        solved_problem_count=Count(
            "id", filter=Q(status=Problem.Status.SOLVED)),
        total_upvotes=Coalesce(Sum("upvote_count"), Value(0)),
    )
    total = summary["total_problem_count"]
    solved = summary["solved_problem_count"]
    summary["resolution_rate_percent"] = round(
        (solved / total) * 100, 2) if total else 0

    cities = (
        Problem.objects.exclude(city="")
        .annotate(city_key=Lower("city"))
        .values("city_key")
        .annotate(
            city=Min("city"),
            problem_count=Count("id"),
            solved_problem_count=Count(
                "id", filter=Q(status=Problem.Status.SOLVED)),
            total_upvotes=Coalesce(Sum("upvote_count"), Value(0)),
        )
        .order_by("-problem_count", "city_key")[:10]
    )
    priority_problems = (
        Problem.objects.exclude(status=Problem.Status.SOLVED)
        .select_related("reported_by", "assigned_to")
        .order_by("-upvote_count", "created_at")[:5]
    )
    return JsonResponse(
        {
            "summary": summary,
            "category_breakdown": category_breakdown(),
            "city_breakdown": list(cities),
            "activity_trend": activity_trend(days),
            "priority_problems": [municipal_problem_data(problem, request) for problem in priority_problems],
        }
    )


@require_GET
def staff_list(request):
    _, error_response = municipal_user_from_request(request)
    if error_response:
        return error_response
    staff = Citizen.objects.filter(
        is_staff=True, is_active=True).order_by("full_name", "id")
    return JsonResponse({"staff": [municipal_user_data(member) for member in staff]})


@require_GET
def problem_list(request):
    """Return filtered, paginated reports for table and detail navigation."""
    _, error_response = municipal_user_from_request(request)
    if error_response:
        return error_response
    problems, filter_error = filtered_problems(request)
    if filter_error:
        return filter_error
    page, page_size, page_error = page_arguments(request)
    if page_error:
        return response_error(page_error)
    sort = request.GET.get("sort", "newest")
    orderings = {
        "newest": ("-created_at",),
        "oldest": ("created_at",),
        "most_upvoted": ("-upvote_count", "-created_at"),
        "priority": ("status", "-upvote_count", "created_at"),
    }
    if sort not in orderings:
        return response_error("sort must be newest, oldest, most_upvoted, or priority.")
    problems = problems.order_by(*orderings[sort])
    total = problems.count()
    start = (page - 1) * page_size
    end = start + page_size
    return JsonResponse(
        {
            "sort": sort,
            "page": page,
            "page_size": page_size,
            "total": total,
            "has_next_page": end < total,
            "problems": [municipal_problem_data(problem, request) for problem in problems[start:end]],
        }
    )


@csrf_exempt
@require_http_methods(["GET", "PATCH"])
def problem_detail(request, problem_id):
    municipal_user, error_response = municipal_user_from_request(request)
    if error_response:
        return error_response

    try:
        problem = Problem.objects.select_related(
            "reported_by", "assigned_to").get(pk=problem_id)
    except Problem.DoesNotExist:
        return response_error("Problem not found.", status=404)

    if request.method == "GET":
        history = problem.status_updates.select_related("updated_by").all()
        return JsonResponse(
            {
                "problem": municipal_problem_data(problem, request),
                "status_history": [status_history_data(entry) for entry in history],
            }
        )

    payload = read_json(request)
    if payload is None:
        return response_error("Request body must be a JSON object.")
    editable_fields = {"status", "assigned_to_id", "municipal_note"}
    if not editable_fields.intersection(payload):
        return response_error("Provide status, assigned_to_id, or municipal_note.")

    errors = {}
    status = payload.get("status", problem.status)
    if "status" in payload and (not isinstance(status, str) or status not in Problem.Status.values):
        errors["status"] = f"Choose one of: {', '.join(Problem.Status.values)}."
    note = problem.municipal_note
    if "municipal_note" in payload:
        note = payload["municipal_note"].strip() if isinstance(
            payload["municipal_note"], str) else ""
        if len(note) > 2000:
            errors["municipal_note"] = "Municipal note cannot exceed 2000 characters."

    assigned_to = problem.assigned_to
    if "assigned_to_id" in payload:
        assigned_to_id = payload["assigned_to_id"]
        if assigned_to_id is None:
            assigned_to = None
        elif isinstance(assigned_to_id, int) and not isinstance(assigned_to_id, bool) and assigned_to_id > 0:
            assigned_to = Citizen.objects.filter(
                pk=assigned_to_id, is_staff=True, is_active=True).first()
            if assigned_to is None:
                errors["assigned_to_id"] = "Choose an active Municipal Corporation staff account."
        else:
            errors["assigned_to_id"] = "assigned_to_id must be a staff ID or null."
    if errors:
        return response_error("Municipal update data is invalid.", errors=errors)

    with transaction.atomic():
        problem = Problem.objects.select_for_update().select_related(
            "reported_by", "assigned_to").get(pk=problem_id)
        status_changed = problem.status != status
        note_changed = problem.municipal_note != note
        problem.status = status
        problem.municipal_note = note
        problem.assigned_to = assigned_to
        problem.save()
        if status_changed or note_changed:
            ProblemStatusUpdate.objects.create(
                problem=problem,
                status=problem.status,
                note=problem.municipal_note,
                updated_by=municipal_user,
            )

    return JsonResponse(
        {
            "detail": "Problem updated successfully.",
            "problem": municipal_problem_data(problem, request),
        }
    )


@require_GET
def map_markers(request):
    """Return compact Leaflet marker data; reports remain filterable by dashboard fields."""
    _, error_response = municipal_user_from_request(request)
    if error_response:
        return error_response
    problems, filter_error = filtered_problems(request)
    if filter_error:
        return filter_error
    try:
        limit = int(request.GET.get("limit", DEFAULT_MAP_LIMIT))
    except ValueError:
        return response_error("limit must be a whole number.")
    if not 1 <= limit <= MAX_MAP_LIMIT:
        return response_error(f"limit must be between 1 and {MAX_MAP_LIMIT}.")

    markers = problems.order_by("-upvote_count", "-created_at")[:limit]
    return JsonResponse(
        {
            "limit": limit,
            "markers": [
                {
                    "id": problem.id,
                    "latitude": float(problem.latitude),
                    "longitude": float(problem.longitude),
                    "category": problem.category,
                    "status": problem.status,
                    "city": problem.city,
                    "upvote_count": problem.upvote_count,
                    "reported_at": problem.created_at.isoformat(),
                }
                for problem in markers
            ],
        }
    )
