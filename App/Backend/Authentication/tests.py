import json

from django.test import TestCase

from .models import Citizen


class AuthenticationApiTests(TestCase):
    signup_url = "/api/auth/signup/"
    login_url = "/api/auth/login/"

    def signup_payload(self):
        return {
            "first_name": "Aarav",
            "middle_name": "Kumar",
            "last_name": "Sharma",
            "email": "aarav@example.com",
            "phone": "+919876543210",
            "postal_pin": "110001",
            "password": "StrongPass!2026",
            "permissions": {"camera": True, "location": False, "notifications": True},
        }

    def test_signup_creates_citizen_and_returns_token(self):
        response = self.client.post(self.signup_url, data=json.dumps(self.signup_payload()), content_type="application/json")

        self.assertEqual(response.status_code, 201)
        self.assertIn("token", response.json())
        citizen = Citizen.objects.get(email="aarav@example.com")
        self.assertEqual(citizen.full_name, "Aarav Kumar Sharma")
        self.assertTrue(citizen.camera_permission)
        self.assertFalse(citizen.location_permission)

    def test_login_uses_email_and_password(self):
        self.client.post(self.signup_url, data=json.dumps(self.signup_payload()), content_type="application/json")

        response = self.client.post(
            self.login_url,
            data=json.dumps({"email": "aarav@example.com", "password": "StrongPass!2026"}),
            content_type="application/json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertIn("token", response.json())

    def test_signup_rejects_invalid_email(self):
        payload = self.signup_payload()
        payload["email"] = "not-an-email"

        response = self.client.post(self.signup_url, data=json.dumps(payload), content_type="application/json")

        self.assertEqual(response.status_code, 400)
        self.assertIn("email", response.json()["errors"])

    def test_me_reads_bearer_token(self):
        signup_response = self.client.post(self.signup_url, data=json.dumps(self.signup_payload()), content_type="application/json")
        token = signup_response.json()["token"]

        response = self.client.get("/api/auth/me/", headers={"Authorization": f"Bearer {token}"})

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["citizen"]["email"], "aarav@example.com")
