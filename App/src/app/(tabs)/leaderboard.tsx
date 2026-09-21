import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
    ActivityIndicator,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";
import {
    getAreaLeaderboard,
    getProblemLeaderboard,
    getUserLeaderboard,
    LeaderboardEntry,
} from "../../api/civic";
import { colors } from "../../theme/colors";

type Board = "User" | "Area" | "Problem";
const boardDetails = {
    User: {
        subtitle: "Residents ranked by reports solved by municipal teams",
        icon: "account-star-outline" as const,
        load: getUserLeaderboard,
    },
    Area: {
        subtitle: "Cities ranked by total citizen reports",
        icon: "map-marker-radius-outline" as const,
        load: getAreaLeaderboard,
    },
    Problem: {
        subtitle: "Civic reports with the strongest community support",
        icon: "check-decagram-outline" as const,
        load: getProblemLeaderboard,
    },
};

export default function LeaderboardScreen() {
    const router = useRouter();
    const [selectedBoard, setSelectedBoard] = useState<Board>("User");
    const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const board = boardDetails[selectedBoard];

    useEffect(() => {
        let active = true;
        const load = async () => {
            setIsLoading(true);
            setError(null);
            try {
                const nextEntries = await board.load();
                if (active) setEntries(nextEntries);
            } catch (caught) {
                if (active)
                    setError(
                        caught instanceof Error
                            ? caught.message
                            : "Unable to load the leaderboard.",
                    );
            } finally {
                if (active) setIsLoading(false);
            }
        };
        void load();
        return () => {
            active = false;
        };
    }, [board]);

    const topValue = useMemo(
        () => Math.max(1, ...entries.map((entry) => entry.value)),
        [entries],
    );

    return (
        <View style={styles.container}>
            <ScrollView
                contentContainerStyle={styles.content}
                showsVerticalScrollIndicator={false}
            >
                <Text style={styles.kicker}>Community impact</Text>
                <Text style={styles.title}>Leaderboard</Text>
                <Text style={styles.subtitle}>{board.subtitle}</Text>
                <View style={styles.selector}>
                    {(Object.keys(boardDetails) as Board[]).map((name) => (
                        <Pressable
                            key={name}
                            onPress={() => setSelectedBoard(name)}
                            style={[
                                styles.selectorButton,
                                selectedBoard === name &&
                                    styles.selectorButtonActive,
                            ]}
                        >
                            <Text
                                style={[
                                    styles.selectorText,
                                    selectedBoard === name &&
                                        styles.selectorTextActive,
                                ]}
                            >
                                {name}
                            </Text>
                        </Pressable>
                    ))}
                </View>
                <View style={styles.boardHeader}>
                    <View style={styles.boardIcon}>
                        <MaterialCommunityIcons
                            name={board.icon}
                            size={24}
                            color={colors.primary}
                        />
                    </View>
                    <View>
                        <Text style={styles.boardTitle}>
                            {selectedBoard} leaderboard
                        </Text>
                        <Text style={styles.boardHint}>
                            Live CivicConnect data
                        </Text>
                    </View>
                </View>
                {isLoading ? (
                    <View style={styles.emptyState}>
                        <ActivityIndicator color={colors.primary} />
                    </View>
                ) : null}
                {!isLoading && error ? (
                    <View style={styles.emptyState}>
                        <Text style={styles.errorText}>{error}</Text>
                    </View>
                ) : null}
                {!isLoading && !error && entries.length === 0 ? (
                    <View style={styles.emptyState}>
                        <Text style={styles.emptyText}>
                            No ranked reports yet.
                        </Text>
                    </View>
                ) : null}
                {entries.map((entry) => {
                    const content = (
                        <>
                            <View
                                style={[
                                    styles.rank,
                                    entry.rank === 1 && styles.rankFirst,
                                ]}
                            >
                                <Text
                                    style={[
                                        styles.rankText,
                                        entry.rank === 1 &&
                                            styles.rankTextFirst,
                                    ]}
                                >
                                    {entry.rank}
                                </Text>
                            </View>
                            <View style={styles.entryInfo}>
                                <Text
                                    style={styles.entryName}
                                    numberOfLines={1}
                                >
                                    {entry.name}
                                </Text>
                                <Text
                                    style={styles.entryDetail}
                                    numberOfLines={1}
                                >
                                    {entry.detail}
                                </Text>
                                <View style={styles.graphTrack}>
                                    <View
                                        style={[
                                            styles.graphFill,
                                            {
                                                width: `${Math.max(12, (entry.value / topValue) * 100)}%`,
                                            },
                                        ]}
                                    />
                                </View>
                            </View>
                            <Text style={styles.entryScore}>{entry.score}</Text>
                            {entry.problemId ? (
                                <MaterialCommunityIcons
                                    name="chevron-right"
                                    size={20}
                                    color={colors.textSubtle}
                                />
                            ) : null}
                        </>
                    );
                    return entry.problemId ? (
                        <Pressable
                            key={`${entry.rank}-${entry.name}`}
                            style={styles.entryCard}
                            onPress={() =>
                                router.push({
                                    pathname: "/post/[id]",
                                    params: { id: String(entry.problemId) },
                                })
                            }
                        >
                            {content}
                        </Pressable>
                    ) : (
                        <View
                            key={`${entry.rank}-${entry.name}`}
                            style={styles.entryCard}
                        >
                            {content}
                        </View>
                    );
                })}
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    content: { paddingHorizontal: 16, paddingTop: 22, paddingBottom: 28 },
    kicker: {
        color: colors.primary,
        fontSize: 12,
        fontWeight: "800",
        letterSpacing: 1,
        textTransform: "uppercase",
        marginBottom: 4,
    },
    title: { fontSize: 30, fontWeight: "800", color: colors.text },
    subtitle: {
        color: colors.textMuted,
        fontSize: 14,
        lineHeight: 21,
        marginTop: 6,
        marginBottom: 20,
    },
    selector: {
        flexDirection: "row",
        backgroundColor: colors.secondarySoft,
        borderRadius: 12,
        padding: 4,
        marginBottom: 22,
    },
    selectorButton: {
        flex: 1,
        alignItems: "center",
        borderRadius: 9,
        paddingVertical: 10,
    },
    selectorButtonActive: { backgroundColor: colors.surface, elevation: 2 },
    selectorText: { color: colors.textMuted, fontSize: 13, fontWeight: "700" },
    selectorTextActive: { color: colors.primary },
    boardHeader: {
        flexDirection: "row",
        alignItems: "center",
        marginBottom: 12,
    },
    boardIcon: {
        width: 46,
        height: 46,
        borderRadius: 14,
        backgroundColor: colors.primarySoft,
        alignItems: "center",
        justifyContent: "center",
        marginRight: 12,
    },
    boardTitle: { color: colors.text, fontSize: 17, fontWeight: "800" },
    boardHint: { color: colors.textSubtle, fontSize: 12, marginTop: 3 },
    entryCard: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: colors.surface,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: colors.border,
        padding: 14,
        marginBottom: 10,
    },
    rank: {
        width: 30,
        height: 30,
        borderRadius: 10,
        backgroundColor: colors.secondarySoft,
        alignItems: "center",
        justifyContent: "center",
        marginRight: 12,
    },
    rankFirst: { backgroundColor: colors.secondary },
    rankText: { color: colors.secondary, fontSize: 14, fontWeight: "800" },
    rankTextFirst: { color: colors.white },
    entryInfo: { flex: 1 },
    entryName: { color: colors.text, fontSize: 14, fontWeight: "800" },
    entryDetail: { color: colors.textSubtle, fontSize: 12, marginTop: 3 },
    graphTrack: {
        height: 6,
        backgroundColor: colors.secondarySoft,
        borderRadius: 3,
        overflow: "hidden",
        marginTop: 9,
    },
    graphFill: {
        height: "100%",
        backgroundColor: colors.accent,
        borderRadius: 3,
    },
    entryScore: {
        color: colors.primary,
        fontSize: 12,
        fontWeight: "800",
        textAlign: "right",
        marginLeft: 8,
        maxWidth: 74,
    },
    emptyState: {
        padding: 24,
        backgroundColor: colors.surface,
        borderRadius: 14,
        alignItems: "center",
    },
    emptyText: { color: colors.textMuted, fontSize: 13, fontWeight: "700" },
    errorText: {
        color: colors.error,
        fontSize: 13,
        textAlign: "center",
        lineHeight: 20,
    },
});
