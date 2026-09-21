from django.http import JsonResponse
from django.views.decorators.http import require_GET

from Authentication.views import citizen_from_request, response_error
from Posts.geolocation import parse_coordinates, problems_within_radius
from Posts.models import Problem, ProblemUpvote

DEFAULT_RADIUS_METRES = 5_000
MIN_RADIUS_METRES = 100
MAX_RADIUS_METRES = 50_000
DEFAULT_PAGE_SIZE = 20
MAX_PAGE_SIZE = 50


def authenticated_citizen(request):
    citizen, _ = citizen_from_request(request)
    if citizen is None:
        return None, response_error("Authentication credentials were not provided or are invalid.", status=401)
    return citizen, None


def positive_integer_parameter(request, name, default, minimum, maximum):
    raw_value = request.GET.get(name, default)
    try:
        value = int(raw_value)
    except (TypeError, ValueError):
        return None, f"{name} must be a whole number."
    if not minimum <= value <= maximum:
        return None, f"{name} must be between {minimum} and {maximum}."
    return value, None


def local_candidates(latitude, longitude, radius_metres, category=None):
    """Return local reports in community-support priority order."""
    matches = problems_within_radius(latitude, longitude, radius_metres, category)

    # Home prioritizes community support. Distance and report time resolve ties.
    return sorted(matches, key=lambda item: (-item[0].upvote_count, item[1], -item[0].created_at.timestamp()))


def feed_post_data(problem, request, distance_metres, has_upvoted):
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
        "latitude": float(problem.latitude),
        "longitude": float(problem.longitude),
        "area_postal_pin": problem.area_postal_pin,
        "city": problem.city,
        "status": problem.status,
        "status_label": problem.get_status_display(),
        "distance_metres": round(distance_metres, 2),
        "upvote_count": problem.upvote_count,
        "has_upvoted": has_upvoted,
        "reported_at": problem.created_at.isoformat(),
        "reporter": {
            "id": problem.reported_by_id,
            "full_name": problem.reported_by.full_name,
            "profile_photo_url": reporter_photo_url,
        },
    }


@require_GET
def local_feed(request):
    """Return the popular local problem feed for the signed-in citizen's GPS position."""
    citizen, error_response = authenticated_citizen(request)
    if error_response:
        return error_response

    latitude, longitude, coordinate_error = parse_coordinates(
        request.GET.get("latitude"), request.GET.get("longitude")
    )
    if coordinate_error:
        return response_error(coordinate_error)

    radius_metres, radius_error = positive_integer_parameter(
        request, "radius_metres", DEFAULT_RADIUS_METRES, MIN_RADIUS_METRES, MAX_RADIUS_METRES
    )
    if radius_error:
        return response_error(radius_error)
    page, page_error = positive_integer_parameter(request, "page", 1, 1, 1_000_000)
    if page_error:
        return response_error(page_error)
    page_size, page_size_error = positive_integer_parameter(
        request, "page_size", DEFAULT_PAGE_SIZE, 1, MAX_PAGE_SIZE
    )
    if page_size_error:
        return response_error(page_size_error)

    category = request.GET.get("category")
    if category and category not in Problem.Category.values:
        return response_error(f"category must be one of: {', '.join(Problem.Category.values)}.")

    matches = local_candidates(latitude, longitude, radius_metres, category)
    total = len(matches)
    start = (page - 1) * page_size
    end = start + page_size
    page_matches = matches[start:end]
    displayed_problem_ids = [problem.id for problem, _ in page_matches]
    upvoted_ids = set(
        ProblemUpvote.objects.filter(citizen=citizen, problem_id__in=displayed_problem_ids).values_list(
            "problem_id", flat=True
        )
    )

    return JsonResponse(
        {
            "location": {"latitude": float(latitude), "longitude": float(longitude)},
            "radius_metres": radius_metres,
            "category": category,
            "ranking": "most_upvoted_then_nearest",
            "page": page,
            "page_size": page_size,
            "total": total,
            "has_next_page": end < total,
            "problems": [
                feed_post_data(problem, request, distance, problem.id in upvoted_ids)
                for problem, distance in page_matches
            ],
        }
    )
