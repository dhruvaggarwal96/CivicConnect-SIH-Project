# Civic AI backend

Django APIs for citizen accounts, municipal staff, and separate Django administration accounts, backed by Turso/libSQL in hosted environments.

## Run locally

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
py -m pip install -r requirements.txt
py manage.py migrate
py manage.py runserver 0.0.0.0:8000
```

For Expo Go on a physical phone, use your computer's LAN IP in the app, for example `http://192.168.1.5:8000`. Your phone and computer must be on the same Wi-Fi network.

## Test hosting with Turso

The included `render.yaml` can deploy this backend to Render using Gunicorn. In hosted environments, Django now uses the HTTP-based `django-libsql-backend` package instead of the local SQLite file, so database rows persist outside the app host.

Set these hosted environment variables:

- `DJANGO_DEBUG=false`
- `DJANGO_SECRET_KEY` — a long random secret
- `DJANGO_ALLOWED_HOSTS` — for example `civicconnect-api.onrender.com`
- `DJANGO_CORS_ORIGINS` — the dashboard URL, for example `https://civicconnect-dashboard.onrender.com`
- `DJANGO_CSRF_TRUSTED_ORIGINS` — the same dashboard URL including `https://`
- `GROQ_AI_API` and `GOOGLE_MAPS_API_KEY` if those features are needed
- `TURSO_DATABASE_URL` — your Turso/libSQL database URL, preferably the `https://...` form; `libsql://...` is normalized automatically
- `TURSO_AUTH_TOKEN` — the auth token for that database

If `TURSO_DATABASE_URL` is not set, the backend falls back to the local `db.sqlite3` file for development.

The hosted health check is available at `/health/`. After deployment, update the mobile app's `EXPO_PUBLIC_API_URL` to the hosted HTTPS URL before building the APK.

## Authentication API

### `POST /api/auth/signup/`

```json
{
    "first_name": "Aarav",
    "middle_name": "Kumar",
    "last_name": "Sharma",
    "email": "aarav@example.com",
    "phone": "+919876543210",
    "postal_pin": "110001",
    "password": "StrongPass!2026",
    "permissions": {
        "camera": true,
        "location": false,
        "notifications": true
    }
}
```

The Expo app must request the device permissions first, then send the granted (`true`) or denied (`false`) results in `permissions`. A citizen may still register after denying a permission.

### `POST /api/auth/login/`

```json
{
    "email": "aarav@example.com",
    "password": "StrongPass!2026"
}
```

Both signup and login return a `token`. Send it with protected requests:

```http
Authorization: Bearer <token>
```

### Other endpoints

- `GET /api/auth/me/` — current citizen profile and saved permission results.
- `POST /api/auth/logout/` — invalidates the token used in the request.

Citizen accounts are separate from Django administration accounts. Citizen signup is available through the API; it never creates a Django admin user.

## Useful commands

```powershell
py manage.py test
py manage.py createsuperuser
```

## Citizen problem reports

The Expo app must call `POST /api/problems/nearby/` after it gets GPS but before creating a report. It receives every report within **5 metres**, ordered by most upvoted first. Show these in the duplicate-report popup; the citizen can upvote one or continue to create a new report.

### `POST /api/problems/nearby/`

Use JSON and an authentication token:

```json
{
    "latitude": 28.6139,
    "longitude": 77.209
}
```

### `POST /api/problems/`

Send `multipart/form-data` with these fields:

- `photo` — the live image file from the camera.
- `capture_source` — exactly `live_camera`.
- `latitude`, `longitude` — device GPS coordinates.
- `description` — at least 5 characters.
- `category` — `pothole`, `garbage`, `streetlight`, `water_leak`, `drainage`, or `other`.
- `area_postal_pin` — optional 6-digit GPS-derived postal PIN for the report location. If omitted, the citizen's profile postal PIN is used.
- `city` — required GPS-derived city name for the report location (for example, `New Delhi`).

The backend requires `capture_source=live_camera`, but only Expo can prevent gallery selection: use its camera capture API rather than the media-library picker.

### `POST /api/problems/<problem_id>/upvote/`

Upvotes the selected existing problem. A citizen can upvote a specific problem once; later requests receive `409 Conflict`.

## My Profile API

- `GET /api/profile/me/` — returns the signed-in citizen’s profile and reporting/upvote totals.
- `PATCH /api/profile/me/` — updates any of `first_name`, `middle_name`, `last_name`, `email`, `phone`, and `postal_pin` using JSON.
- `POST /api/profile/me/photo/` — updates the profile image with a `multipart/form-data` field called `photo`.
- `GET /api/profile/me/posts/?sort=recent` — returns the citizen’s reported problems.
- `GET /api/profile/me/posts/?sort=most_upvoted` — returns their reports ordered by highest upvote count first.

All profile requests need `Authorization: Bearer <token>`. The posts endpoint supports `page` and `page_size` query parameters (maximum page size: 50).

## Home Feed API

### `GET /api/home/feed/`

Returns reports in the citizen's local area. GPS coordinates are required; results are ranked by **highest upvotes first**, then nearest distance, then newest report.

```http
GET /api/home/feed/?latitude=28.6139&longitude=77.2090&radius_metres=5000&page=1&page_size=20
Authorization: Bearer <token>
```

- `radius_metres` is optional (default: 5,000; allowed: 100–50,000).
- `category` is optional and supports the same problem categories as post creation.
- The response includes the report image, reporter preview, exact distance, current upvote count, and whether the signed-in citizen already upvoted it.

## Leaderboard API

Both leaderboards need `Authorization: Bearer <token>` and accept optional `page` and `page_size` (maximum 50).

