import { Alert, Linking } from "react-native";

// Loaded only when supported; see nativeFeatures.
const imagePicker = () => require("expo-image-picker") as typeof import("expo-image-picker");

/**
 * Opens the photo library; null if they cancel. Needs no permission prompt.
 * Only call this when HAS_IMAGE_PICKER is true.
 */
export async function pickPhoto(): Promise<string | null> {
  const picked = await imagePicker().launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.8 });
  return picked.canceled ? null : (picked.assets[0]?.uri ?? null);
}

/**
 * Opens the camera; null if they cancel or haven't allowed it. Only call this
 * when HAS_IMAGE_PICKER is true.
 */
export async function takePhoto(): Promise<string | null> {
  const { requestCameraPermissionsAsync, launchCameraAsync } = imagePicker();
  const permission = await requestCameraPermissionsAsync();
  if (!permission.granted) {
    Alert.alert("Camera is off", "Turn on camera access in Settings to take a photo.", [
      { text: "Not now", style: "cancel" },
      { text: "Open Settings", onPress: () => void Linking.openSettings() },
    ]);
    return null;
  }
  const taken = await launchCameraAsync({ mediaTypes: ["images"], quality: 0.8 });
  return taken.canceled ? null : (taken.assets[0]?.uri ?? null);
}
