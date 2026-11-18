import Svg, { Circle, Line, Path, Rect } from "react-native-svg";

/**
 * Approximated nav glyphs (no icon export was attached) — simple
 * outline shapes matching the Figma floating tab bar: map / chest /
 * add / notifications / profile.
 */
interface IconProps {
  color?: string;
  size?: number;
}

export function MapIcon({ color = "#6B6B6B", size = 22 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M9 4 4 6v14l5-2 6 2 5-2V4l-5 2-6-2Z"
        stroke={color}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
      <Line x1={9} y1={4} x2={9} y2={18} stroke={color} strokeWidth={1.6} />
      <Line x1={15} y1={6} x2={15} y2={20} stroke={color} strokeWidth={1.6} />
    </Svg>
  );
}

export function ChatIcon({ color = "#6B6B6B", size = 22 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4 5h16v11H9l-4 4v-4H4Z"
        stroke={color}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** A treasure chest — the user's collection of collected gems. */
export function ChestIcon({ color = "#6B6B6B", size = 22 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x={3.5} y={10} width={17} height={9} rx={2} stroke={color} strokeWidth={1.6} />
      <Path
        d="M4 10c0-3.3 2.8-6 8-6s8 2.7 8 6"
        stroke={color}
        strokeWidth={1.6}
        strokeLinecap="round"
      />
      <Line x1={3.5} y1={13.5} x2={20.5} y2={13.5} stroke={color} strokeWidth={1.6} />
      <Circle cx={12} cy={13.5} r={1.4} stroke={color} strokeWidth={1.4} />
    </Svg>
  );
}

export function AddIcon({
  color = "#ffffff",
  size = 26,
  strokeWidth = 2.4,
}: IconProps & { strokeWidth?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Line x1={12} y1={4} x2={12} y2={20} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
      <Line x1={4} y1={12} x2={20} y2={12} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    </Svg>
  );
}

export function BellIcon({ color = "#6B6B6B", size = 22 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M6 10a6 6 0 0 1 12 0c0 4 1.5 5.5 1.5 5.5h-15S6 14 6 10Z"
        stroke={color}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
      <Path d="M10 18a2 2 0 0 0 4 0" stroke={color} strokeWidth={1.6} strokeLinecap="round" />
    </Svg>
  );
}

export function ProfileIcon({ color = "#6B6B6B", size = 22 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={8} r={3.4} stroke={color} strokeWidth={1.6} />
      <Path
        d="M5 20c0-3.5 3.1-6 7-6s7 2.5 7 6"
        stroke={color}
        strokeWidth={1.6}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function PinIcon({ color = "#ffffff", size = 18 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21Z"
        stroke={color}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
      <Circle cx={12} cy={9.5} r={2.3} stroke={color} strokeWidth={1.6} />
    </Svg>
  );
}

export function RecenterIcon({ color = "#A64DFF", size = 22 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={12} r={3} stroke={color} strokeWidth={1.8} />
      <Line x1={12} y1={2} x2={12} y2={6} stroke={color} strokeWidth={1.8} strokeLinecap="round" />
      <Line x1={12} y1={18} x2={12} y2={22} stroke={color} strokeWidth={1.8} strokeLinecap="round" />
      <Line x1={2} y1={12} x2={6} y2={12} stroke={color} strokeWidth={1.8} strokeLinecap="round" />
      <Line x1={18} y1={12} x2={22} y2={12} stroke={color} strokeWidth={1.8} strokeLinecap="round" />
    </Svg>
  );
}

export function MoreIcon({ color = "#ffffff", size = 22 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
      <Circle cx={5} cy={12} r={2} />
      <Circle cx={12} cy={12} r={2} />
      <Circle cx={19} cy={12} r={2} />
    </Svg>
  );
}

export function SearchIcon({ color = "#9B9B9B", size = 18 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx={10.5} cy={10.5} r={6.5} stroke={color} strokeWidth={1.8} />
      <Line x1={15.5} y1={15.5} x2={21} y2={21} stroke={color} strokeWidth={1.8} strokeLinecap="round" />
    </Svg>
  );
}
