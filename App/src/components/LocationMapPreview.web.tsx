import { StyleSheet, Text, View } from "react-native";
import { colors } from "../theme/colors";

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
    const coordinateText = coordinates
        ? `${coordinates.latitude.toFixed(4)}, ${coordinates.longitude.toFixed(4)}`
        : "Waiting for device location";

    return (
        <View style={styles.card}>
            <View style={styles.mapShell}>
                <View style={styles.placeholder}>
                    <Text style={styles.placeholderTitle}>
                        {locationState === "ready"
                            ? "Live map available on Android and iOS"
                            : "Map preview is loading"}
                    </Text>
                    <Text style={styles.placeholderText}>
                        {locationState === "ready"
                            ? `This build uses a native map view for the live preview. ${coordinateText}`
                            : "Allow location access to pin the report to your current position."}
                    </Text>
                </View>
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
