import io

from PIL import Image
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings

from Authentication.models import Citizen
from Authentication.views import issue_token
from Posts.models import Problem


@override_settings(MEDIA_ROOT="test-profile-media")
class ProfileApiTests(TestCase):
    def setUp(self):
        self.citizen = Citizen.objects.create_user(
            email="citizen@example.com",
            password="StrongPass!2026",
            first_name="Aarav",
            middle_name="Kumar",
            last_name="Sharma",
            phone="+919876543210",
            postal_pin="110001",
        )
        token = issue_token(self.citizen)
        self.headers = {"Authorization": f"Bearer {token}"}

    def photo(self):
        buffer = io.BytesIO()
        Image.new("RGB", (10, 10), "black").save(buffer, format="JPEG")
        return SimpleUploadedFile("profile.jpg", buffer.getvalue(), content_type="image/jpeg")

    def test_profile_can_be_read_and_names_updated(self):
        response = self.client.get("/api/profile/me/", headers=self.headers)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["profile"]["full_name"], "Aarav Kumar Sharma")

        update = self.client.patch(
            "/api/profile/me/",
            data={"first_name": "Arav", "middle_name": "", "last_name": "Verma"},
            content_type="application/json",
            headers=self.headers,
        )
        self.assertEqual(update.status_code, 200)
        self.assertEqual(update.json()["profile"]["full_name"], "Arav Verma")

    def test_profile_photo_can_be_updated(self):
        response = self.client.post("/api/profile/me/photo/", data={"photo": self.photo()}, headers=self.headers)

        self.assertEqual(response.status_code, 200)
        self.assertIn("/media/profile_photos/", response.json()["profile"]["profile_photo_url"])

    def test_my_posts_can_be_sorted_by_most_upvoted(self):
        lower_ranked = Problem.objects.create(
            reported_by=self.citizen,
            description="Streetlight is not working.",
            category="streetlight",
            latitude="28.6139000",
            longitude="77.2090000",
            upvote_count=1,
        )
        higher_ranked = Problem.objects.create(
            reported_by=self.citizen,
            description="Large pothole needs immediate repair.",
            category="pothole",
            latitude="28.6139000",
            longitude="77.2090000",
            upvote_count=9,
        )

        response = self.client.get("/api/profile/me/posts/?sort=most_upvoted", headers=self.headers)

        self.assertEqual(response.status_code, 200)
        self.assertEqual([post["id"] for post in response.json()["posts"]], [higher_ranked.id, lower_ranked.id])

    def test_public_profile_excludes_private_contact_details(self):
        Problem.objects.create(
            reported_by=self.citizen,
            description="Streetlight is not working.",
            category="streetlight",
            latitude="28.6139000",
            longitude="77.2090000",
            upvote_count=4,
        )

        response = self.client.get(f"/api/profile/users/{self.citizen.id}/", headers=self.headers)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["profile"]["full_name"], "Aarav Kumar Sharma")
        self.assertNotIn("email", response.json()["profile"])
        self.assertEqual(response.json()["posts"][0]["upvote_count"], 4)
