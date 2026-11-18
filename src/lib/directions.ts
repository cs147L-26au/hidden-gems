import { Linking, Platform } from "react-native";

import type { Coordinates } from "@/data/types";

/**
 * Opens walking directions to a coordinate in the platform maps app.
 * Only coordinates are passed, never the place name, so a locked gem's
 * location label stays hidden.
 */
export function openWalkingDirections({ latitude, longitude }: Coordinates): void {
  const destination = `${latitude},${longitude}`;
  const url =
    Platform.OS === "ios"
      ? `maps://?daddr=${destination}&dirflg=w`
      : `https://www.google.com/maps/dir/?api=1&destination=${destination}&travelmode=walking`;
  void Linking.openURL(url);
}
