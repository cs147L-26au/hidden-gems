import { requireOptionalNativeModule } from "expo";
import { File } from "expo-file-system";

/**
 * Importing expo-image-picker crashes an app that was built without it (like
 * our older development build), so check first and only require() it then.
 */
const HAS_PHOTO_PICKER = requireOptionalNativeModule("ExponentImagePicker") !== null;

/**
 * Lets the user choose a picture; null if they cancel. Opens their photo
 * library, or the system file picker (part of every Expo app) when this
 * build doesn't include the photo picker. Neither needs a permission prompt.
 */
export async function pickPhoto(): Promise<string | null> {
  if (HAS_PHOTO_PICKER) {
    const { launchImageLibraryAsync } = require("expo-image-picker") as typeof import("expo-image-picker");
    const picked = await launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.8 });
    return picked.canceled ? null : (picked.assets[0]?.uri ?? null);
  }
  const picked = await File.pickFileAsync({ mimeTypes: "image/*" });
  return picked.canceled ? null : picked.result.uri;
}

/** Where the button will look, so people know where their picture needs to be. */
export const PHOTO_SOURCE_HINT = HAS_PHOTO_PICKER
  ? "Choose one from your photos."
  : "Choose one from your files. On iPhone, save the photo to the Files app first.";
