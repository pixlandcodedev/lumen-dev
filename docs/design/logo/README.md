# Lumen logo

Round 3 refinements of J · Light ring. Daylan chose **J4 · Point of light** on 21 Nov 2026.

Review: `round3.html` and `round3.png` (all four variants).
Chosen mark: `final.html` and `final.png`.
Generators: `gen3.py`, `render3.py`, `export_logo.py`.

## Chosen mark

**J4 · Point of light** — a green point of light held in an ink ring. The quietest of the four, and the closest to the word *lumen*.

To re-export a different variant:

```
python3 /workspace/lumen/design/logo/render3.py J1   # also writes final.png
python3 /workspace/lumen/design/logo/export_logo.py J1
```

## Variants

- **J1 · Even ring** — closed ink ring, green plus. The most direct refinement of the original.
- **J2 · Open ring** — the same plus, ring open at 1:30.
- **J3 · Lit cell** — a single rounded digit cell in place of the plus.
- **J4 · Point of light** — chosen.

Lockups use Source Serif Pro Semibold, the product title face.

## Optical sizes (J4)

The large mark is unchanged: ring r=37, stroke=10, dot r=11, in a 120×120 viewBox (outer radius 42).

16 px, 32 px, and the favicon use a slightly heavier ring and a larger dot so the point holds, without changing the large mark’s character:

- ring r=36, stroke=12, dot r=15 (same outer radius, 42)
- at 16 px the dot is a solid ~4 px; at 32 px it is ~8 px

`mark.svg`, `lockup.svg`, and the 180/192/512 app icons use the large geometry.

## Exports

All in `export/`, generated from **J4**:

| file | notes |
| --- | --- |
| `mark.svg` | Mark only, transparent background; large geometry |
| `lockup.svg` | Mark + outlined “Lumen” wordmark; large geometry |
| `icon-192.png` | Opaque paper, square, for the PWA |
| `icon-512.png` | Opaque paper, square, for the PWA |
| `icon-maskable-512.png` | Opaque paper; mark inside the middle 80% safe zone |
| `apple-touch-icon-180.png` | Opaque paper, no transparency |
| `favicon-32.png` | Rounded paper tile, transparent corners; small geometry |
| `favicon.svg` | Same composition as the 32 px favicon; small geometry |

PWA and Apple icons are full-bleed squares (the OS applies its own mask). Do not pre-round them.

## Palette

- paper `#f3f1ec`
- ink `#1c1a16`
- green `#0f6b5c` — used only for the interior of the mark (the plus, cell, or dot)

## Checks

- Ink on paper is 15.39:1. Green on paper is 5.68:1. Both pass AA (text and non-text).
- Green on ink is only 2.71:1, below the 3:1 non-text floor. Dark icons are therefore paper on ink, with no green. Do not place `mark.svg` on an ink field as-is; invert the strokes to paper.
- Maskable mark bbox on the 512 canvas is (76,76)–(435,435). The 80% safe zone starts 51 px in. Pass.
- The ring’s outer diameter is 70% of the icon canvas, so it still fills a circular crop.
- `apple-touch-icon-180.png` is opaque RGB. `favicon-32.png` is RGBA with transparent corners.
- 16 px and 32 px (small geometry) clearly read on nearest-neighbor zooms of true 1× rasters; see `final.png`.
