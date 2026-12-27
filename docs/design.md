# Design & UX Plan

## Feel
A cinematic toy studio: big type, one keyboard as the star, a colour change you can feel.

## Colours (Default / Retro theme)
- Deep violet: `#4B3BB5`
- Night: `#2B2350`
- Pink: `#FF6F91`
- Yellow: `#FFD23F`
- Mint: `#5EE6C1`
- Off-white: `#F4F1FF`

Themes are CSS custom properties so switching one class on `<html>`/`<body>` recolours everything.

## Six Themes
1. `retro` — Deep violet, pink, yellow, mint
2. `neon` — Cyber midnight, electric magenta, cyan, acid lime
3. `candy` — Bubblegum lilac, strawberry, butter, sky
4. `ocean` — Deep navy, coral, sunlit sand, seafoam
5. `forest` — Pine shadow, terracotta, warm gold, sage
6. `mono` — Graphite, stark white, slate, crisp ink

## Type & Spacing
- Font: `Bricolage Grotesque` (with system sans-serif fallback).
- Hero heading: `72px` laptop / `40px` phone.
- Section headings: `44px` laptop / `30px` phone.
- Body: `17px`.
- Spacing steps: `8, 16, 24, 48, 96px`.

## Layout
- 12-column grid on laptop (`1200px` max width); single column on phones.
- Sections 1, 3 and 7 fill the screen (`min-height: 100vh`); others are as tall as their content.
- Tap targets on phone: at least `44px`. No hover-only actions.

## Edge Cases
| Situation | Behaviour |
|---|---|
| Reduced motion is on | No floating/tilting; exploded view shows as a still, labelled diagram |
| Browser blocks sound | Sound starts after first tap; mute button is always visible |
| Page refreshed mid-design | Unsaved design is restored from `localStorage` |
| Save fails or network drops | Keep design, show "Not saved. Try again." with retry button |
| Unknown share link | Friendly "build not found" page (`404.html`) with link to start a new one |
| Pasting in typing test | Paste is blocked |
