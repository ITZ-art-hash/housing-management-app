#!/usr/bin/env bash
# One-off generator for the free placeholder property photos used by
# PropertyTenantDataSeeder's featured listings. Not invoked at runtime —
# run manually if the images ever need regenerating, then delete the output
# only if you mean to drop the feature. Safe to delete this script itself
# once the SVGs it produced are committed.
set -e
cd "$(dirname "$0")/static/property-seed-images"

slugs=(goa-villa manali-cabin bengaluru-apartment jodhpur-heritage nainital-cottage)
titles=("Beachfront Villa" "Mountain Cabin" "City Apartment" "Heritage House" "Lakeview Cottage")
locations=("Goa" "Manali" "Bengaluru" "Jodhpur" "Nainital")
color1=("#0f9b8e" "#4b6cb7" "#6b46c1" "#1e3a5f" "#134e5e")
color2=("#f6d365" "#e0eafc" "#9f7aea" "#38bdf8" "#71b280")
variants=("Exterior view" "Living space" "Panoramic view")

for i in "${!slugs[@]}"; do
  slug="${slugs[$i]}"
  mkdir -p "$slug"
  for j in 0 1 2; do
    n=$((j + 1))
    cat > "$slug/$n.svg" <<SVG
<svg xmlns="http://www.w3.org/2000/svg" width="800" height="533" viewBox="0 0 800 533">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${color1[$i]}"/>
      <stop offset="100%" stop-color="${color2[$i]}"/>
    </linearGradient>
  </defs>
  <rect width="800" height="533" fill="url(#g)"/>
  <circle cx="680" cy="90" r="70" fill="#ffffff" opacity="0.15"/>
  <circle cx="120" cy="450" r="110" fill="#000000" opacity="0.08"/>
  <text x="400" y="248" font-family="system-ui, sans-serif" font-size="40" font-weight="700" fill="#ffffff" text-anchor="middle">${titles[$i]}</text>
  <text x="400" y="292" font-family="system-ui, sans-serif" font-size="24" font-weight="500" fill="#ffffff" fill-opacity="0.9" text-anchor="middle">${locations[$i]}</text>
  <text x="400" y="478" font-family="system-ui, sans-serif" font-size="18" font-weight="600" fill="#ffffff" fill-opacity="0.85" text-anchor="middle">${variants[$j]}</text>
</svg>
SVG
  done
done

echo "Generated $(find . -name '*.svg' | wc -l) placeholder images"
