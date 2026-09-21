import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { CivicProblem, getCitizenProfile, PublicProfile } from "../../api/civic";
import { colors } from "../../theme/colors";

const placeholderAvatar = require("../../../assets/images/react-logo.png");
const placeholderImage = require("../../../assets/images/pothole.jpg");

export default function UserProfileScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [posts, setPosts] = useState<CivicProblem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => { try { const response = await getCitizenProfile(id); if (active) { setProfile(response.profile); setPosts(response.posts); } } finally { if (active) setIsLoading(false); } };
    if (id) void load();
    return () => { active = false; };
  }, [id]);

  if (isLoading) return <View style={styles.emptyState}><ActivityIndicator color={colors.primary} /></View>;
  if (!profile) return <View style={styles.emptyState}><Text style={styles.emptyTitle}>Profile not found</Text><Pressable style={styles.backButton} onPress={() => router.back()}><Text style={styles.backButtonText}>Go back</Text></Pressable></View>;

  return <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
    <Pressable style={styles.backRow} onPress={() => router.back()}><MaterialCommunityIcons name="arrow-left" size={21} color={colors.indianBlue} /><Text style={styles.backText}>Profile</Text></Pressable>
    <View style={styles.profileCard}><Image source={profile.profile_photo_url ? { uri: profile.profile_photo_url } : placeholderAvatar} style={styles.avatar} /><View style={styles.profileCopy}><Text style={styles.name}>{profile.full_name}</Text><Text style={styles.role}>Community reporter</Text></View></View>
    <View style={styles.statsRow}><Stat number={profile.stats.reported_problem_count} label="reports" /><Stat number={profile.stats.solved_problem_count} label="solved" /><Stat number={profile.stats.total_upvotes} label="upvotes received" /></View>
    <Text style={styles.sectionTitle}>Reports by {profile.full_name.split(" ")[0]}</Text>
    {posts.length === 0 ? <View style={styles.emptyList}><Text style={styles.emptyListText}>No public reports yet.</Text></View> : posts.map((post) => <Pressable key={post.id} style={styles.complaintCard} onPress={() => router.push({ pathname: "/post/[id]", params: { id: String(post.id) } })}><Image source={post.image_url ? { uri: post.image_url } : placeholderImage} style={styles.complaintImage} /><View style={styles.complaintCopy}><View style={styles.complaintTopRow}><Text style={styles.category}>{post.category_label}</Text><Text style={styles.status}>{post.status_label}</Text></View><Text style={styles.complaintTitle} numberOfLines={2}>{post.description}</Text><Text style={styles.complaintMeta}>{post.city} · {post.upvote_count} votes</Text></View></Pressable>)}
  </ScrollView>;
}

function Stat({ number, label }: { number: number; label: string }) { return <View style={styles.stat}><Text style={styles.statNumber}>{number}</Text><Text style={styles.statLabel}>{label}</Text></View>; }

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background }, content: { padding: 16, paddingTop: 22, paddingBottom: 34 }, backRow: { flexDirection: "row", alignItems: "center", gap: 7, marginBottom: 22 }, backText: { color: colors.indianBlue, fontSize: 14, fontWeight: "800" }, profileCard: { flexDirection: "row", alignItems: "center", backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 16, padding: 16 }, avatar: { width: 76, height: 76, borderRadius: 38, backgroundColor: colors.primarySoft }, profileCopy: { flex: 1, marginLeft: 14 }, name: { color: colors.text, fontSize: 21, fontWeight: "800" }, role: { color: colors.textMuted, fontSize: 12, marginTop: 4 }, statsRow: { flexDirection: "row", backgroundColor: colors.primary, borderRadius: 15, paddingVertical: 15, marginTop: 14, marginBottom: 24 }, stat: { flex: 1, alignItems: "center", paddingHorizontal: 5 }, statNumber: { color: colors.white, fontSize: 16, fontWeight: "800", textAlign: "center" }, statLabel: { color: colors.white, opacity: 0.78, fontSize: 10, textAlign: "center", marginTop: 4 }, sectionTitle: { color: colors.text, fontSize: 17, fontWeight: "800", marginBottom: 11 }, complaintCard: { flexDirection: "row", backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 14, padding: 10, marginBottom: 10 }, complaintImage: { width: 86, height: 86, borderRadius: 10, backgroundColor: colors.primarySoft }, complaintCopy: { flex: 1, marginLeft: 11 }, complaintTopRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 6, gap: 6 }, category: { color: colors.primary, backgroundColor: colors.primarySoft, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 3, fontSize: 10, fontWeight: "800", textTransform: "uppercase", flexShrink: 1 }, status: { color: colors.secondary, fontSize: 10, fontWeight: "800", textAlign: "right", flexShrink: 1 }, complaintTitle: { color: colors.text, fontSize: 12, lineHeight: 17, fontWeight: "700" }, complaintMeta: { color: colors.textMuted, fontSize: 10, marginTop: 7 }, emptyState: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background, padding: 24, gap: 14 }, emptyTitle: { color: colors.text, fontSize: 20, fontWeight: "800" }, backButton: { backgroundColor: colors.primary, borderRadius: 10, paddingHorizontal: 18, paddingVertical: 12 }, backButtonText: { color: colors.white, fontWeight: "800" }, emptyList: { backgroundColor: colors.surface, borderRadius: 14, padding: 20, alignItems: "center" }, emptyListText: { color: colors.textMuted, fontSize: 13, fontWeight: "700" },
});
