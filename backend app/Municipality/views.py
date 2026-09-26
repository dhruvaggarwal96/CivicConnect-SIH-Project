import json
from datetime import timedelta
from decimal import Decimal, InvalidOperation

from django.conf import settings
from django.db import IntegrityError
from django.db import transaction
from django.db.models import Count, Min, Q, Sum, Value
from django.db.models.functions import Coalesce, Lower, TruncDate
from django.http import JsonResponse
from django.utils import timezone
from django.utils.crypto import constant_time_compare
from django.utils.dateparse import parse_datetime
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_GET, require_http_methods, require_POST

from Authentication.models import Citizen
from Authentication.views import authenticate_citizen, citizen_from_request, issue_token, response_error
from Posts.geolocation import parse_coordinates
from Posts.models import ModelReport, Problem, ProblemStatusUpdate
from .jurisdiction import ward_for_point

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


def municipal_scope(queryset, citizen):
    """Limit non-superusers to reports owned by their assigned authority."""
    if citizen.is_superuser:
        return queryset
    return queryset.filter(municipality__staff_members=citizen).distinct()


def municipal_staff_queryset(citizen):
    """Staff a municipal officer may assign to a routed model report."""
    staff = Citizen.objects.filter(is_staff=True, is_active=True)
    if citizen.is_superuser:
        return staff
    return staff.filter(municipalities__staff_members=citizen).distinct()


def priority_for_score(score):
    if score >= 75:
        return ModelReport.PriorityLevel.CRITICAL
    if score >= 50:
        return ModelReport.PriorityLevel.HIGH
    if score >= 25:
        return ModelReport.PriorityLevel.MEDIUM
    return ModelReport.PriorityLevel.LOW


def decimal_value(value, field_name, *, minimum=None, maximum=None, places=None):
    try:
        parsed = Decimal(str(value))
    except (InvalidOperation, TypeError, ValueError):
        return None, f"{field_name} must be a number."
    if not parsed.is_finite():
        return None, f"{field_name} must be finite."
    if minimum is not None and parsed < Decimal(str(minimum)):
        return None, f"{field_name} must be at least {minimum}."
    if maximum is not None and parsed > Decimal(str(maximum)):
        return None, f"{field_name} must be at most {maximum}."
    if places is not None:
        parsed = parsed.quantize(Decimal(places))
    return parsed, None


def integer_value(value, field_name, *, minimum=0, maximum=None):
    if isinstance(value, bool):
        return None, f"{field_name} must be a whole number."
    try:
        parsed = int(value)
    except (TypeError, ValueError):
        return None, f"{field_name} must be a whole number."
    if str(value).strip() not in {str(parsed), f"{parsed}.0"}:
        return None, f"{field_name} must be a whole number."
    if parsed < minimum or (maximum is not None and parsed > maximum):
        upper = f" and at most {maximum}" if maximum is not None else ""
        return None, f"{field_name} must be at least {minimum}{upper}."
    return parsed, None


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


def model_report_data(report, request):
    assigned_to = municipal_user_data(report.assigned_to) if report.assigned_to else None
    return {
        "route_number": report.route_number,
        "source_report_id": report.source_report_id,
        "transport_route_id": report.transport_route_id,
        "category": report.category,
        "description": report.description,
        "photo_url": report.photo_url,
        "latitude": float(report.latitude),
        "longitude": float(report.longitude),
        "confidence": float(report.confidence),
        "prediction_count": report.prediction_count,
        "pothole_count": report.pothole_count,
        "max_pothole_diameter_cm": (
            float(report.max_pothole_diameter_cm)
            if report.max_pothole_diameter_cm is not None else None
        ),
        "priority_score": report.priority_score,
        "priority_level": report.priority_level,
        "traffic_level": report.traffic_level,
        "near_sensitive_site": report.near_sensitive_site,
        "repeated_reports": report.repeated_reports,
        "model_mode": report.model_mode,
        "model_note": report.model_note,
        "detections": report.detections,
        "status": report.status,
        "status_label": report.get_status_display(),
        "municipal_note": report.municipal_note,
        "reported_at": report.reported_at.isoformat(),
        "updated_at": report.updated_at.isoformat(),
        "resolved_at": report.resolved_at.isoformat() if report.resolved_at else None,
        "municipality": (
            {
                "code": report.municipality.code,
                "name": report.municipality.name,
                "department_name": report.municipality.department_name,
            } if report.municipality else None
        ),
        "ward": (
            {
                "code": report.ward.code,
                "ward_number": report.ward.ward_number,
                "name": report.ward.name,
            } if report.ward else None
        ),
        "assigned_to": assigned_to,
    }


