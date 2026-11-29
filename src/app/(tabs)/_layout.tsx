import { Tabs, usePathname } from "expo-router";
import { Animated, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AddIcon, BellIcon, ChestIcon, MapIcon, ProfileIcon } from "@/components/icons/NavIcons";
import { useCollectFx } from "@/context/CollectFxContext";
import { colors, TAB_BAR_CONTENT_HEIGHT } from "@/theme/colors";

/** The Add tab's own accent, so it pops without changing the bar's rhythm. */
const ADD_PURPLE = "#C471F0";

/** Purple pill behind the active tab's icon. */
function TabIcon({ icon, focused }: { icon: React.ReactNode; focused: boolean }) {
  return (
    <View
      style={{
        width: 48,
        height: 30,
        borderRadius: 15,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: focused ? colors.purpleSoft : "transparent",
      }}
    >
      {icon}
    </View>
  );
}

/**
 * The Chest tab doubles as the collect drop target: it lights up while a
 * gem is dragged, fills in when the gem is over it, and jitters on arrival.
 */
function ChestTabIcon({ color, focused }: { color: string; focused: boolean }) {
  const { chestRef, dragPhase, jitter, chestHighlight } = useCollectFx();
  const rotate = jitter.interpolate({ inputRange: [-1, 1], outputRange: ["-16deg", "16deg"] });
  const hover = dragPhase === "hover";
  const lit = dragPhase !== "idle" || chestHighlight;

  return (
    <Animated.View style={{ transform: [{ rotate }, { scale: hover ? 1.18 : 1 }] }}>
      <View
        ref={chestRef}
        collapsable={false}
        style={{
          width: 48,
          height: 30,
          borderRadius: 15,
          alignItems: "center",
          justifyContent: "center",
          borderWidth: lit ? 2 : 0,
          borderColor: "#E4C6FF",
          backgroundColor: hover || chestHighlight ? colors.purple : lit || focused ? colors.purpleSoft : "transparent",
        }}
      >
        <ChestIcon color={lit ? "#ffffff" : color} />
      </View>
    </Animated.View>
  );
}

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const onGemScreen = pathname.startsWith("/gem/") || pathname.startsWith("/edit/");

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: "#ffffff",
        tabBarInactiveTintColor: colors.lavender,
        // Shrinks to fit so "Notifications" isn't truncated on narrow phones.
        tabBarLabel: ({ children, color }) =>
          children ? (
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
              maxFontSizeMultiplier={1.3}
              style={{ color, fontSize: 11, fontWeight: "600", marginTop: 2, paddingHorizontal: 2 }}
            >
              {children}
            </Text>
          ) : null,
        // Docked navy bar (Figma Map frame), safe-area aware.
        tabBarStyle: {
          position: "relative",
          height: TAB_BAR_CONTENT_HEIGHT + insets.bottom,
          paddingTop: 8,
          paddingBottom: insets.bottom + 4,
          backgroundColor: colors.navy,
          borderTopWidth: 0,
        },
      }}
    >
      <Tabs.Screen
        name="(map)"
        options={{
          title: "Map",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon focused={focused} icon={<MapIcon color={color as string} />} />
          ),
        }}
      />
      <Tabs.Screen
        name="chest"
        options={{
          title: "Chest",
          tabBarIcon: ({ color, focused }) => (
            <ChestTabIcon color={color as string} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="add"
        options={{
          title: "Add",
          tabBarAccessibilityLabel: "Add a gem",
          // Not offered while viewing or editing a gem.
          tabBarItemStyle: onGemScreen ? { display: "none" } : undefined,
          // Same footprint as the other tabs (BeReal-style), with its own pop of color.
          tabBarIcon: () => (
            <View
              style={{
                width: 48,
                height: 30,
                borderRadius: 10,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: ADD_PURPLE,
                borderWidth: 1.5,
                borderColor: "#E9C6FF",
              }}
            >
              <AddIcon color="#ffffff" size={20} strokeWidth={3} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="notifications"
        options={{
          title: "Notifications",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon focused={focused} icon={<BellIcon color={color as string} />} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon focused={focused} icon={<ProfileIcon color={color as string} />} />
          ),
        }}
      />
    </Tabs>
  );
}
