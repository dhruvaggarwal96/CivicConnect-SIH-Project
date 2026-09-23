from django.db import models


class Municipality(models.Model):
    """A municipal authority that owns one or more geographic wards."""

    code = models.CharField(max_length=40, unique=True)
    name = models.CharField(max_length=160)
    department_name = models.CharField(max_length=160, blank=True)
    staff_members = models.ManyToManyField(
        "accounts.Citizen",
        related_name="municipalities",
        blank=True,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name", "id"]

    def __str__(self):
        return self.name


class Ward(models.Model):
    """An official ward boundary stored as Polygon or MultiPolygon GeoJSON."""

    municipality = models.ForeignKey(
        Municipality,
        on_delete=models.CASCADE,
        related_name="wards",
    )
    code = models.CharField(max_length=40, unique=True)
    ward_number = models.CharField(max_length=30)
    name = models.CharField(max_length=160)
    boundary_geojson = models.JSONField(
        help_text="A GeoJSON Polygon, MultiPolygon, or Feature containing one.")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["municipality__name", "ward_number", "id"]
        constraints = [
            models.UniqueConstraint(
                fields=["municipality", "ward_number"],
                name="unique_ward_number_per_municipality",
            )
        ]

    def __str__(self):
        return f"{self.municipality.name} — Ward {self.ward_number}"
