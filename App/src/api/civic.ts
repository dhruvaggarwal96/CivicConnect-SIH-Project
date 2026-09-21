import { File } from "expo-file-system";
import { apiRequest } from "./client";

export type Citizen = {
    id: number;
    full_name: string;
    first_name: string;
    middle_name: string;
    last_name: string;
    email: string;
    phone: string;
    postal_pin: string;
    permissions?: {
        camera: boolean;
        location: boolean;
        notifications: boolean;
    };
};

export type Reporter = {
    id: number;
    full_name: string;
    profile_photo_url: string | null;
};

export type CivicProblem = {
    id: number;
    category: string;
    category_label: string;
    description: string;
    image_url: string | null;
    latitude: number;
    longitude: number;
    area_postal_pin: string;
    city: string;
    status: "reported" | "in_progress" | "solved";
    status_label: string;
    upvote_count: number;
    reported_at: string;
    distance_metres?: number;
    has_upvoted?: boolean;
    reporter?: Reporter;
    reported_by?: Reporter;
};

export type Profile = Omit<Citizen, "permissions"> & {
    profile_photo_url: string | null;
    stats: {
        reported_problem_count: number;
        total_upvotes: number;
    };
};

export type PublicProfile = {
    id: number;
    full_name: string;
    profile_photo_url: string | null;
    stats: {
        reported_problem_count: number;
        solved_problem_count: number;
        total_upvotes: number;
    };
};

type AuthResponse = {
    detail: string;
    token: string;
    citizen: Citizen;
};

export type SignupInput = {
    first_name: string;
    middle_name: string;
    last_name: string;
    email: string;
    phone: string;
    postal_pin: string;
    password: string;
    permissions: NonNullable<Citizen["permissions"]>;
};

export function signup(input: SignupInput) {
    return apiRequest<AuthResponse>("/api/auth/signup/", {
        method: "POST",
        authenticated: false,
        body: JSON.stringify(input),
    });
}

export function login(email: string, password: string) {
    return apiRequest<AuthResponse>("/api/auth/login/", {
        method: "POST",
        authenticated: false,
        body: JSON.stringify({ email, password }),
    });
}

export function logout() {
    return apiRequest<{ detail: string }>("/api/auth/logout/", {
        method: "POST",
    });
}

export function getMyProfile() {
    return apiRequest<{ profile: Profile }>("/api/profile/me/");
}

export function updateMyProfile(
    input: Partial<
        Pick<
            Profile,
            | "first_name"
            | "middle_name"
            | "last_name"
            | "email"
            | "phone"
            | "postal_pin"
        >
    >,
) {
    return apiRequest<{ detail: string; profile: Profile }>(
        "/api/profile/me/",
        {
            method: "PATCH",
            body: JSON.stringify(input),
        },
    );
}

export function getMyPosts() {
    return apiRequest<{
        posts: CivicProblem[];
        total: number;
        has_next_page: boolean;
    }>("/api/profile/me/posts/?page_size=50");
}

export function getLocalFeed(latitude: number, longitude: number) {
    const query = new URLSearchParams({
        latitude: String(latitude),
        longitude: String(longitude),
        radius_metres: "5000",
        page_size: "50",
    });
    return apiRequest<{ problems: CivicProblem[]; total: number }>(
        `/api/home/feed/?${query}`,
    );
}

export function getNearbyProblems(
    latitude: number,
    longitude: number,
    description = "",
) {
    return apiRequest<{ radius_metres: number; problems: CivicProblem[] }>(
        "/api/problems/nearby/",
        {
            method: "POST",
            body: JSON.stringify({
                latitude,
                longitude,
                description,
            }),
        },
    );
}

export type CreateProblemInput = {
    photoUri: string;
    description: string;
    category:
        | "pothole"
        | "garbage"
        | "streetlight"
        | "water_leak"
        | "drainage"
        | "other";
    latitude: number;
    longitude: number;
    city: string;
    postalPin?: string | null;
};

