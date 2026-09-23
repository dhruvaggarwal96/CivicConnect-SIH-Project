const API_BASE_URL = (
    import.meta.env.VITE_API_URL || "http://localhost:8000"
).replace(/\/$/, "");

let accessToken = localStorage.getItem("municipal_access_token");

export function setMunicipalToken(token) {
    accessToken = token;
    if (token) localStorage.setItem("municipal_access_token", token);
    else localStorage.removeItem("municipal_access_token");
}

async function request(path, options = {}) {
    const headers = {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...options.headers,
    };
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
    const response = await fetch(`${API_BASE_URL}${path}`, {
        ...options,
        headers,
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok)
        throw new Error(
            payload.detail ||
                "The municipal service could not complete this request.",
        );
    return payload;
}

export function municipalLogin(email, password) {
    return request("/api/municipal/auth/login/", {
        method: "POST",
        body: JSON.stringify({ email, password }),
    });
}

export function getMunicipalDashboard() {
    return request("/api/municipal/dashboard/?days=30");
}
export function getMunicipalMe() {
    return request("/api/municipal/me/");
}
export function getMunicipalProblems() {
    return request("/api/municipal/problems/?page_size=100&sort=newest");
}
export function getMunicipalModelReports() {
    return request("/api/municipal/model-reports/");
}
export function getMunicipalStaff() {
    return request("/api/municipal/staff/");
}

export function updateMunicipalProblem(id, changes) {
    return request(`/api/municipal/problems/${id}/`, {
        method: "PATCH",
        body: JSON.stringify(changes),
    });
}

export function updateMunicipalModelReport(routeNumber, changes) {
    return request(
        `/api/municipal/model-reports/${encodeURIComponent(routeNumber)}/`,
        {
            method: "PATCH",
            body: JSON.stringify(changes),
        },
    );
}

export function normalizeProblem(problem) {
    const status =
        { reported: "New", in_progress: "In Progress", solved: "Resolved" }[
            problem.status
        ] || problem.status_label;
    const priority =
        problem.upvote_count >= 10
            ? "High"
            : problem.upvote_count >= 4
              ? "Medium"
              : "Low";
    return {
        ...problem,
        id: `CC${String(problem.id).padStart(4, "0")}`,
        backendId: problem.id,
        category: problem.category_label,
        location:
            problem.city || problem.area_postal_pin || "Location unavailable",
        date: new Date(problem.reported_at).toLocaleString([], {
            dateStyle: "medium",
            timeStyle: "short",
        }),
        priority,
        score: Math.min(100, problem.upvote_count * 10),
        status,
        department: problem.category_label,
        officer: problem.assigned_to?.full_name || "Unassigned",
        deadline: "Not set",
        image: problem.image_url || "No report photo",
    };
}

export function normalizeModelReport(report) {
    const status =
        { reported: "New", in_progress: "In Progress", solved: "Resolved" }[
            report.status
        ] || report.status_label;
    const wardLabel = report.ward
        ? `Ward ${report.ward.ward_number} · ${report.ward.name}`
        : "Jurisdiction pending";
    return {
        ...report,
        id: report.route_number,
        backendId: report.route_number,
        isModelReport: true,
        category: report.category,
        location: wardLabel,
        date: new Date(report.reported_at).toLocaleString([], {
            dateStyle: "medium",
            timeStyle: "short",
        }),
        priority: report.priority_level,
        score: report.priority_score,
        status,
        department:
            report.municipality?.department_name ||
            report.municipality?.name ||
            "Unassigned municipality",
        officer: report.assigned_to?.full_name || "Unassigned",
        deadline: "Not set",
        image_url: report.photo_url || null,
        routeNumber: report.route_number,
        wardName: report.ward?.name || null,
        municipalityName: report.municipality?.name || null,
    };
}

export function backendStatus(status) {
    return (
        { New: "reported", "In Progress": "in_progress", Resolved: "solved" }[
            status
        ] || status
    );
}