def model_report_queryset(citizen):
    return municipal_scope(
        ModelReport.objects.select_related("municipality", "ward", "assigned_to"), citizen)


def status_history_data(status_update):
    return {
        "id": status_update.id,
        "status": status_update.status,
        "status_label": status_update.get_status_display(),
        "note": status_update.note,
        "updated_at": status_update.created_at.isoformat(),
        "updated_by": municipal_user_data(status_update.updated_by) if status_update.updated_by else None,
    }


def category_breakdown(municipal_user=None):
    """Combine citizen and model reports for the dashboard category chart."""
    labels = dict(Problem.Category.choices)
    combined = {}
    for row in Problem.objects.values("category").annotate(
        problem_count=Count("id"),
        solved_problem_count=Count("id", filter=Q(status=Problem.Status.SOLVED)),
        total_upvotes=Coalesce(Sum("upvote_count"), Value(0)),
    ):
        combined[row["category"]] = {
            "category": row["category"],
            "category_label": labels.get(row["category"], row["category"]),
            "problem_count": row["problem_count"],
            "solved_problem_count": row["solved_problem_count"],
            "total_upvotes": row["total_upvotes"],
        }
    if municipal_user is not None:
        for row in model_report_queryset(municipal_user).values("category").annotate(
            problem_count=Count("id"),
            solved_problem_count=Count("id", filter=Q(status=ModelReport.Status.SOLVED)),
        ):
            item = combined.setdefault(row["category"], {
                "category": row["category"],
                "category_label": row["category"],
                "problem_count": 0,
                "solved_problem_count": 0,
                "total_upvotes": 0,
            })
            item["problem_count"] += row["problem_count"]
            item["solved_problem_count"] += row["solved_problem_count"]
    return sorted(combined.values(), key=lambda item: (-item["problem_count"], item["category"]))


def activity_trend(days, municipal_user=None):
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
    model_reports_by_day = {}
    model_solved_by_day = {}
    if municipal_user is not None:
        model_reports_by_day = {
            row["day"]: row["count"] for row in model_report_queryset(municipal_user)
            .filter(reported_at__date__gte=start_date)
            .annotate(day=TruncDate("reported_at")).values("day")
            .annotate(count=Count("id"))
        }
        model_solved_by_day = {
            row["day"]: row["count"] for row in model_report_queryset(municipal_user)
            .filter(resolved_at__date__gte=start_date)
            .annotate(day=TruncDate("resolved_at")).values("day")
            .annotate(count=Count("id"))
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
            "reported": reports_by_day.get(start_date + timedelta(days=offset), 0) + model_reports_by_day.get(start_date + timedelta(days=offset), 0),
            "solved": solved_by_day.get(start_date + timedelta(days=offset), 0) + model_solved_by_day.get(start_date + timedelta(days=offset), 0),
        }
        for offset in range(days)
    ]


