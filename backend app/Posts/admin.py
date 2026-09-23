from django.contrib import admin

from .models import ModelReport, Problem, ProblemStatusUpdate, ProblemUpvote


@admin.register(Problem)
class ProblemAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "category",
        "city",
        "area_postal_pin",
        "status",
        "assigned_to",
        "reported_by",
        "upvote_count",
        "created_at",
    )
    list_filter = ("category", "status", "area_postal_pin", "created_at")
    search_fields = ("description", "city", "reported_by__email", "reported_by__full_name")
    readonly_fields = ("upvote_count", "created_at", "updated_at", "resolved_at")


@admin.register(ProblemUpvote)
class ProblemUpvoteAdmin(admin.ModelAdmin):
    list_display = ("problem", "citizen", "created_at")
    search_fields = ("problem__description", "citizen__email")
    readonly_fields = ("problem", "citizen", "created_at")


@admin.register(ProblemStatusUpdate)
class ProblemStatusUpdateAdmin(admin.ModelAdmin):
    list_display = ("problem", "status", "updated_by", "created_at")
    list_filter = ("status", "created_at")
    search_fields = ("problem__description", "updated_by__email")
    readonly_fields = ("problem", "status", "note", "updated_by", "created_at")


@admin.register(ModelReport)
class ModelReportAdmin(admin.ModelAdmin):
    list_display = (
        "route_number", "category", "priority_score", "priority_level",
        "municipality", "ward", "status", "reported_at",
    )
    list_filter = ("priority_level", "status", "municipality", "ward", "category")
    search_fields = ("route_number", "category", "municipality__name", "ward__name")
    readonly_fields = (
        "route_number", "source_report_id", "reported_at", "created_at", "updated_at",
    )
