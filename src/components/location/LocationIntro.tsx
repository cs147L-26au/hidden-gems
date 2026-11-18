import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { UserLocationDot } from "@/components/map/UserLocationDot";
import { useLocation } from "@/hooks/useLocation";
import { colors } from "@/theme/colors";

const INTRO_SHOWN_KEY = "hidden-gems:location-intro-shown";

/**
 * One-time explanation shown on first launch when location isn't already
 * granted. "Allow location" triggers the system foreground prompt; "Not
 * now" keeps browsing on the Stanford fallback. Either way the flag is
 * stored so it never shows again; the map banner offers a later path.
 */
export function LocationIntro() {
  const insets = useSafeAreaInsets();
  const { status, requestPermission } = useLocation();
  const [introShown, setIntroShown] = useState<boolean | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(INTRO_SHOWN_KEY)
      .then((value) => setIntroShown(value === "1"))
      .catch(() => setIntroShown(true));
  }, []);

  const markShown = () => {
    setIntroShown(true);
    void AsyncStorage.setItem(INTRO_SHOWN_KEY, "1").catch(() => {});
  };

  // Wait for both the stored flag and the permission check; skip entirely
  // if location is already allowed.
  const alreadyGranted = status === "locating" || status === "ready" || status === "unavailable";
  if (introShown !== false || status === "checking" || alreadyGranted) return null;

  return (
    <View style={styles.backdrop} accessibilityViewIsModal>
      <View style={[styles.card, { marginBottom: insets.bottom + 16 }]}>
        <View style={styles.dotWrap}>
          <UserLocationDot />
        </View>
        <Text style={styles.title} accessibilityRole="header">
          Find gems near you
        </Text>
        <Text style={styles.body}>
          Hidden Gems uses your location to show where you are on the map and to check whether
          you're close enough to collect a gem. It's only used while the app is open.
        </Text>
        <Pressable
          style={({ pressed }) => [styles.primary, pressed && styles.pressed]}
          onPress={() => {
            markShown();
            void requestPermission();
          }}
          accessibilityRole="button"
        >
          <Text style={styles.primaryText}>Allow location</Text>
        </Pressable>
        <Pressable
          style={({ pressed }) => [styles.secondary, pressed && styles.pressed]}
          onPress={markShown}
          accessibilityRole="button"
        >
          <Text style={styles.secondaryText}>Not now</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    justifyContent: "flex-end",
    paddingHorizontal: 16,
    backgroundColor: "rgba(16,14,30,0.55)",
  },
  card: {
    backgroundColor: colors.cream,
    borderRadius: 24,
    padding: 22,
    gap: 12,
  },
  dotWrap: {
    alignSelf: "center",
    width: 56,
    height: 56,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 28,
    backgroundColor: "#E3EDFF",
  },
  title: {
    fontSize: 22,
    fontWeight: "800",
    color: colors.ink,
    textAlign: "center",
  },
  body: {
    fontSize: 16,
    lineHeight: 23,
    color: colors.inkMuted,
    textAlign: "center",
  },
  primary: {
    marginTop: 6,
    minHeight: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
    backgroundColor: colors.purple,
  },
  primaryText: {
    color: "#ffffff",
    fontSize: 17,
    fontWeight: "800",
  },
  secondary: {
    minHeight: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryText: {
    color: colors.tagText,
    fontSize: 16,
    fontWeight: "700",
  },
  pressed: {
    opacity: 0.8,
  },
});
