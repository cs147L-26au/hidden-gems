import type BottomSheet from "@gorhom/bottom-sheet";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Keyboard, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import MapView, { Marker } from "react-native-maps";
import Reanimated, {
  interpolate,
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
} from "react-native-reanimated";

import { COLLAPSED_SHEET_HEIGHT, GemFeedSheet } from "@/components/map/GemFeedSheet";
import { GemMarker } from "@/components/map/GemMarker";
import { PlaceSearch } from "@/components/map/PlaceSearch";
import { RecenterButton } from "@/components/map/RecenterButton";
import { UserLocationDot } from "@/components/map/UserLocationDot";
import { useGems } from "@/context/GemsContext";
import { useMapControls } from "@/context/MapControlsContext";
import { useUnlockedGems } from "@/context/UnlockedGemsContext";
import type { Coordinates, Gem } from "@/data/types";
import { useLocation } from "@/hooks/useLocation";
import { isGemCollected } from "@/lib/gemAccess";
import { LIGHT_MAP_STYLE } from "@/lib/lightMapStyle";
import { FALLBACK_REGION } from "@/lib/locationConfig";
import { mapLocationMessage } from "@/lib/locationStatus";
import type { Place } from "@/lib/places";

const PIN_SIZE = 42;
/** Floating map overlays cap text growth so they never bury the map; detail screens scale fully. */
const MAP_CHROME_MAX_SCALE = 1.35;
const FOCUS_ANIMATION_MS = 600;