def recent_activity(municipal_user, limit=8):
    """Return one consistent, newest-first activity stream for both sources."""
    items = []
    for problem in Problem.objects.select_related("reported_by").order_by("-updated_at")[:limit]:
        items.append({
            "id": f"CC{problem.id:04d}", "category": problem.get_category_display(),
            "status": problem.status, "reported_at": problem.created_at.isoformat(),
            "updated_at": problem.updated_at.isoformat(), "source": "citizen",
        })
    for report in model_report_queryset(municipal_user).order_by("-updated_at")[:limit]:
        items.append({
            "id": report.route_number, "category": report.category,
            "status": report.status, "reported_at": report.reported_at.isoformat(),
            "updated_at": report.updated_at.isoformat(), "source": "model",
        })
    return sorted(items, key=lambda item: item["updated_at"], reverse=True)[:limit]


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
    municipal_user, error_response = municipal_user_from_request(request)
    if error_response:
        return error_response

    try:
        days = int(request.GET.get("days", 30))
    except ValueError:
        return response_error("days must be a whole number.")
    if not 7 <= days <= 365:
        return response_error("days must be between 7 and 365.")

    model_reports = model_report_queryset(municipal_user)
    citizen_summary = Problem.objects.aggregate(
        total_problem_count=Count("id"),
        reported_problem_count=Count(
            "id", filter=Q(status=Problem.Status.REPORTED)),
        in_progress_problem_count=Count(
            "id", filter=Q(status=Problem.Status.IN_PROGRESS)),
        solved_problem_count=Count(
            "id", filter=Q(status=Problem.Status.SOLVED)),
        total_upvotes=Coalesce(Sum("upvote_count"), Value(0)),
    )
    model_summary = model_reports.aggregate(
        total_problem_count=Count("id"),
        reported_problem_count=Count("id", filter=Q(status=ModelReport.Status.REPORTED)),
        in_progress_problem_count=Count("id", filter=Q(status=ModelReport.Status.IN_PROGRESS)),
        solved_problem_count=Count("id", filter=Q(status=ModelReport.Status.SOLVED)),
    )
    summary = {
        "total_problem_count": citizen_summary["total_problem_count"] + model_summary["total_problem_count"],
        "reported_problem_count": citizen_summary["reported_problem_count"] + model_summary["reported_problem_count"],
        "in_progress_problem_count": citizen_summary["in_progress_problem_count"] + model_summary["in_progress_problem_count"],
        "solved_problem_count": citizen_summary["solved_problem_count"] + model_summary["solved_problem_count"],
        "total_upvotes": citizen_summary["total_upvotes"],
    }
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
    today = timezone.localdate()
    week_start = today - timedelta(days=6)
    received_week = Problem.objects.filter(created_at__date__gte=week_start).count() + model_reports.filter(reported_at__date__gte=week_start).count()
    resolved_week = Problem.objects.filter(resolved_at__date__gte=week_start).count() + model_reports.filter(resolved_at__date__gte=week_start).count()
    pending = summary["reported_problem_count"] + summary["in_progress_problem_count"]
    overdue = Problem.objects.filter(status__in=[Problem.Status.REPORTED, Problem.Status.IN_PROGRESS], created_at__date__lt=today - timedelta(days=7)).count() + model_reports.filter(status__in=[ModelReport.Status.REPORTED, ModelReport.Status.IN_PROGRESS], reported_at__date__lt=today - timedelta(days=7)).count()
    durations = [
        (item.resolved_at - item.created_at).total_seconds() / 86400
        for item in Problem.objects.exclude(resolved_at=None).only("created_at", "resolved_at")
        if item.resolved_at
    ] + [
        (item.resolved_at - item.reported_at).total_seconds() / 86400
        for item in model_reports.select_related(None).exclude(resolved_at=None).only("reported_at", "resolved_at")
        if item.resolved_at
    ]
    analytics = {
        "received_this_week": received_week,
        "resolved_this_week": resolved_week,
        "pending_complaints": pending,
        "overdue_complaints": overdue,
        "resolution_rate_percent": summary["resolution_rate_percent"],
        "average_resolution_days": round(sum(durations) / len(durations), 1) if durations else 0,
    }
    return JsonResponse(
        {
            "summary": summary,
            "category_breakdown": category_breakdown(municipal_user),
            "city_breakdown": list(cities),
            "activity_trend": activity_trend(days, municipal_user),
            "recent_activity": recent_activity(municipal_user),
            "analytics": analytics,
            "priority_problems": [municipal_problem_data(problem, request) for problem in priority_problems],
            "model_report_summary": {
                "total": model_reports.count(),
                "critical": model_reports.filter(
                    priority_level=ModelReport.PriorityLevel.CRITICAL,
                    status__in=[ModelReport.Status.REPORTED, ModelReport.Status.IN_PROGRESS],
                ).count(),
            },
            "priority_model_reports": [
                model_report_data(report, request)
                for report in model_reports.exclude(
                    status=ModelReport.Status.SOLVED).order_by(
                        "-priority_score", "-reported_at")[:5]
            ],
        }
    )


