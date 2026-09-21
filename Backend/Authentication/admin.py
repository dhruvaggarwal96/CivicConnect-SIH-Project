from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from .models import AccessToken, Citizen


@admin.register(Citizen)
class CitizenAdmin(UserAdmin):
    model = Citizen
    list_display = ("email", "first_name", "last_name", "phone", "postal_pin", "is_active")
    list_filter = ("is_active", "is_staff", "camera_permission", "location_permission")
    search_fields = ("email", "first_name", "middle_name", "last_name", "phone")
    ordering = ("email",)
    fieldsets = (
        (None, {"fields": ("email", "password")} ),
        (
            "Citizen information",
            {"fields": ("first_name", "middle_name", "last_name", "profile_photo", "phone", "postal_pin")},
        ),
        (
            "Permissions requested by the app",
            {
                "fields": (
                    "camera_permission",
                    "location_permission",
                    "notifications_permission",
                )
            },
        ),
        ("Access", {"fields": ("is_active", "is_staff", "is_superuser", "groups", "user_permissions")} ),
        ("Important dates", {"fields": ("last_login", "date_joined")} ),
    )
    add_fieldsets = (
        (
            None,
            {
                "classes": ("wide",),
                "fields": (
                    "email",
                    "first_name",
                    "middle_name",
                    "last_name",
                    "profile_photo",
                    "phone",
                    "postal_pin",
                    "password1",
                    "password2",
                    "is_active",
                    "is_staff",
                ),
            },
        ),
    )


@admin.register(AccessToken)
class AccessTokenAdmin(admin.ModelAdmin):
    list_display = ("citizen", "created_at")
    search_fields = ("citizen__email",)
    readonly_fields = ("citizen", "key_hash", "created_at")
