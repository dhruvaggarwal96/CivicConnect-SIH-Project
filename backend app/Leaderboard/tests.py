from django.test import TestCase

from Authentication.models import Citizen
from Authentication.views import issue_token
from Posts.models import Problem, ProblemUpvote


class LeaderboardApiTests(TestCase):
    def setUp(self):
        self.viewer = self.citizen("viewer@example.com", "Viewer", "Citizen")
        self.headers = {"Authorization": f"Bearer {issue_token(self.viewer)}"}
        self.top_citizen = self.citizen("top@example.com", "Aarav", "Sharma")
        self.second_citizen = self.citizen(
            "second@example.com", "Diya", "Singh")

    def citizen(self, email, first_name, last_name):
        return Citizen.objects.create_user(
            email=email,
            password="StrongPass!2026",
            first_name=first_name,
            last_name=last_name,
            phone=f"+91987654{len(email):04d}",
            postal_pin="110001",
        )

    def problem(self, citizen, **overrides):
        data = {
            "reported_by": citizen,
            "description": "A civic issue needs municipal attention.",
            "category": "pothole",
            "latitude": "28.6139000",
            "longitude": "77.2090000",
            "area_postal_pin": "110001",
            "city": "New Delhi",
            "status": Problem.Status.REPORTED,
            "upvote_count": 0,
        }
        data.update(overrides)
        return Problem.objects.create(**data)

    def test_user_leaderboard_ranks_citizens_by_solved_problem_count(self):
        self.problem(self.top_citizen, upvote_count=8,
                     status=Problem.Status.SOLVED)
        self.problem(self.top_citizen, upvote_count=3)
        self.problem(self.second_citizen, upvote_count=10)

        response = self.client.get(
            "/api/leaderboard/users/", headers=self.headers)

        self.assertEqual(response.status_code, 200)
        rankings = response.json()["citizens"]
        self.assertEqual([entry["id"] for entry in rankings], [
                         self.top_citizen.id, self.second_citizen.id])
        self.assertEqual(rankings[0]["received_upvote_count"], 11)
        self.assertEqual(rankings[0]["reported_problem_count"], 2)
        self.assertEqual(rankings[0]["solved_problem_count"], 1)

    def test_area_leaderboard_ranks_all_cities_by_problem_count(self):
        self.problem(self.top_citizen, city="New Delhi",
                     status=Problem.Status.SOLVED, upvote_count=2)
        self.problem(self.top_citizen, city="new delhi",
                     status=Problem.Status.SOLVED, upvote_count=3)
        self.problem(self.second_citizen, city="Mumbai",
                     status=Problem.Status.SOLVED, upvote_count=100)
        self.problem(self.second_citizen, city="Mumbai",
                     status=Problem.Status.REPORTED, upvote_count=100)
        self.problem(self.second_citizen, city="Bengaluru",
                     status=Problem.Status.REPORTED, upvote_count=1)

        response = self.client.get(
            "/api/leaderboard/areas/", headers=self.headers)

        self.assertEqual(response.status_code, 200)
        cities = response.json()["cities"]
        self.assertEqual([city["city"] for city in cities], [
                         "Mumbai", "New Delhi", "Bengaluru"])
        self.assertEqual(cities[0]["problem_count"], 2)
        self.assertEqual(cities[1]["problem_count"], 2)
        self.assertEqual(cities[2]["problem_count"], 1)

    def test_problem_leaderboard_ranks_all_india_reports_by_upvotes(self):
        lower_ranked = self.problem(self.top_citizen, upvote_count=8)
        higher_ranked = self.problem(
            self.second_citizen, city="Mumbai", upvote_count=12)
        ProblemUpvote.objects.create(
            problem=higher_ranked, citizen=self.viewer)

        response = self.client.get(
            "/api/leaderboard/problems/", headers=self.headers)

        self.assertEqual(response.status_code, 200)
        problems = response.json()["problems"]
        self.assertEqual([problem["id"] for problem in problems], [
                         higher_ranked.id, lower_ranked.id])
        self.assertTrue(problems[0]["has_upvoted"])
        self.assertEqual(response.json()["scope"], "India")

    def test_leaderboards_require_authentication(self):
        response = self.client.get("/api/leaderboard/users/")

        self.assertEqual(response.status_code, 401)
