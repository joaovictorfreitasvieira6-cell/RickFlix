---
name: RickFlix V1 — Sumi-e Stage & Codec Deck
description: Artistic monochrome-ochre Three.js Sumi-e stage with a bottom Walkman/Codec tactile navigation deck inspired by Yoji Shinkawa artbooks and Metal Gear Solid.
colors:
  obsidian-ink: "#0c0c0a"
  charcoal-paper: "#151410"
  inset-ink: "#090907"
  bone-ink: "#ede7d9"
  parchment-muted: "#9e9788"
  peace-ochre: "#ddb042"
  peace-ochre-hover: "#ecc156"
  spoiler-terracotta: "#c85a3a"
typography:
  display:
    fontFamily: "'Barlow Condensed', sans-serif"
    fontSize: "4.75rem"
    fontWeight: 700
    lineHeight: 0.92
    letterSpacing: "0.05em"
  headline:
    fontFamily: "'Barlow Condensed', sans-serif"
    fontSize: "1.45rem"
    fontWeight: 700
    lineHeight: 1.12
    letterSpacing: "0.07em"
  title:
    fontFamily: "'Public Sans', sans-serif"
    fontSize: "1.02rem"
    fontWeight: 600
    lineHeight: 1.3
  body:
    fontFamily: "'Public Sans', sans-serif"
    fontSize: "0.95rem"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "'JetBrains Mono', monospace"
    fontSize: "0.76rem"
    fontWeight: 500
    lineHeight: 1.4
    fontFeature: "tnum"
rounded:
  sm: "2px"
  md: "3px"
spacing:
  xs: "0.5rem"
  sm: "0.9rem"
  md: "1.5rem"
  lg: "2.25rem"
  xl: "3.25rem"
components:
  button-primary:
    backgroundColor: "{colors.peace-ochre}"
    textColor: "#11100c"
    rounded: "{rounded.sm}"
    padding: "0.56rem 0.95rem"
  button-primary-hover:
    backgroundColor: "{colors.peace-ochre-hover}"
    textColor: "#11100c"
  deck-key-active:
    backgroundColor: "{colors.peace-ochre}"
    textColor: "#11100c"
    rounded: "{rounded.sm}"
    padding: "0.42rem 0.78rem"
  spoiler-gate:
    backgroundColor: "rgba(200, 90, 58, 0.14)"
    textColor: "#f0c2b2"
    rounded: "{rounded.sm}"
    padding: "0.75rem 0.95rem"
---

# Design System: RickFlix V1 — Sumi-e Stage & Codec Deck

## Overview

**Creative North Star: "Sumi-e Stage & Codec Deck"**

RickFlix refuses generic SaaS templates and multi-color neon clutter. The entire viewport is a single quiet, matte Yoji Shinkawa ink-wash stage (`#0c0c0a`) driven by a live Three.js WebGL layer of floating warm-bone petals and rotating Peace Walker tactical reticle rings (`SumiEStage.tsx`), blended seamlessly into a bespoke ochre-and-ink wash plate (`public/art/shinkawa-ochre-wash.webp`).

Navigation moves off the top bar into a tactile bottom **Walkman / Codec Deck** (`AppShell.tsx`) with frequency readouts (`140.15`–`141.80`), leaving the upper canvas open so artwork, titles, Reviews, and Community Threads breathe like pages of an interactive artbook.

**Key Characteristics:**

