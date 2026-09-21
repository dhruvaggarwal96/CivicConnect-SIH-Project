import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Image,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";
import { CivicProblem, getProblem, upvoteProblem } from "../../api/civic";
import { ApiError } from "../../api/client";
import { colors } from "../../theme/colors";

const placeholderImage = require("../../../assets/images/pothole.jpg");
const avatarPlaceholder = require("../../../assets/images/profile.jpg");

function relativeTime(dateString: string) {
    const hours = Math.floor(
        (Date.now() - new Date(dateString).getTime()) / 3_600_000,
    );
    return hours < 1
        ? "Just now"
        : hours < 24
          ? `${hours}h ago`
          : `${Math.floor(hours / 24)}d ago`;
}

export default function PostDetailScreen() {
    const router = useRouter();
    const { id } = useLocalSearchParams<{ id: string }>();
    const [problem, setProblem] = useState<CivicProblem | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        let active = true;
        const load = async () => {
            try {
                const response = await getProblem(id);
                if (active) setProblem(response.problem);
            } catch (caught) {
                if (active)
                    setError(
                        caught instanceof Error
                            ? caught.message
                            : "Unable to load this report.",
                    );
            } finally {
                if (active) setIsLoading(false);
            }
        };
        if (id) void load();
        return () => {
            active = false;
        };
    }, [id]);

    const handleUpvote = async () => {
        if (!problem) return;
        if (problem.has_upvoted) {
            Alert.alert(
                "Already supported",
                "You have already upvoted this report.",
            );
            return;
        }
        try {
            const response = await upvoteProblem(problem.id);
            setProblem((current) =>
                current
                    ? {
                          ...current,
                          ...response.problem,
                          reporter: current.reporter,
                      }
                    : current,
            );
        } catch (caught) {
            Alert.alert(
                "Could not record your support",
                caught instanceof ApiError
                    ? caught.message
                    : "Please try again.",
            );
        }
    };

    if (isLoading)
        return (
            <View style={styles.emptyState}>
                <ActivityIndicator color={colors.primary} />
            </View>
        );
    if (!problem || error)
        return (
            <View style={styles.emptyState}>
                <MaterialCommunityIcons
                    name="file-alert-outline"
                    size={42}
                    color={colors.primary}
                />
                <Text style={styles.emptyTitle}>
                    {error ?? "Complaint not found"}
                </Text>
                <Pressable
                    style={styles.backButton}
                    onPress={() => router.back()}
                >
                    <Text style={styles.backButtonText}>Go back</Text>
                </Pressable>
            </View>
        );

    return (
        <ScrollView
            style={styles.container}
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
        >
            <Pressable style={styles.backRow} onPress={() => router.back()}>
                <MaterialCommunityIcons
                    name="arrow-left"
                    size={21}
                    color={colors.indianBlue}
                />
                <Text style={styles.backText}>Community feed</Text>
            </Pressable>
            <Pressable
                style={styles.profileRow}
                onPress={() =>
                    problem.reporter &&
                    router.push({
                        pathname: "/user/[id]",
                        params: { id: String(problem.reporter.id) },
                    })
                }
            >
                <Image
                    source={
                        problem.reporter?.profile_photo_url
                            ? { uri: problem.reporter.profile_photo_url }
                            : avatarPlaceholder
                    }
                    style={styles.avatar}
                />
                <View style={styles.profileInfo}>
                    <Text style={styles.author}>
                        {problem.reporter?.full_name ?? "Community member"}
                    </Text>
                    <Text style={styles.location}>{problem.city}</Text>
                </View>
                <View style={styles.statusPill}>
                    <Text style={styles.statusText}>
                        {problem.status_label}
                    </Text>
                </View>
            </Pressable>
            <Image
                source={
                    problem.image_url
                        ? { uri: problem.image_url }
                        : placeholderImage
                }
                style={styles.heroImage}
            />
            <View style={styles.categoryRow}>
                <Text style={styles.category}>{problem.category_label}</Text>
                <Text style={styles.time}>
                    {relativeTime(problem.reported_at)}
                </Text>
            </View>
            <Text style={styles.title}>
                {problem.description.split(".")[0]}
            </Text>
            <Text style={styles.description}>{problem.description}</Text>
            <View style={styles.metaCard}>
                <InfoRow
                    icon="map-marker-outline"
                    label="Location"
                    value={`${problem.city} · PIN ${problem.area_postal_pin}`}
                />
                <InfoRow
                    icon="crosshairs-gps"
                    label="Coordinates"
                    value={`${problem.latitude.toFixed(5)}, ${problem.longitude.toFixed(5)}`}
                />
                <InfoRow
                    icon="identifier"
                    label="Community support"
                    value={`${problem.upvote_count} upvotes`}
                />
            </View>
            <Pressable
                style={[
                    styles.upvoteButton,
                    problem.has_upvoted && styles.upvoteButtonActive,
                ]}
                onPress={() => void handleUpvote()}
            >
                <MaterialCommunityIcons
                    name="arrow-up-bold"
                    size={19}
                    color={colors.primary}
                />
                <Text style={styles.upvoteText}>
                    {problem.has_upvoted
                        ? "You supported this"
                        : "Upvote complaint"}
                </Text>
                <Text style={styles.upvoteCount}>{problem.upvote_count}</Text>
            </Pressable>
        </ScrollView>
    );
}

