import json
from urllib.error import HTTPError, URLError
from urllib.parse import quote, urlencode
from urllib.request import Request, urlopen
from uuid import UUID, uuid4

from django.conf import settings
from django.http import JsonResponse
from django.views.decorators.http import require_GET

from Authentication.views import citizen_from_request, response_error
from Posts.geolocation import parse_coordinates, problems_within_radius
from Posts.models import Problem, ProblemUpvote

GOOGLE_PLACES_BASE_URL = "https://places.googleapis.com/v1"
DEFAULT_RADIUS_METRES = 1_000
MIN_RADIUS_METRES = 100
MAX_RADIUS_METRES = 50_000
DEFAULT_PAGE_SIZE = 20
MAX_PAGE_SIZE = 50


class GooglePlacesError(Exception):
    """Google Places did not provide a usable response."""


class GooglePlacesNotConfigured(GooglePlacesError):
    """The server has no Google Maps API key."""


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


def normalized_session_token(raw_token, *, create_if_missing=False):
    if not raw_token:
        return (str(uuid4()), None) if create_if_missing else (None, None)
    try:
        return str(UUID(raw_token)), None
    except (ValueError, AttributeError):
        return None, "session_token must be a UUID."


def google_places_request(url, *, method, field_mask, payload=None):
    """Make a Google Places API (New) request without exposing the API key."""
    api_key = settings.GOOGLE_MAPS_API_KEY
    if not api_key:
        raise GooglePlacesNotConfigured

    body = json.dumps(payload).encode("utf-8") if payload is not None else None
    request = Request(
        url,
        data=body,
        method=method,
        headers={
            "Content-Type": "application/json",
            "X-Goog-Api-Key": api_key,
            "X-Goog-FieldMask": field_mask,
        },
    )
    try:
        with urlopen(request, timeout=8) as response:
            data = json.loads(response.read().decode("utf-8"))
    except (HTTPError, URLError, TimeoutError, json.JSONDecodeError) as error:
        raise GooglePlacesError from error

    if not isinstance(data, dict):
        raise GooglePlacesError
    return data


def fetch_location_suggestions(query, session_token, *, country=None, location_bias=None):
    payload = {
        "input": query,
        "sessionToken": session_token,
        "includeQueryPredictions": False,
    }
    if country:
        payload["includedRegionCodes"] = [country]
    if location_bias:
        latitude, longitude, radius = location_bias
        payload["locationBias"] = {
            "circle": {
                "center": {"latitude": float(latitude), "longitude": float(longitude)},
                "radius": float(radius),
            }
        }

    data = google_places_request(
        f"{GOOGLE_PLACES_BASE_URL}/places:autocomplete",
        method="POST",
        field_mask=(
            "suggestions.placePrediction.placeId,"
            "suggestions.placePrediction.text.text,"
            "suggestions.placePrediction.structuredFormat.mainText.text,"
            "suggestions.placePrediction.structuredFormat.secondaryText.text,"
            "suggestions.placePrediction.types"
        ),
        payload=payload,
    )
    suggestions = []
    for suggestion in data.get("suggestions", []):
        prediction = suggestion.get("placePrediction")
        if not prediction or not prediction.get("placeId"):
            continue
        structured_format = prediction.get("structuredFormat", {})
        suggestions.append(
            {
                "place_id": prediction["placeId"],
                "description": prediction.get("text", {}).get("text", ""),
                "primary_text": structured_format.get("mainText", {}).get("text", ""),
                "secondary_text": structured_format.get("secondaryText", {}).get("text", ""),
                "types": prediction.get("types", []),
            }
        )
    return suggestions


def fetch_place_details(place_id, session_token=None):
    query_string = urlencode(
        {"sessionToken": session_token}) if session_token else ""
    url = f"{GOOGLE_PLACES_BASE_URL}/places/{quote(place_id, safe='')}"
    if query_string:
        url = f"{url}?{query_string}"

    data = google_places_request(
        url,
        method="GET",
        field_mask="id,displayName,formattedAddress,location",
    )
    latitude, longitude, coordinate_error = parse_coordinates(
        data.get("location", {}).get("latitude"), data.get(
            "location", {}).get("longitude")
    )
    if coordinate_error:
        raise GooglePlacesError
    return {
        "place_id": data.get("id", place_id),
        "name": data.get("displayName", {}).get("text", ""),
        "formatted_address": data.get("formattedAddress", ""),
        "latitude": latitude,
        "longitude": longitude,
    }


