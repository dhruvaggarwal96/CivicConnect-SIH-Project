type Coordinates = { latitude: number; longitude: number };
type LocationState = "loading" | "ready" | "denied" | "error";

export function LocationMapPreview(props: {
  coordinates: Coordinates | null;
  locationState: LocationState;
  locationLabel: string;
}): React.JSX.Element;
