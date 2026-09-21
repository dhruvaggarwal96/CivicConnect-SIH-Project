import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Linking,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";
import {
    CivicProblem,
    getLocationSuggestions,
    getPlaceProblems,
    LocationSuggestion,
    upvoteProblem,
} from "../../api/civic";
import { ApiError } from "../../api/client";
import { colors } from "../../theme/colors";

export default function SearchScreen() {
    const router = useRouter();
    const [query, setQuery] = useState("");
    const [sessionToken, setSessionToken] = useState<string | undefined>();
    const [suggestions, setSuggestions] = useState<LocationSuggestion[]>([]);
    const [selectedLocation, setSelectedLocation] = useState<{
        name: string;
        address: string;
        latitude: number;
        longitude: number;
    } | null>(null);
    const [problems, setProblems] = useState<CivicProblem[]>([]);
    const [isSearching, setIsSearching] = useState(false);
    const [suggestionError, setSuggestionError] = useState<string | null>(null);

    useEffect(() => {
        const trimmedQuery = query.trim();
        if (trimmedQuery.length < 2) return;
        const timer = setTimeout(async () => {
            try {
                setSuggestionError(null);
                const response = await getLocationSuggestions(
                    trimmedQuery,
                    sessionToken,
                );
                setSessionToken(response.session_token);
                setSuggestions(response.suggestions);
            } catch (caught) {
                setSuggestions([]);
                setSuggestionError(
                    caught instanceof ApiError
                        ? caught.message
                        : "Unable to search locations.",
                );
            }
        }, 350);
        return () => clearTimeout(timer);
    }, [query, sessionToken]);

    const chooseLocation = async (suggestion: LocationSuggestion) => {
        setQuery("");
        setSuggestions([]);
        setSuggestionError(null);
        setIsSearching(true);
        try {
            const response = await getPlaceProblems(
                suggestion.place_id,
                sessionToken,
            );
            setSelectedLocation({
                name: response.place.name || suggestion.primary_text,
                address:
                    response.place.formatted_address || suggestion.description,
                latitude: response.place.latitude,
                longitude: response.place.longitude,
            });
            setProblems(response.problems);
            setSessionToken(undefined);
        } catch (caught) {
            Alert.alert(
                "Could not load local issues",
                caught instanceof ApiError
                    ? caught.message
                    : "Please try again.",
            );
        } finally {
            setIsSearching(false);
        }
    };

    const openGoogleMaps = () => {
        if (!selectedLocation) {
            Alert.alert(
                "Choose a location",
                "Select a result from the location suggestions first.",
            );
            return;
        }
        void Linking.openURL(
            `https://www.google.com/maps/search/?api=1&query=${selectedLocation.latitude},${selectedLocation.longitude}`,
        );
    };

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
                        ? { ...item, ...response.problem }
                        : item,
                ),
            );
        } catch (caught) {
            Alert.alert(
                "Could not record support",
                caught instanceof ApiError
                    ? caught.message
                    : "Please try again.",
            );
        }
    };

    return (
        <View style={styles.container}>
            <Text style={styles.kicker}>Discover nearby</Text>
            <Text style={styles.title}>Search by location</Text>
            <View style={styles.searchCard}>
                <View style={styles.inputRow}>
                    <MaterialCommunityIcons
                        name="map-marker-radius"
                        size={20}
                        color={colors.primary}
                    />
                    <TextInput
                        value={query}
                        onChangeText={(value) => {
                            setQuery(value);
                            if (value.trim().length < 2) {
                                setSuggestions([]);
                                setSuggestionError(null);
                            }
                        }}
                        placeholder="Search city, ward, or area"
                        placeholderTextColor={colors.textSubtle}
                        style={styles.input}
                        autoCapitalize="words"
                        autoCorrect={false}
                    />
                </View>
                {suggestions.length ? (
                    <View style={styles.suggestions}>
                        {suggestions.map((suggestion) => (
                            <Pressable
                                key={suggestion.place_id}
                                style={styles.suggestion}
                                onPress={() => void chooseLocation(suggestion)}
                            >
                                <MaterialCommunityIcons
                                    name="map-marker-outline"
                                    size={18}
                                    color={colors.primary}
                                />
                                <View style={styles.suggestionText}>
                                    <Text style={styles.suggestionTitle}>
                                        {suggestion.primary_text}
                                    </Text>
                                    <Text
                                        style={styles.suggestionDetail}
                                        numberOfLines={1}
                                    >
                                        {suggestion.secondary_text ||
                                            suggestion.description}
                                    </Text>
                                </View>
                            </Pressable>
                        ))}
                        <Text style={styles.googleAttribution}>
                            Powered by Google
                        </Text>
                    </View>
                ) : null}
                {suggestionError ? (
                    <Text style={styles.errorText}>{suggestionError}</Text>
                ) : null}
            </View>

            <View style={styles.mapCard}>
                <View style={styles.mapInfoRow}>
                    <View>
                        <Text style={styles.mapLabel}>
                            Showing issues within 1 km of
                        </Text>
                        <Text style={styles.mapValue} numberOfLines={1}>
                            {selectedLocation?.name ?? "Choose a location"}
                        </Text>
                        {selectedLocation ? (
                            <>
                                <Text style={styles.address} numberOfLines={2}>
                                    {selectedLocation.address}
                                </Text>
                                <Text style={styles.address}>
                                    {selectedLocation.latitude.toFixed(5)},{" "}
                                    {selectedLocation.longitude.toFixed(5)}
                                </Text>
                            </>
                        ) : null}
                    </View>
                    <MaterialCommunityIcons
                        name="google-maps"
                        size={28}
                        color={colors.primary}
                    />
                </View>
            </View>

            <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Nearby civic issues</Text>
                <View style={styles.countBadge}>
                    <Text style={styles.countText}>{problems.length}</Text>
                </View>
            </View>
            <ScrollView
                contentContainerStyle={styles.listContainer}
                showsVerticalScrollIndicator={false}
            >
                {isSearching ? (
                    <View style={styles.emptyState}>
                        <ActivityIndicator color={colors.primary} />
                        <Text style={styles.emptyText}>
                            Loading issues near this location…
                        </Text>
                    </View>
                ) : null}
                {!isSearching && !selectedLocation ? (
                    <View style={styles.emptyState}>
                        <Text style={styles.emptyTitle}>
                            Start with a location
                        </Text>
                        <Text style={styles.emptyText}>
                            Type at least two letters, then select a Google
                            location result.
                        </Text>
                    </View>
                ) : null}
                {!isSearching && selectedLocation && problems.length === 0 ? (
                    <View style={styles.emptyState}>
                        <Text style={styles.emptyTitle}>No nearby issues</Text>
                        <Text style={styles.emptyText}>
                            No CivicConnect reports were found within 1 km of
                            this location.
                        </Text>
                    </View>
                ) : null}
                {problems.map((issue) => (
                    <Pressable
                        key={issue.id}
                        onPress={() =>
                            router.push({
                                pathname: "/post/[id]",
                                params: { id: String(issue.id) },
                            })
                        }
                        style={styles.issueCard}
                    >
                        <View style={styles.issueTopRow}>
                            <View style={styles.locationTag}>
                                <Text style={styles.locationTagText}>
                                    {issue.city}
                                </Text>
                            </View>
                            <View style={styles.statusPill}>
                                <Text style={styles.statusText}>
                                    {issue.status_label}
                                </Text>
                            </View>
                        </View>
                        <Text style={styles.issueTitle}>
                            {issue.category_label} issue
                        </Text>
                        <Text style={styles.issueDescription} numberOfLines={3}>
                            {issue.description}
                        </Text>
                        <View style={styles.issueFooter}>
                            <View style={styles.categoryRow}>
                                <MaterialCommunityIcons
                                    name="map-marker-outline"
                                    size={14}
                                    color={colors.primary}
                                />
                                <Text style={styles.categoryText}>
                                    {Math.round(issue.distance_metres ?? 0)} m
                                    away
                                </Text>
                            </View>
                            <Pressable
                                style={[
                                    styles.voteButton,
                                    issue.has_upvoted &&
                                        styles.voteButtonDisabled,
                                ]}
                                onPress={(event) => {
                                    event.stopPropagation();
                                    void handleUpvote(issue);
                                }}
                            >
                                <MaterialCommunityIcons
                                    name="arrow-up-bold"
                                    size={14}
                                    color={colors.white}
                                />
                                <Text style={styles.voteText}>
                                    {issue.upvote_count}
                                </Text>
                            </Pressable>
                        </View>
                    </Pressable>
                ))}
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
        paddingHorizontal: 16,
        paddingTop: 18,
        paddingBottom: 12,
    },
    kicker: {
        color: colors.primary,
        fontSize: 12,
        fontWeight: "800",
        letterSpacing: 1,
        textTransform: "uppercase",
        marginBottom: 4,
    },
    title: {
        color: colors.text,
        fontSize: 30,
        fontWeight: "800",
        marginBottom: 16,
    },
    searchCard: {
        backgroundColor: colors.surface,
        borderRadius: 18,
        borderWidth: 1,
        borderColor: colors.border,
        padding: 14,
        marginBottom: 16,
        elevation: 3,
    },
    inputRow: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: colors.input,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: colors.border,
        paddingHorizontal: 12,
        paddingVertical: 10,
    },
    input: {
        flex: 1,
        marginLeft: 8,
        color: colors.text,
        fontSize: 15,
        fontWeight: "600",
    },
    suggestions: {
        marginTop: 8,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: colors.border,
        overflow: "hidden",
    },
    suggestion: {
        flexDirection: "row",
        padding: 11,
        alignItems: "center",
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    suggestionText: { flex: 1, marginLeft: 8 },
    suggestionTitle: { color: colors.text, fontSize: 13, fontWeight: "800" },
    suggestionDetail: { color: colors.textMuted, fontSize: 11, marginTop: 2 },
    googleAttribution: {
        color: colors.textSubtle,
        fontSize: 10,
        textAlign: "right",
        paddingHorizontal: 10,
        paddingVertical: 6,
    },
    errorText: {
        color: colors.error,
        fontSize: 12,
        lineHeight: 18,
        marginTop: 10,
    },
    mapsButton: {
        marginTop: 12,
        backgroundColor: colors.secondary,
        borderRadius: 12,
        paddingVertical: 11,
        alignItems: "center",
    },
    mapsButtonDisabled: { opacity: 0.5 },
    mapsButtonText: { color: colors.white, fontSize: 13, fontWeight: "800" },
    mapCard: {
        backgroundColor: colors.surface,
        borderRadius: 20,
        padding: 12,
        borderWidth: 1,
        borderColor: colors.border,
        marginBottom: 18,
        elevation: 3,
    },
    mapBackground: {
        height: 100,
        borderRadius: 16,
        backgroundColor: colors.map,
        overflow: "hidden",
        position: "relative",
    },
    road: {
        position: "absolute",
        backgroundColor: colors.accent,
        opacity: 0.22,
        borderRadius: 20,
    },
    roadOne: {
        width: 220,
        height: 12,
        transform: [{ rotate: "48deg" }],
        left: -25,
        top: 35,
    },
    roadTwo: {
        width: 220,
        height: 12,
        transform: [{ rotate: "-30deg" }],
        right: -25,
        top: 55,
    },
    pinRing: {
        position: "absolute",
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: colors.secondary,
        opacity: 0.16,
        alignItems: "center",
        justifyContent: "center",
        left: "50%",
        top: "50%",
        marginLeft: -28,
        marginTop: -28,
    },
    pinDot: {
        width: 18,
        height: 18,
        borderRadius: 9,
        backgroundColor: colors.primary,
        borderWidth: 4,
        borderColor: colors.white,
    },
    mapInfoRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingTop: 12,
    },
    mapLabel: {
        color: colors.textSubtle,
        fontSize: 11,
        fontWeight: "700",
        textTransform: "uppercase",
        letterSpacing: 0.6,
    },
    mapValue: {
        color: colors.text,
        fontSize: 18,
        fontWeight: "800",
        marginTop: 2,
        maxWidth: 280,
    },
    address: {
        color: colors.textMuted,
        fontSize: 11,
        marginTop: 3,
        maxWidth: 280,
    },
    sectionHeader: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: 10,
    },
    sectionTitle: { color: colors.text, fontSize: 18, fontWeight: "800" },
    countBadge: {
        minWidth: 30,
        backgroundColor: colors.secondary,
        borderRadius: 999,
        paddingHorizontal: 10,
        paddingVertical: 4,
        alignItems: "center",
    },
    countText: { color: colors.white, fontSize: 12, fontWeight: "800" },
    listContainer: { paddingBottom: 20, gap: 12 },
    emptyState: {
        backgroundColor: colors.surface,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: colors.border,
        paddingVertical: 28,
        paddingHorizontal: 20,
        alignItems: "center",
        gap: 8,
    },
    emptyTitle: { color: colors.text, fontSize: 18, fontWeight: "800" },
    emptyText: {
        color: colors.textSubtle,
        fontSize: 13,
        textAlign: "center",
        lineHeight: 20,
    },
    issueCard: {
        backgroundColor: colors.surface,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: colors.border,
        paddingHorizontal: 14,
        paddingVertical: 12,
        elevation: 2,
    },
    issueTopRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 8,
    },
    locationTag: {
        backgroundColor: colors.primarySoft,
        borderRadius: 999,
        paddingHorizontal: 10,
        paddingVertical: 5,
    },
    locationTagText: { color: colors.primary, fontSize: 11, fontWeight: "800" },
    statusPill: {
        backgroundColor: colors.highlight,
        borderRadius: 999,
        paddingHorizontal: 8,
        paddingVertical: 4,
    },
    statusText: { color: colors.textMuted, fontSize: 10, fontWeight: "700" },
    issueTitle: {
        color: colors.text,
        fontSize: 15,
        fontWeight: "800",
        marginBottom: 6,
    },
    issueDescription: {
        color: colors.textMuted,
        fontSize: 13,
        lineHeight: 20,
        marginBottom: 12,
    },
    issueFooter: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
    },
    categoryRow: { flexDirection: "row", alignItems: "center", gap: 4 },
    categoryText: { color: colors.textMuted, fontSize: 12, fontWeight: "700" },
    voteButton: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: colors.secondary,
        borderRadius: 999,
        paddingHorizontal: 12,
        paddingVertical: 6,
        gap: 6,
    },
    voteButtonDisabled: { opacity: 0.6 },
    voteText: { color: colors.white, fontSize: 12, fontWeight: "800" },
});
