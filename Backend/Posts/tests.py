import io
import json
from unittest.mock import patch

from PIL import Image
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase

from Authentication.models import Citizen
from Authentication.views import issue_token

from .models import Problem


class ProblemApiTests(TestCase):
    def setUp(self):
        self.citizen = Citizen.objects.create_user(
            email="citizen@example.com",
            password="StrongPass!2026",
            full_name="Aarav Sharma",
            phone="+919876543210",
            postal_pin="110001",
        )
        self.token = issue_token(self.citizen)
        self.headers = {"Authorization": f"Bearer {self.token}"}

    def photo(self):
        buffer = io.BytesIO()
        Image.new("RGB", (10, 10), "black").save(buffer, format="JPEG")
        return SimpleUploadedFile("pothole.jpg", buffer.getvalue(), content_type="image/jpeg")

    def create_problem(self, **overrides):
        data = {
            "photo": self.photo(),
            "capture_source": "live_camera",
            "latitude": "28.6139000",
            "longitude": "77.2090000",
            "description": "Large pothole near the crossing.",
            "category": "pothole",
            "city": "New Delhi",
        }
        data.update(overrides)
        return self.client.post("/api/problems/", data=data, headers=self.headers)

    def test_authenticated_citizen_can_create_live_camera_report(self):
        response = self.create_problem()

        self.assertEqual(response.status_code, 201)
        self.assertEqual(Problem.objects.count(), 1)
        self.assertEqual(response.json()["problem"]["category"], "pothole")
        self.assertEqual(
            response.json()["problem"]["area_postal_pin"], "110001")
        self.assertEqual(response.json()["problem"]["city"], "New Delhi")

    def test_problem_report_requires_gps_derived_city(self):
        response = self.create_problem(city="")

        self.assertEqual(response.status_code, 400)
        self.assertIn("city", response.json()["errors"])

    def test_nearby_returns_only_reports_within_fifteen_metres(self):
        nearby = Problem.objects.create(
            reported_by=self.citizen,
            photo=self.photo(),
            description="Pothole near the crossing.",
            category="pothole",
            latitude="28.6139010",
            longitude="77.2090000",
            upvote_count=3,
        )
        lower_ranked_nearby = Problem.objects.create(
            reported_by=self.citizen,
            photo=self.photo(),
            description="Smaller pothole near the crossing.",
            category="pothole",
            latitude="28.6139020",
            longitude="77.2090000",
            upvote_count=1,
        )
        Problem.objects.create(
            reported_by=self.citizen,
            photo=self.photo(),
            description="Pothole far from the crossing.",
            category="pothole",
            latitude="28.6141000",
            longitude="77.2090000",
        )

        response = self.client.post(
            "/api/problems/nearby/",
            data=json.dumps({"latitude": "28.6139000",
                            "longitude": "77.2090000"}),
            content_type="application/json",
            headers=self.headers,
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            [item["id"] for item in response.json()["problems"]],
            [nearby.id, lower_ranked_nearby.id],
        )

    @patch("Posts.views.find_similar_problems")
    def test_nearby_returns_only_ai_selected_context_matches(self, mocked_matches):
        similar = Problem.objects.create(
            reported_by=self.citizen,
            photo=self.photo(),
            description="Deep pothole beside the school gate.",
            category="pothole",
            latitude="28.6139010",
            longitude="77.2090000",
        )
        different = Problem.objects.create(
            reported_by=self.citizen,
            photo=self.photo(),
            description="Overflowing bin near the school gate.",
            category="garbage",
            latitude="28.6139020",
            longitude="77.2090000",
        )
        mocked_matches.return_value = [(similar, 0.12)]

        response = self.client.post(
            "/api/problems/nearby/",
            data=json.dumps({
                "latitude": "28.6139000",
                "longitude": "77.2090000",
                "description": "Large pothole beside the school gate.",
                "category": "pothole",
            }),
            content_type="application/json",
            headers=self.headers,
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["radius_metres"], 15)
        self.assertEqual([item["id"]
                         for item in response.json()["problems"]], [similar.id])
        mocked_matches.assert_called_once()
        self.assertEqual({problem.id for problem, _ in mocked_matches.call_args.args[1]}, {
                         similar.id, different.id})

    def test_citizen_can_upvote_a_problem_only_once(self):
        response = self.create_problem()
        problem_id = response.json()["problem"]["id"]
        second_citizen = Citizen.objects.create_user(
            email="voter@example.com",
            password="StrongPass!2026",
            full_name="Diya Singh",
            phone="+919876543211",
            postal_pin="110002",
        )
        voter_token = issue_token(second_citizen)
        voter_headers = {"Authorization": f"Bearer {voter_token}"}

        first_vote = self.client.post(
            f"/api/problems/{problem_id}/upvote/", headers=voter_headers)
        second_vote = self.client.post(
            f"/api/problems/{problem_id}/upvote/", headers=voter_headers)

        self.assertEqual(first_vote.status_code, 200)
        self.assertEqual(second_vote.status_code, 409)
        self.assertEqual(Problem.objects.get(pk=problem_id).upvote_count, 1)

    def test_problem_detail_includes_reporter_and_vote_state(self):
        response = self.create_problem()
        problem_id = response.json()["problem"]["id"]

        detail = self.client.get(
            f"/api/problems/{problem_id}/", headers=self.headers)

        self.assertEqual(detail.status_code, 200)
        self.assertEqual(detail.json()["problem"]
                         ["reporter"]["id"], self.citizen.id)
        self.assertFalse(detail.json()["problem"]["has_upvoted"])