def search_problem_data(problem, request, distance_metres, has_upvoted):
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
def location_suggestions(request):
    """Proxy Google location autocomplete and return normalized dropdown choices."""
    _, error_response = authenticated_citizen(request)
    if error_response:
        print("error_response", error_response)
        return error_response

    query = request.GET.get("query", "").strip()
    if not 2 <= len(query) <= 200:
        return response_error("query must contain between 2 and 200 characters.")
    session_token, session_error = normalized_session_token(
        request.GET.get("session_token"), create_if_missing=True
    )
    if session_error:
        return response_error(session_error)

    country = request.GET.get("country", "").strip().upper()
    if country and (len(country) != 2 or not country.isalpha()):
        return response_error("country must be a two-letter country code.")

    provided_latitude = request.GET.get("latitude")
    provided_longitude = request.GET.get("longitude")
    location_bias = None
    if provided_latitude is not None or provided_longitude is not None:
        latitude, longitude, coordinate_error = parse_coordinates(
            provided_latitude, provided_longitude)
        if coordinate_error:
            return response_error(coordinate_error)
        bias_radius, radius_error = positive_integer_parameter(
            request, "bias_radius_metres", 50_000, MIN_RADIUS_METRES, MAX_RADIUS_METRES
        )
        if radius_error:
            return response_error(radius_error)
        location_bias = (latitude, longitude, bias_radius)

    try:
        suggestions = fetch_location_suggestions(
            query,
            session_token,
            country=country or None,
            location_bias=location_bias,
        )
        print("suggestions", suggestions)
    except Exception as e:
        print(e)
        print("GooglePlacesError")
        return response_error("Unable to search locations.", status=502)
    # except GooglePlacesNotConfigured:
    #     return response_error("Google Maps location search has not been configured.", status=503)
    # except GooglePlacesError:
    #     return response_error("Google Maps location search is temporarily unavailable.", status=502)

    return JsonResponse(
        {
            "provider": "google_places",
            "session_token": session_token,
            "suggestions": suggestions,
        }
    )


@require_GET
def place_problems(request):
    """Resolve a selected Google place, then show its popular nearby Civic AI reports."""
    citizen, error_response = authenticated_citizen(request)
    if error_response:
        return error_response

    place_id = request.GET.get("place_id", "").strip()
    if not 1 <= len(place_id) <= 256:
        return response_error("place_id is required and cannot exceed 256 characters.")
    session_token, session_error = normalized_session_token(
        request.GET.get("session_token"))
    if session_error:
        return response_error(session_error)
    radius_metres, radius_error = positive_integer_parameter(
        request, "radius_metres", DEFAULT_RADIUS_METRES, MIN_RADIUS_METRES, MAX_RADIUS_METRES
    )
    if radius_error:
        return response_error(radius_error)
    page, page_error = positive_integer_parameter(
        request, "page", 1, 1, 1_000_000)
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

    try:
        place = fetch_place_details(place_id, session_token)
    except GooglePlacesNotConfigured:
        return response_error("Google Maps location search has not been configured.", status=503)
    except GooglePlacesError:
        return response_error("Unable to resolve the selected location.", status=502)

    latitude, longitude, coordinate_error = parse_coordinates(
        place["latitude"], place["longitude"])
    if coordinate_error:
        return response_error("Unable to resolve the selected location.", status=502)
    place["latitude"] = latitude
    place["longitude"] = longitude

    matches = problems_within_radius(
        place["latitude"], place["longitude"], radius_metres, category)
    matches.sort(
        key=lambda item: (-item[0].upvote_count, item[1], -item[0].created_at.timestamp()))
    total = len(matches)
    start = (page - 1) * page_size
    end = start + page_size
    page_matches = matches[start:end]
    problem_ids = [problem.id for problem, _ in page_matches]
    upvoted_ids = set(
        ProblemUpvote.objects.filter(
            citizen=citizen, problem_id__in=problem_ids).values_list("problem_id", flat=True)
    )

    return JsonResponse(
        {
            "place": {
                "place_id": place["place_id"],
                "name": place["name"],
                "formatted_address": place["formatted_address"],
                "latitude": float(place["latitude"]),
                "longitude": float(place["longitude"]),
            },
            "radius_metres": radius_metres,
            "category": category,
            "ranking": "most_upvoted_then_nearest",
            "page": page,
            "page_size": page_size,
            "total": total,
            "has_next_page": end < total,
            "problems": [
                search_problem_data(problem, request, distance,
                                    problem.id in upvoted_ids)
                for problem, distance in page_matches
            ],
        }
    )
