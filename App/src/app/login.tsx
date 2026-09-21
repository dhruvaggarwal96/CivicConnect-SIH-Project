import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { Link, useRouter } from "expo-router";
import { useState } from "react";
import {
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";
import { login } from "../api/civic";
import { ApiError } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { colors } from "../theme/colors";

export default function LoginScreen() {
    const router = useRouter();
    const { startSession } = useAuth();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleLogin = async () => {
        if (!email.trim() || !password) {
            setError("Enter your email address and password.");
            return;
        }

        setError(null);
        setIsSubmitting(true);
        try {
            const response = await login(email.trim(), password);
            await startSession(response.token, response.citizen);
            router.replace("/(tabs)");
        } catch (caught) {
            setError(
                caught instanceof ApiError
                    ? caught.message
                    : "Unable to sign in right now.",
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <KeyboardAvoidingView
            style={styles.page}
            behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
            <ScrollView
                contentContainerStyle={styles.scrollContent}
                keyboardShouldPersistTaps="handled"
                automaticallyAdjustKeyboardInsets
            >
                <View style={styles.headerWrap}>
                    <View style={styles.heroBadge}>
                        <MaterialCommunityIcons
                            name="shield-check"
                            size={18}
                            color={colors.primary}
                        />
                        <Text style={styles.heroBadgeText}>
                            Secure Civic Access
                        </Text>
                    </View>
                    <Text style={styles.title}>Login to your account</Text>
                </View>

                <View style={styles.card}>
                    <Input
                        label="Email"
                        icon="email-outline"
                        value={email}
                        onChangeText={setEmail}
                        placeholder="you@example.com"
                        keyboardType="email-address"
                        autoCapitalize="none"
                    />
                    <Input
                        label="Password"
                        icon="lock-outline"
                        value={password}
                        onChangeText={setPassword}
                        placeholder="Enter your password"
                        secureTextEntry
                    />

                    {error ? (
                        <Text style={styles.errorText}>{error}</Text>
                    ) : null}

                    <Pressable
                        style={[
                            styles.primaryButton,
                            isSubmitting && styles.buttonDisabled,
                        ]}
                        onPress={handleLogin}
                        disabled={isSubmitting}
                    >
                        {isSubmitting ? (
                            <ActivityIndicator color={colors.white} />
                        ) : (
                            <Text style={styles.primaryButtonText}>Log In</Text>
                        )}
                    </Pressable>

                    <View style={styles.signupRow}>
                        <Text style={styles.footerText}>
                            Don&apos;t have an account?
                        </Text>
                        <Link href="/signup" asChild>
                            <Pressable>
                                <Text style={styles.ctaText}>Create one</Text>
                            </Pressable>
                        </Link>
                    </View>
                </View>
            </ScrollView>
        </KeyboardAvoidingView>
    );
}

function Input({
    label,
    icon,
    ...props
}: {
    label: string;
    icon: "email-outline" | "lock-outline";
} & React.ComponentProps<typeof TextInput>) {
    return (
        <View style={styles.inputGroup}>
            <Text style={styles.label}>{label}</Text>
            <View style={styles.inputWrap}>
                <MaterialCommunityIcons
                    name={icon}
                    size={20}
                    color={colors.primary}
                />
                <TextInput
                    {...props}
                    placeholderTextColor={colors.textSubtle}
                    style={styles.input}
                />
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    page: { flex: 1, backgroundColor: colors.background },
    scrollContent: {
        flexGrow: 1,
        justifyContent: "center",
        paddingHorizontal: 24,
        paddingTop: 32,
        paddingBottom: 180,
    },
    headerWrap: { marginBottom: 18 },
    heroBadge: {
        flexDirection: "row",
        alignItems: "center",
        alignSelf: "flex-start",
        backgroundColor: colors.primarySoft,
        borderRadius: 12,
        paddingHorizontal: 14,
        paddingVertical: 8,
        marginBottom: 18,
    },
    heroBadgeText: {
        marginLeft: 8,
        color: colors.primary,
        fontSize: 12,
        fontWeight: "700",
        letterSpacing: 0.4,
    },
    title: { fontSize: 30, fontWeight: "800", color: colors.text },
    card: {
        backgroundColor: colors.surface,
        borderRadius: 18,
        padding: 22,
        shadowColor: colors.primary,
        shadowOpacity: 0.12,
        shadowRadius: 16,
        shadowOffset: { width: 0, height: 10 },
        elevation: 8,
    },
    inputGroup: { marginBottom: 18 },
    label: {
        color: colors.textMuted,
        fontSize: 14,
        fontWeight: "700",
        marginBottom: 8,
    },
    inputWrap: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: colors.input,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 12,
        paddingHorizontal: 14,
        paddingVertical: 12,
    },
    input: { flex: 1, marginLeft: 10, fontSize: 15, color: colors.text },
    errorText: {
        color: colors.error,
        fontSize: 13,
        lineHeight: 19,
        marginBottom: 14,
    },
    primaryButton: {
        backgroundColor: colors.indianBlue,
        borderRadius: 12,
        minHeight: 52,
        paddingVertical: 16,
        alignItems: "center",
        justifyContent: "center",
        shadowColor: colors.indianBlue,
        shadowOpacity: 0.2,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 8 },
        elevation: 6,
    },
    buttonDisabled: { opacity: 0.7 },
    primaryButtonText: { color: colors.white, fontSize: 16, fontWeight: "800" },
    signupRow: {
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
        marginTop: 20,
        gap: 6,
    },
    footerText: { color: colors.textMuted, fontSize: 13, fontWeight: "500" },
    ctaText: { color: colors.indianBlue, fontSize: 13, fontWeight: "800" },
});
