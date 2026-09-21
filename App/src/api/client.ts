import Constants from "expo-constants";
import { Platform } from "react-native";

export class ApiError extends Error {
    readonly status: number;
    readonly errors?: Record<string, string | string[]>;

    constructor(
        message: string,
        status: number,
        errors?: Record<string, string | string[]>,
    ) {
        super(message);
        this.name = "ApiError";
        this.status = status;
        this.errors = errors;
    }
}

function withoutTrailingSlash(value: string) {
    return value.trim().replace(/\/+$/, "");
}

function developmentServerUrl() {
    const hostUri = Constants.expoConfig?.hostUri;
    const host = hostUri?.replace(/^https?:\/\//, "").split(":")[0];

    if (host) {
        return `http://${host}:8000`;
    }

    if (Platform.OS === "android") {
        return "http://10.0.2.2:8000";
    }

    return "http://127.0.0.1:8000";
}

// EXPO_PUBLIC_API_URL takes precedence for EAS/deployed builds. During local
// Expo development, hostUri makes a phone on the same Wi-Fi use the computer's
// LAN address automatically.
export const API_BASE_URL = withoutTrailingSlash(
    process.env.EXPO_PUBLIC_API_URL ??
        (Constants.expoConfig?.extra?.apiUrl as string | undefined) ??
        developmentServerUrl(),
);

let accessToken: string | null = null;

export function setAccessToken(token: string | null) {
    accessToken = token;
}

export function getAccessToken() {
    return accessToken;
}

type RequestOptions = Omit<RequestInit, "headers"> & {
    headers?: HeadersInit;
    authenticated?: boolean;
    multipart?: boolean;
};

export async function apiRequest<T>(
    path: string,
    options: RequestOptions = {},
): Promise<T> {
    const {
        authenticated = true,
        multipart = false,
        headers,
        body,
        ...requestOptions
    } = options;
    const requestHeaders = new Headers(headers);

    if (authenticated && accessToken) {
        requestHeaders.set("Authorization", `Bearer ${accessToken}`);
    }
    // Never provide Content-Type for multipart data. React Native adds the
    // required boundary itself; manually setting JSON here breaks photo uploads.
    if (body && !multipart && !requestHeaders.has("Content-Type")) {
        requestHeaders.set("Content-Type", "application/json");
    }

    let response: Response;
    try {
        response = await fetch(`${API_BASE_URL}${path}`, {
            ...requestOptions,
            body,
            headers: requestHeaders,
        });
    } catch (caught) {
        const cause =
            caught instanceof Error && caught.message
                ? ` (${caught.message})`
                : "";
        throw new ApiError(
            `Could not reach CivicConnect at ${API_BASE_URL}${path}${cause}. Check that this exact address is reachable from the device.`,
            0,
        );
    }

    const contentType = response.headers.get("content-type") ?? "";
    const payload: unknown = contentType.includes("application/json")
        ? await response.json().catch(() => undefined)
        : await response.text().catch(() => "");

    if (!response.ok) {
        const data = payload as
            | { detail?: string; errors?: Record<string, string | string[]> }
            | undefined;
        throw new ApiError(
            data?.detail ?? `Request failed with status ${response.status}.`,
            response.status,
            data?.errors,
        );
    }

    return payload as T;
}
