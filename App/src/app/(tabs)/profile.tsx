import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Image,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";
import {
    CivicProblem,
    getMyPosts,
    getMyProfile,
    Profile,
    updateMyProfile,
} from "../../api/civic";
import { ApiError } from "../../api/client";
import { useAuth } from "../../auth/AuthContext";
import { colors } from "../../theme/colors";

const placeholderAvatar = require("../../../assets/images/profile.jpg");

export default function ProfileScreen() {
    const router = useRouter();
    const { endSession, token } = useAuth();
    const [profile, setProfile] = useState<Profile | null>(null);
    const [posts, setPosts] = useState<CivicProblem[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isEditing, setIsEditing] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [form, setForm] = useState({
        fullName: "",
        email: "",
        phone: "",
        postalPin: "",
    });

    const loadProfile = useCallback(async () => {
        if (!token) {
            router.replace("/login");
            return;
        }
        setIsLoading(true);
        try {
            const [profileResponse, postsResponse] = await Promise.all([
                getMyProfile(),
                getMyPosts(),
            ]);
            setProfile(profileResponse.profile);
            setPosts(postsResponse.posts);
            setForm({
                fullName: profileResponse.profile.full_name,
                email: profileResponse.profile.email,
                phone: profileResponse.profile.phone,
                postalPin: profileResponse.profile.postal_pin,
            });
        } catch (caught) {
            Alert.alert(
                "Could not load profile",
                caught instanceof ApiError
                    ? caught.message
                    : "Please try again.",
            );
        } finally {
            setIsLoading(false);
        }
    }, [router, token]);

    useFocusEffect(
        useCallback(() => {
            void loadProfile();
        }, [loadProfile]),
    );

    const saveProfile = async () => {
        const nameParts = form.fullName.trim().split(/\s+/).filter(Boolean);
        if (nameParts.length < 2) {
            Alert.alert("Name required", "Enter your first and last name.");
            return;
        }
        setIsSaving(true);
        try {
            const response = await updateMyProfile({
                first_name: nameParts[0],
                middle_name: nameParts.slice(1, -1).join(" "),
                last_name: nameParts[nameParts.length - 1],
                email: form.email.trim(),
                phone: form.phone.trim().replace(/[\s()-]/g, ""),
                postal_pin: form.postalPin.trim(),
            });
            setProfile(response.profile);
            setForm({
                fullName: response.profile.full_name,
                email: response.profile.email,
                phone: response.profile.phone,
                postalPin: response.profile.postal_pin,
            });
            setIsEditing(false);
        } catch (caught) {
            Alert.alert(
                "Could not save profile",
                caught instanceof ApiError
                    ? caught.message
                    : "Please check your details and try again.",
            );
        } finally {
            setIsSaving(false);
        }
    };

    const signOut = async () => {
        await endSession();
        router.replace("/");
    };
    const solvedCount = posts.filter((post) => post.status === "solved").length;

    if (isLoading || !profile)
        return (
            <View style={styles.loading}>
                <ActivityIndicator color={colors.primary} />
            </View>
        );

    return (
        <ScrollView
            style={styles.container}
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
        >
            <View style={styles.titleRow}>
                <View>
                    <Text style={styles.kicker}>Your civic profile</Text>
                    <Text style={styles.title}>Profile</Text>
                </View>
                <Pressable
                    style={styles.logoutButton}
                    onPress={() => void signOut()}
                >
                    <MaterialCommunityIcons
                        name="logout"
                        size={17}
                        color={colors.primary}
                    />
                    <Text style={styles.logoutText}>Log out</Text>
                </Pressable>
            </View>
            <View style={styles.profileCard}>
                <Image
                    source={
                        profile.profile_photo_url
                            ? { uri: profile.profile_photo_url }
                            : placeholderAvatar
                    }
                    style={styles.avatar}
                />
                <View style={styles.profileInfo}>
                    <Text style={styles.name}>{profile.full_name}</Text>
                    <Text style={styles.role}>Community resident</Text>
                    <View style={styles.locationRow}>
                        <MaterialCommunityIcons
                            name="map-marker-outline"
                            size={15}
                            color={colors.secondary}
                        />
                        <Text style={styles.location}>
                            PIN {profile.postal_pin}
                        </Text>
                    </View>
                </View>
                <View style={styles.countBadge}>
                    <Text style={styles.count}>
                        {profile.stats.reported_problem_count}
                    </Text>
                    <Text style={styles.countLabel}>reports</Text>
                </View>
            </View>
            <Pressable
                style={styles.editButton}
                onPress={() =>
                    isEditing ? void saveProfile() : setIsEditing(true)
                }
                disabled={isSaving}
            >
                <MaterialCommunityIcons
                    name={isEditing ? "check" : "pencil-outline"}
                    size={16}
                    color={colors.primary}
                />
                {isSaving ? (
                    <ActivityIndicator color={colors.primary} />
                ) : (
                    <Text style={styles.editButtonText}>
                        {isEditing ? "Save profile" : "Edit profile"}
                    </Text>
                )}
            </Pressable>
            {isEditing ? (
                <View style={styles.editPanel}>
                    <EditableField
                        label="Full name"
                        value={form.fullName}
                        onChangeText={(fullName) =>
                            setForm((current) => ({ ...current, fullName }))
                        }
                    />
                    <EditableField
                        label="Email"
                        value={form.email}
                        autoCapitalize="none"
                        keyboardType="email-address"
                        onChangeText={(email) =>
                            setForm((current) => ({ ...current, email }))
                        }
                    />
                    <EditableField
                        label="Phone"
                        value={form.phone}
                        keyboardType="phone-pad"
                        onChangeText={(phone) =>
                            setForm((current) => ({ ...current, phone }))
                        }
                    />
                    <EditableField
                        label="Postal PIN"
                        value={form.postalPin}
                        keyboardType="number-pad"
                        onChangeText={(postalPin) =>
                            setForm((current) => ({
                                ...current,
                                postalPin: postalPin
                                    .replace(/\D/g, "")
                                    .slice(0, 6),
                            }))
                        }
                    />
                </View>
            ) : null}
            <View style={styles.statsRow}>
                <Stat
                    number={profile.stats.reported_problem_count}
                    label="complaints"
                />
                <Stat number={solvedCount} label="solved" />
                <Stat
                    number={profile.stats.total_upvotes}
                    label="upvotes received"
                />
            </View>
            <View style={styles.sectionRow}>
                <Text style={styles.cardTitle}>My complaints</Text>
                <Text style={styles.total}>{posts.length} total</Text>
            </View>
            {posts.length === 0 ? (
                <View style={styles.emptyCard}>
                    <Text style={styles.emptyText}>
                        Your submitted reports will appear here.
                    </Text>
                </View>
            ) : (
                posts.map((complaint) => (
                    <Pressable
                        key={complaint.id}
                        style={styles.complaintCard}
                        onPress={() =>
                            router.push({
                                pathname: "/post/[id]",
                                params: { id: String(complaint.id) },
                            })
                        }
                    >
                        <View style={styles.complaintIcon}>
                            <MaterialCommunityIcons
                                name="alert-circle-outline"
                                size={20}
                                color={colors.primary}
                            />
                        </View>
                        <View style={styles.complaintInfo}>
                            <Text
                                style={styles.complaintTitle}
                                numberOfLines={1}
                            >
                                {complaint.description}
                            </Text>
                            <Text style={styles.complaintMeta}>
                                {complaint.category_label} · {complaint.city}
                            </Text>
                        </View>
                        <View style={styles.complaintActions}>
                            <Text style={styles.status}>
                                {complaint.status_label}
                            </Text>
                            <Text style={styles.voteText}>
                                {complaint.upvote_count} upvotes
                            </Text>
                        </View>
                    </Pressable>
                ))
            )}
        </ScrollView>
    );
}