function InfoRow({
    icon,
    label,
    value,
}: {
    icon: "map-marker-outline" | "crosshairs-gps" | "identifier";
    label: string;
    value: string;
}) {
    return (
        <View style={styles.infoRow}>
            <View style={styles.infoIcon}>
                <MaterialCommunityIcons
                    name={icon}
                    size={18}
                    color={colors.white}
                />
            </View>
            <View style={styles.infoCopy}>
                <Text style={styles.infoLabel}>{label}</Text>
                <Text style={styles.infoValue}>{value}</Text>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    content: { padding: 16, paddingTop: 22, paddingBottom: 34 },
    backRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 7,
        marginBottom: 22,
    },
    backText: { color: colors.indianBlue, fontSize: 14, fontWeight: "800" },
    profileRow: {
        flexDirection: "row",
        alignItems: "center",
        marginBottom: 16,
    },
    avatar: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: colors.primarySoft,
    },
    profileInfo: { flex: 1, marginLeft: 11 },
    author: { color: colors.text, fontSize: 16, fontWeight: "800" },
    location: { color: colors.textMuted, fontSize: 12, marginTop: 3 },
    statusPill: {
        backgroundColor: colors.secondarySoft,
        borderRadius: 10,
        paddingHorizontal: 10,
        paddingVertical: 7,
    },
    statusText: { color: colors.secondary, fontSize: 11, fontWeight: "800" },
    heroImage: {
        width: "100%",
        height: 240,
        borderRadius: 16,
        resizeMode: "cover",
        backgroundColor: colors.primarySoft,
    },
    categoryRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        marginTop: 18,
        marginBottom: 8,
    },
    category: {
        color: colors.primary,
        backgroundColor: colors.primarySoft,
        borderRadius: 7,
        paddingHorizontal: 8,
        paddingVertical: 4,
        fontSize: 12,
        fontWeight: "800",
        textTransform: "uppercase",
        letterSpacing: 0.8,
    },
    time: {
        color: colors.secondary,
        backgroundColor: colors.secondarySoft,
        borderRadius: 7,
        paddingHorizontal: 8,
        paddingVertical: 4,
        fontSize: 12,
        fontWeight: "800",
    },
    title: {
        color: colors.text,
        fontSize: 23,
        lineHeight: 29,
        fontWeight: "800",
        marginBottom: 9,
    },
    description: { color: colors.textMuted, fontSize: 15, lineHeight: 23 },
    metaCard: {
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 15,
        padding: 13,
        marginTop: 22,
        gap: 13,
    },
    infoRow: { flexDirection: "row", alignItems: "center" },
    infoIcon: {
        width: 34,
        height: 34,
        borderRadius: 10,
        backgroundColor: colors.primary,
        alignItems: "center",
        justifyContent: "center",
        marginRight: 10,
    },
    infoCopy: { flex: 1 },
    infoLabel: {
        color: colors.textSubtle,
        fontSize: 11,
        fontWeight: "700",
        marginBottom: 2,
    },
    infoValue: { color: colors.text, fontSize: 13, fontWeight: "700" },
    upvoteButton: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        backgroundColor: colors.primarySoft,
        borderRadius: 12,
        paddingVertical: 15,
        marginTop: 18,
    },
    upvoteButtonActive: { opacity: 0.65 },
    upvoteText: { color: colors.primary, fontSize: 14, fontWeight: "800" },
    upvoteCount: {
        color: colors.primary,
        fontSize: 14,
        fontWeight: "800",
        marginLeft: 2,
    },
    emptyState: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: colors.background,
        padding: 24,
        gap: 12,
    },
    emptyTitle: {
        color: colors.text,
        fontSize: 16,
        fontWeight: "800",
        textAlign: "center",
    },
    backButton: {
        backgroundColor: colors.primary,
        borderRadius: 10,
        paddingHorizontal: 18,
        paddingVertical: 12,
    },
    backButtonText: { color: colors.white, fontWeight: "800" },
});
