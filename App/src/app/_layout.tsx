import { Stack } from "expo-router";
import { StatusBar } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AuthProvider } from "../auth/AuthContext";
import { colors } from "../theme/colors";

export default function RootLayout() {
    return (
        <AuthProvider>
            <StatusBar
                barStyle="dark-content"
                backgroundColor={colors.background}
                translucent={false}
            />
            <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
                <Stack>
                    <Stack.Screen
                        name="index"
                        options={{ headerShown: false }}
                    />
                    <Stack.Screen
                        name="login"
                        options={{ headerShown: false }}
                    />
                    <Stack.Screen
                        name="signup"
                        options={{ headerShown: false }}
                    />
                    <Stack.Screen
                        name="(tabs)"
                        options={{ headerShown: false }}
                    />
                    <Stack.Screen
                        name="post/[id]"
                        options={{ headerShown: false }}
                    />
                    <Stack.Screen
                        name="user/[id]"
                        options={{ headerShown: false }}
                    />
                </Stack>
            </SafeAreaView>
        </AuthProvider>
    );
}
