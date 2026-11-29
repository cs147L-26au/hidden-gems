import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import type { TextInputProps } from "react-native";
import Svg, { Path } from "react-native-svg";

import { GEM_PURPLE } from "@/components/icons/GemStateIcon";

/**
 * Shared pieces for the Add a Gem steps. They borrow the gem screen's look
 * (dark page, navy action bar, purple primary button) so creating a gem
 * feels like the same place as viewing one.
 */

export const ADD_BG = "#17161F";
export const STEP_COUNT = 3;
/** Header and action bar cap text growth so the form keeps room; fields scale fully. */
export const CHROME_MAX_SCALE = 1.5;

function BackChevron() {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
      <Path d="M15 5l-7 7 7 7" stroke="#ffffff" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

interface AddFlowHeaderProps {
  step: number;
  title: string;
  subtitle?: string;
  /** Omitted on step 1, which is the start of the flow. */
  onBack?: () => void;
}

export function AddFlowHeader({ step, title, subtitle, onBack }: AddFlowHeaderProps) {
  return (
    <View style={styles.header}>
      <View style={styles.headerTop}>
        {onBack ? (
          <Pressable
            style={({ pressed }) => [styles.backButton, pressed && styles.backButtonPressed]}
            onPress={onBack}
            hitSlop={6}
            accessibilityRole="button"
          >
            <BackChevron />
            <Text style={styles.backText} maxFontSizeMultiplier={CHROME_MAX_SCALE}>
              Back
            </Text>
          </Pressable>
        ) : (
          <Text style={styles.flowName} maxFontSizeMultiplier={CHROME_MAX_SCALE}>
            Add a Gem
          </Text>
        )}
        <Text style={styles.stepLabel} maxFontSizeMultiplier={CHROME_MAX_SCALE}>
          Step {step} of {STEP_COUNT}
        </Text>
      </View>
      <View
        style={styles.progress}
        accessible
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 1, max: STEP_COUNT, now: step }}
      >
        {Array.from({ length: STEP_COUNT }, (_, i) => (
          <View key={i} style={[styles.segment, i < step && styles.segmentDone]} />
        ))}
      </View>
      <Text style={styles.title} accessibilityRole="header" maxFontSizeMultiplier={CHROME_MAX_SCALE}>
        {title}
      </Text>
      {subtitle && (
        <Text style={styles.subtitle} maxFontSizeMultiplier={CHROME_MAX_SCALE}>
          {subtitle}
        </Text>
      )}
    </View>
  );
}

interface PrimaryButtonProps {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  accessibilityHint?: string;
}

export function PrimaryButton({ label, onPress, disabled = false, accessibilityHint }: PrimaryButtonProps) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.primary,
        disabled && styles.primaryDisabled,
        pressed && !disabled && styles.primaryPressed,
      ]}
      disabled={disabled}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      accessibilityHint={accessibilityHint}
    >
      <Text
        style={[styles.primaryText, disabled && styles.primaryTextDisabled]}
        maxFontSizeMultiplier={CHROME_MAX_SCALE}
      >
        {label}
      </Text>
    </Pressable>
  );
}

/** Outlined pill, same as the gem screen's "Take me there". */
export function SecondaryButton({
  label,
  onPress,
  icon,
  disabled = false,
  grow = false,
}: {
  label: string;
  onPress: () => void;
  icon?: ReactNode;
  disabled?: boolean;
  grow?: boolean;
}) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.secondary,
        grow && styles.grow,
        pressed && styles.secondaryPressed,
        disabled && styles.secondaryDisabled,
      ]}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
    >
      {icon}
      <Text style={styles.secondaryText}>{label}</Text>
    </Pressable>
  );
}

interface AddFlowActionBarProps {
  /** What's still missing, or a reassurance once the step is complete. */
  hint?: string | null;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  bottomInset?: number;
}

export function AddFlowActionBar({ hint, label, onPress, disabled, bottomInset = 0 }: AddFlowActionBarProps) {
  return (
    <View style={[styles.actionBar, { paddingBottom: 12 + bottomInset }]}>
      {hint ? (
        <Text style={styles.hint} maxFontSizeMultiplier={CHROME_MAX_SCALE} accessibilityLiveRegion="polite">
          {hint}
        </Text>
      ) : null}
      <PrimaryButton label={label} onPress={onPress} disabled={disabled} accessibilityHint={hint ?? undefined} />
    </View>
  );
}

