import { requireOptionalNativeModule } from "expo";

/**
 * Importing expo-audio crashes an app that was built without it (like our
 * older development build). Check this first, and only require() the package
 * when it's true. Never import them at the top of a
 * screen or shared component.
 */
export const HAS_AUDIO = requireOptionalNativeModule("ExpoAudio") !== null;
/**
 * Song search needs no native code, so it works in every build. Only playing a
 * song's preview needs HAS_AUDIO.
 */
export const SONGS_ENABLED = true;
