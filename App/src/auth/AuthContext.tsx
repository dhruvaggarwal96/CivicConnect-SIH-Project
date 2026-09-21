import * as SecureStore from "expo-secure-store";
import {
    createContext,
    PropsWithChildren,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
} from "react";
import { Platform } from "react-native";
import { Citizen, logout } from "../api/civic";
import { setAccessToken } from "../api/client";

const TOKEN_STORAGE_KEY = "civicai.access-token";
const CITIZEN_STORAGE_KEY = "civicai.citizen";

const storage = {
    getItem(key: string) {
        return Platform.OS === "web"
            ? Promise.resolve(globalThis.localStorage?.getItem(key) ?? null)
            : SecureStore.getItemAsync(key);
    },
    setItem(key: string, value: string) {
        if (Platform.OS === "web") {
            globalThis.localStorage?.setItem(key, value);
            return Promise.resolve();
        }
        return SecureStore.setItemAsync(key, value);
    },
    deleteItem(key: string) {
        if (Platform.OS === "web") {
            globalThis.localStorage?.removeItem(key);
            return Promise.resolve();
        }
        return SecureStore.deleteItemAsync(key);
    },
};

type AuthContextValue = {
    citizen: Citizen | null;
    token: string | null;
    isRestoring: boolean;
    startSession: (token: string, citizen: Citizen) => Promise<void>;
    endSession: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
    const [token, setToken] = useState<string | null>(null);
    const [citizen, setCitizen] = useState<Citizen | null>(null);
    const [isRestoring, setIsRestoring] = useState(true);

    useEffect(() => {
        const restoreSession = async () => {
            try {
                const [storedToken, storedCitizen] = await Promise.all([
                    storage.getItem(TOKEN_STORAGE_KEY),
                    storage.getItem(CITIZEN_STORAGE_KEY),
                ]);
                setAccessToken(storedToken);
                setToken(storedToken);
                setCitizen(
                    storedCitizen
                        ? (JSON.parse(storedCitizen) as Citizen)
                        : null,
                );
            } finally {
                setIsRestoring(false);
            }
        };

        void restoreSession();
    }, []);

    const startSession = useCallback(
        async (nextToken: string, nextCitizen: Citizen) => {
            setAccessToken(nextToken);
            setToken(nextToken);
            setCitizen(nextCitizen);
            await Promise.all([
                storage.setItem(TOKEN_STORAGE_KEY, nextToken),
                storage.setItem(
                    CITIZEN_STORAGE_KEY,
                    JSON.stringify(nextCitizen),
                ),
            ]);
        },
        [],
    );

    const endSession = useCallback(async () => {
        try {
            if (token) {
                await logout();
            }
        } catch {
            // Clearing local credentials is still the right outcome if the server is offline.
        } finally {
            setAccessToken(null);
            setToken(null);
            setCitizen(null);
            await Promise.all([
                storage.deleteItem(TOKEN_STORAGE_KEY),
                storage.deleteItem(CITIZEN_STORAGE_KEY),
            ]);
        }
    }, [token]);

    const value = useMemo(
        () => ({ citizen, token, isRestoring, startSession, endSession }),
        [citizen, token, isRestoring, startSession, endSession],
    );

    return (
        <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error("useAuth must be used inside AuthProvider.");
    }
    return context;
}