interface FieldProps {
  label: string;
  helper?: string;
  /** Shows "n/max" beside the label. */
  count?: { value: number; max: number };
  children: ReactNode;
}

export function Field({ label, helper, count, children }: FieldProps) {
  return (
    <View style={styles.field}>
      <View style={styles.fieldLabelRow}>
        <Text style={styles.fieldLabel}>{label}</Text>
        {count && (
          <Text style={styles.count} accessibilityLabel={`${count.value} of ${count.max} characters`}>
            {count.value}/{count.max}
          </Text>
        )}
      </View>
      {children}
      {helper && <Text style={styles.helper}>{helper}</Text>}
    </View>
  );
}

export function DarkTextInput({ style, multiline, ...rest }: TextInputProps) {
  return (
    <TextInput
      placeholderTextColor="#77738F"
      selectionColor="#CBA3FF"
      keyboardAppearance="dark"
      multiline={multiline}
      textAlignVertical={multiline ? "top" : "center"}
      style={[styles.input, multiline && styles.inputMultiline, style]}
      {...rest}
    />
  );
}

export const addStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: ADD_BG,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
    gap: 20,
  },
});

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 14,
    gap: 10,
  },
  headerTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 44,
  },
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 44,
    paddingLeft: 10,
    paddingRight: 16,
    borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  backButtonPressed: {
    backgroundColor: "rgba(255,255,255,0.2)",
  },
  backText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "700",
  },
  flowName: {
    color: "#ffffff",
    fontSize: 17,
    fontWeight: "700",
  },
  stepLabel: {
    color: "#A9A5C9",
    fontSize: 14,
    fontWeight: "600",
  },
  progress: {
    flexDirection: "row",
    gap: 6,
  },
  segment: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: "rgba(255,255,255,0.14)",
  },
  segmentDone: {
    backgroundColor: GEM_PURPLE,
  },
  title: {
    color: "#ffffff",
    fontSize: 24,
    lineHeight: 30,
    fontWeight: "800",
    marginTop: 4,
  },
  subtitle: {
    color: "#C9C6DA",
    fontSize: 15,
    lineHeight: 21,
  },
  primary: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 56,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 28,
    backgroundColor: GEM_PURPLE,
  },
  primaryDisabled: {
    backgroundColor: "#4A3D72",
  },
  primaryPressed: {
    opacity: 0.85,
  },
  primaryText: {
    color: "#ffffff",
    fontSize: 19,
    fontWeight: "800",
  },
  primaryTextDisabled: {
    color: "rgba(255,255,255,0.75)",
  },
  secondary: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minHeight: 48,
    paddingHorizontal: 16,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: "rgba(203,163,255,0.7)",
  },
  grow: {
    flex: 1,
  },
  secondaryPressed: {
    backgroundColor: "rgba(203,163,255,0.18)",
  },
  secondaryDisabled: {
    opacity: 0.45,
  },
  secondaryText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "700",
  },
  actionBar: {
    paddingTop: 12,
    paddingHorizontal: 16,
    gap: 10,
    backgroundColor: "#1C1A3A",
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(255,255,255,0.12)",
  },
  hint: {
    color: "#D8D5EA",
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "600",
    textAlign: "center",
  },
  field: {
    gap: 8,
  },
  fieldLabelRow: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
  },
  fieldLabel: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "700",
  },
  count: {
    color: "#77738F",
    fontSize: 13,
    fontVariant: ["tabular-nums"],
  },
  helper: {
    color: "#A9A5C9",
    fontSize: 14,
    lineHeight: 19,
  },
  input: {
    minHeight: 48,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: "#26243A",
    borderWidth: 1,
    borderColor: "rgba(203,163,255,0.3)",
    color: "#ffffff",
    fontSize: 16,
  },
  inputMultiline: {
    minHeight: 120,
    paddingTop: 12,
  },
});