- **One Pigment Per Channel (Coherent Variation):** Every section shares the exact same obsidian ink ground (`#0c0c0a`), bone ink (`#ede7d9`), typography, and layout grammar, while shifting its single dominant pigment and Three.js atmosphere per route: **Dashboard (`CH-137`)** Adult Swim Crimson (`#dc3b54`), **Explorar (`CH-204`)** MGS2 Ice-Cyan (`#58b5c2`), **Página da Obra (`CH-074`)** Peace Walker Ochre (`#ddb042`), **Minha Dimensão (`CH-064`)** MGS3 Olive-Moss (`#8ba64e`), **Cadastrar Obra (`CH-309`)** Burnt Amber (`#d97336`), **Perfil (`CH-001`)** Warm Parchment Gold (`#c9a96e`).
- **3D Hardware Codec Dock:** Sculpted floating bottom deck (`perspective: 950px`, `rotateX(9deg)`) with beveled physical keycaps, recessed frequency tuner, and active LED indicator.
- **Interdimensional TV Broadcast Monitor:** Dashboard featured works sit inside a tactile broadcast monitor bezel (`TV INTERDIMENSIONAL · CH-01`) bridging Rick & Morty's Interdimensional Cable with MGS Codec hardware.
- **Full-Viewport Three.js Sumi-e Stage:** Floating bone/accent petals and 3D dashed tactical rings smoothly interpolate (`lerp`) to the active channel's pigment with pointer parallax and `prefers-reduced-motion` support.

## Colors

**The One-Pigment Artbook Rule.** Never compete with multiple saturated accents. `peace-ochre` (`#ddb042`) carries every primary interactive and rating signal; `spoiler-terracotta` (`#c85a3a`) is reserved exclusively for Spoiler Gates and validation errors; `obsidian-ink` (`#0c0c0a`) and `bone-ink` (`#ede7d9`) carry 90%+ of every viewport.

## Typography

**The Quiet Display-to-Ink Rule.** Uppercase `Barlow Condensed` (700) commands Work titles and section headings; `Public Sans` handles all long-form PT-BR reviews and threads at `68ch` max measure; `JetBrains Mono` with `tabular-nums` renders Codec frequencies, scores, upvotes, and years.

## Layout

- **Full-Viewport Stage (`SumiEStage.tsx`):** Fixed WebGL canvas + masked `shinkawa-ochre-wash.webp` art plate at `z-index: 0`.
- **Bottom Tactile Deck (`AppShell.tsx`):** Fixed floating bar (`max-width: 920px`, `bottom: 18px`) with brand dot, 5 navigation keys, and active frequency tuner.
- **Open Work Stage (`WorkPage.tsx`):** Unboxed 3-column hero (`180px` cover · title/synopsis/actions · `260px` score & distribution) over a clean 2-column reading split (`1fr` Threads · `360px` Review & Friends rail).

## Elevation & Depth

**The Spatial Ink Depth Rule.** Depth comes from the Three.js parallax plane, the masked ink-wash plate, and crisp 1px hairlines (`rgba(237, 231, 217, 0.13)`) — never glassmorphism blur or neon glow. Only the floating Codec Deck and active carousel cover cast `--shadow-elevated`.

## Shapes

- **Radii:** Crisp architectural corners (`2px` controls, `3px` deck and panels).

## Components

- **SumiEStage (`SumiEStage.tsx`):** Full-viewport Three.js scene with 54 drifting bone/ochre petals, dual 3D dashed tactical rings, and pointer parallax.
- **Codec Deck (`AppShell.tsx`):** Bottom tactile player-style navigation bar with live route frequency display.
- **Open Work Hero & Thread Channels (`WorkPage.tsx`):** Unboxed Work Dossier, topic-list view opening dedicated per-thread conversation channels, tabular upvote rails on both topics and individual replies, inline reply composer, and terracotta-sealed Spoiler Gate.

## Do's and Don'ts

### Do:

- **Do** keep the palette strictly monochrome-ochre (`#0c0c0a`, `#ede7d9`, `#9e9788`, `#ddb042`) with `#c85a3a` reserved only for spoilers and errors.
- **Do** let the Three.js Sumi-e stage and full-viewport ink wash breathe behind open, ink-ruled layouts.
- **Do** keep `prefers-reduced-motion` static fallback and WebGL-less test safety intact in `SumiEStage.tsx`.

### Don't:

- **Don't** reintroduce neon cyan/magenta accents, `backdrop-filter: blur`, or multi-color tag rainbows.
- **Don't** wrap every list item in rounded Material cards when a clean 1px ink rule suffices.
- **Don't** commit copyrighted artwork or place kickers/eyebrows above headings.
