from django.db.models import Count, Min, Q, Sum, Value
from django.db.models.functions import Coalesce, Lower
from django.http import JsonResponse
from django.views.decorators.http import require_GET

from Authentication.models import Citizen
from Authentication.views import citizen_from_request, response_error
from Posts.models import Problem, ProblemUpvote

DEFAULT_PAGE_SIZE = 20
MAX_PAGE_SIZE = 50


def authenticated_citizen(request):
    citizen, _ = citizen_from_request(request)
    if citizen is None:
        return None, response_error("Authentication credentials were not provided or are invalid.", status=401)
    return citizen, None


def page_arguments(request):
    try:
        page = int(request.GET.get("page", 1))
        page_size = int(request.GET.get("page_size", DEFAULT_PAGE_SIZE))
    except ValueError:
        return None, None, "page and page_size must be whole numbers."
    if page < 1:
        return None, None, "page must be at least 1."
    if not 1 <= page_size <= MAX_PAGE_SIZE:
        return None, None, f"page_size must be between 1 and {MAX_PAGE_SIZE}."
    return page, page_size, None


def paginate(queryset, page, page_size):
    total = queryset.count()
    start = (page - 1) * page_size
    end = start + page_size
    return total, start, end, queryset[start:end]


def citizen_data(citizen, request):
    photo_url = request.build_absolute_uri(
        citizen.profile_photo.url) if citizen.profile_photo else None
    return {
        "id": citizen.id,
        "full_name": citizen.full_name,
        "profile_photo_url": photo_url,
        "reported_problem_count": citizen.reported_problem_count,
        "solved_problem_count": citizen.solved_problem_count,
        "received_upvote_count": citizen.received_upvote_count,
    }


def problem_data(problem, request, has_upvoted):
    reporter_photo_url = (
        request.build_absolute_uri(problem.reported_by.profile_photo.url)
        if problem.reported_by.profile_photo
        else None
    )
    return {
        "id": problem.id,
        "category": problem.category,
        "category_label": problem.get_category_display(),
        "description": problem.description,
        "image_url": request.build_absolute_uri(problem.photo.url) if problem.photo else None,
        "city": problem.city,
        "area_postal_pin": problem.area_postal_pin,
        "upvote_count": problem.upvote_count,
        "status": problem.status,
        "status_label": problem.get_status_display(),
        "reported_at": problem.created_at.isoformat(),
        "has_upvoted": has_upvoted,
        "reported_by": {
            "id": problem.reported_by_id,
            "full_name": problem.reported_by.full_name,
            "profile_photo_url": reporter_photo_url,
        },
    }


@require_GET
def user_leaderboard(request):
    """Rank citizens by the number of their reports solved by municipality."""
    _, error_response = authenticated_citizen(request)
    if error_response:
        return error_response

    page, page_size, page_error = page_arguments(request)
    if page_error:
        return response_error(page_error)

    citizens = (
        Citizen.objects.annotate(
            reported_problem_count=Count("reported_problems"),
            solved_problem_count=Count(
                "reported_problems",
                filter=Q(reported_problems__status=Problem.Status.SOLVED),
            ),
            received_upvote_count=Coalesce(
                Sum("reported_problems__upvote_count"), Value(0)),
        )
        .filter(reported_problem_count__gt=0)
        .order_by("-solved_problem_count", "-received_upvote_count", "id")
    )
    total, start, end, page_citizens = paginate(citizens, page, page_size)
    return JsonResponse(
        {
            "ranking": "most_problems_solved_by_municipality",
            "page": page,
            "page_size": page_size,
            "total": total,
            "has_next_page": end < total,
            "citizens": [
                {"rank": start + index, **citizen_data(citizen, request)}
                for index, citizen in enumerate(page_citizens, start=1)
            ],
        }
    )


@require_GET
def area_leaderboard(request):
    """Rank every city with citizen reports by total report count."""
    _, error_response = authenticated_citizen(request)
    if error_response:
        return error_response

    page, page_size, page_error = page_arguments(request)
    if page_error:
        return response_error(page_error)

    cities = (
        Problem.objects.exclude(city="")
        .annotate(city_key=Lower("city"))
        .values("city_key")
        .annotate(
            city=Min("city"),
            problem_count=Count("id"),
            solved_problem_count=Count(
                "id", filter=Q(status=Problem.Status.SOLVED)),
            problem_upvotes=Coalesce(Sum("upvote_count"), Value(0)),
        )
        .order_by("-problem_count", "-problem_upvotes", "city_key")
    )
    total, start, end, page_cities = paginate(cities, page, page_size)
    return JsonResponse(
        {
            "ranking": "cities_with_most_reported_problems",
            "page": page,
            "page_size": page_size,
            "total": total,
            "has_next_page": end < total,
            "cities": [
                {
                    "rank": start + index,
                    "city": city["city"],
                    "problem_count": city["problem_count"],
                    "solved_problem_count": city["solved_problem_count"],
                    "problem_upvotes": city["problem_upvotes"],
                }
                for index, city in enumerate(page_cities, start=1)
            ],
        }
    )


@require_GET
def problem_leaderboard(request):
    """Rank every Civic AI report in India by received upvotes."""
    citizen, error_response = authenticated_citizen(request)
    if error_response:
        return error_response

    page, page_size, page_error = page_arguments(request)
    if page_error:
        return response_error(page_error)

    problems = Problem.objects.select_related(
        "reported_by").order_by("-upvote_count", "-created_at")
    total, start, end, page_problems = paginate(problems, page, page_size)
    problem_ids = [problem.id for problem in page_problems]
    upvoted_ids = set(
        ProblemUpvote.objects.filter(
            citizen=citizen, problem_id__in=problem_ids).values_list("problem_id", flat=True)
    )
    return JsonResponse(
        {
            "scope": "India",
            "ranking": "most_upvoted_problems",
            "page": page,
            "page_size": page_size,
            "total": total,
            "has_next_page": end < total,
            "problems": [
                {"rank": start + index, **
                    problem_data(problem, request, problem.id in upvoted_ids)}
                for index, problem in enumerate(page_problems, start=1)
            ],
        }
    )
