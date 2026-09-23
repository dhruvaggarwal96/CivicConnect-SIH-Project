import json

from django.test import TestCase, override_settings

from Authentication.models import Citizen
from Authentication.views import issue_token
from Posts.models import ModelReport, Problem, ProblemStatusUpdate

from .jurisdiction import point_is_in_ward
from .models import Municipality, Ward


class MunicipalPortalApiTests(TestCase):
    def setUp(self):
        self.staff = self.create_citizen(
            "officer@example.com",
            "Meera",
            "Officer",
            is_staff=True,
        )
        self.staff_headers = {"Authorization": f"Bearer {issue_token(self.staff)}"}
        self.citizen = self.create_citizen("citizen@example.com", "Aarav", "Sharma")
        self.citizen_headers = {"Authorization": f"Bearer {issue_token(self.citizen)}"}

    def create_citizen(self, email, first_name, last_name, **extra_fields):
        return Citizen.objects.create_user(
            email=email,
            password="StrongPass!2026",
            first_name=first_name,
            last_name=last_name,
            phone=f"+91987654{len(email):04d}",
            postal_pin="110001",
            **extra_fields,
        )

    def problem(self, **overrides):
        data = {
            "reported_by": self.citizen,
            "description": "A large pothole is causing traffic problems.",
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

    def test_municipal_login_rejects_regular_citizen(self):
        response = self.client.post(
            "/api/municipal/auth/login/",
            data=json.dumps({"email": self.citizen.email, "password": "StrongPass!2026"}),
            content_type="application/json",
        )

        self.assertEqual(response.status_code, 403)

    def test_municipal_login_returns_token_for_staff(self):
        response = self.client.post(
            "/api/municipal/auth/login/",
            data=json.dumps({"email": self.staff.email, "password": "StrongPass!2026"}),
            content_type="application/json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertIn("token", response.json())
        self.assertEqual(response.json()["municipal_user"]["id"], self.staff.id)

    def test_regular_citizen_cannot_access_municipal_dashboard(self):
        response = self.client.get("/api/municipal/dashboard/", headers=self.citizen_headers)

        self.assertEqual(response.status_code, 403)

    def test_dashboard_returns_chart_ready_summary_data(self):
        self.problem(upvote_count=6)
        self.problem(
            category="garbage",
            city="Mumbai",
            status=Problem.Status.SOLVED,
            upvote_count=3,
        )

        response = self.client.get("/api/municipal/dashboard/?days=7", headers=self.staff_headers)

        self.assertEqual(response.status_code, 200)
        payload = response.json()
        self.assertEqual(payload["summary"]["total_problem_count"], 2)
        self.assertEqual(payload["summary"]["solved_problem_count"], 1)
        self.assertEqual(payload["summary"]["total_upvotes"], 9)
        self.assertEqual(len(payload["activity_trend"]), 7)
        self.assertEqual(payload["category_breakdown"][0]["category"], "garbage")

    def test_staff_can_assign_solve_and_create_status_history(self):
        problem = self.problem()

        response = self.client.patch(
            f"/api/municipal/problems/{problem.id}/",
            data=json.dumps(
                {
                    "status": "solved",
                    "assigned_to_id": self.staff.id,
                    "municipal_note": "Road repair was completed today.",
                }
            ),
            content_type="application/json",
            headers=self.staff_headers,
        )

        self.assertEqual(response.status_code, 200)
        problem.refresh_from_db()
        self.assertEqual(problem.status, Problem.Status.SOLVED)
        self.assertEqual(problem.assigned_to, self.staff)
        self.assertIsNotNone(problem.resolved_at)
        history = ProblemStatusUpdate.objects.get(problem=problem)
        self.assertEqual(history.updated_by, self.staff)
        self.assertEqual(history.note, "Road repair was completed today.")

    def test_map_markers_accept_status_filter(self):
        reported = self.problem()
        self.problem(status=Problem.Status.SOLVED, latitude="28.6140000")

        response = self.client.get("/api/municipal/map/markers/?status=reported", headers=self.staff_headers)

        self.assertEqual(response.status_code, 200)
        self.assertEqual([item["id"] for item in response.json()["markers"]], [reported.id])


class WardJurisdictionTests(TestCase):
    def test_boundary_edges_and_inner_points_belong_to_the_ward(self):
        boundary = {
            "type": "Polygon",
            "coordinates": [[[77.10, 28.60], [77.20, 28.60], [77.20, 28.70], [77.10, 28.70], [77.10, 28.60]]],
        }
        self.assertTrue(point_is_in_ward(28.65, 77.15, boundary))
        self.assertTrue(point_is_in_ward(28.60, 77.15, boundary))
        self.assertFalse(point_is_in_ward(28.75, 77.15, boundary))


@override_settings(MUNICIPAL_MODEL_INGEST_TOKEN="test-model-ingest-token")
class ModelReportIntegrationTests(TestCase):
    def setUp(self):
        self.municipality = Municipality.objects.create(
            code="MC-CENTRAL", name="Central Municipal Corporation", department_name="Roads")
        self.ward = Ward.objects.create(
            code="MC-CENTRAL-12",
            municipality=self.municipality,
            ward_number="12",
            name="Central Ward",
            boundary_geojson={
                "type": "Polygon",
                "coordinates": [[[77.10, 28.60], [77.20, 28.60], [77.20, 28.70], [77.10, 28.70], [77.10, 28.60]]],
            },
        )
        self.assigned_officer = self.create_officer(
            "central-officer@example.com", "9876543210")
        self.municipality.staff_members.add(self.assigned_officer)
        self.other_officer = self.create_officer(
            "other-officer@example.com", "9876543211")

    @staticmethod
    def create_officer(email, phone):
        return Citizen.objects.create_user(
            email=email,
            password="StrongPass!2026",
            first_name="Municipal",
            last_name="Officer",
            phone=phone,
            postal_pin="110001",
            is_staff=True,
        )

    @staticmethod
    def payload(**overrides):
        report = {
            "routeNumber": "RD-0001",
            "sourceReportId": 1,
            "category": "Pothole",
            "latitude": 28.65,
            "longitude": 77.15,
            "confidence": 0.91,
            "predictionCount": 2,
            "potholeCount": 2,
            "priorityScore": 80,
            "trafficLevel": "High",
            "nearSensitiveSite": True,
            "repeatedReports": 1,
            "detections": [],
            "reportedAt": "2026-09-23T09:00:00Z",
        }
        report.update(overrides)
        return report

    def ingest(self, **overrides):
        return self.client.post(
            "/api/municipal/model-reports/ingest/",
            data=json.dumps(self.payload(**overrides)),
            content_type="application/json",
            headers={"X-Model-Ingest-Token": "test-model-ingest-token"},
        )

    def test_ingest_assigns_ward_and_preserves_unique_route_number(self):
        response = self.ingest()

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json()["routing_status"], "assigned")
        report = ModelReport.objects.get(route_number="RD-0001")
        self.assertEqual(report.ward, self.ward)
        self.assertEqual(report.municipality, self.municipality)
        self.assertEqual(report.priority_level, ModelReport.PriorityLevel.CRITICAL)

    def test_dashboard_list_is_limited_to_the_officer_municipality(self):
        self.ingest()
        token = issue_token(self.assigned_officer)
        response = self.client.get(
            "/api/municipal/model-reports/",
            headers={"Authorization": f"Bearer {token}"},
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["total"], 1)
        self.assertEqual(response.json()["model_reports"][0]["route_number"], "RD-0001")

        other_token = issue_token(self.other_officer)
        other_response = self.client.get(
            "/api/municipal/model-reports/",
            headers={"Authorization": f"Bearer {other_token}"},
        )
        self.assertEqual(other_response.status_code, 200)
        self.assertEqual(other_response.json()["total"], 0)

    def test_ingest_without_a_matching_ward_is_not_exposed_to_regular_staff(self):
        response = self.ingest(
            routeNumber="RD-0002", sourceReportId=2, latitude=28.75)

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json()["routing_status"], "unassigned")
        token = issue_token(self.assigned_officer)
        dashboard_response = self.client.get(
            "/api/municipal/model-reports/",
            headers={"Authorization": f"Bearer {token}"},
        )
        self.assertEqual(dashboard_response.json()["total"], 0)
