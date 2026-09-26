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

// During local Expo development, always prefer the current Metro host. This
// avoids a stale DHCP address in .env (for example, 192.168.1.100 after the
// computer has moved to 192.168.1.102). Deployed builds still use the explicit
// EXPO_PUBLIC_API_URL value.
const configuredApiUrl =
    process.env.EXPO_PUBLIC_API_URL ??
    (Constants.expoConfig?.extra?.apiUrl as string | undefined);
const expoHost = Constants.expoConfig?.hostUri
    ?.replace(/^https?:\/\//, "")
    .split(":")[0];
const developmentApiUrl = expoHost ? `http://${expoHost}:8000` : undefined;

export const API_BASE_URL = withoutTrailingSlash(
    __DEV__ && developmentApiUrl
        ? developmentApiUrl
        : configuredApiUrl ?? developmentServerUrl(),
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
