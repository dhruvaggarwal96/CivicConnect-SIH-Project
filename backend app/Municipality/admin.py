from django.contrib import admin

from .models import Municipality, Ward


class WardInline(admin.TabularInline):
    model = Ward
    extra = 0
    fields = ("code", "ward_number", "name", "boundary_geojson")


@admin.register(Municipality)
class MunicipalityAdmin(admin.ModelAdmin):
    list_display = ("code", "name", "department_name", "ward_count")
    search_fields = ("code", "name", "department_name")
    filter_horizontal = ("staff_members",)
    inlines = (WardInline,)

    @admin.display(description="Wards")
    def ward_count(self, municipality):
        return municipality.wards.count()


@admin.register(Ward)
class WardAdmin(admin.ModelAdmin):
    list_display = ("code", "ward_number", "name", "municipality")
    list_filter = ("municipality",)
    search_fields = ("code", "ward_number", "name", "municipality__name")
