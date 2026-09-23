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


class ModelReport(models.Model):
    """An AI road-condition report synchronized from the model API.

    `route_number` is the public, immutable tracking number shown in the
    municipal dashboard. It is deliberately separate from a bus route ID.
    """

    class Status(models.TextChoices):
        REPORTED = "reported", "Reported"
        IN_PROGRESS = "in_progress", "In progress"
        SOLVED = "solved", "Solved by municipality"

    class PriorityLevel(models.TextChoices):
        LOW = "Low", "Low"
        MEDIUM = "Medium", "Medium"
        HIGH = "High", "High"
        CRITICAL = "Critical", "Critical"

    route_number = models.CharField(max_length=60, unique=True, db_index=True)
    source_report_id = models.PositiveIntegerField(unique=True, null=True, blank=True)
    transport_route_id = models.CharField(max_length=80, blank=True)
    category = models.CharField(max_length=60)
    description = models.TextField(blank=True, max_length=2000)
    photo_url = models.URLField(blank=True, max_length=500)
    latitude = models.DecimalField(max_digits=10, decimal_places=7)
    longitude = models.DecimalField(max_digits=10, decimal_places=7)
    confidence = models.DecimalField(max_digits=5, decimal_places=4, default=0)
    prediction_count = models.PositiveIntegerField(default=1)
    pothole_count = models.PositiveIntegerField(default=0)
    max_pothole_diameter_cm = models.DecimalField(
        max_digits=7, decimal_places=2, null=True, blank=True)
    priority_score = models.PositiveSmallIntegerField(default=0)
    priority_level = models.CharField(
        max_length=10, choices=PriorityLevel.choices, default=PriorityLevel.LOW)
    traffic_level = models.CharField(max_length=20, default="Medium")
    near_sensitive_site = models.BooleanField(default=False)
    repeated_reports = models.PositiveIntegerField(default=0)
    model_mode = models.CharField(max_length=80, blank=True)
    model_note = models.TextField(blank=True, max_length=1000)
    detections = models.JSONField(default=list, blank=True)
    municipality = models.ForeignKey(
        "municipality.Municipality",
        on_delete=models.SET_NULL,
        related_name="model_reports",
        null=True,
        blank=True,
    )
    ward = models.ForeignKey(
        "municipality.Ward",
        on_delete=models.SET_NULL,
        related_name="model_reports",
        null=True,
        blank=True,
    )
    status = models.CharField(
        max_length=20, choices=Status.choices, default=Status.REPORTED)
    assigned_to = models.ForeignKey(
        "accounts.Citizen",
        on_delete=models.SET_NULL,
        related_name="assigned_model_reports",
        blank=True,
        null=True,
        limit_choices_to={"is_staff": True},
    )
    municipal_note = models.TextField(max_length=2000, blank=True)
    reported_at = models.DateTimeField()
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    resolved_at = models.DateTimeField(blank=True, null=True)

    class Meta:
        ordering = ["-priority_score", "-reported_at"]
        indexes = [
            models.Index(fields=["municipality", "status", "-priority_score"]),
            models.Index(fields=["latitude", "longitude"]),
        ]

    def __str__(self):
        return f"{self.route_number}: {self.category}"

    def save(self, *args, **kwargs):
        if self.status == self.Status.SOLVED and self.resolved_at is None:
            self.resolved_at = timezone.now()
        elif self.status != self.Status.SOLVED:
            self.resolved_at = None
        super().save(*args, **kwargs)
