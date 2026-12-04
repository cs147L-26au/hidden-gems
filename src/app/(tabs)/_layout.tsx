import { Tabs } from "expo-router";
import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AddIcon, BellIcon, ChestIcon, MapIcon, ProfileIcon } from "@/components/icons/NavIcons";
import { useNotifications } from "@/context/NotificationsContext";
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

/** The bell, with a dot while there's something new. */
function BellTabIcon({ color, focused }: { color: string; focused: boolean }) {
  const { unreadCount } = useNotifications();
  return (
    <View>
      <TabIcon focused={focused} icon={<BellIcon color={color} />} />
      {unreadCount > 0 && !focused && (
        <View
          style={{
            position: "absolute",
            top: 2,
            right: 8,
            width: 11,
            height: 11,
            borderRadius: 6,
            backgroundColor: "#FF6B7A",
            borderWidth: 2,
            borderColor: colors.navy,
          }}
        />
      )}
    </View>
  );
}

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const { unreadCount } = useNotifications();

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
              textBreakStrategy="simple"
              maxFontSizeMultiplier={1.3}
              style={{
                color,
                height: 14,
                lineHeight: 14,
                fontSize: 10,
                fontWeight: "600",
                textAlign: "center",
                includeFontPadding: false,
                marginTop: 4,
              }}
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
            <TabIcon focused={focused} icon={<ChestIcon color={color as string} />} />
          ),
        }}
      />
      <Tabs.Screen
        name="add"
        options={{
          title: "Add",
          tabBarAccessibilityLabel: "Add a gem",
          // Same footprint as the other tabs (BeReal-style), with its own pop of color.
          tabBarIcon: () => (
            <View
              style={{
                width: 48,
                height: 30,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <View
                style={{
                  width: 48,
                  height: 24,
                  borderRadius: 10,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: ADD_PURPLE,
                  borderWidth: 1.5,
                  borderColor: "#E9C6FF",
                }}
              >
                <AddIcon color="#ffffff" size={18} strokeWidth={3} />
              </View>
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="notifications"
        options={{
          title: "Notifications",
          // The dot is only visual, so say it too.
          tabBarAccessibilityLabel: unreadCount > 0 ? `Notifications, ${unreadCount} new` : "Notifications",
          tabBarIcon: ({ color, focused }) => <BellTabIcon color={color as string} focused={focused} />,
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