function EditableField(
    props: { label: string } & React.ComponentProps<typeof TextInput>,
) {
    const { label, ...inputProps } = props;
    return (
        <View>
            <Text style={styles.editLabel}>{label}</Text>
            <TextInput {...inputProps} style={styles.editInput} />
        </View>
    );
}
function Stat({ number, label }: { number: number; label: string }) {
    return (
        <View style={styles.stat}>
            <Text style={styles.statNumber}>{number}</Text>
            <Text style={styles.statLabel}>{label}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    loading: {
        flex: 1,
        backgroundColor: colors.background,
        alignItems: "center",
        justifyContent: "center",
    },
    container: { flex: 1, backgroundColor: colors.background },
    content: { padding: 16, paddingTop: 22, paddingBottom: 30 },
    titleRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "flex-end",
        marginBottom: 18,
    },
    kicker: {
        color: colors.primary,
        fontSize: 12,
        fontWeight: "800",
        letterSpacing: 1,
        textTransform: "uppercase",
        marginBottom: 4,
    },
    title: { color: colors.text, fontSize: 30, fontWeight: "800" },
    logoutButton: {
        flexDirection: "row",
        alignItems: "center",
        gap: 5,
        paddingVertical: 8,
        paddingHorizontal: 10,
        borderWidth: 1,
        borderColor: colors.primary,
        borderRadius: 9,
    },
    logoutText: { color: colors.primary, fontSize: 12, fontWeight: "800" },
    profileCard: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: colors.surface,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: colors.border,
        padding: 14,
        marginBottom: 14,
    },
    avatar: {
        width: 72,
        height: 72,
        borderRadius: 36,
        backgroundColor: colors.secondarySoft,
    },
    profileInfo: { flex: 1, marginLeft: 13 },
    name: { color: colors.text, fontSize: 19, fontWeight: "800" },
    role: { color: colors.textMuted, fontSize: 12, marginTop: 3 },
    locationRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
        marginTop: 7,
    },
    location: { color: colors.secondary, fontSize: 12, fontWeight: "700" },
    countBadge: {
        alignItems: "center",
        backgroundColor: colors.primarySoft,
        borderRadius: 10,
        paddingHorizontal: 10,
        paddingVertical: 7,
    },
    count: { color: colors.primary, fontSize: 17, fontWeight: "800" },
    countLabel: { color: colors.primary, fontSize: 10, fontWeight: "700" },
    editButton: {
        flexDirection: "row",
        minHeight: 42,
        alignItems: "center",
        justifyContent: "center",
        gap: 7,
        borderWidth: 1,
        borderColor: colors.primary,
        borderRadius: 10,
        paddingVertical: 10,
        marginBottom: 14,
    },
    editButtonText: { color: colors.primary, fontSize: 13, fontWeight: "800" },
    editPanel: {
        backgroundColor: colors.surface,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: colors.border,
        padding: 14,
        marginBottom: 14,
    },
    editLabel: {
        color: colors.textMuted,
        fontSize: 12,
        fontWeight: "800",
        marginBottom: 6,
    },
    editInput: {
        color: colors.text,
        backgroundColor: colors.input,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 9,
        paddingHorizontal: 10,
        paddingVertical: 9,
        fontSize: 13,
        marginBottom: 12,
    },
    statsRow: {
        flexDirection: "row",
        backgroundColor: colors.primary,
        borderRadius: 14,
        paddingVertical: 14,
        marginBottom: 22,
    },
    stat: { flex: 1, alignItems: "center", paddingHorizontal: 4 },
    statNumber: { color: colors.white, fontSize: 17, fontWeight: "800" },
    statLabel: {
        color: colors.white,
        opacity: 0.82,
        fontSize: 10,
        textAlign: "center",
        marginTop: 4,
    },
    cardTitle: { color: colors.text, fontSize: 16, fontWeight: "800" },
    sectionRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 10,
    },
    total: { color: colors.textSubtle, fontSize: 12, fontWeight: "700" },
    complaintCard: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: colors.surface,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: colors.border,
        padding: 12,
        marginBottom: 10,
    },
    complaintIcon: {
        width: 40,
        height: 40,
        borderRadius: 12,
        backgroundColor: colors.secondarySoft,
        alignItems: "center",
        justifyContent: "center",
        marginRight: 10,
    },
    complaintInfo: { flex: 1 },
    complaintTitle: { color: colors.text, fontSize: 13, fontWeight: "800" },
    complaintMeta: { color: colors.textSubtle, fontSize: 11, marginTop: 5 },
    complaintActions: { alignItems: "flex-end", gap: 5, marginLeft: 6 },
    status: {
        color: colors.secondary,
        fontSize: 10,
        fontWeight: "800",
        textAlign: "right",
    },
    voteText: { color: colors.textSubtle, fontSize: 10, fontWeight: "700" },
    emptyCard: {
        backgroundColor: colors.surface,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: colors.border,
        padding: 20,
        alignItems: "center",
    },
    emptyText: { color: colors.textMuted, fontSize: 13, fontWeight: "700" },
});