@csrf_exempt
@require_POST
def ingest_model_report(request):
    """Receive one completed model analysis from the Node model backend.

    The node service authenticates using the shared ingestion token. Ward
    ownership is always recalculated here from the submitted GPS point rather
    than trusting the sender's municipality claim.
    """
    expected_token = getattr(settings, "MUNICIPAL_MODEL_INGEST_TOKEN", "")
    supplied_token = request.headers.get("X-Model-Ingest-Token", "")
    if not expected_token:
        return response_error("Model report ingestion is not configured.", status=503)
    if not supplied_token or not constant_time_compare(supplied_token, expected_token):
        return response_error("Model report ingestion is not authorized.", status=403)

    payload = read_json(request)
    if payload is None:
        return response_error("Request body must be a JSON object.")

    route_number = " ".join(str(payload.get("routeNumber", "")).split())
    category = " ".join(str(payload.get("category", "")).split())
    if not route_number or len(route_number) > 60:
        return response_error("routeNumber is required and cannot exceed 60 characters.")
    if not category or len(category) > 60:
        return response_error("category is required and cannot exceed 60 characters.")

    latitude, longitude, coordinate_error = parse_coordinates(
        payload.get("latitude"), payload.get("longitude"))
    if coordinate_error:
        return response_error(coordinate_error)

    priority_score, priority_error = integer_value(
        payload.get("priorityScore"), "priorityScore", minimum=0, maximum=100)
    confidence, confidence_error = decimal_value(
        payload.get("confidence"), "confidence", minimum=0, maximum=1, places="0.0001")
    prediction_count, prediction_error = integer_value(
        payload.get("predictionCount", 1), "predictionCount", minimum=1, maximum=100)
    pothole_count, pothole_error = integer_value(
        payload.get("potholeCount", 0), "potholeCount", minimum=0, maximum=100)
    repeated_reports, repeated_error = integer_value(
        payload.get("repeatedReports", 0), "repeatedReports", minimum=0, maximum=10_000)
    errors = {
        name: message for name, message in {
            "priorityScore": priority_error,
            "confidence": confidence_error,
            "predictionCount": prediction_error,
            "potholeCount": pothole_error,
            "repeatedReports": repeated_error,
        }.items() if message
    }

    source_report_id = payload.get("sourceReportId")
    if source_report_id is not None:
        source_report_id, source_error = integer_value(
            source_report_id, "sourceReportId", minimum=1)
        if source_error:
            errors["sourceReportId"] = source_error

    max_diameter = payload.get("maxPotholeDiameterCm")
    if max_diameter is not None:
        max_diameter, diameter_error = decimal_value(
            max_diameter, "maxPotholeDiameterCm", minimum=0, maximum=500, places="0.01")
        if diameter_error:
            errors["maxPotholeDiameterCm"] = diameter_error

    reported_at = parse_datetime(str(payload.get("reportedAt", "")))
    if reported_at is None:
        errors["reportedAt"] = "reportedAt must be an ISO-8601 date and time."
    elif timezone.is_naive(reported_at):
        reported_at = timezone.make_aware(reported_at, timezone.get_current_timezone())

    detections = payload.get("detections", [])
    if not isinstance(detections, list) or len(detections) > 100:
        errors["detections"] = "detections must be an array with at most 100 entries."
    near_sensitive_site = payload.get("nearSensitiveSite", False)
    if not isinstance(near_sensitive_site, bool):
        errors["nearSensitiveSite"] = "nearSensitiveSite must be true or false."
    if errors:
        return response_error("Model report data is invalid.", errors=errors)

    def clean_optional_text(key, maximum):
        value = payload.get(key, "")
        if value is None:
            return ""
        return " ".join(value.split()) if isinstance(value, str) else ""

    description = clean_optional_text("description", 2000)
    transport_route_id = clean_optional_text("transportRouteId", 80)
    photo_url = clean_optional_text("photoUrl", 500)
    traffic_level = clean_optional_text("trafficLevel", 20) or "Medium"
    model_mode = clean_optional_text("modelMode", 80)
    model_note = clean_optional_text("modelNote", 1000)
    text_limits = {
        "description": (description, 2000),
        "transportRouteId": (transport_route_id, 80),
        "photoUrl": (photo_url, 500),
        "trafficLevel": (traffic_level, 20),
        "modelMode": (model_mode, 80),
        "modelNote": (model_note, 1000),
    }
    for field, (value, maximum) in text_limits.items():
        if len(value) > maximum:
            errors[field] = f"{field} cannot exceed {maximum} characters."
    if errors:
        return response_error("Model report data is invalid.", errors=errors)

    ward = ward_for_point(latitude, longitude)
    defaults = {
        "source_report_id": source_report_id,
        "transport_route_id": transport_route_id,
        "category": category,
        "description": description,
        "photo_url": photo_url,
        "latitude": latitude,
        "longitude": longitude,
        "confidence": confidence,
        "prediction_count": prediction_count,
        "pothole_count": pothole_count,
        "max_pothole_diameter_cm": max_diameter,
        "priority_score": priority_score,
        "priority_level": priority_for_score(priority_score),
        "traffic_level": traffic_level,
        "near_sensitive_site": near_sensitive_site,
        "repeated_reports": repeated_reports,
        "model_mode": model_mode,
        "model_note": model_note,
        "detections": detections,
        "municipality": ward.municipality if ward else None,
        "ward": ward,
        "reported_at": reported_at,
    }
    if source_report_id is not None and ModelReport.objects.exclude(
            route_number=route_number).filter(source_report_id=source_report_id).exists():
        return response_error("sourceReportId is already linked to another route number.", status=409)

    try:
        with transaction.atomic():
            report, created = ModelReport.objects.update_or_create(
                route_number=route_number, defaults=defaults)
    except IntegrityError:
        return response_error("The model report could not be synchronized.", status=409)

    report = ModelReport.objects.select_related(
        "municipality", "ward", "assigned_to").get(pk=report.pk)
    return JsonResponse(
        {
            "detail": "Model report synchronized with the municipal dashboard.",
            "created": created,
            "routing_status": "assigned" if report.ward_id else "unassigned",
            "model_report": model_report_data(report, request),
        },
        status=201 if created else 200,
    )


