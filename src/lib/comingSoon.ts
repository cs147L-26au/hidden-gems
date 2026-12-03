import { Alert } from "react-native";

/** For features that need a newer build of the app than the one installed. */
export function comingSoon(feature: string) {
  Alert.alert("Coming soon", `${feature} will work after the next app update.`);
}
