import hashlib
import json
import re
import secrets

from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from django.db import IntegrityError, transaction
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_GET, require_POST

from .models import AccessToken, Citizen

PHONE_PATTERN = re.compile(r"^\+?[0-9]{7,15}$")
PIN_PATTERN = re.compile(r"^[0-9]{6}$")
PERMISSION_KEYS = ("camera", "location", "notifications")


def response_error(message, *, status=400, errors=None):
    payload = {"detail": message}
    if errors:
        payload["errors"] = errors
    return JsonResponse(payload, status=status)


def read_json(request):
    try:
        payload = json.loads(request.body)
    except (json.JSONDecodeError, UnicodeDecodeError):
        return None

    return payload if isinstance(payload, dict) else None


def citizen_data(citizen):
    return {
        "id": citizen.id,
        "full_name": citizen.full_name,
        "first_name": citizen.first_name,
        "middle_name": citizen.middle_name,
        "last_name": citizen.last_name,
        "email": citizen.email,
        "phone": citizen.phone,
        "postal_pin": citizen.postal_pin,
        "permissions": {
            "camera": citizen.camera_permission,
            "location": citizen.location_permission,
            "notifications": citizen.notifications_permission,
        },
    }


def issue_token(citizen):
    """Create one opaque token for a mobile session and store only its digest."""
    raw_token = secrets.token_urlsafe(48)
    token_hash = hashlib.sha256(raw_token.encode("utf-8")).hexdigest()
    AccessToken.objects.create(citizen=citizen, key_hash=token_hash)
    return raw_token


def authenticate_citizen(email, password):
    citizen = Citizen.objects.filter(
        email=email.strip().lower(), is_active=True).first()
    if citizen is not None and citizen.check_password(password):
        return citizen
    return None


def citizen_from_request(request):
    authorization = request.headers.get("Authorization", "")
    scheme, _, raw_token = authorization.partition(" ")
    if scheme.lower() not in {"bearer", "token"} or not raw_token:
        return None, None

    token_hash = hashlib.sha256(raw_token.encode("utf-8")).hexdigest()
    token = AccessToken.objects.select_related(
        "citizen").filter(key_hash=token_hash).first()
    if not token or not token.citizen.is_active:
        return None, None
    return token.citizen, token


@csrf_exempt
@require_POST
def signup(request):
    """Register a citizen and return an opaque token for the Expo app."""
    payload = read_json(request)
    if payload is None:
        return response_error("Request body must be a JSON object.")

    required_fields = ("first_name", "last_name", "email",
                       "phone", "postal_pin", "password", "permissions")
    missing = [field for field in required_fields if field not in payload]
    if missing:
        return response_error("Required fields are missing.", errors={field: "Required." for field in missing})

    first_name = payload["first_name"].strip() if isinstance(
        payload["first_name"], str) else ""
    middle_name = payload.get("middle_name", "").strip() if isinstance(
        payload.get("middle_name", ""), str) else ""
    last_name = payload["last_name"].strip() if isinstance(
        payload["last_name"], str) else ""
    email = payload["email"].strip().lower() if isinstance(
        payload["email"], str) else ""
    phone = payload["phone"].strip() if isinstance(
        payload["phone"], str) else ""
    postal_pin = payload["postal_pin"].strip() if isinstance(
        payload["postal_pin"], str) else ""
    password = payload["password"]
    permissions = payload["permissions"]

    errors = {}
    if not first_name:
        errors["first_name"] = "First name cannot be empty."
    if not last_name:
        errors["last_name"] = "Last name cannot be empty."
    try:
        validate_email(email)
    except ValidationError:
        errors["email"] = "Enter a valid email address."
    if not PHONE_PATTERN.fullmatch(phone):
        errors["phone"] = "Enter a valid phone number with 7 to 15 digits."
    if not PIN_PATTERN.fullmatch(postal_pin):
        errors["postal_pin"] = "Postal PIN must contain exactly 6 digits."
    if not isinstance(password, str):
        errors["password"] = "Password must be a string."
    if not isinstance(permissions, dict):
        errors["permissions"] = "Permissions must be an object."
    else:
        for key in PERMISSION_KEYS:
            if key not in permissions:
                errors[f"permissions.{key}"] = "Required."
            elif not isinstance(permissions[key], bool):
                errors[f"permissions.{key}"] = "Must be true or false."

    if errors:
        return response_error("Registration data is invalid.", errors=errors)

    candidate = Citizen(
        first_name=first_name,
        middle_name=middle_name,
        last_name=last_name,
        email=email,
        phone=phone,
        postal_pin=postal_pin,
    )
    try:
        validate_password(password, candidate)
    except ValidationError as error:
        return response_error("Registration data is invalid.", errors={"password": error.messages})

    try:
        with transaction.atomic():
            citizen = Citizen.objects.create_user(
                first_name=first_name,
                middle_name=middle_name,
                last_name=last_name,
                email=email,
                phone=phone,
                postal_pin=postal_pin,
                password=password,
                camera_permission=permissions["camera"],
                location_permission=permissions["location"],
                notifications_permission=permissions["notifications"],
            )
            token = issue_token(citizen)
    except IntegrityError:
        return response_error("An account with this email already exists.", status=409)

    return JsonResponse(
        {"detail": "Citizen registered successfully.",
            "token": token, "citizen": citizen_data(citizen)},
        status=201,
    )


@csrf_exempt
@require_POST
def login(request):
    """Log in using only email and password."""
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

    token = issue_token(citizen)
    return JsonResponse({"detail": "Login successful.", "token": token, "citizen": citizen_data(citizen)})


@csrf_exempt
@require_POST
def logout(request):
    _, token = citizen_from_request(request)
    if token is None:
        return response_error("Authentication credentials were not provided or are invalid.", status=401)

    token.delete()
    return JsonResponse({"detail": "Logged out successfully."})


@require_GET
def me(request):
    citizen, _ = citizen_from_request(request)
    if citizen is None:
        return response_error("Authentication credentials were not provided or are invalid.", status=401)

    return JsonResponse({"citizen": citizen_data(citizen)})
