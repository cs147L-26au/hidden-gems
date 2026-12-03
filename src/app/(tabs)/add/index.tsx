import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import MapView from "react-native-maps";
import type { Region } from "react-native-maps";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Path } from "react-native-svg";

import {
  AddFlowActionBar,
  AddFlowHeader,
  addStyles,
  CHROME_MAX_SCALE,
  DarkTextInput,
  Field,
} from "@/components/add/AddFlowChrome";
import { RecenterIcon } from "@/components/icons/NavIcons";
import { GEM_PURPLE } from "@/components/icons/GemStateIcon";
import { LABEL_MAX, locationStepBlocker, stepHref, useAddGemDraft } from "@/context/AddGemDraftContext";
import type { Coordinates } from "@/data/types";
import { useLocation } from "@/hooks/useLocation";
import { formatCoords, lookUpAddress } from "@/lib/address";
import { distanceMeters } from "@/lib/distance";
import { draftHasChanges } from "@/lib/draftGem";
import { LIGHT_MAP_STYLE } from "@/lib/lightMapStyle";
import { FALLBACK_COORDS } from "@/lib/locationConfig";

/** Close enough to tell one storefront from the next. */
const PICK_DELTA = 0.004;
const PIN_HEIGHT = 46;
const GEOCODE_DEBOUNCE_MS = 600;
/** Skip a fresh lookup for nudges smaller than this. */
const REGEOCODE_METERS = 8;

function regionAround(coords: Coordinates): Region {
  return { ...coords, latitudeDelta: PICK_DELTA, longitudeDelta: PICK_DELTA };
}

/** The spot marker: fixed at the map's center, its tip on the chosen point. */
function CenterPin({ lifted }: { lifted: boolean }) {
  return (
    <View style={styles.pinWrap} pointerEvents="none">
      <View style={{ transform: [{ translateY: lifted ? -8 : 0 }] }}>
        <Svg width={36} height={PIN_HEIGHT} viewBox="0 0 36 46">
          <Path
            d="M18 45C18 45 33 28.5 33 17.5C33 8.94 26.28 2 18 2C9.72 2 3 8.94 3 17.5C3 28.5 18 45 18 45Z"
            fill={GEM_PURPLE}
            stroke="#ffffff"
            strokeWidth={3}
          />
          <Circle cx={18} cy={17.5} r={6} fill="#ffffff" />
        </Svg>
      </View>
      {/* Shadow dot marks the exact point, and stays put while the pin lifts. */}
      <View style={[styles.pinShadow, lifted && styles.pinShadowLifted]} />
    </View>
  );
}

export default function AddLocationStep() {
  const { draftId } = useAddGemDraft();
  // A new draft remounts the step, so the map and pin start over too.
  return <LocationStep key={draftId} />;
}

