import Svg, { Circle, Path, Rect } from "react-native-svg";

export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.round(totalSeconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export function PlayIcon({ size = 16 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M7 4.5v15l12.5-7.5z" fill="#ffffff" />
    </Svg>
  );
}

export function PauseIcon({ size = 16 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x={6} y={4.5} width={4} height={15} rx={1.2} fill="#ffffff" />
      <Rect x={14} y={4.5} width={4} height={15} rx={1.2} fill="#ffffff" />
    </Svg>
  );
}

export function MicIcon({ color = "#ffffff", size = 18 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x={9} y={3} width={6} height={11} rx={3} stroke={color} strokeWidth={2} />
      <Path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" stroke={color} strokeWidth={2} strokeLinecap="round" />
    </Svg>
  );
}

export function MusicIcon({ color = "#ffffff", size = 18 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M9 18V5.5l11-2V16" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      <Circle cx={6.5} cy={18} r={2.5} stroke={color} strokeWidth={2} />
      <Circle cx={17.5} cy={16} r={2.5} stroke={color} strokeWidth={2} />
    </Svg>
  );
}
