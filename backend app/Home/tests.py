from django.test import TestCase

from Authentication.models import Citizen
from Authentication.views import issue_token
from Posts.models import Problem, ProblemUpvote


class LocalFeedApiTests(TestCase):
    def setUp(self):
        self.viewer = Citizen.objects.create_user(
            email="viewer@example.com",
            password="StrongPass!2026",
            first_name="Diya",
            last_name="Singh",
            phone="+919876543210",
            postal_pin="110001",
        )
        token = issue_token(self.viewer)
        self.headers = {"Authorization": f"Bearer {token}"}
        self.reporter = Citizen.objects.create_user(
            email="reporter@example.com",
            password="StrongPass!2026",
            first_name="Aarav",
            last_name="Sharma",
            phone="+919876543211",
            postal_pin="110001",
        )

    def problem(self, **overrides):
        data = {
            "reported_by": self.reporter,
            "description": "A road problem needs attention.",
            "category": "pothole",
            "latitude": "28.6139000",
            "longitude": "77.2090000",
            "upvote_count": 0,
        }
        data.update(overrides)
        return Problem.objects.create(**data)

    def test_feed_shows_local_problems_highest_upvoted_first(self):
        lower_ranked = self.problem(latitude="28.6139050", upvote_count=2)
        higher_ranked = self.problem(latitude="28.6139200", upvote_count=9)
        self.problem(latitude="28.7000000", upvote_count=100)
        ProblemUpvote.objects.create(problem=higher_ranked, citizen=self.viewer)

        response = self.client.get(
            "/api/home/feed/?latitude=28.6139000&longitude=77.2090000&radius_metres=5000",
            headers=self.headers,
        )

        self.assertEqual(response.status_code, 200)
        payload = response.json()
        self.assertEqual([item["id"] for item in payload["problems"]], [higher_ranked.id, lower_ranked.id])
        self.assertTrue(payload["problems"][0]["has_upvoted"])
        self.assertEqual(payload["problems"][0]["reporter"]["full_name"], "Aarav Sharma")

    def test_feed_can_filter_by_category_and_paginate(self):
        pothole = self.problem(upvote_count=4)
        garbage = self.problem(category="garbage", latitude="28.6139100", upvote_count=8)

        response = self.client.get(
            "/api/home/feed/?latitude=28.6139000&longitude=77.2090000&category=pothole&page_size=1",
            headers=self.headers,
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["total"], 1)
        self.assertEqual([item["id"] for item in response.json()["problems"]], [pothole.id])
        self.assertNotEqual(garbage.id, pothole.id)

    def test_feed_requires_gps_location(self):
        response = self.client.get("/api/home/feed/", headers=self.headers)

        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.json()["detail"], "Latitude and longitude must be valid numbers.")
