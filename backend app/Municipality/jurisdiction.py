"""Small, dependency-free GeoJSON point-in-ward helpers.

Ward polygons are administered in Django and are therefore the authoritative
jurisdiction source for the municipal dashboard. GeoJSON uses [longitude,
latitude] coordinate order.
"""

EPSILON = 1e-10


def _geometry(value):
    if not isinstance(value, dict):
        return None
    if value.get("type") == "Feature":
        value = value.get("geometry")
    if not isinstance(value, dict):
        return None
    if value.get("type") not in {"Polygon", "MultiPolygon"}:
        return None
    coordinates = value.get("coordinates")
    return (value["type"], coordinates) if isinstance(coordinates, list) else None


def _on_segment(longitude, latitude, start, end):
    try:
        start_longitude, start_latitude = float(start[0]), float(start[1])
        end_longitude, end_latitude = float(end[0]), float(end[1])
    except (IndexError, TypeError, ValueError):
        return False
    cross_product = ((longitude - start_longitude) * (end_latitude - start_latitude)
                     - (latitude - start_latitude) * (end_longitude - start_longitude))
    if abs(cross_product) > EPSILON:
        return False
    return (min(start_longitude, end_longitude) - EPSILON <= longitude <= max(start_longitude, end_longitude) + EPSILON
            and min(start_latitude, end_latitude) - EPSILON <= latitude <= max(start_latitude, end_latitude) + EPSILON)


def _in_ring(latitude, longitude, ring):
    if not isinstance(ring, list) or len(ring) < 3:
        return False
    inside = False
    previous = ring[-1]
    for current in ring:
        if _on_segment(longitude, latitude, previous, current):
            return True
        try:
            current_longitude, current_latitude = float(current[0]), float(current[1])
            previous_longitude, previous_latitude = float(previous[0]), float(previous[1])
        except (IndexError, TypeError, ValueError):
            return False
        crosses_latitude = (current_latitude > latitude) != (previous_latitude > latitude)
        if crosses_latitude:
            intersection_longitude = (
                (previous_longitude - current_longitude) * (latitude - current_latitude)
                / (previous_latitude - current_latitude) + current_longitude
            )
            if longitude < intersection_longitude:
                inside = not inside
        previous = current
    return inside


def point_is_in_ward(latitude, longitude, boundary_geojson):
    """Return whether a GPS point is within a GeoJSON ward boundary.

    Points on a boundary count as inside so a report is never accidentally
    dropped simply because a GPS reading lies exactly on a ward border.
    """
    try:
        latitude = float(latitude)
        longitude = float(longitude)
    except (TypeError, ValueError):
        return False
    geometry = _geometry(boundary_geojson)
    if geometry is None:
        return False
    geometry_type, coordinates = geometry
    polygons = [coordinates] if geometry_type == "Polygon" else coordinates
    for polygon in polygons:
        if not isinstance(polygon, list) or not polygon:
            continue
        exterior, *holes = polygon
        if _in_ring(latitude, longitude, exterior) and not any(
            _in_ring(latitude, longitude, hole) for hole in holes
        ):
            return True
    return False


def ward_for_point(latitude, longitude):
    """Find the first configured ward containing the point, deterministically."""
    from .models import Ward

    for ward in Ward.objects.select_related("municipality").order_by("municipality__name", "ward_number", "id"):
        if point_is_in_ward(latitude, longitude, ward.boundary_geojson):
            return ward
    return None
