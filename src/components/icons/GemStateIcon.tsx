import Svg, { Path, Polygon } from "react-native-svg";

import { isOwnGem } from "@/lib/currentUser";
import type { Gem } from "@/data/types";

export const GEM_GREEN = "#1FA64D";
export const GEM_PURPLE = "#A64DFF";

/**
 * One crystal silhouette for every gem state; state is carried by finish:
 * - uncollected (friend): bright facets, white highlights, a sparkle — worth finding
 * - collected (friend): matte, flat dusky-purple facets with a dark outline,
 *   so it reads as "done" but still stands out on the light map
 * - own (active user): bright green with a dark outline
 */

interface FacetPalette {
  crownLeft: string;
  crownMid: string;
  crownRight: string;
  pavilionLeft: string;
  pavilionMid: string;
  pavilionRight: string;
}

const UNCOLLECTED_BRIGHT: FacetPalette = {
  crownLeft: "#E9C6FF",
  crownMid: "#F7E9FF",
  crownRight: "#D29BFF",
  pavilionLeft: "#C37DFF",
  pavilionMid: "#A64DFF",
  pavilionRight: "#8A2BF2",
};

const COLLECTED_MATTE: FacetPalette = {
  crownLeft: "#9479B8",
  crownMid: "#8A70AE",
  crownRight: "#8067A3",
  pavilionLeft: "#755C98",
  pavilionMid: "#6A528B",
  pavilionRight: "#5F487E",
};

const OWN_BRIGHT: FacetPalette = {
  crownLeft: "#B6F5CB",
  crownMid: "#E3FCEB",
  crownRight: "#7EE3A1",
  pavilionLeft: "#4CCB78",
  pavilionMid: "#1FA64D",
  pavilionRight: "#13843B",
};

const OUTLINE = "8,4 20,4 25,11 14,25 3,11";

function Crystal({
  palette,
  size,
  outline,
  sparkle,
}: {
  palette: FacetPalette;
  size: number;
  outline: string;
  sparkle: boolean;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 28 28">
      <Polygon points="8,4 14,4 11,11 3,11" fill={palette.crownLeft} />
      <Polygon points="14,4 17,11 11,11" fill={palette.crownMid} />
      <Polygon points="14,4 20,4 25,11 17,11" fill={palette.crownRight} />
      <Polygon points="3,11 11,11 14,25" fill={palette.pavilionLeft} />
      <Polygon points="11,11 17,11 14,25" fill={palette.pavilionMid} />
      <Polygon points="17,11 25,11 14,25" fill={palette.pavilionRight} />
      <Polygon
        points={OUTLINE}
        fill="none"
        stroke={outline}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
      {sparkle && (
        <Path
          d="M23 0.5 L24.3 4.2 L28 5.5 L24.3 6.8 L23 10.5 L21.7 6.8 L18 5.5 L21.7 4.2 Z"
          fill="#ffffff"
          stroke="#F5C542"
          strokeWidth={0.9}
          strokeLinejoin="round"
        />
      )}
    </Svg>
  );
}

/** A friend's gem the user hasn't collected yet. */
export function UncollectedCrystalIcon({ size = 28 }: { size?: number }) {
  return <Crystal palette={UNCOLLECTED_BRIGHT} size={size} outline="#5B1BA8" sparkle />;
}

/** A friend's gem already in the user's Chest. */
export function CollectedCrystalIcon({ size = 28 }: { size?: number }) {
  return <Crystal palette={COLLECTED_MATTE} size={size} outline="#2E1F45" sparkle={false} />;
}

/** The active user's own gem — always revealed, green, with a heavy dark outline. */
export function MyCrystalIcon({ size = 28 }: { size?: number }) {
  return <Crystal palette={OWN_BRIGHT} size={size} outline="#0B3D1A" sparkle={false} />;
}

export function GemStateIcon({
  gem,
  collected,
  size = 28,
}: {
  gem: Gem;
  collected: boolean;
  size?: number;
}) {
  if (isOwnGem(gem)) return <MyCrystalIcon size={size} />;
  return collected ? <CollectedCrystalIcon size={size} /> : <UncollectedCrystalIcon size={size} />;
}
