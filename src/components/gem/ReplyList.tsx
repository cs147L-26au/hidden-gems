import { Image, StyleSheet, Text, View } from "react-native";

import type { Reply } from "@/data/types";

interface ReplyListProps {
  replies: Reply[];
}

/**
 * Read-only render of a gem's existing replies. Full reply composing
 * (text, then voice/arrival-notification stretch goals) lands in the
 * next milestone — this just shows what's already there.
 */
export function ReplyList({ replies }: ReplyListProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Replies</Text>
      {replies.length === 0 ? (
        <Text style={styles.empty}>No replies yet</Text>
      ) : (
        replies.map((reply) => (
          <View key={reply.id} style={styles.row}>
            <Image source={{ uri: reply.authorAvatarUrl }} style={styles.avatar} />
            <View style={styles.bubble}>
              <Text style={styles.author}>{reply.authorName}</Text>
              <Text style={styles.text}>{reply.text}</Text>
            </View>
          </View>
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 8,
    gap: 12,
  },
  heading: {
    color: "#ffffff",
    fontWeight: "700",
    fontSize: 18,
  },
  empty: {
    color: "#C9C6DA",
    fontSize: 15,
  },
  row: {
    flexDirection: "row",
    gap: 10,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  bubble: {
    flex: 1,
    backgroundColor: "#2A2840",
    borderRadius: 14,
    padding: 12,
  },
  author: {
    color: "#ffffff",
    fontWeight: "700",
    fontSize: 15,
    marginBottom: 3,
  },
  text: {
    color: "#E2E0EE",
    fontSize: 15,
    lineHeight: 21,
  },
});