export default function MapScreen() {
  const { status, coords, requestPermission } = useLocation();
  const insets = useSafeAreaInsets();
  const statusMessage = mapLocationMessage(status);
  const { isUnlocked } = useUnlockedGems();
  const { gems, getGem, refreshRemoteGems, remoteReadError } = useGems();
  const { isHiddenByFilter, focusRequest } = useMapControls();
  const mapRef = useRef<MapView>(null);
  const sheetRef = useRef<BottomSheet>(null);
  const hasCenteredRef = useRef(false);
  const handledFocusIdRef = useRef<number | null>(null);
  /** The middle of what's on screen, for favoring nearby search results. */
  const centerRef = useRef<Coordinates>(FALLBACK_REGION);
  const [sheetExpanded, setSheetExpanded] = useState(false);
  // Tracks the slider continuously so the recenter button fades out the moment
  // it's pulled up (not only once a snap settles) and stays gone while it's up.
  const sheetIndex = useSharedValue(0);
  useAnimatedReaction(
    () => sheetIndex.value > 0.03,
    (up, wasUp) => {
      if (up !== wasUp) runOnJS(setSheetExpanded)(up);
    }
  );
  const recenterStyle = useAnimatedStyle(() => ({
    opacity: interpolate(sheetIndex.value, [0, 0.03], [1, 0], "clamp"),
  }));
  // A gem picked via "Show on Map" stays visible (marker + slider preview) even if a
  // filter would hide it, until the user starts panning around on their own. The
  // filter settings themselves are left untouched.
  const [focusedGemId, setFocusedGemId] = useState<string | null>(null);
  // Last gem opened or focused; its marker gets the subtle pulse.
  const [selectedGemId, setSelectedGemId] = useState<string | null>(null);

  const isCollected = (gem: Gem) => isGemCollected(gem, isUnlocked);
  const isCollectedById = (id: string) => {
    const gem = getGem(id);
    return gem ? isCollected(gem) : isUnlocked(id);
  };
  const visible = (gem: Gem) =>
    !isHiddenByFilter(gem, isCollectedById, coords) || gem.id === focusedGemId;
  const sliderGems = gems.filter(visible);
  const markerGems = sliderGems;

  useFocusEffect(
    useCallback(() => {
      void refreshRemoteGems();
    }, [refreshRemoteGems])
  );

  useEffect(() => {
    if (coords && !hasCenteredRef.current) {
      hasCenteredRef.current = true;
      mapRef.current?.animateToRegion({
        latitude: coords.latitude,
        longitude: coords.longitude,
        latitudeDelta: 0.03,
        longitudeDelta: 0.03,
      });
    }
  }, [coords]);

  // "Show on Map" from the Chest: center on the gem and preview it in the slider.
  useEffect(() => {
    if (!focusRequest || handledFocusIdRef.current === focusRequest.requestId) return;
    handledFocusIdRef.current = focusRequest.requestId;
    const gem = getGem(focusRequest.gemId);
    if (!gem) return;

    hasCenteredRef.current = true; // don't let a late first fix yank the camera away
    setFocusedGemId(gem.id);
    setSelectedGemId(gem.id);
    sheetRef.current?.snapToIndex(0);
    // Wait a beat for the tab switch so the camera move is visible.
    const timer = setTimeout(
      () =>
        mapRef.current?.animateToRegion(
          // Nudge the center south so the gem sits above the slider, not under it.
          { latitude: gem.coords.latitude - 0.002, longitude: gem.coords.longitude, latitudeDelta: 0.012, longitudeDelta: 0.012 },
          FOCUS_ANIMATION_MS
        ),
      150
    );
    return () => clearTimeout(timer);
  }, [focusRequest, getGem]);

  const handleRecenter = () => {
    if (!coords) return;
    mapRef.current?.animateToRegion({
      latitude: coords.latitude,
      longitude: coords.longitude,
      latitudeDelta: 0.02,
      longitudeDelta: 0.02,
    });
  };

  const goToPlace = (place: Place) => {
    hasCenteredRef.current = true; // don't let a late first fix yank the camera away
    setFocusedGemId(null);
    sheetRef.current?.snapToIndex(0);
    mapRef.current?.animateToRegion(
      { ...place.coords, latitudeDelta: place.span, longitudeDelta: place.span },
      FOCUS_ANIMATION_MS
    );
  };

  const openGem = (gem: Gem) => {
    setSelectedGemId(gem.id);
    router.push(`/gem/${gem.id}`);
  };

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        initialRegion={FALLBACK_REGION}
        showsUserLocation={false}
        mapType={Platform.OS === "ios" ? "mutedStandard" : "standard"}
        customMapStyle={Platform.OS === "android" ? LIGHT_MAP_STYLE : undefined}
        onPanDrag={() => {
          Keyboard.dismiss();
          if (focusedGemId) setFocusedGemId(null);
        }}
        onPress={() => Keyboard.dismiss()}
        onRegionChangeComplete={(region) => {
          centerRef.current = { latitude: region.latitude, longitude: region.longitude };
        }}
      >
        {markerGems.map((gem) => {
          const selected = gem.id === selectedGemId;
          return (
            <Marker
              // Re-keyed on state changes so the cached marker snapshot redraws.
              key={`${gem.id}-${isCollected(gem)}-${selected}`}
              coordinate={gem.coords}
              onPress={() => openGem(gem)}
              // Only the selected pin animates (its pulse); the rest stay cached.
              tracksViewChanges={selected}
              anchor={{ x: 0.5, y: 1 }}
              // Pin body: 8pt halo room + avatar + 10pt tail.
              centerOffset={{ x: 0, y: -(PIN_SIZE + 18) / 2 }}
              zIndex={selected ? 10 : 1}
            >
              <GemMarker gem={gem} collected={isCollected(gem)} size={PIN_SIZE} pin selected={selected} />
            </Marker>
          );
        })}

        {/* Only rendered once a real fix exists — never a stale/fake position. */}
        {coords && (
          <Marker coordinate={coords} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges>
            <UserLocationDot />
          </Marker>
        )}
      </MapView>

      <View style={[styles.topStack, { top: insets.top + 8 }]} pointerEvents="box-none">
        <PlaceSearch
          getCenter={() => centerRef.current}
          onSelect={goToPlace}
          maxFontSizeMultiplier={MAP_CHROME_MAX_SCALE}
        />

        {statusMessage && (
          <View style={styles.statusBanner} accessibilityRole="alert">
            <Text style={styles.statusText} maxFontSizeMultiplier={MAP_CHROME_MAX_SCALE}>
              {statusMessage}
            </Text>
            {(status === "denied" || status === "undetermined") && (
              // Prompts if iOS still can; after a hard denial it opens Settings.
              <Pressable
                style={styles.statusButton}
                onPress={() => void requestPermission()}
                accessibilityRole="button"
              >
                <Text style={styles.statusButtonText} maxFontSizeMultiplier={MAP_CHROME_MAX_SCALE}>
                  Turn on location
                </Text>
              </Pressable>
            )}
          </View>
        )}
        {remoteReadError && (
          <View style={styles.statusBanner} accessibilityRole="alert">
            <Text style={styles.statusText} maxFontSizeMultiplier={MAP_CHROME_MAX_SCALE}>
              Supabase gems or photo previews couldn’t load: {remoteReadError}
            </Text>
          </View>
        )}
      </View>

      {/* GemFeedSheet renders before RecenterButton: @gorhom/bottom-sheet
          lays out its container for the tallest snap point even while
          collapsed, so placing the button after it in the tree keeps
          the button on top and able to receive taps. */}
      <GemFeedSheet
        sheetRef={sheetRef}
        gems={sliderGems}
        allGems={gems}
        userCoords={coords}
        previewGemId={focusedGemId}
        onSelectGem={openGem}
        animatedIndex={sheetIndex}
      />

      {!sheetExpanded && (
        <Reanimated.View style={[StyleSheet.absoluteFill, recenterStyle]} pointerEvents="box-none">
          <RecenterButton onPress={handleRecenter} bottomOffset={COLLAPSED_SHEET_HEIGHT} />
        </Reanimated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topStack: {
    position: "absolute",
    left: 16,
    right: 16,
    gap: 10,
  },
  statusBanner: {
    backgroundColor: "rgba(28,26,58,0.94)",
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
  },
  statusText: {
    color: "#ffffff",
    fontSize: 15,
    lineHeight: 20,
  },
  statusButton: {
    alignSelf: "flex-start",
    backgroundColor: "#A64DFF",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  statusButtonText: {
    color: "#ffffff",
    fontWeight: "700",
    fontSize: 15,
  },
});
