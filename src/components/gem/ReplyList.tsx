import { useRef, useState } from "react";
import {
  Alert,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Svg, { Circle, Path } from "react-native-svg";

import { timeAgo } from "@/components/gem/GemCard";
import type { Reply } from "@/data/types";
import { isOwnReply } from "@/lib/currentUser";
import { pickPhoto } from "@/lib/pickPhoto";

interface ReplyListProps {
  replies: Reply[];
  onEditReply?: (replyId: string, text: string) => void;
  onDeleteReply?: (replyId: string) => void;
}

interface ReplyDraft {
  text: string;
  photoUri?: string;
}

function PhotoAddIcon() {
  return (
    <Svg
      width={28}
      height={28}
      viewBox="0 0 24 24"
      fill="none"
      accessibilityLabel="Add photo"
    >
      <Path
        d="M4 6a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6Z"
        stroke="#ffffff"
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
      <Circle cx={9} cy={8.5} r={1.25} fill="#ffffff" />
      <Path
        d="m5 15 3.5-3.5 3 3 2-2 2.5 2.5"
        stroke="#ffffff"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle
        cx={19}
        cy={18.5}
        r={4.1}
        fill="#A64DFF"
        stroke="#3A374C"
        strokeWidth={1}
      />
      <Path
        d="M19 16.5v4m-2-2h4"
        stroke="#ffffff"
        strokeWidth={2}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function ReplyList({
  replies,
  onEditReply,
  onDeleteReply,
}: ReplyListProps) {
  const newestFirst = [...replies].sort(
    (first, second) =>
      new Date(second.createdAt).getTime() - new Date(first.createdAt).getTime(),
  );

  return (
    <View style={styles.container}>
      <Text style={styles.heading} accessibilityRole="header">
        Replies
      </Text>
      {replies.length === 0 ? (
        <Text style={styles.empty}>No replies yet</Text>
      ) : (
        newestFirst.map((reply) => (
          <ReplyItem
            key={reply.id}
            reply={reply}
            onEdit={onEditReply}
            onDelete={onDeleteReply}
          />
        ))
      )}
    </View>
  );
}

function ReplyItem({
  reply,
  onEdit,
  onDelete,
}: {
  reply: Reply;
  onEdit?: (replyId: string, text: string) => void;
  onDelete?: (replyId: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(reply.text);
  const canManage = isOwnReply(reply) && !!onEdit && !!onDelete;

  const startEditing = () => {
    setDraft(reply.text);
    setEditing(true);
  };
  const deleteReply = () => {
    Alert.alert("Delete your reply?", "This can't be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => onDelete?.(reply.id),
      },
    ]);
  };
  const saveEdit = () => {
    if (!draft.trim() && !reply.photoUrl) return;
    onEdit?.(reply.id, draft.trim());
    setEditing(false);
  };

  return (
    <View style={styles.row}>
      <Image source={{ uri: reply.authorAvatarUrl }} style={styles.avatar} />
      <View style={styles.bubble}>
        <View style={styles.replyHeader}>
          <Text style={styles.author}>{reply.authorName}</Text>
          <Text style={styles.timestamp}>{timeAgo(reply.createdAt)}</Text>
        </View>
        {editing ? (
          <TextInput
            style={[styles.input, styles.editInput]}
            value={draft}
            onChangeText={setDraft}
            placeholder="Write your reply"
            placeholderTextColor="#A9A5C9"
            multiline
            maxLength={1000}
            textAlignVertical="top"
            accessibilityLabel="Edit your reply"
          />
        ) : (
          !!reply.text && <Text style={styles.text}>{reply.text}</Text>
        )}
        {reply.photoUrl && (
          <Image
            source={{ uri: reply.photoUrl }}
            style={styles.replyPhoto}
            accessibilityLabel="Photo attached to reply"
          />
        )}
        {canManage && (
          <View style={styles.replyActions}>
            {editing ? (
              <>
                <Pressable
                  style={styles.replyAction}
                  onPress={saveEdit}
                  disabled={!draft.trim() && !reply.photoUrl}
                  accessibilityRole="button"
                  accessibilityLabel="Save edited reply"
                >
                  <Text style={styles.replyActionText}>Save</Text>
                </Pressable>
                <Pressable
                  style={styles.replyAction}
                  onPress={() => setEditing(false)}
                  accessibilityRole="button"
                  accessibilityLabel="Cancel editing reply"
                >
                  <Text style={styles.replyActionText}>Cancel</Text>
                </Pressable>
              </>
            ) : (
              <>
                <Pressable
                  style={styles.replyAction}
                  onPress={startEditing}
                  accessibilityRole="button"
                  accessibilityLabel="Edit your reply"
                >
                  <Text style={styles.replyActionText}>Edit</Text>
                </Pressable>
                <Pressable
                  style={styles.replyAction}
                  onPress={deleteReply}
                  accessibilityRole="button"
                  accessibilityLabel="Delete your reply"
                >
                  <Text style={styles.deleteActionText}>Delete</Text>
                </Pressable>
              </>
            )}
          </View>
        )}
      </View>
    </View>
  );
}

export function ReplyComposer({
  onReply,
  onCancel,
}: {
  onReply: (reply: ReplyDraft) => Promise<void>;
  onCancel: () => void;
}) {
  const [text, setText] = useState("");
  const [photoUri, setPhotoUri] = useState<string>();
  const [pickingPhoto, setPickingPhoto] = useState(false);
  const [sendInProgress, setSendInProgress] = useState(false);
  const hasContent = !!text.trim() || !!photoUri;

  const addPhoto = async () => {
    setPickingPhoto(true);
    try {
      const uri = await pickPhoto();
      if (uri) setPhotoUri(uri);
    } catch {
      Alert.alert(
        "Couldn't add that picture",
        "Please try again or choose a different one.",
      );
    } finally {
      setPickingPhoto(false);
    }
  };

  const submitReply = async () => {
    if (!hasContent || pickingPhoto) return;
    try {
      await onReply({ text: text.trim(), photoUri });
      setText("");
      setPhotoUri(undefined);
    } catch {
      Alert.alert("Couldn't send your reply", "Please try again.");
    }
  };

  return (
    <View style={styles.composer}>
      <TextInput
        style={styles.input}
        value={text}
        onChangeText={setText}
        autoFocus
        placeholder="Leave a reply..."
        placeholderTextColor="#A9A5C9"
        multiline
        maxLength={1000}
        textAlignVertical="top"
        accessibilityLabel="Reply"
        accessibilityHint="Write a reply to this gem"
      />
      {photoUri && (
        <View style={styles.attachment}>
          <Image
            source={{ uri: photoUri }}
            style={styles.attachmentPhoto}
            accessibilityLabel="Photo attached to your reply"
          />
          <Pressable
            style={styles.removeAttachment}
            onPress={() => setPhotoUri(undefined)}
            accessibilityRole="button"
            accessibilityLabel="Remove photo"
          >
            <Text style={styles.removeText}>Remove photo</Text>
          </Pressable>
        </View>
      )}
      <View style={styles.composerActions}>
        <Pressable
          style={({ pressed }) => [
            styles.attachButton,
            pressed && styles.buttonPressed,
          ]}
          onPress={() => void addPhoto()}
          disabled={pickingPhoto || sendInProgress}
          accessibilityRole="button"
          accessibilityLabel="Add a photo"
          accessibilityState={{ disabled: pickingPhoto || sendInProgress }}
          accessibilityHint="Opens your photo library"
        >
          <PhotoAddIcon />
        </Pressable>
        <Pressable
          style={({ pressed }) => [styles.cancelButton, pressed && styles.buttonPressed]}
          onPress={onCancel}
          disabled={sendInProgress}
          accessibilityRole="button"
          accessibilityLabel="Cancel reply"
        >
          <Text style={styles.cancelText}>Cancel</Text>
        </Pressable>
        <SendReplyButton
          disabled={!hasContent || pickingPhoto}
          onSend={submitReply}
          onSendingChange={setSendInProgress}
        />
      </View>
    </View>
  );
}

function SendReplyButton({
  disabled,
  onSend,
  onSendingChange,
}: {
  disabled: boolean;
  onSend: () => Promise<void>;
  onSendingChange: (sending: boolean) => void;
}) {
  const [sending, setSending] = useState(false);
  const sendingRef = useRef(false);

  const handleSend = async () => {
    if (disabled || sendingRef.current) return;
    sendingRef.current = true;
    setSending(true);
    onSendingChange(true);
    try {
      await onSend();
    } finally {
      sendingRef.current = false;
      setSending(false);
      onSendingChange(false);
    }
  };

  return (
    <Pressable
      style={({ pressed }) => [
        styles.sendButton,
        (disabled || sending) && styles.sendButtonDisabled,
        pressed && !disabled && !sending && styles.buttonPressed,
      ]}
      onPress={() => void handleSend()}
      disabled={disabled || sending}
      accessibilityRole="button"
      accessibilityLabel="Send reply"
      accessibilityState={{ disabled: disabled || sending }}
      accessibilityHint="Posts this reply to the gem"
    >
      <Text style={styles.sendText}>{sending ? "Sending…" : "Send"}</Text>
    </Pressable>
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
    gap: 8,
  },
  replyActions: {
    flexDirection: "row",
    gap: 8,
    marginTop: 2,
  },
  replyAction: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 10,
  },
  replyActionText: {
    color: "#E4D2FF",
    fontSize: 14,
    fontWeight: "700",
  },
  deleteActionText: {
    color: "#FFB4AB",
    fontSize: 14,
    fontWeight: "700",
  },
  author: {
    color: "#ffffff",
    fontWeight: "700",
    fontSize: 15,
  },
  replyHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  timestamp: {
    color: "#A9A5C9",
    fontSize: 12,
    flexShrink: 1,
  },
  text: {
    color: "#E2E0EE",
    fontSize: 15,
    lineHeight: 21,
  },
  replyPhoto: {
    width: "100%",
    aspectRatio: 4 / 3,
    borderRadius: 10,
    backgroundColor: "#26243A",
  },
  composer: {
    gap: 10,
    padding: 12,
    borderRadius: 18,
    backgroundColor: "#242234",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
  },
  input: {
    minHeight: 54,
    maxHeight: 140,
    paddingHorizontal: 4,
    paddingVertical: 8,
    color: "#ffffff",
    fontSize: 16,
    lineHeight: 22,
  },
  editInput: {
    minHeight: 72,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: "#17161F",
  },
  attachment: {
    gap: 8,
  },
  attachmentPhoto: {
    width: 88,
    height: 72,
    borderRadius: 10,
    backgroundColor: "#26243A",
  },
  removeAttachment: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 8,
  },
  removeText: {
    color: "#C9C6DA",
    fontSize: 14,
    textDecorationLine: "underline",
  },
  composerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexWrap: "wrap",
  },
  attachButton: {
    width: 56,
    height: 56,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 28,
    backgroundColor: "#3A374C",
  },
  cancelButton: {
    minHeight: 52,
    justifyContent: "center",
    paddingHorizontal: 8,
  },
  cancelText: {
    color: "#C9C6DA",
    fontSize: 15,
    fontWeight: "700",
  },
  sendButton: {
    flex: 1,
    minWidth: 90,
    minHeight: 52,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
    borderRadius: 26,
    backgroundColor: "#A64DFF",
  },
  sendButtonDisabled: {
    backgroundColor: "#655276",
  },
  sendText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "800",
  },
  buttonPressed: {
    opacity: 0.75,
  },
});
