"""Import official ward polygons into the municipal routing database.

Accepted inputs are a GeoJSON FeatureCollection, one Feature, Polygon, or
MultiPolygon. Feature properties should include `ward_number` (or
`wardNumber`) and may include `code` and `name`.
"""

import json
from pathlib import Path

from django.core.management.base import BaseCommand, CommandError

from Municipality.models import Municipality, Ward


def clean_text(value):
    return " ".join(str(value or "").split())


def features_from_geojson(document):
    if not isinstance(document, dict):
        raise CommandError("The GeoJSON root must be an object.")
    if document.get("type") == "FeatureCollection":
        features = document.get("features")
        if not isinstance(features, list) or not features:
            raise CommandError("The FeatureCollection must contain at least one feature.")
        return features
    if document.get("type") == "Feature":
        return [document]
    if document.get("type") in {"Polygon", "MultiPolygon"}:
        return [{"type": "Feature", "properties": {}, "geometry": document}]
    raise CommandError("Use a GeoJSON FeatureCollection, Feature, Polygon, or MultiPolygon.")


class Command(BaseCommand):
    help = "Import official ward GeoJSON and attach it to a municipality."

    def add_arguments(self, parser):
        parser.add_argument("geojson_file", type=Path)
        parser.add_argument("--municipality-code", required=True)
        parser.add_argument("--municipality-name", required=True)
        parser.add_argument("--department", default="Municipal Operations")
        parser.add_argument(
            "--replace",
            action="store_true",
            help="Replace boundaries for wards present in the file; otherwise keep existing ones.",
        )

    def handle(self, *args, **options):
        geojson_file = options["geojson_file"]
        if not geojson_file.is_file():
            raise CommandError(f"GeoJSON file does not exist: {geojson_file}")
        try:
            document = json.loads(geojson_file.read_text(encoding="utf-8-sig"))
        except (OSError, json.JSONDecodeError) as error:
            raise CommandError(f"Could not read GeoJSON: {error}") from error

        municipality, _ = Municipality.objects.update_or_create(
            code=clean_text(options["municipality_code"]),
            defaults={
                "name": clean_text(options["municipality_name"]),
                "department_name": clean_text(options["department"]),
            },
        )
        created = 0
        updated = 0
        skipped = 0
        for index, feature in enumerate(features_from_geojson(document), start=1):
            if not isinstance(feature, dict):
                raise CommandError(f"Feature {index} is not an object.")
            properties = feature.get("properties") if isinstance(feature.get("properties"), dict) else {}
            geometry = feature.get("geometry")
            if not isinstance(geometry, dict) or geometry.get("type") not in {"Polygon", "MultiPolygon"}:
                raise CommandError(f"Feature {index} must contain a Polygon or MultiPolygon geometry.")
            ward_number = clean_text(properties.get("ward_number") or properties.get("wardNumber") or properties.get("ward"))
            if not ward_number:
                raise CommandError(
                    f"Feature {index} needs properties.ward_number (or wardNumber/ward).")
            code = clean_text(properties.get("code")) or f"{municipality.code}-WARD-{ward_number}"
            name = clean_text(properties.get("name") or properties.get("ward_name")) or f"Ward {ward_number}"
            existing = Ward.objects.filter(municipality=municipality, ward_number=ward_number).first()
            if existing and not options["replace"]:
                skipped += 1
                continue
            if existing:
                existing.code = code
                existing.name = name
                existing.boundary_geojson = geometry
                existing.save(update_fields=["code", "name", "boundary_geojson", "updated_at"])
                updated += 1
            else:
                Ward.objects.create(
                    municipality=municipality,
                    code=code,
                    ward_number=ward_number,
                    name=name,
                    boundary_geojson=geometry,
                )
                created += 1

        self.stdout.write(self.style.SUCCESS(
            f"{municipality.name}: {created} ward(s) created, {updated} updated, {skipped} unchanged."))
