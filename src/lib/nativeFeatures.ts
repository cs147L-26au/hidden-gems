import { requireOptionalNativeModule } from "expo";

/**
 * Importing expo-audio or expo-image-picker crashes an app that was built
 * without them (like our older development build). Check these first, and only
 * require() the packages when they're true. Never import them at the top of a
 * screen or shared component.
 */
export const HAS_AUDIO = requireOptionalNativeModule("ExpoAudio") !== null;
export const HAS_IMAGE_PICKER = requireOptionalNativeModule("ExponentImagePicker") !== null;
/**
 * Song search needs no native code, so it works in every build. Only playing a
 * song's preview needs HAS_AUDIO.
 */
export const SONGS_ENABLED = true;
