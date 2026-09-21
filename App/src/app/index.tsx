import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { Link, useRouter } from "expo-router";
import { useEffect } from "react";
import {
    ActivityIndicator,
    Pressable,
    StyleSheet,
    Text,
    View,
} from "react-native";
import { useAuth } from "../auth/AuthContext";
import { colors } from "../theme/colors";

export default function HomeScreen() {
    const router = useRouter();
    const { token, isRestoring } = useAuth();

    useEffect(() => {
        if (!isRestoring && token) {
            router.replace("/(tabs)");
        }
    }, [isRestoring, router, token]);

    if (isRestoring) {
        return (
            <View style={styles.loadingPage}>
                <ActivityIndicator size="large" color={colors.primary} />
            </View>
        );
    }

    return (
        <View style={styles.page}>
            <View style={styles.card}>
                <View style={styles.logoWrap}>
                    <View style={styles.logoBadge}>
                        <MaterialCommunityIcons
                            name="shield-check"
                            size={30}
                            color={colors.indianBlue}
                        />
                    </View>
                </View>

                <Text style={styles.kicker}>CivicConnect</Text>
                <Text style={styles.title}>Welcome to the community</Text>
                <Text style={styles.subtitle}>
                    Your local civic network for updates, insights, and action.
                </Text>

                <View style={styles.actionStack}>
                    <Link href="/login" asChild>
                        <Pressable style={styles.primaryButton}>
                            <Text style={styles.primaryButtonText}>Login</Text>
                        </Pressable>
                    </Link>

                    <Link href="/signup" asChild>
                        <Pressable style={styles.secondaryButton}>
                            <Text style={styles.secondaryButtonText}>
                                New user
                            </Text>
                        </Pressable>
                    </Link>
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    loadingPage: {
        flex: 1,
        backgroundColor: colors.background,
        alignItems: "center",
        justifyContent: "center",
    },
    page: {
        flex: 1,
        backgroundColor: colors.background,
        justifyContent: "center",
        alignItems: "center",
        paddingHorizontal: 24,
        paddingVertical: 32,
    },
    card: {
        width: "100%",
        maxWidth: 420,
        backgroundColor: colors.surface,
        borderRadius: 18,
        padding: 28,
        shadowColor: colors.primary,
        shadowOpacity: 0.12,
        shadowRadius: 18,
        shadowOffset: { width: 0, height: 12 },
        elevation: 8,
    },
    logoWrap: {
        alignItems: "center",
        marginBottom: 18,
    },
    logoBadge: {
        width: 74,
        height: 74,
        borderRadius: 18,
        backgroundColor: colors.secondarySoft,
        alignItems: "center",
        justifyContent: "center",
        borderWidth: 2,
        borderColor: colors.primarySoft,
    },
    kicker: {
        textAlign: "center",
        color: colors.indianBlue,
        fontSize: 13,
        fontWeight: "800",
        letterSpacing: 1.4,
        textTransform: "uppercase",
        marginBottom: 8,
    },
    title: {
        textAlign: "center",
        color: colors.text,
        fontSize: 32,
        fontWeight: "800",
        marginBottom: 10,
    },
    subtitle: {
        textAlign: "center",
        color: colors.textMuted,
        fontSize: 15,
        lineHeight: 22,
        marginBottom: 26,
    },
    actionStack: {
        gap: 12,
    },
    primaryButton: {
        backgroundColor: colors.indianBlue,
        borderRadius: 12,
        paddingVertical: 15,
        alignItems: "center",
    },
    primaryButtonText: {
        color: colors.white,
        fontSize: 16,
        fontWeight: "800",
    },
    secondaryButton: {
        backgroundColor: colors.secondary,
        borderRadius: 12,
        paddingVertical: 15,
        alignItems: "center",
    },
    secondaryButtonText: {
        color: colors.white,
        fontSize: 16,
        fontWeight: "800",
    },
});
