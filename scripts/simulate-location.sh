#!/usr/bin/env bash
# Moves the booted iOS Simulator's GPS to a Stanford-area test location.
# Use a location near a Supabase gem to test its collect radius.
#
# Usage: scripts/simulate-location.sh <place>
set -euo pipefail

case "${1:-}" in
  quad)            coords="37.4272,-122.1703" ;;  # Main Quad
  hoover)          coords="37.4275,-122.1697" ;;  # Hoover Tower
  university-ave)  coords="37.4459,-122.1612" ;;  # University Avenue
  lagunita)        coords="37.4194,-122.1746" ;;  # Lake Lagunita
  shopping-center) coords="37.4432,-122.1719" ;;  # Stanford Shopping Center
  coho)            coords="37.4253,-122.1700" ;;  # CoHo
  dish)            coords="37.4089,-122.1611" ;;  # The Dish
  far)             coords="37.4347,-122.1610" ;;  # Stanford Stadium
  *)
    echo "Usage: $0 {quad|hoover|university-ave|lagunita|shopping-center|coho|dish|far}" >&2
    exit 1
    ;;
esac

xcrun simctl location booted set "$coords"
echo "Simulated location -> $1 ($coords)"
