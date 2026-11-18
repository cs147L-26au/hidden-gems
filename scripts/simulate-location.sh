#!/usr/bin/env bash
# Moves the booted iOS Simulator's GPS onto a seed gem (or away from all
# of them) so the near/far collect states can be demoed without walking.
# Coordinates mirror src/data/seedGems.ts — update both together.
#
# Usage: scripts/simulate-location.sh <place>
set -euo pipefail

case "${1:-}" in
  quad)            coords="37.4272,-122.1703" ;;  # in range of two uncollected gems (arcade + church)
  hoover)          coords="37.4275,-122.1697" ;;  # yoitsnatalia — friend's gem
  university-ave)  coords="37.4459,-122.1612" ;;  # eshyyy — friend's gem
  lagunita)        coords="37.4194,-122.1746" ;;  # billyjoe — friend's gem
  shopping-center) coords="37.4432,-122.1719" ;;  # yoitsnatalia — friend's gem
  coho)            coords="37.4253,-122.1700" ;;  # cubbot — your own gem
  dish)            coords="37.4089,-122.1611" ;;  # cubbot — your own gem
  far)             coords="37.4347,-122.1610" ;;  # Stanford Stadium, > 0.09 mi from every gem
  *)
    echo "Usage: $0 {quad|hoover|university-ave|lagunita|shopping-center|coho|dish|far}" >&2
    exit 1
    ;;
esac

xcrun simctl location booted set "$coords"
echo "Simulated location -> $1 ($coords)"
