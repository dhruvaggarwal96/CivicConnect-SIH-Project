from unittest.mock import patch

from django.test import TestCase, override_settings

from Authentication.models import Citizen
from Authentication.views import issue_token
from Posts.models import Problem, ProblemUpvote


class SearchApiTests(TestCase):
    def setUp(self):
        self.viewer = self.citizen("viewer@example.com", "Diya", "Singh")
        self.headers = {"Authorization": f"Bearer {issue_token(self.viewer)}"}
        self.reporter = self.citizen("reporter@example.com", "Aarav", "Sharma")

    def citizen(self, email, first_name, last_name):
        return Citizen.objects.create_user(
            email=email,
            password="StrongPass!2026",
            first_name=first_name,
            last_name=last_name,
            phone=f"+91987654{len(email):04d}",
            postal_pin="110001",
        )

    def problem(self, **overrides):
        data = {
            "reported_by": self.reporter,
            "description": "Civic issue reported in this location.",
            "category": "pothole",
            "latitude": "12.9716000",
            "longitude": "77.5946000",
            "area_postal_pin": "560001",
            "upvote_count": 0,
        }
        data.update(overrides)
        return Problem.objects.create(**data)

    @patch("Search.views.fetch_location_suggestions")
    def test_location_search_returns_google_suggestions(self, mocked_suggestions):
        mocked_suggestions.return_value = [
            {
                "place_id": "ChIJbU60yXAWrjsR4E9-UejD3_g",
                "description": "Bengaluru, Karnataka, India",
                "primary_text": "Bengaluru",
                "secondary_text": "Karnataka, India",
                "types": ["locality"],
            }
        ]

        response = self.client.get(
            "/api/search/locations/?query=Bengaluru&session_token=123e4567-e89b-12d3-a456-426614174000",
            headers=self.headers,
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["suggestions"][0]["primary_text"], "Bengaluru")
        self.assertEqual(response.json()["session_token"], "123e4567-e89b-12d3-a456-426614174000")

    @patch("Search.views.fetch_place_details")
    def test_selected_place_returns_local_problems_most_upvoted_first(self, mocked_place_details):
        mocked_place_details.return_value = {
            "place_id": "ChIJbU60yXAWrjsR4E9-UejD3_g",
            "name": "Bengaluru",
            "formatted_address": "Bengaluru, Karnataka, India",
            "latitude": "12.9716000",
            "longitude": "77.5946000",
        }
        lower_ranked = self.problem(latitude="12.9716100", upvote_count=2)
        higher_ranked = self.problem(latitude="12.9716200", upvote_count=8)
        self.problem(latitude="13.1000000", upvote_count=99)
        ProblemUpvote.objects.create(problem=higher_ranked, citizen=self.viewer)

        response = self.client.get(
            "/api/search/problems/?place_id=ChIJbU60yXAWrjsR4E9-UejD3_g&radius_metres=5000",
            headers=self.headers,
        )

        self.assertEqual(response.status_code, 200)
        problems = response.json()["problems"]
        self.assertEqual([problem["id"] for problem in problems], [higher_ranked.id, lower_ranked.id])
        self.assertTrue(problems[0]["has_upvoted"])
        self.assertEqual(response.json()["place"]["name"], "Bengaluru")

    @override_settings(GOOGLE_MAPS_API_KEY="")
    def test_location_search_reports_missing_google_maps_configuration(self):
        response = self.client.get("/api/search/locations/?query=Delhi", headers=self.headers)

        self.assertEqual(response.status_code, 503)
