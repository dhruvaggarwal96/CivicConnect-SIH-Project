import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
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
import { signup } from "../api/civic";
import { ApiError } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { colors } from "../theme/colors";

export default function SignupScreen() {
    const router = useRouter();
    const { startSession } = useAuth();
    const [form, setForm] = useState({
        firstName: "",
        lastName: "",
        email: "",
        phone: "",
        postalCode: "",
        password: "",
    });
    const [agreed, setAgreed] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const updateField = (field: keyof typeof form, value: string) =>
        setForm((previous) => ({ ...previous, [field]: value }));

    const handleSignup = async () => {
        if (!form.firstName.trim() || !form.lastName.trim()) {
            setError("Enter both your first name and last name.");
            return;
        }
        if (
            !form.email.trim() ||
            !form.phone.trim() ||
            !form.postalCode.trim() ||
            !form.password
        ) {
            setError("Complete every field to create your account.");
            return;
        }
        if (!agreed) {
            setError("Please accept the Terms and Privacy Policy to continue.");
            return;
        }

        setError(null);
        setIsSubmitting(true);
        try {
            const [cameraPermission, locationPermission] = await Promise.all([
                ImagePicker.requestCameraPermissionsAsync(),
                Location.requestForegroundPermissionsAsync(),
            ]);
            const response = await signup({
                first_name: form.firstName.trim(),
                middle_name: "",
                last_name: form.lastName.trim(),
                email: form.email.trim(),
                phone: form.phone.trim().replace(/[\s()-]/g, ""),
                postal_pin: form.postalCode.trim(),
                password: form.password,
                permissions: {
                    camera: cameraPermission.granted,
                    location: locationPermission.granted,
                    notifications: false,
                },
            });
            await startSession(response.token, response.citizen);
            router.replace("/(tabs)");
        } catch (caught) {
            setError(formatRegistrationError(caught));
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
                            name="account-plus"
                            size={18}
                            color={colors.primary}
                        />
                        <Text style={styles.heroBadgeText}>
                            Join the community
                        </Text>
                    </View>
                    <Text style={styles.title}>Create your account</Text>
                    <Text style={styles.subtitle}>
                        We&apos;ll ask for camera and location access so you can
                        submit verified reports.
                    </Text>
                </View>

                <View style={styles.card}>
                    <Field
                        label="First name"
                        icon="account-outline"
                        value={form.firstName}
                        onChangeText={(value) =>
                            updateField("firstName", value)
                        }
                        placeholder="John"
                        autoCapitalize="words"
                    />
                    <Field
                        label="Last name"
                        icon="account-outline"
                        value={form.lastName}
                        onChangeText={(value) => updateField("lastName", value)}
                        placeholder="Smith"
                        autoCapitalize="words"
                    />
                    <Field
                        label="Email"
                        icon="email-outline"
                        value={form.email}
                        onChangeText={(value) => updateField("email", value)}
                        placeholder="name@email.com"
                        autoCapitalize="none"
                        keyboardType="email-address"
                    />
                    <Field
                        label="Phone"
                        icon="phone-outline"
                        value={form.phone}
                        onChangeText={(value) => updateField("phone", value)}
                        placeholder="+91 98765 43210"
                        keyboardType="phone-pad"
                    />
                    <Field
                        label="Postal PIN"
                        icon="map-marker-outline"
                        value={form.postalCode}
                        onChangeText={(value) =>
                            updateField(
                                "postalCode",
                                value.replace(/\D/g, "").slice(0, 6),
                            )
                        }
                        placeholder="110001"
                        keyboardType="number-pad"
                    />
                    <Field
                        label="Password"
                        icon="lock-outline"
                        value={form.password}
                        onChangeText={(value) => updateField("password", value)}
                        placeholder="At least 8 characters"
                        secureTextEntry
                    />

                    <Pressable
                        style={styles.optionRow}
                        onPress={() => setAgreed((value) => !value)}
                    >
                        <View
                            style={[
                                styles.checkboxWrap,
                                !agreed && styles.checkboxEmpty,
                            ]}
                        >
                            {agreed ? (
                                <MaterialCommunityIcons
                                    name="check"
                                    size={15}
                                    color={colors.white}
                                />
                            ) : null}
                        </View>
                        <Text style={styles.optionText}>
                            I agree to the Terms and Privacy Policy
                        </Text>
                    </Pressable>

                    {error ? (
                        <Text style={styles.errorText}>{error}</Text>
                    ) : null}

                    <Pressable
                        style={[
                            styles.primaryButton,
                            isSubmitting && styles.buttonDisabled,
                        ]}
                        onPress={handleSignup}
                        disabled={isSubmitting}
                    >
                        {isSubmitting ? (
                            <ActivityIndicator color={colors.white} />
                        ) : (
                            <Text style={styles.primaryButtonText}>
                                Create Account
                            </Text>
                        )}
                    </Pressable>

                    <View style={styles.signInRow}>
                        <Text style={styles.footerText}>
                            Already have an account?
                        </Text>
                        <Link href="/login" asChild>
                            <Pressable>
                                <Text style={styles.ctaText}>Login</Text>
                            </Pressable>
                        </Link>
                    </View>
                </View>
            </ScrollView>
        </KeyboardAvoidingView>
    );
}

function formatRegistrationError(caught: unknown) {
    if (!(caught instanceof ApiError)) {
        return "Unable to create your account right now.";
    }

    const fieldLabels: Record<string, string> = {
        first_name: "First name",
        last_name: "Last name",
        email: "Email",
        phone: "Phone",
        postal_pin: "Postal PIN",
        password: "Password",
        permissions: "Permissions",
    };
    const messages = Object.entries(caught.errors ?? {}).flatMap(
        ([field, message]) => {
            const label = fieldLabels[field] ?? field;
            const details = Array.isArray(message) ? message : [message];
            return details.map((detail) => `${label}: ${detail}`);
        },
    );

    return messages.length ? messages.join("\n") : caught.message;
}

function Field({
    label,
    icon,
    ...props
}: {
    label: string;
    icon:
        | "email-outline"
        | "phone-outline"
        | "map-marker-outline"
        | "account-outline"
        | "lock-outline";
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
        paddingBottom: 220,
    },
    headerWrap: { marginBottom: 20 },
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
    subtitle: {
        marginTop: 8,
        color: colors.textMuted,
        fontSize: 15,
        lineHeight: 22,
    },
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
    inputGroup: { marginBottom: 16 },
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
    optionRow: {
        flexDirection: "row",
        alignItems: "center",
        marginTop: 6,
        marginBottom: 14,
    },
    checkboxWrap: {
        width: 20,
        height: 20,
        borderRadius: 6,
        backgroundColor: colors.secondary,
        alignItems: "center",
        justifyContent: "center",
        marginRight: 10,
    },
    checkboxEmpty: {
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
    },
    optionText: {
        color: colors.textMuted,
        fontSize: 13,
        fontWeight: "600",
        flex: 1,
    },
    errorText: {
        color: colors.error,
        fontSize: 13,
        lineHeight: 19,
        marginBottom: 14,
    },
    primaryButton: {
        backgroundColor: colors.primary,
        borderRadius: 12,
        minHeight: 52,
        paddingVertical: 16,
        alignItems: "center",
        justifyContent: "center",
        shadowColor: colors.primary,
        shadowOpacity: 0.2,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 8 },
        elevation: 6,
    },
    buttonDisabled: { opacity: 0.7 },
    primaryButtonText: { color: colors.white, fontSize: 16, fontWeight: "800" },
    signInRow: {
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
        marginTop: 20,
        gap: 6,
    },
    footerText: { color: colors.textMuted, fontSize: 13, fontWeight: "500" },
    ctaText: { color: colors.primary, fontSize: 13, fontWeight: "800" },
});
