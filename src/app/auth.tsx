import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/context/AuthContext";
import { HAS_IMAGE_PICKER } from "@/lib/nativeFeatures";
import { pickPhoto } from "@/lib/pickPhoto";
import {
  createPublishingSupabaseClient,
  getProfileAvatarUrl,
  IS_SUPABASE_CONFIGURED,
  removeProfileAvatarFromSupabase,
  saveProfileForCurrentUser,
  uploadProfileAvatarToSupabase,
} from "@/lib/supabase";
import { colors } from "@/theme/colors";

type AuthMode = "create" | "login";

export default function AuthScreen() {
  const insets = useSafeAreaInsets();
  const { session, profile, profileLoading, profileError, refreshProfile } =
    useAuth();
  const [mode, setMode] = useState<AuthMode>("create");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const currentProfile = profile?.id === session?.user.id ? profile : null;
  const completingProfile =
    !!session &&
    !session.user.is_anonymous &&
    !currentProfile &&
    !profileLoading;

  useEffect(() => {
    if (session?.user.email && !email) setEmail(session.user.email);
  }, [session, email]);

  const chooseAvatar = async () => {
    if (!HAS_IMAGE_PICKER) {
      setErrorMessage("Photo selection is not available in this app build.");
      return;
    }
    try {
      const uri = await pickPhoto();
      if (uri) setAvatarUri(uri);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : String(error));
    }
  };

  const persistProfile = async (userId: string): Promise<void> => {
    let uploadedPath: string | undefined;
    let avatarPath = currentProfile?.avatar_path ?? null;
    if (avatarUri) {
      try {
        uploadedPath = await uploadProfileAvatarToSupabase(avatarUri, userId);
        avatarPath = uploadedPath;
      } catch (error) {
        throw new Error(
          `The required profile photo could not be uploaded: ${
            error instanceof Error ? error.message : String(error)
          }. Check the profile-avatar Storage policies.`,
        );
      }
    }

    if (!avatarPath)
      throw new Error("Choose a profile photo to create your account.");
    try {
      await saveProfileForCurrentUser(userId, username.trim(), avatarPath);
    } catch (error) {
      let cleanupMessage = "";
      if (uploadedPath) {
        try {
          await removeProfileAvatarFromSupabase(uploadedPath);
        } catch (cleanupError) {
          cleanupMessage = ` The uploaded file could not be cleaned up: ${
            cleanupError instanceof Error
              ? cleanupError.message
              : String(cleanupError)
          }`;
        }
      }
      throw new Error(
        `Your profile photo uploaded, but its path could not be saved to your profile: ${
          error instanceof Error ? error.message : String(error)
        }. Check that the profile policies are applied.${cleanupMessage}`,
      );
    }
  };

  const createAccount = async () => {
    const cleanUsername = username.trim();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanUsername) {
      setErrorMessage("Enter a username.");
      return;
    }
    if (cleanUsername.length > 32) {
      setErrorMessage("Usernames can be at most 32 characters.");
      return;
    }
    if (!avatarUri && !currentProfile?.avatar_path) {
      setErrorMessage("Add a profile photo to continue.");
      return;
    }
    if (!completingProfile && (!cleanEmail || !password)) {
      setErrorMessage("Enter an email and password.");
      return;
    }
    if (!completingProfile && password.length < 6) {
      setErrorMessage("Your password must be at least 6 characters.");
      return;
    }

    setBusy(true);
    setErrorMessage(null);
    try {
      const supabase = createPublishingSupabaseClient();
      const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession();
      if (sessionError) throw sessionError;

      let userId: string;
      if (sessionData.session?.user.is_anonymous) {
        userId = sessionData.session.user.id;
        await persistProfile(userId);
        const { error: emailError } = await supabase.auth.updateUser({
          email: cleanEmail,
        });
        if (emailError) throw emailError;
        const { data: refreshed, error: refreshError } =
          await supabase.auth.refreshSession();
        if (refreshError) throw refreshError;
        if (!refreshed.session || refreshed.session.user.is_anonymous) {
          throw new Error(
            "Supabase did not finish linking this email. Enable manual identity linking and turn off email confirmation, then retry.",
          );
        }
        const { error: passwordError } = await supabase.auth.updateUser({
          password,
        });
        if (passwordError) throw passwordError;
        const { error: finalRefreshError } =
          await supabase.auth.refreshSession();
        if (finalRefreshError) throw finalRefreshError;
      } else if (sessionData.session) {
        userId = sessionData.session.user.id;
        await persistProfile(userId);
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
        });
        if (error) throw error;
        if (!data.user || !data.session) {
          throw new Error(
            "Supabase did not start a session. Turn off email confirmation in your Supabase Auth settings, then try again.",
          );
        }
        userId = data.user.id;
        await persistProfile(userId);
      }

      await refreshProfile(userId);
      router.replace("/");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  };

  const signIn = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      setErrorMessage("Enter your email and password.");
      return;
    }

    setBusy(true);
    setErrorMessage(null);
    try {
      const supabase = createPublishingSupabaseClient();
      const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession();
      if (sessionError) throw sessionError;

      if (sessionData.session?.user.is_anonymous) {
        const continueWithExistingAccount = await new Promise<boolean>(
          (resolve) => {
            Alert.alert(
              "Leave this guest account?",
              "Signing into another account will not transfer gems from this guest account. To keep them, create an account instead.",
              [
                {
                  text: "Cancel",
                  style: "cancel",
                  onPress: () => resolve(false),
                },
                {
                  text: "Sign in",
                  style: "destructive",
                  onPress: () => resolve(true),
                },
              ],
              { cancelable: false },
            );
          },
        );
        if (!continueWithExistingAccount) return;
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      if (error) throw error;
      if (!data.user)
        throw new Error("Supabase did not return a signed-in user.");
      await refreshProfile(data.user.id);
      router.replace("/");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  };

  const avatarSource = avatarUri
    ? { uri: avatarUri }
    : currentProfile?.avatar_path
      ? { uri: getProfileAvatarUrl(currentProfile.avatar_path) }
      : null;

  if (!IS_SUPABASE_CONFIGURED) {
    return (
      <View style={[styles.center, { paddingTop: insets.top }]}>
        <Text style={styles.title}>Connect Supabase</Text>
        <Text style={styles.body}>
          Add the Supabase URL and publishable key to the app configuration
          before creating an account.
        </Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 28, paddingBottom: insets.bottom + 32 },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <Image
          source={require("../../assets/splash-icon.png")}
          style={styles.logo}
          resizeMode="contain"
          accessibilityLabel="Hidden Gems"
        />
        <Text style={[styles.title, mode === "create" ? styles.createTitle : styles.loginTitle]}>
          {mode === "create" ? "Create your account" : "Welcome back!"}
        </Text>
        {mode === "create" ? (
          <>
            <View style={styles.avatarSection}>
              <Pressable
                style={({ pressed }) => [pressed && styles.pressed]}
                onPress={() => void chooseAvatar()}
                disabled={busy}
                accessibilityRole="button"
                accessibilityLabel={avatarSource ? "Change profile photo" : "Add profile photo"}
                accessibilityHint="Opens your photo library"
              >
                {avatarSource ? (
                  <Image source={avatarSource} style={styles.avatar} />
                ) : (
                  <View style={[styles.avatar, styles.avatarPlaceholder]}>
                    <Text style={styles.avatarInitial}>?</Text>
                  </View>
                )}
              </Pressable>
              <Text style={styles.photoCaption}>Set profile picture</Text>
              {avatarSource && avatarUri && (
                <Pressable onPress={() => setAvatarUri(null)} disabled={busy}>
                  <Text style={styles.removePhoto}>Remove selected photo</Text>
                </Pressable>
              )}
            </View>

            <Text style={styles.label}>Username</Text>
            <TextInput
              style={styles.input}
              value={username}
              onChangeText={setUsername}
              autoCapitalize="none"
              autoCorrect={false}
              maxLength={32}
              placeholder="Your username"
              placeholderTextColor={colors.lavender}
              editable={!busy}
              accessibilityLabel="Username"
            />
          </>
        ) : null}

        <>
          <Text style={styles.label}>Email</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            textContentType="emailAddress"
            autoComplete="email"
            placeholder="you@example.com"
            placeholderTextColor={colors.lavender}
            editable={!busy}
            accessibilityLabel="Email"
          />
          <Text style={styles.label}>Password</Text>
          <TextInput
            style={styles.input}
            value={password}
            onChangeText={setPassword}
            autoCapitalize="none"
            autoCorrect={false}
            secureTextEntry
            textContentType={mode === "create" ? "newPassword" : "password"}
            autoComplete={mode === "create" ? "new-password" : "password"}
            placeholder="At least 6 characters"
            placeholderTextColor={colors.lavender}
            editable={!busy}
            accessibilityLabel="Password"
          />
        </>

        {!!profileError && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>
              Couldn&apos;t load your profile: {profileError}
            </Text>
            <Pressable onPress={() => void refreshProfile()} disabled={busy}>
              <Text style={styles.retryText}>Try again</Text>
            </Pressable>
          </View>
        )}
        {!!errorMessage && <Text style={styles.errorText}>{errorMessage}</Text>}

        <Pressable
          style={({ pressed }) => [
            styles.primaryButton,
            pressed && !busy && styles.pressed,
            (busy || (profileLoading && !!session)) && styles.disabled,
          ]}
          onPress={() => void (mode === "create" ? createAccount() : signIn())}
          disabled={busy || (profileLoading && !!session)}
          accessibilityRole="button"
          accessibilityState={{
            disabled: busy || (profileLoading && !!session),
          }}
        >
          {busy ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={styles.primaryButtonText}>
              {profileLoading && session
                ? "Loading profile…"
                : mode === "create"
                  ? "Create account"
                  : "Log in"}
            </Text>
          )}
        </Pressable>

        <Pressable
          style={styles.modeToggle}
          onPress={() => {
            setErrorMessage(null);
            setMode((current) => (current === "create" ? "login" : "create"));
          }}
          disabled={busy}
        >
          <Text style={styles.modeText}>
            {mode === "create"
              ? "Already have an account? Log in"
              : "New here? Create an account"}
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.navy },
  content: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
    gap: 12,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 28,
    backgroundColor: colors.navy,
    gap: 12,
  },
  logo: {
    alignSelf: "center",
    width: 160,
    height: 130,
    marginTop: -4,
    marginBottom: -4,
  },
  title: {
    marginTop: 6,
    color: "#ffffff",
    fontSize: 30,
    lineHeight: 36,
    fontWeight: "800",
  },
  createTitle: {
    textAlign: "center",
  },
  loginTitle: {
    textAlign: "center",
  },
  body: {
    marginBottom: 8,
    color: "#D0CDE0",
    fontSize: 16,
    lineHeight: 23,
  },
  avatarSection: {
    alignItems: "center",
    gap: 8,
    paddingVertical: 8,
  },
  avatar: {
    width: 92,
    height: 92,
    borderRadius: 46,
    borderWidth: 2,
    borderColor: colors.purple,
    backgroundColor: colors.navyRaised,
  },
  avatarPlaceholder: {
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitial: {
    color: colors.lavender,
    fontSize: 32,
    fontWeight: "800",
  },
  photoCaption: {
    color: "#D0CDE0",
    fontSize: 14,
    textAlign: "center",
  },
  removePhoto: { color: "#FFB4AB", fontSize: 13 },
  label: {
    marginTop: 4,
    color: "#E2E0EE",
    fontSize: 14,
    fontWeight: "700",
  },
  input: {
    minHeight: 52,
    paddingHorizontal: 15,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.18)",
    backgroundColor: colors.navyRaised,
    color: "#ffffff",
    fontSize: 16,
  },
  primaryButton: {
    minHeight: 54,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 12,
    borderRadius: 27,
    backgroundColor: colors.purple,
  },
  primaryButtonText: { color: "#ffffff", fontSize: 16, fontWeight: "800" },
  disabled: { opacity: 0.65 },
  pressed: { opacity: 0.8 },
  modeToggle: {
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  modeText: { color: "#E4D2FF", fontSize: 14, fontWeight: "700" },
  errorBox: {
    gap: 6,
    padding: 12,
    borderRadius: 12,
    backgroundColor: "rgba(255,180,171,0.12)",
  },
  errorText: { color: "#FFB4AB", fontSize: 14, lineHeight: 20 },
  retryText: { color: "#E4D2FF", fontWeight: "700" },
});