- `GET /api/leaderboard/users/` — ranks citizens by total upvotes received across all their reported problems. Every entry also includes total reports and total reports solved by the municipality.
- `GET /api/leaderboard/areas/` (or `/api/leaderboard/cities/`) — ranks cities by the number of problems marked **Solved by municipality**. Solved-problem upvotes break ties.
- `GET /api/leaderboard/problems/` — ranks all Civic AI reports in India by highest upvotes.

Municipal staff should change a report's `status` to `Solved by municipality` through the Django admin for now. The timestamp is recorded automatically; a future municipal portal can use the same field. Existing reports without a city are excluded only from the city board; new reports require a GPS-derived city value.

## Location Search API

Location search uses Google Places API (New) from the backend. Create a Google Cloud API key with **Places API (New)** enabled, then set it only on the Django server:

```powershell
$env:GOOGLE_MAPS_API_KEY = "your-server-side-google-maps-key"
py manage.py runserver 0.0.0.0:8000
```

### 1. Location autocomplete dropdown

```http
GET /api/search/locations/?query=Bengaluru&country=IN
Authorization: Bearer <token>
```

The response returns location suggestions and a `session_token`. Keep that same token while the citizen selects a result. Optionally send `latitude`, `longitude`, and `bias_radius_metres` to prioritize suggestions near the citizen.

### 2. Popular problems for a selected location

```http
GET /api/search/problems/?place_id=<google-place-id>&session_token=<session-token>&radius_metres=1000
Authorization: Bearer <token>
```

This resolves the selected place through Google, then returns Civic AI reports around that place's GPS centre, ordered by highest upvotes and then nearest distance. `category`, `page`, and `page_size` are optional filters.

Google requires location-search attribution in the Expo UI: show the required Google branding with autocomplete results. Google Places requires an API key and billing account; use Google Cloud's current pricing and budgets to control costs.

## Municipal Corporation Portal API

Municipal portal endpoints are accessible only to an active `Citizen` account with `is_staff=True`. Create or promote a municipal officer as a Citizen through Django Admin; do not use `createsuperuser` for this purpose. The portal frontend should log in through this separate route:

Django administration accounts are stored separately in `AdminUser`. Create the first Django administrator with:

```powershell
py manage.py createsuperuser
```

That account can manage all registered models in `/admin/`, but it cannot log in to the mobile or municipal API as a Citizen.

```http
POST /api/municipal/auth/login/
Content-Type: application/json

{"email":"officer@example.com","password":"StrongPass!2026"}
```

The response contains a regular bearer token, but municipal endpoints additionally check the user’s staff role.

| Endpoint                            | Method | Purpose                                                                                        |
| ----------------------------------- | ------ | ---------------------------------------------------------------------------------------------- |
| `/api/municipal/me/`                | GET    | Signed-in municipal staff member                                                               |
| `/api/municipal/dashboard/?days=30` | GET    | Summary metrics, category/city chart data, activity trend, and priority reports for Recharts   |
| `/api/municipal/staff/`             | GET    | Active municipal staff for report assignment                                                   |
| `/api/municipal/problems/`          | GET    | Paginated report table; filter by `status`, `category`, `city`, `area_postal_pin`, or `search` |
| `/api/municipal/problems/<id>/`     | GET    | Report details and municipal status-action history                                             |
| `/api/municipal/problems/<id>/`     | PATCH  | Change `status`, assign `assigned_to_id`, or save `municipal_note`                             |
| `/api/municipal/map/markers/`       | GET    | Compact Leaflet marker data; accepts the same report filters and `limit`                       |

The dashboard accepts `days` from 7 to 365. The list supports `sort=newest`, `oldest`, `most_upvoted`, or `priority`, as well as `page` and `page_size`. A status change or note saves a staff-attributed status-history entry, and setting status to `solved` automatically records `resolved_at`.

The React/Vite dashboard can call the Django API from `http://localhost:5173` or `http://127.0.0.1:5173` during development. For another development or deployed dashboard URL, configure it explicitly:

```powershell
$env:DJANGO_CORS_ORIGINS = "https://portal.example.gov.in"
```

### AI model reports and ward routing

The Node model backend posts completed road-condition analyses to
`POST /api/municipal/model-reports/ingest/`. This is a server-to-server route:
it requires the `X-Model-Ingest-Token` header and uses the shared
`MUNICIPAL_MODEL_INGEST_TOKEN` environment value. Browser and Expo clients must
never call it or receive that token.

Django owns the authoritative ward-boundary data. At ingestion time it checks
the submitted GPS point against the stored GeoJSON Polygon or MultiPolygon,
assigns the matched ward and municipality, and preserves the Node-generated
`RD-…` ticket as `route_number`. A normal municipal officer sees only model
reports belonging to municipalities they are assigned to; a superuser can see
unmatched reports as well.

Import official boundaries before operating the system. A FeatureCollection can
use `properties.ward_number` (or `wardNumber`/`ward`), with optional `code` and
`name`:

```powershell
py manage.py import_wards .\wards.geojson `
  --municipality-code DELHI-MC `
  --municipality-name "Delhi Municipal Corporation" `
  --department "Roads and Drainage" --replace
```

For a local demonstration only, the repository includes
`Municipality/demo_wards.geojson`. After importing boundaries, use Django Admin
to add the relevant municipal officers to the municipality's **staff members**.
The live dashboard then uses:

| Endpoint | Purpose |
| --- | --- |
| `GET /api/municipal/model-reports/` | Ward- and municipality-scoped list of model-created reports. Filters: `status`, `priority`, `municipality`, `ward`. |
| `GET/PATCH /api/municipal/model-reports/<RD-ticket>/` | View or update municipal status, officer, and official note. |

An out-of-bound GPS point is recorded as `unassigned` and intentionally remains
hidden from regular municipal officers until an authorized administrator adds
the correct boundary or handles it as a superuser.
