from django.conf import settings
from django.db import models
from django.utils import timezone


class Problem(models.Model):
    class Category(models.TextChoices):
        POTHOLE = "pothole", "Pothole"
        GARBAGE = "garbage", "Garbage"
        STREETLIGHT = "streetlight", "Streetlight"
        WATER_LEAK = "water_leak", "Water leak"
        DRAINAGE = "drainage", "Drainage"
        OTHER = "other", "Other"

    class Status(models.TextChoices):
        REPORTED = "reported", "Reported"
        IN_PROGRESS = "in_progress", "In progress"
        SOLVED = "solved", "Solved by municipality"

    reported_by = models.ForeignKey(
        "accounts.Citizen",
        on_delete=models.CASCADE,
        related_name="reported_problems",
    )
    photo = models.ImageField(upload_to="problems/%Y/%m/%d")
    description = models.TextField(max_length=2000)
    category = models.CharField(max_length=30, choices=Category.choices)
    latitude = models.DecimalField(max_digits=10, decimal_places=7)
    longitude = models.DecimalField(max_digits=10, decimal_places=7)
    # The location PIN is supplied from GPS reverse geocoding by Expo, or falls
    # back to the reporting citizen's saved PIN when it is not available.
    area_postal_pin = models.CharField(max_length=6, default="", db_index=True)
    # Expo derives this from the live GPS position. It powers the city board.
    city = models.CharField(max_length=100, default="", db_index=True)
    status = models.CharField(
        max_length=20, choices=Status.choices, default=Status.REPORTED)
    resolved_at = models.DateTimeField(blank=True, null=True)
    assigned_to = models.ForeignKey(
        "accounts.Citizen",
        on_delete=models.SET_NULL,
        related_name="assigned_municipal_problems",
        blank=True,
        null=True,
        limit_choices_to={"is_staff": True},
    )
    municipal_note = models.TextField(max_length=2000, blank=True)
    upvote_count = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-upvote_count", "-created_at"]
        indexes = [models.Index(fields=["latitude", "longitude"])]

    def __str__(self):
        return f"{self.get_category_display()} reported by {self.reported_by.email}"

    def save(self, *args, **kwargs):
        if self.status == self.Status.SOLVED and self.resolved_at is None:
            self.resolved_at = timezone.now()
        elif self.status != self.Status.SOLVED:
            self.resolved_at = None
        super().save(*args, **kwargs)


class ProblemUpvote(models.Model):
    """An individual citizen's upvote. One citizen may upvote a problem once."""

    problem = models.ForeignKey(
        Problem, on_delete=models.CASCADE, related_name="upvotes")
    citizen = models.ForeignKey(
        "accounts.Citizen",
        on_delete=models.CASCADE,
        related_name="problem_upvotes",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["problem", "citizen"], name="one_upvote_per_citizen_problem")
        ]

    def __str__(self):
        return f"{self.citizen.email} upvoted problem #{self.problem_id}"


class ProblemStatusUpdate(models.Model):
    """Auditable status action completed by a municipal staff member."""

    problem = models.ForeignKey(
        Problem, on_delete=models.CASCADE, related_name="status_updates")
    status = models.CharField(max_length=20, choices=Problem.Status.choices)
    note = models.TextField(max_length=2000, blank=True)
    updated_by = models.ForeignKey(
        "accounts.Citizen",
        on_delete=models.SET_NULL,
        related_name="municipal_problem_status_updates",
        blank=True,
        null=True,
        limit_choices_to={"is_staff": True},
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"Problem #{self.problem_id} marked {self.status}"
