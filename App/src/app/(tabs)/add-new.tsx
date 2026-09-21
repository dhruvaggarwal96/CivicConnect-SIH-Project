import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import * as ImagePicker from "expo-image-picker";
import { useFocusEffect } from "expo-router";
import { useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Image,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";
import { createProblem, getNearbyProblems } from "../../api/civic";
import { ApiError } from "../../api/client";
import { useAuth } from "../../auth/AuthContext";
import { LocationMapPreview } from "../../components/LocationMapPreview";
import {
    Coordinates,
    getAddressForCoordinates,
    getCurrentCoordinates,
} from "../../lib/location";
import { colors } from "../../theme/colors";

const issueTypes = [
    {
        name: "Pothole",
        category: "pothole" as const,
        icon: "road-variant" as const,
    },
    {
        name: "Garbage",
        category: "garbage" as const,
        icon: "delete-alert-outline" as const,
    },
    {
        name: "Streetlight",
        category: "streetlight" as const,
        icon: "lightbulb-on-outline" as const,
    },
    {
        name: "Water leak",
        category: "water_leak" as const,
        icon: "water-alert-outline" as const,
    },
    {
        name: "Drainage",
        category: "drainage" as const,
        icon: "waves-arrow-up" as const,
    },
    {
        name: "Other",
        category: "other" as const,
        icon: "dots-horizontal" as const,
    },
];
type IssueType = (typeof issueTypes)[number];
type LocationState = "loading" | "ready" | "denied" | "error";

export default function AddNewScreen() {
    const router = useRouter();
    const { token } = useAuth();
    const [selectedIssue, setSelectedIssue] = useState<IssueType>(
        issueTypes[0],
    );
    const [photoUri, setPhotoUri] = useState<string | null>(null);
    const [description, setDescription] = useState("");
    const [coordinates, setCoordinates] = useState<Coordinates | null>(null);
    const [locationState, setLocationState] =
        useState<LocationState>("loading");
    const [city, setCity] = useState("Current location");
    const [postalPin, setPostalPin] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const locationLabel = coordinates
        ? `${city} · ${coordinates.latitude.toFixed(4)}, ${coordinates.longitude.toFixed(4)}`
        : locationState === "denied"
          ? "Location permission needed"
          : locationState === "error"
            ? "Location unavailable"
            : "Detecting your current location";

    useFocusEffect(
        useCallback(() => {
            let active = true;
            const loadLocation = async () => {
                try {
                    const nextCoordinates = await getCurrentCoordinates();
                    const address = await getAddressForCoordinates(
                        nextCoordinates,
                    ).catch(() => ({
                        city: "Current location",
                        postalPin: null,
                    }));
                    if (!active) return;
                    setCoordinates(nextCoordinates);
                    setCity(address.city);
                    setPostalPin(address.postalPin);
                    setLocationState("ready");
                } catch (caught) {
                    if (!active) return;
                    setLocationState(
                        caught instanceof Error &&
                            caught.message.includes("permission")
                            ? "denied"
                            : "error",
                    );
                }
            };
            void loadLocation();
            return () => {
                active = false;
            };
        }, []),
    );

    const capturePhoto = async () => {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
            Alert.alert(
                "Camera access required",
                "Please allow camera access so the report includes a live photo.",
            );
            return;
        }
        const result = await ImagePicker.launchCameraAsync({
            allowsEditing: true,
            quality: 0.8,
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            cameraType: ImagePicker.CameraType.back,
        });
        if (!result.canceled && result.assets?.[0]?.uri) {
            setPhotoUri(result.assets[0].uri);
        }
    };

    const submitReport = async () => {
        if (!photoUri || !coordinates) return;
        setIsSubmitting(true);
        try {
            await createProblem({
                photoUri,
                description: description.trim(),
                category: selectedIssue.category,
                latitude: coordinates.latitude,
                longitude: coordinates.longitude,
                city,
                postalPin,
            });
            Alert.alert(
                "Report submitted",
                "Your verified report is now visible to your nearby community.",
            );
            setDescription("");
            setPhotoUri(null);
        } catch (caught) {
            Alert.alert(
                "Could not submit report",
                caught instanceof ApiError
                    ? caught.message
                    : "Please try again.",
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleSubmit = async () => {
        if (!token) {
            Alert.alert(
                "Sign in required",
                "Please sign in before submitting a report.",
            );
            return;
        }
        if (!photoUri) {
            Alert.alert(
                "Photo required",
                "Take a live photo in the app to submit this report.",
            );
            return;
        }
        if (!coordinates) {
            Alert.alert(
                "Location required",
                "Allow location access and wait for your location before submitting.",
            );
            return;
        }
        if (description.trim().length < 5) {
            Alert.alert(
                "Add a little more detail",
                "Describe the issue in at least 5 characters.",
            );
            return;
        }

        setIsSubmitting(true);
        try {
            const nearby = await getNearbyProblems(
                coordinates.latitude,
                coordinates.longitude,
                description.trim(),
            );
            const duplicate = nearby.problems[0];
            if (duplicate) {
                setIsSubmitting(false);
                const supportAction = {
                    text: duplicate.has_upvoted
                        ? "View report"
                        : "Support existing",
                    onPress: () =>
                        router.push({
                            pathname: "/post/[id]",
                            params: { id: String(duplicate.id) },
                        }),
                };
                Alert.alert(
                    "Possible duplicate nearby",
                    `“${duplicate.description.slice(0, 110)}${duplicate.description.length > 110 ? "…" : ""}” describes a similar issue within ${Math.round(duplicate.distance_metres ?? 0)} m.`,
                    [
                        { text: "Cancel", style: "cancel" },
                        supportAction,
                        {
                            text: "Post anyway",
                            onPress: () => void submitReport(),
                        },
                    ],
                );
                return;
            }
            setIsSubmitting(false);
            await submitReport();
        } catch (caught) {
            Alert.alert(
                "Could not check nearby reports",
                caught instanceof ApiError
                    ? caught.message
                    : "Please try again.",
            );
            setIsSubmitting(false);
        }
    };

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
            <ScrollView
                style={styles.container}
                contentContainerStyle={styles.content}
                keyboardShouldPersistTaps="handled"
                automaticallyAdjustKeyboardInsets
                showsVerticalScrollIndicator={false}
            >
                <Text style={styles.kicker}>Help your community</Text>
                <Text style={styles.title}>Report an issue</Text>
                <Text style={styles.subtitle}>
                    Capture a live photo and your location so reports can be
                    verified and routed correctly.
                </Text>

                <Text style={styles.sectionLabel}>Issue type</Text>
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.typeRow}
                >
                    {issueTypes.map((issue) => (
                        <Pressable
                            key={issue.category}
                            onPress={() => setSelectedIssue(issue)}
                            style={[
                                styles.typeButton,
                                selectedIssue.category === issue.category &&
                                    styles.typeButtonActive,
                            ]}
                        >
                            <MaterialCommunityIcons
                                name={issue.icon}
                                size={18}
                                color={
                                    selectedIssue.category === issue.category
                                        ? colors.white
                                        : colors.primary
                                }
                            />
                            <Text
                                style={[
                                    styles.typeText,
                                    selectedIssue.category === issue.category &&
                                        styles.typeTextActive,
                                ]}
                            >
                                {issue.name}
                            </Text>
                        </Pressable>
                    ))}
                </ScrollView>

                <View style={styles.photoHeaderRow}>
                    <Text style={styles.sectionLabel}>Evidence photo</Text>
                    <Text style={styles.cameraOnlyText}>Camera only</Text>
                </View>
                <View style={styles.photoCard}>
                    {photoUri ? (
                        <Image
                            source={{ uri: photoUri }}
                            style={styles.photo}
                        />
                    ) : (
                        <View style={styles.emptyPhoto}>
                            <MaterialCommunityIcons
                                name="camera-plus-outline"
                                size={34}
                                color={colors.primary}
                            />
                            <Text style={styles.emptyPhotoText}>
                                Take a photo to add evidence
                            </Text>
                        </View>
                    )}
                    <View style={styles.photoLabel}>
                        <MaterialCommunityIcons
                            name="camera-outline"
                            size={17}
                            color={colors.white}
                        />
                        <Text style={styles.photoLabelText}>
                            {photoUri
                                ? "Live photo captured"
                                : "Take a live photo"}
                        </Text>
                    </View>
                </View>
                <Pressable
                    style={styles.cameraButton}
                    onPress={() => void capturePhoto()}
                >
                    <MaterialCommunityIcons
                        name="camera-plus"
                        size={18}
                        color={colors.white}
                    />
                    <Text style={styles.cameraButtonText}>
                        {photoUri ? "Retake photo" : "Take live photo"}
                    </Text>
                </Pressable>

                <Text style={styles.sectionLabel}>Current location</Text>
                <LocationMapPreview
                    coordinates={coordinates}
                    locationState={locationState}
                    locationLabel={locationLabel}
                />

                <Text style={styles.sectionLabel}>What happened?</Text>
                <TextInput
                    value={description}
                    onChangeText={setDescription}
                    placeholder="Describe the problem"
                    placeholderTextColor={colors.textSubtle}
                    multiline
                    style={[styles.input, styles.descriptionInput]}
                />

                <Pressable
                    style={[
                        styles.submitButton,
                        (isSubmitting || !coordinates) && styles.submitDisabled,
                    ]}
                    onPress={() => void handleSubmit()}
                    disabled={isSubmitting}
                >
                    {isSubmitting ? (
                        <ActivityIndicator color={colors.white} />
                    ) : (
                        <>
                            <MaterialCommunityIcons
                                name="send-outline"
                                size={19}
                                color={colors.white}
                            />
                            <Text style={styles.submitText}>Submit report</Text>
                        </>
                    )}
                </Pressable>
            </ScrollView>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    content: { padding: 16, paddingTop: 22, paddingBottom: 180 },
    kicker: {
        color: colors.primary,
        fontSize: 12,
        fontWeight: "800",
        letterSpacing: 1,
        textTransform: "uppercase",
        marginBottom: 4,
    },
    title: { color: colors.text, fontSize: 30, fontWeight: "800" },
    subtitle: {
        color: colors.textMuted,
        fontSize: 14,
        lineHeight: 21,
        marginTop: 6,
        marginBottom: 22,
    },
    sectionLabel: {
        color: colors.text,
        fontSize: 15,
        fontWeight: "800",
        marginBottom: 10,
    },
    typeRow: { gap: 8, paddingBottom: 18 },
    typeButton: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        backgroundColor: colors.primarySoft,
        borderRadius: 10,
        paddingHorizontal: 12,
        paddingVertical: 10,
    },
    typeButtonActive: { backgroundColor: colors.primary },
    typeText: { color: colors.primary, fontSize: 12, fontWeight: "800" },
    typeTextActive: { color: colors.white },
    photoHeaderRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: 10,
    },
    cameraOnlyText: {
        color: colors.primary,
        fontSize: 11,
        fontWeight: "800",
        textTransform: "uppercase",
        letterSpacing: 0.7,
    },
    photoCard: {
        height: 190,
        borderRadius: 16,
        overflow: "hidden",
        backgroundColor: colors.secondarySoft,
        marginBottom: 14,
    },
    emptyPhoto: {
        flex: 1,
        alignItems: "center" as const,
        justifyContent: "center" as const,
        gap: 8,
    },
    emptyPhotoText: {
        color: colors.textMuted,
        fontSize: 12,
        fontWeight: "700" as const,
    },
    photo: { width: "100%", height: "100%", resizeMode: "cover" },
    photoLabel: {
        position: "absolute",
        left: 12,
        bottom: 12,
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        backgroundColor: "rgba(0, 0, 0, 0.72)",
        borderRadius: 8,
        paddingHorizontal: 10,
        paddingVertical: 7,
    },
    photoLabelText: { color: colors.white, fontSize: 12, fontWeight: "800" },
    cameraButton: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        backgroundColor: colors.primary,
        borderRadius: 12,
        paddingVertical: 12,
        marginBottom: 18,
    },
    cameraButtonText: { fontSize: 14, fontWeight: "800", color: colors.white },
    input: {
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 12,
        color: colors.text,
        fontSize: 14,
        paddingHorizontal: 14,
        paddingVertical: 13,
        marginBottom: 10,
    },
    descriptionInput: { minHeight: 105, textAlignVertical: "top" },
    submitButton: {
        flexDirection: "row",
        minHeight: 53,
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        backgroundColor: colors.primary,
        borderRadius: 12,
        paddingVertical: 15,
        marginTop: 8,
    },
    submitDisabled: { opacity: 0.6 },
    submitText: { color: colors.white, fontSize: 15, fontWeight: "800" },
});