export async function createProblem(input: CreateProblemInput) {
    const form = new FormData();
    const fileName = input.photoUri.split("/").pop() || "civic-report.jpg";
    const photoFile = new File(input.photoUri);

    form.append("photo", photoFile, fileName);
    form.append("capture_source", "live_camera");
    form.append("description", input.description);
    form.append("category", input.category);
    form.append("latitude", String(input.latitude));
    form.append("longitude", String(input.longitude));
    form.append("city", input.city);
    if (input.postalPin) {
        form.append("area_postal_pin", input.postalPin);
    }

    return apiRequest<{ detail: string; problem: CivicProblem }>(
        "/api/problems/",
        {
            method: "POST",
            body: form,
            multipart: true,
        },
    );
}

export function upvoteProblem(problemId: number) {
    return apiRequest<{ detail: string; problem: CivicProblem }>(
        `/api/problems/${problemId}/upvote/`,
        {
            method: "POST",
        },
    );
}

export type LeaderboardEntry = {
    rank: number;
    name: string;
    detail: string;
    score: string;
    value: number;
    problemId?: number;
};

export async function getUserLeaderboard(): Promise<LeaderboardEntry[]> {
    const response = await apiRequest<{
        citizens: {
            rank: number;
            full_name: string;
            reported_problem_count: number;
            solved_problem_count: number;
            received_upvote_count: number;
        }[];
    }>("/api/leaderboard/users/?page_size=50");
    return response.citizens.map((citizen) => ({
        rank: citizen.rank,
        name: citizen.full_name,
        detail: `${citizen.solved_problem_count} solved · ${citizen.reported_problem_count} reports`,
        score: `${citizen.solved_problem_count} solved`,
        value: citizen.solved_problem_count,
    }));
}

export async function getAreaLeaderboard(): Promise<LeaderboardEntry[]> {
    const response = await apiRequest<{
        cities: {
            rank: number;
            city: string;
            problem_count: number;
            solved_problem_count: number;
            problem_upvotes: number;
        }[];
    }>("/api/leaderboard/areas/?page_size=50");
    return response.cities.map((city) => ({
        rank: city.rank,
        name: city.city,
        detail: `${city.solved_problem_count} solved`,
        score: `${city.problem_count} reports`,
        value: city.problem_count,
    }));
}

export async function getProblemLeaderboard(): Promise<LeaderboardEntry[]> {
    const response = await apiRequest<{
        problems: (CivicProblem & { rank: number })[];
    }>("/api/leaderboard/problems/?page_size=50");
    return response.problems.map((problem) => ({
        rank: problem.rank,
        name: problem.description.split(".")[0] || problem.category_label,
        detail: `${problem.category_label} · ${problem.city} · ${(problem.reported_by ?? problem.reporter)?.full_name ?? "Community member"}`,
        score: `${problem.upvote_count} upvotes`,
        value: problem.upvote_count,
        problemId: problem.id,
    }));
}

export type LocationSuggestion = {
    place_id: string;
    description: string;
    primary_text: string;
    secondary_text: string;
};

export function getLocationSuggestions(query: string, sessionToken?: string) {
    const params = new URLSearchParams({ query, country: "IN" });
    if (sessionToken) {
        params.set("session_token", sessionToken);
    }
    return apiRequest<{
        session_token: string;
        suggestions: LocationSuggestion[];
    }>(`/api/search/locations/?${params}`);
}

export function getPlaceProblems(placeId: string, sessionToken?: string) {
    const params = new URLSearchParams({
        place_id: placeId,
        radius_metres: "1000",
        page_size: "50",
    });
    if (sessionToken) {
        params.set("session_token", sessionToken);
    }
    return apiRequest<{
        place: {
            name: string;
            formatted_address: string;
            latitude: number;
            longitude: number;
        };
        problems: CivicProblem[];
        total: number;
    }>(`/api/search/problems/?${params}`);
}

export function getProblem(problemId: string | number) {
    return apiRequest<{ problem: CivicProblem }>(`/api/problems/${problemId}/`);
}

export function getCitizenProfile(citizenId: string | number) {
    return apiRequest<{ profile: PublicProfile; posts: CivicProblem[] }>(
        `/api/profile/users/${citizenId}/?page_size=50`,
    );
}