function LocationStep() {
  const insets = useSafeAreaInsets();
  const { draft, editing, update } = useAddGemDraft();
  const { status, coords: userCoords, requestPermission } = useLocation();
  const mapRef = useRef<MapView>(null);
  const [moving, setMoving] = useState(false);
  const [lookingUp, setLookingUp] = useState(false);
  const userMovedMapRef = useRef(false);
  // An address that's already filled in (when editing) doesn't need looking up again.
  const lastLookupRef = useRef<Coordinates | null>(draft.address ? draft.coords : null);

  // Start where the draft left off, else on the user, else campus.
  const [initialRegion] = useState<Region>(() =>
    regionAround(draft.coords ?? userCoords ?? FALLBACK_COORDS)
  );

  useEffect(() => {
    if (!draft.coords) update({ coords: { latitude: initialRegion.latitude, longitude: initialRegion.longitude } });
    // Only on mount: seed the draft with wherever the map opened.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A first fix that arrives after opening moves the pin to the user,
  // unless they've already started picking a spot themselves.
  const hadUserCoordsRef = useRef(!!userCoords || !!draft.coords);
  useEffect(() => {
    if (!userCoords || hadUserCoordsRef.current) return;
    hadUserCoordsRef.current = true;
    if (!userMovedMapRef.current && !draft.locationLabel) {
      mapRef.current?.animateToRegion(regionAround(userCoords));
    }
  }, [userCoords, draft.locationLabel]);

  // Look up the address once the pin settles.
  const spot = draft.coords;
  useEffect(() => {
    if (!spot) return;
    const last = lastLookupRef.current;
    if (last && distanceMeters(last, spot) < REGEOCODE_METERS && draft.address !== null) {
      // Moving back may have just cancelled a lookup; don't leave its spinner on.
      setLookingUp(false);
      return;
    }

    let cancelled = false;
    setLookingUp(true);
    const timer = setTimeout(() => {
      void lookUpAddress(spot).then((address) => {
        if (cancelled) return;
        lastLookupRef.current = spot;
        update({ address });
        setLookingUp(false);
      });
    }, GEOCODE_DEBOUNCE_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // draft.address is read only to skip redundant lookups.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spot, update]);

  const handleRegionChangeComplete = (region: Region) => {
    setMoving(false);
    const next = { latitude: region.latitude, longitude: region.longitude };
    if (draft.coords && distanceMeters(draft.coords, next) < 0.5) return;
    const last = lastLookupRef.current;
    const addressStillFits = !!last && distanceMeters(last, next) < REGEOCODE_METERS;
    // Drop an outdated address now, so the gem can't post with it mid-lookup.
    update(addressStillFits ? { coords: next } : { coords: next, address: null });
  };

  const cancelEditing = useCallback(() => {
    if (!editing || !draftHasChanges(draft, editing)) {
      router.back();
      return;
    }
    Alert.alert("Discard changes?", "Your post will stay the way it was.", [
      { text: "Keep editing", style: "cancel" },
      { text: "Discard", style: "destructive", onPress: () => router.back() },
    ]);
  }, [draft, editing]);

  // Android's back button should ask too.
  useFocusEffect(
    useCallback(() => {
      if (!editing) return;
      const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
        cancelEditing();
        return true;
      });
      return () => subscription.remove();
    }, [editing, cancelEditing])
  );

  const locationOff = status === "denied" || status === "undetermined";
  const handleUseMyLocation = () => {
    if (locationOff) {
      void requestPermission();
      return;
    }
    if (!userCoords) return;
    userMovedMapRef.current = true;
    mapRef.current?.animateToRegion(regionAround(userCoords), 500);
  };

  let myLocationLabel = "Use my location";
  if (locationOff) myLocationLabel = "Turn on location";
  else if (!userCoords) myLocationLabel = "Finding you…";

  const blocker = locationStepBlocker(draft);

  let addressText: string;
  if (lookingUp || moving) addressText = "Looking up address…";
  else if (draft.address) addressText = draft.address;
  else addressText = "No street address here. We'll save the coordinates.";

  return (
    <KeyboardAvoidingView
      style={[addStyles.screen, { paddingTop: insets.top }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <AddFlowHeader
        step={1}
        title="Gem Location"
        subtitle="Drag the map to adjust the pin. This is where your friends will unlock your gem."
        onBack={editing ? cancelEditing : undefined}
      />

      <View style={styles.mapCard}>
        <MapView
          ref={mapRef}
          style={StyleSheet.absoluteFill}
          initialRegion={initialRegion}
          showsUserLocation={!!userCoords}
          showsMyLocationButton={false}
          mapType={Platform.OS === "ios" ? "mutedStandard" : "standard"}
          customMapStyle={Platform.OS === "android" ? LIGHT_MAP_STYLE : undefined}
          onPanDrag={() => {
            userMovedMapRef.current = true;
            setMoving(true);
          }}
          onRegionChangeComplete={handleRegionChangeComplete}
          accessibilityLabel="Map. Drag to move the pin."
        />
        <CenterPin lifted={moving} />
        <Pressable
          style={({ pressed }) => [
            styles.myLocation,
            pressed && styles.myLocationPressed,
            !locationOff && !userCoords && styles.myLocationDisabled,
          ]}
          onPress={handleUseMyLocation}
          disabled={!locationOff && !userCoords}
          accessibilityRole="button"
          accessibilityHint={locationOff ? "Asks for location access" : "Moves the pin to where you are"}
        >
          <RecenterIcon size={18} />
          <Text style={styles.myLocationText} maxFontSizeMultiplier={CHROME_MAX_SCALE}>
            {myLocationLabel}
          </Text>
        </Pressable>
      </View>

      <View style={styles.panel}>
        <View style={styles.readout} accessible accessibilityLabel={`Address: ${addressText}. Coordinates: ${spot ? formatCoords(spot) : "none"}`}>
          <View style={styles.readoutText}>
            <Text style={styles.address} numberOfLines={2}>
              {addressText}
            </Text>
            <Text style={styles.coords}>{spot ? formatCoords(spot) : "—"}</Text>
          </View>
          {(lookingUp || moving) && <ActivityIndicator color="#CBA3FF" />}
        </View>

        <Field
          label="Name this spot"
          helper="The spot name is only visible when the gem is unlocked."
          count={{ value: draft.locationLabel.length, max: LABEL_MAX }}
        >
          <DarkTextInput
            value={draft.locationLabel}
            onChangeText={(locationLabel) => update({ locationLabel })}
            placeholder="e.g. Lake Arrowhead, Main Street, or My Secret Spot"
            maxLength={LABEL_MAX}
            returnKeyType="done"
            autoCapitalize="sentences"
            accessibilityLabel="Name this spot"
          />
        </Field>
      </View>

      <AddFlowActionBar
        // Editing covers the tab bar, which otherwise clears the home indicator.
        bottomInset={editing ? insets.bottom : 0}
        hint={blocker}
        label="Continue"
        disabled={!!blocker}
        onPress={() => router.push(stepHref(editing, "details"))}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  mapCard: {
    flex: 1,
    minHeight: 160,
    marginHorizontal: 16,
    borderRadius: 18,
    overflow: "hidden",
    backgroundColor: "#26243A",
  },
  pinWrap: {
    position: "absolute",
    left: "50%",
    top: "50%",
    width: 36,
    marginLeft: -18,
    // Puts the pin's tip on the map's exact center.
    marginTop: -PIN_HEIGHT,
    alignItems: "center",
  },
  pinShadow: {
    width: 8,
    height: 4,
    borderRadius: 4,
    marginTop: -2,
    backgroundColor: "rgba(28,26,58,0.35)",
  },
  pinShadowLifted: {
    width: 12,
    backgroundColor: "rgba(28,26,58,0.25)",
  },
  myLocation: {
    position: "absolute",
    right: 12,
    bottom: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 22,
    backgroundColor: "#ffffff",
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  myLocationPressed: {
    backgroundColor: "#F1E8FF",
  },
  myLocationDisabled: {
    opacity: 0.7,
  },
  myLocationText: {
    color: "#1A1830",
    fontSize: 15,
    fontWeight: "700",
  },
  panel: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 16,
    gap: 14,
  },
  readout: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  readoutText: {
    flex: 1,
    gap: 2,
  },
  address: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "700",
    lineHeight: 21,
  },
  coords: {
    color: "#A9A5C9",
    fontSize: 14,
    fontVariant: ["tabular-nums"],
  },
});
