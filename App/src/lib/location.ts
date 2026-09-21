import * as Location from "expo-location";

export type Coordinates = { latitude: number; longitude: number };

export async function getCurrentCoordinates(): Promise<Coordinates> {
    const permission = await Location.requestForegroundPermissionsAsync();
    if (!permission.granted) {
        throw new Error(
            "Location permission is required to show reports near you.",
        );
    }

    let position;
    try {
        position = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.High,
        });
    } catch (error) {
        const cached = await Location.getLastKnownPositionAsync();
        if (!cached) throw error;
        position = cached;
    }
    return {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
    };
}

export async function getAddressForCoordinates(coordinates: Coordinates) {
    const [address] = await Location.reverseGeocodeAsync(coordinates);
    const city =
        address?.city ||
        address?.district ||
        address?.subregion ||
        address?.region ||
        "Current location";
    return {
        city,
        postalPin: address?.postalCode?.replace(/\D/g, "").slice(0, 6) || null,
    };
}
