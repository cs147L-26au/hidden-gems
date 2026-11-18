import { StyleSheet, Text, View } from "react-native";

/** Placeholder for tabs outside this checkpoint's scope (Task Flow 1: View a Gem). */
export function StubScreen({ label }: { label: string }) {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>{label} — coming in a later milestone</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#ffffff",
    padding: 24,
  },
  text: {
    color: "#6B6B6B",
    textAlign: "center",
  },
});
