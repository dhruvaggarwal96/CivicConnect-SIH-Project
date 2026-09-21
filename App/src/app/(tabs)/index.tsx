import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Image,
    Pressable,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";
import { CivicProblem, getLocalFeed, upvoteProblem } from "../../api/civic";
import { ApiError } from "../../api/client";
import { useAuth } from "../../auth/AuthContext";
import { getCurrentCoordinates } from "../../lib/location";
import { colors } from "../../theme/colors";

const filters = ["All", "Reported", "In progress", "Solved"] as const;
type Filter = (typeof filters)[number];
const placeholderImage = require("../../../assets/images/pothole.jpg");
const filterStatus: Record<Exclude<Filter, "All">, CivicProblem["status"]> = {
    Reported: "reported",
    "In progress": "in_progress",
    Solved: "solved",
};

function relativeTime(dateString: string) {
    const minutes = Math.max(
        0,
        Math.floor((Date.now() - new Date(dateString).getTime()) / 60_000),
    );
    if (minutes < 60) return `${Math.max(1, minutes)}m ago`;
    if (minutes < 1_440) return `${Math.floor(minutes / 60)}h ago`;
    return `${Math.floor(minutes / 1_440)}d ago`;
}

export default function HomeScreen() {
    const router = useRouter();
    const { token } = useAuth();
    const [problems, setProblems] = useState<CivicProblem[]>([]);
    const [selectedFilter, setSelectedFilter] = useState<Filter>("All");
    const [isLoading, setIsLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const loadFeed = useCallback(
        async (isRefresh = false) => {
            if (!token) {
                router.replace("/login");
                return;
            }
            if (isRefresh) {
                setRefreshing(true);
            } else {
                setIsLoading(true);
            }
            setError(null);
            try {
                const coordinates = await getCurrentCoordinates();
                const response = await getLocalFeed(
                    coordinates.latitude,
                    coordinates.longitude,
                );
                setProblems(
                    Array.isArray(response.problems) ? response.problems : [],
                );
            } catch (caught) {
                setError(
                    caught instanceof Error
                        ? caught.message
                        : "Unable to load nearby issues.",
                );
            } finally {
                setIsLoading(false);
                setRefreshing(false);
            }
        },
        [router, token],
    );

    useFocusEffect(
        useCallback(() => {
            void loadFeed();
        }, [loadFeed]),
    );

    const visibleProblems = useMemo(
        () =>
            selectedFilter === "All"
                ? problems
                : problems.filter(
                      (problem) =>
                          problem.status === filterStatus[selectedFilter],
                  ),
        [problems, selectedFilter],
    );
    const reportedCount = problems.filter(
        (problem) => problem.status === "reported",
    ).length;
    const inProgressCount = problems.filter(
        (problem) => problem.status === "in_progress",
    ).length;
    const solvedCount = problems.filter(
        (problem) => problem.status === "solved",
    ).length;

    const handleUpvote = async (problem: CivicProblem) => {
        if (problem.has_upvoted) {
            Alert.alert(
                "Already supported",
                "You have already upvoted this report.",
            );
            return;
        }
        try {
            const response = await upvoteProblem(problem.id);
            setProblems((current) =>
                current.map((item) =>
                    item.id === problem.id
                        ? {
                              ...item,
                              ...response.problem,
                              reporter: item.reporter,
                          }
                        : item,
                ),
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

    return (
        <View style={styles.container}>
            <View style={styles.summaryCard}>
                <Text style={styles.summaryTitle}>Community pulse</Text>
                <View style={styles.summaryRow}>
                    <Stat number={reportedCount} label="Reported" />
                    <Stat number={inProgressCount} label="In progress" />
                    <Stat number={solvedCount} label="Solved" />
                </View>
            </View>

            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.filterBar}
            >
                {filters.map((filter) => (
                    <Pressable
                        key={filter}
                        onPress={() => setSelectedFilter(filter)}
                        style={[
                            styles.filterPill,
                            selectedFilter === filter &&
                                styles.filterPillActive,
                        ]}
                    >
                        <Text
                            numberOfLines={1}
                            style={[
                                styles.filterText,
                                selectedFilter === filter &&
                                    styles.filterTextActive,
                            ]}
                        >
                            {filter}
                        </Text>
                    </Pressable>
                ))}
            </ScrollView>

            <ScrollView
                contentContainerStyle={styles.feedList}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={() => void loadFeed(true)}
                        colors={[colors.primary]}
                        tintColor={colors.primary}
                    />
                }
            >
                {isLoading ? (
                    <View style={styles.emptyState}>
                        <ActivityIndicator color={colors.primary} />
                        <Text style={styles.emptyText}>
                            Finding issues near you…
                        </Text>
                    </View>
                ) : null}
                {!isLoading && error ? (
                    <View style={styles.emptyState}>
                        <MaterialCommunityIcons
                            name="map-marker-alert-outline"
                            size={28}
                            color={colors.primary}
                        />
                        <Text style={styles.emptyText}>{error}</Text>
                        <Pressable
                            onPress={() => void loadFeed()}
                            style={styles.retryButton}
                        >
                            <Text style={styles.retryText}>Try again</Text>
                        </Pressable>
                    </View>
                ) : null}
                {!isLoading && !error && visibleProblems.length === 0 ? (
                    <View style={styles.emptyState}>
                        <MaterialCommunityIcons
                            name="check-decagram-outline"
                            size={28}
                            color={colors.primary}
                        />
                        <Text style={styles.emptyText}>
                            No local issues match this filter.
                        </Text>
                    </View>
                ) : null}
                {visibleProblems.map((problem) => (
                    <Pressable
                        key={problem.id}
                        onPress={() =>
                            router.push({
                                pathname: "/post/[id]",
                                params: { id: String(problem.id) },
                            })
                        }
                        style={styles.postCard}
                    >
                        <View style={styles.imageWrap}>
                            <ProblemImage uri={problem.image_url} />
                            <View style={styles.badge}>
                                <Text style={styles.badgeText}>
                                    {problem.category_label}
                                </Text>
                            </View>
                        </View>
                        <View style={styles.postBody}>
                            <View style={styles.metaRow}>
                                <Text style={styles.time}>
                                    {relativeTime(problem.reported_at)}
                                </Text>
                                <Text
                                    style={styles.statusPill}
                                    numberOfLines={1}
                                >
                                    {problem.status_label}
                                </Text>
                            </View>
                            <Text style={styles.description} numberOfLines={2}>
                                {problem.description}
                            </Text>
                            <View style={styles.footerRow}>
                                <Pressable
                                    style={styles.authorRow}
                                    onPress={(event) => {
                                        event.stopPropagation();
                                        if (problem.reporter)
                                            router.push({
                                                pathname: "/user/[id]",
                                                params: {
                                                    id: String(
                                                        problem.reporter.id,
                                                    ),
                                                },
                                            });
                                    }}
                                >
                                    {problem.reporter?.profile_photo_url ? (
                                        <Image
                                            source={{
                                                uri: problem.reporter
                                                    .profile_photo_url,
                                            }}
                                            style={styles.authorAvatar}
                                        />
                                    ) : (
                                        <View style={styles.authorAvatar} />
                                    )}
                                    <Text
                                        style={styles.postedBy}
                                        numberOfLines={1}
                                    >
                                        Posted by{" "}
                                        {problem.reporter?.full_name ??
                                            "Community member"}
                                    </Text>
                                </Pressable>
                                <Pressable
                                    style={[
                                        styles.upvoteButton,
                                        problem.has_upvoted &&
                                            styles.upvoteButtonActive,
                                    ]}
                                    onPress={(event) => {
                                        event.stopPropagation();
                                        void handleUpvote(problem);
                                    }}
                                >
                                    <MaterialCommunityIcons
                                        name="arrow-up-bold"
                                        size={16}
                                        color={colors.primary}
                                    />
                                    <Text style={styles.voteCount}>
                                        {problem.upvote_count}
                                    </Text>
                                </Pressable>
                            </View>
                        </View>
                    </Pressable>
                ))}
            </ScrollView>
        </View>
    );
}

function Stat({ number, label }: { number: number; label: string }) {
    return (
        <View style={styles.statCard}>
            <Text style={styles.statNumber}>{number}</Text>
            <Text style={styles.statLabel}>{label}</Text>
        </View>
    );
}

function ProblemImage({ uri }: { uri: string | null }) {
    const [hasError, setHasError] = useState(false);
    return (
        <Image
            source={!uri || hasError ? placeholderImage : { uri }}
            onError={() => setHasError(true)}
            style={styles.postImage}
        />
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
        paddingHorizontal: 16,
        paddingTop: 18,
        paddingBottom: 10,
    },
    headerRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        marginBottom: 16,
        paddingHorizontal: 6,
    },
    logoBadge: {
        width: 48,
        height: 48,
        borderRadius: 15,
        backgroundColor: colors.secondarySoft,
        borderWidth: 1,
        borderColor: colors.primarySoft,
        alignItems: "center",
        justifyContent: "center",
    },
    kicker: {
        color: colors.primary,
        fontSize: 12,
        fontWeight: "800",
        letterSpacing: 1,
        textTransform: "uppercase",
        marginBottom: 3,
    },
    title: { color: colors.text, fontSize: 28, fontWeight: "800" },
    summaryCard: {
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 16,
        padding: 14,
        marginBottom: 14,
    },
    summaryTitle: {
        color: colors.text,
        fontSize: 15,
        fontWeight: "800",
        marginBottom: 12,
    },
    summaryRow: { flexDirection: "row", gap: 10 },
    statCard: {
        flex: 1,
        backgroundColor: colors.secondarySoft,
        borderRadius: 12,
        paddingVertical: 12,
        paddingHorizontal: 8,
        alignItems: "center",
    },
    statNumber: { color: colors.primary, fontSize: 20, fontWeight: "800" },
    statLabel: {
        color: colors.textMuted,
        fontSize: 10,
        fontWeight: "700",
        marginTop: 4,
        textTransform: "uppercase",
        textAlign: "center",
    },
    filterBar: { gap: 8, paddingBottom: 16, paddingHorizontal: 2 },
    filterPill: {
        minWidth: 76,
        height: 38,
        borderRadius: 10,
        paddingHorizontal: 12,
        backgroundColor: colors.secondarySoft,
        borderWidth: 1,
        borderColor: "transparent",
        alignItems: "center",
        justifyContent: "center",
    },
    filterPillActive: {
        backgroundColor: colors.primary,
        borderColor: colors.primary,
    },
    filterText: {
        fontSize: 12,
        fontWeight: "800",
        color: colors.primary,
        textAlign: "center",
    },
    filterTextActive: { color: colors.white },
    feedList: { paddingBottom: 18, gap: 14, flexGrow: 1 },
    postCard: {
        backgroundColor: colors.surface,
        borderRadius: 14,
        overflow: "hidden",
        borderWidth: 1,
        borderColor: colors.border,
        elevation: 3,
    },
    imageWrap: { position: "relative" },
    postImage: {
        width: "100%",
        height: 156,
        resizeMode: "cover",
        backgroundColor: colors.secondarySoft,
    },
    badge: {
        position: "absolute",
        top: 0,
        right: 0,
        backgroundColor: colors.background,
        borderBottomLeftRadius: 14,
        paddingHorizontal: 12,
        paddingVertical: 5,
    },
    badgeText: { color: colors.primary, fontSize: 11, fontWeight: "800" },
    postBody: { paddingHorizontal: 14, paddingTop: 12, paddingBottom: 14 },
    metaRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: 8,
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
    statusPill: {
        maxWidth: "58%",
        color: colors.primary,
        backgroundColor: colors.primarySoft,
        borderRadius: 7,
        paddingHorizontal: 8,
        paddingVertical: 4,
        fontSize: 11,
        fontWeight: "800",
        overflow: "hidden",
    },
    description: {
        color: colors.text,
        fontSize: 13,
        lineHeight: 20,
        marginBottom: 12,
    },
    footerRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
    },
    authorRow: { flexDirection: "row", alignItems: "center", flex: 1 },
    authorAvatar: {
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: colors.primarySoft,
        marginRight: 8,
    },
    postedBy: {
        color: colors.indianBlue,
        fontSize: 12,
        fontWeight: "700",
        flex: 1,
    },
    upvoteButton: {
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 16,
        paddingVertical: 5,
        borderRadius: 40,
        backgroundColor: colors.primarySoft,
        gap: 6,
    },
    upvoteButtonActive: { opacity: 0.65 },
    voteCount: { color: colors.primary, fontSize: 14, fontWeight: "800" },
    emptyState: {
        alignItems: "center",
        justifyContent: "center",
        paddingVertical: 28,
        paddingHorizontal: 20,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 16,
        gap: 9,
    },
    emptyText: {
        color: colors.textMuted,
        fontSize: 13,
        fontWeight: "700",
        textAlign: "center",
        lineHeight: 19,
    },
    retryButton: {
        backgroundColor: colors.primary,
        borderRadius: 9,
        paddingHorizontal: 13,
        paddingVertical: 8,
    },
    retryText: { color: colors.white, fontSize: 12, fontWeight: "800" },
});