@require_GET
def model_report_list(request):
    municipal_user, error_response = municipal_user_from_request(request)
    if error_response:
        return error_response

    reports = model_report_queryset(municipal_user)
    status = request.GET.get("status", "").strip()
    if status:
        if status not in ModelReport.Status.values:
            return response_error(
                f"status must be one of: {', '.join(ModelReport.Status.values)}.")
        reports = reports.filter(status=status)
    if request.GET.get("priority", "").strip():
        priority_level = request.GET["priority"].strip().title()
        if priority_level not in ModelReport.PriorityLevel.values:
            return response_error(
                f"priority must be one of: {', '.join(ModelReport.PriorityLevel.values)}.")
        reports = reports.filter(priority_level=priority_level)
    municipality_code = request.GET.get("municipality", "").strip()
    if municipality_code:
        reports = reports.filter(municipality__code=municipality_code)
    ward_code = request.GET.get("ward", "").strip()
    if ward_code:
        reports = reports.filter(ward__code=ward_code)

    return JsonResponse(
        {
            "total": reports.count(),
            "model_reports": [
                model_report_data(report, request)
                for report in reports.order_by("-priority_score", "-reported_at")[:MAX_PAGE_SIZE]
            ],
        }
    )


@csrf_exempt
@require_http_methods(["GET", "PATCH"])
def model_report_detail(request, route_number):
    municipal_user, error_response = municipal_user_from_request(request)
    if error_response:
        return error_response
    try:
        report = model_report_queryset(municipal_user).get(route_number=route_number)
    except ModelReport.DoesNotExist:
        return response_error("Model report not found.", status=404)

    if request.method == "GET":
        return JsonResponse({"model_report": model_report_data(report, request)})

    payload = read_json(request)
    if payload is None:
        return response_error("Request body must be a JSON object.")
    editable_fields = {"status", "assigned_to_id", "municipal_note"}
    if not editable_fields.intersection(payload):
        return response_error("Provide status, assigned_to_id, or municipal_note.")

    errors = {}
    status = payload.get("status", report.status)
    if "status" in payload and (not isinstance(status, str) or status not in ModelReport.Status.values):
        errors["status"] = f"Choose one of: {', '.join(ModelReport.Status.values)}."
    note = report.municipal_note
    if "municipal_note" in payload:
        note = payload["municipal_note"].strip() if isinstance(payload["municipal_note"], str) else ""
        if len(note) > 2000:
            errors["municipal_note"] = "Municipal note cannot exceed 2000 characters."
    assigned_to = report.assigned_to
    if "assigned_to_id" in payload:
        assigned_to_id = payload["assigned_to_id"]
        if assigned_to_id is None:
            assigned_to = None
        elif isinstance(assigned_to_id, int) and not isinstance(assigned_to_id, bool) and assigned_to_id > 0:
            assigned_to = Citizen.objects.filter(
                pk=assigned_to_id, is_staff=True, is_active=True).first()
            if assigned_to is None:
                errors["assigned_to_id"] = "Choose an active Municipal Corporation staff account."
            elif (report.municipality_id and not assigned_to.is_superuser
                  and not report.municipality.staff_members.filter(pk=assigned_to.pk).exists()):
                errors["assigned_to_id"] = "The selected officer is not assigned to this municipality."
        else:
            errors["assigned_to_id"] = "assigned_to_id must be a staff ID or null."
    if errors:
        return response_error("Municipal update data is invalid.", errors=errors)

    report.status = status
    report.assigned_to = assigned_to
    report.municipal_note = note
    report.save()
    report = ModelReport.objects.select_related(
        "municipality", "ward", "assigned_to").get(pk=report.pk)
    return JsonResponse(
        {"detail": "Model report updated successfully.", "model_report": model_report_data(report, request)})


@require_GET
def staff_list(request):
    municipal_user, error_response = municipal_user_from_request(request)
    if error_response:
        return error_response
    staff = municipal_staff_queryset(municipal_user).order_by("full_name", "id")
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
