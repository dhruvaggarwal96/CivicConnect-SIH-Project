"""Reusable GPS validation and exact-radius matching for problem reports."""

import math
from decimal import Decimal, InvalidOperation

from .models import Problem

EARTH_RADIUS_METRES = 6_371_000


def parse_coordinates(latitude, longitude):
    try:
        latitude = Decimal(str(latitude))
        longitude = Decimal(str(longitude))
    except (InvalidOperation, ValueError, TypeError):
        return None, None, "Latitude and longitude must be valid numbers."

    if not latitude.is_finite() or not longitude.is_finite():
        return None, None, "Latitude and longitude must be finite numbers."
    if not Decimal("-90") <= latitude <= Decimal("90"):
        return None, None, "Latitude must be between -90 and 90."
    if not Decimal("-180") <= longitude <= Decimal("180"):
        return None, None, "Longitude must be between -180 and 180."
    return latitude, longitude, None


def haversine_distance_metres(latitude_a, longitude_a, latitude_b, longitude_b):
    """Return the great-circle distance between two GPS coordinates in metres."""
    lat_a, lon_a, lat_b, lon_b = map(float, (latitude_a, longitude_a, latitude_b, longitude_b))
    lat_delta = math.radians(lat_b - lat_a)
    lon_delta = math.radians(lon_b - lon_a)
    value = (
        math.sin(lat_delta / 2) ** 2
        + math.cos(math.radians(lat_a))
        * math.cos(math.radians(lat_b))
        * math.sin(lon_delta / 2) ** 2
    )
    return EARTH_RADIUS_METRES * 2 * math.atan2(math.sqrt(value), math.sqrt(1 - value))


def problems_within_radius(latitude, longitude, radius_metres, category=None):
    """Narrow with SQLite's coordinate index, then calculate exact distances."""
    latitude_float = float(latitude)
    latitude_delta = radius_metres / 111_320
    longitude_delta = radius_metres / (111_320 * max(math.cos(math.radians(latitude_float)), 0.01))

    queryset = Problem.objects.filter(
        latitude__gte=latitude - Decimal(str(latitude_delta)),
        latitude__lte=latitude + Decimal(str(latitude_delta)),
        longitude__gte=longitude - Decimal(str(longitude_delta)),
        longitude__lte=longitude + Decimal(str(longitude_delta)),
    ).select_related("reported_by")
    if category:
        queryset = queryset.filter(category=category)

    matches = []
    for problem in queryset:
        distance = haversine_distance_metres(latitude, longitude, problem.latitude, problem.longitude)
        if distance <= radius_metres:
            matches.append((problem, distance))
    return matches
