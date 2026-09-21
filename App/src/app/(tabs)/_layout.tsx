import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { Redirect, Tabs } from "expo-router";
import { ActivityIndicator, View } from "react-native";
import { useAuth } from "../../auth/AuthContext";
import { colors } from "../../theme/colors";

export default function TabLayout() {
    const { token, isRestoring } = useAuth();

    if (isRestoring) {
        return (
            <View style={styles.loading}>
                <ActivityIndicator color={colors.primary} />
            </View>
        );
    }

    if (!token) {
        return <Redirect href="/login" />;
    }

    return (
        <Tabs
            screenOptions={{
                headerShown: false,
                tabBarActiveTintColor: colors.white,
                tabBarInactiveTintColor: "rgba(255, 255, 255, 0.72)",
                tabBarStyle: {
                    backgroundColor: colors.secondary,
                    borderTopWidth: 1,
                    borderTopColor: "rgba(255, 255, 255, 0.12)",
                    height: 82,
                    paddingBottom: 10,
                    paddingTop: 8,
                    shadowColor: colors.indianBlue,
                    shadowOpacity: 0.16,
                    shadowRadius: 12,
                    elevation: 8,
                },
                tabBarLabelStyle: {
                    fontSize: 11,
                    fontWeight: "700",
                    color: "rgba(255, 255, 255, 0.78)",
                },
                tabBarItemStyle: {
                    gap: 4,
                    backgroundColor: "rgba(255, 255, 255, 0.08)",
                    borderWidth: 1,
                    borderColor: "rgba(255, 255, 255, 0.08)",
                    borderRadius: 14,
                    marginHorizontal: 3,
                    marginVertical: 5,
                },
            }}
        >
            <Tabs.Screen
                name="index"
                options={{
                    title: "Home",
                    tabBarIcon: ({ size }) => (
                        <View style={styles.iconCircle}>
                            <MaterialCommunityIcons
                                name="home"
                                size={size - 2}
                                color={colors.white}
                            />
                        </View>
                    ),
                }}
            />
            <Tabs.Screen
                name="search"
                options={{
                    title: "Search",
                    tabBarIcon: ({ size }) => (
                        <View style={styles.iconCircle}>
                            <MaterialCommunityIcons
                                name="magnify"
                                size={size - 2}
                                color={colors.white}
                            />
                        </View>
                    ),
                }}
            />
            <Tabs.Screen
                name="add-new"
                options={{
                    title: "Add New",
                    tabBarIcon: ({ size }) => (
                        <View style={[styles.iconCircle, styles.addIconCircle]}>
                            <MaterialCommunityIcons
                                name="plus"
                                size={size}
                                color={colors.white}
                            />
                        </View>
                    ),
                    tabBarIconStyle: styles.addIcon,
                    tabBarLabelStyle: [styles.label, styles.addLabel],
                }}
            />
            <Tabs.Screen
                name="leaderboard"
                options={{
                    title: "Leaderboard",
                    tabBarIcon: ({ size }) => (
                        <View style={styles.iconCircle}>
                            <MaterialCommunityIcons
                                name="trophy"
                                size={size - 2}
                                color={colors.white}
                            />
                        </View>
                    ),
                }}
            />
            <Tabs.Screen
                name="profile"
                options={{
                    title: "Profile",
                    tabBarIcon: ({ size }) => (
                        <View style={styles.iconCircle}>
                            <MaterialCommunityIcons
                                name="account"
                                size={size - 2}
                                color={colors.white}
                            />
                        </View>
                    ),
                }}
            />
        </Tabs>
    );
}

const styles = {
    loading: {
        flex: 1,
        backgroundColor: colors.background,
        alignItems: "center" as const,
        justifyContent: "center" as const,
    },
    iconCircle: {
        width: 34,
        height: 34,
        borderRadius: 17,
        alignItems: "center" as const,
        justifyContent: "center" as const,
    },
    addIconCircle: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: colors.highlight,
    },
    addIcon: {
        marginTop: -6,
    },
    label: {
        fontSize: 11,
        fontWeight: "700" as const,
        color: colors.white,
    },
    addLabel: {
        marginTop: 9,
    },
};
