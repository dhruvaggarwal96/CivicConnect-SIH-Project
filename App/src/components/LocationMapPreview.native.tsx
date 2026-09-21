import {
    ActivityIndicator,
    Platform,
    StyleSheet,
    Text,
    View,
} from "react-native";
import Constants from "expo-constants";
import { colors } from "../theme/colors";

let expoMaps: {
    AppleMaps?: { View: any };
    GoogleMaps?: { View: any };
} | null = null;

try {
    expoMaps = require("expo-maps");
} catch {
    expoMaps = null;
}

type Coordinates = {
    latitude: number;
    longitude: number;
};

type LocationState = "loading" | "ready" | "denied" | "error";

type Props = {
    coordinates: Coordinates | null;
    locationState: LocationState;
    locationLabel: string;
};

export function LocationMapPreview({
    coordinates,
    locationState,
    locationLabel,
}: Props) {
    const NativeGoogleMap = expoMaps?.GoogleMaps?.View;
    const NativeAppleMap = expoMaps?.AppleMaps?.View;
    const hasAndroidMapsKey =
        Constants.expoConfig?.extra?.googleMapsAndroidConfigured === true;

    if (locationState !== "ready" || !coordinates) {
        return (
            <View style={styles.card}>
                <View style={styles.mapShell}>
                    <View style={styles.placeholder}>
                        {locationState === "loading" ? (
                            <>
                                <ActivityIndicator color={colors.primary} />
                                <Text style={styles.placeholderTitle}>
                                    Finding your current location
                                </Text>
                            </>
                        ) : (
                            <>
                                <Text style={styles.placeholderTitle}>
                                    Live map preview unavailable
                                </Text>
                                <Text style={styles.placeholderText}>
                                    Allow location access to pin the report to
                                    your current position.
                                </Text>
                            </>
                        )}
                    </View>
                </View>

                <View style={styles.info}>
                    <Text style={styles.infoLabel}>Detected location</Text>
                    <Text style={styles.infoValue}>{locationLabel}</Text>
                </View>
            </View>
        );
    }

    const cameraPosition = {
        coordinates,
        zoom: 16,
    };

    return (
        <View style={styles.card}>
            <View style={styles.mapShell}>
                {(Platform.OS === "android" &&
                    (!NativeGoogleMap || !hasAndroidMapsKey)) ||
                (Platform.OS !== "android" && !NativeAppleMap) ? (
                    <View style={styles.placeholder}>
                        <Text style={styles.placeholderTitle}>
                            {Platform.OS === "android" && !hasAndroidMapsKey
                                ? "Live map preview is not configured"
                                : "Live map preview requires a development build"}
                        </Text>
                        <Text style={styles.placeholderText}>
                            {Platform.OS === "android" && !hasAndroidMapsKey
                                ? "Add a Google Maps Android SDK key to the mobile app environment and rebuild the app."
                                : "Expo Go does not include the native Expo Maps module. Rebuild the app with a dev client to see the live Google map."}
                        </Text>
                    </View>
                ) : Platform.OS === "android" ? (
                    <NativeGoogleMap
                        style={styles.map}
                        cameraPosition={cameraPosition}
                        markers={[
                            {
                                id: "current-location",
                                coordinates,
                                title: "Your current location",
                            },
                        ]}
                        properties={{
                            isMyLocationEnabled: false,
                            selectionEnabled: false,
                        }}
                        uiSettings={{
                            compassEnabled: false,
                            mapToolbarEnabled: false,
                            myLocationButtonEnabled: false,
                            rotationGesturesEnabled: false,
                            scrollGesturesEnabled: false,
                            scrollGesturesEnabledDuringRotateOrZoom: false,
                            tiltGesturesEnabled: false,
                            zoomControlsEnabled: false,
                            zoomGesturesEnabled: false,
                        }}
                    />
                ) : (
                    <NativeAppleMap
                        style={styles.map}
                        cameraPosition={cameraPosition}
                        annotations={[
                            {
                                id: "current-location",
                                coordinates,
                                title: "Your current location",
                                tintColor: colors.primary,
                            },
                        ]}
                        properties={{
                            isMyLocationEnabled: false,
                            selectionEnabled: false,
                        }}
                    />
                )}
            </View>

            <View style={styles.info}>
                <Text style={styles.infoLabel}>Detected location</Text>
                <Text style={styles.infoValue}>{locationLabel}</Text>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        overflow: "hidden",
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 16,
        marginBottom: 18,
    },
    mapShell: {
        height: 200,
        backgroundColor: colors.map,
    },
    map: {
        flex: 1,
    },
    placeholder: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 24,
        gap: 8,
    },
    placeholderTitle: {
        color: colors.text,
        fontSize: 14,
        fontWeight: "800",
        textAlign: "center",
    },
    placeholderText: {
        color: colors.textMuted,
        fontSize: 12,
        lineHeight: 18,
        textAlign: "center",
    },
    info: {
        flexDirection: "column",
        gap: 4,
        paddingHorizontal: 14,
        paddingVertical: 12,
    },
    infoLabel: {
        color: colors.textMuted,
        fontSize: 11,
        fontWeight: "700",
        textTransform: "uppercase",
        letterSpacing: 0.8,
    },
    infoValue: {
        color: colors.text,
        fontSize: 13,
        fontWeight: "700",
    },
});
