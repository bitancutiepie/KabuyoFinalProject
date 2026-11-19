# KaBuyo — Glassmorphism 2.0 Design System

A portable reference for reimplementing the KaBuyo glass aesthetic on any page or project.
Source of truth: `frontend/css/pages/landing-glass.css` + `frontend/css/base/glass-core.css`.

## 1. Design Language

- **Thickness, not tint.** Glass has a gradient edge ring (bright top-left → cool bottom-right), a directional bevel, and an inner glow.
- **Edges react to light.** The ring brightens and follows the cursor via `--lg-mx` / `--lg-my` (written by JS) through the registered `--lg-glow` property.
- **Chromatic depth.** Cyan / violet / amber / rose light bleeds through surfaces and into rims — never over text.
- **Fluid surfaces.** No grain/noise. A light sheen glides across each pane on hover (`--lg-sheen`); coloured blobs drift and counter-rotate behind the glass; edge light travels the rim.
- **Saturated backdrops.** `saturate()` + `brightness()` keep the light field vivid under glass.
- **Springy motion.** `linear()` easing where supported, with a cubic-bezier fallback.
- **Motion is opt-in.** `html.lg-js` gates every hidden state; the page stays readable if JS never arrives.
- **Accessible.** Respects `prefers-reduced-motion`, `prefers-reduced-transparency`, `prefers-contrast`; falls back to solid surfaces without `backdrop-filter`.

## 2. Registered Properties

```css
@property --lg-glow   { syntax: "<number>";  inherits: true;  initial-value: 0; }
@property --lg-sheen  { syntax: "<percentage>"; inherits: true; initial-value: -40%; }
@property --lg-angle  { syntax: "<angle>"; inherits: false; initial-value: 0deg; }
```

## 3. Tokens (CSS variables on `:root` / `.landing-page`)

### Palette
| Token | Value |
|---|---|
| `--lg-ink` | `#f6f7f8` |
| `--lg-muted` | `#a8afb7` (`.landing-page`: `#c9cfd6`) |
| `--lg-dim` | `#7b828a` (`.landing-page`: `#a3aab1`) |
| `--lg-cyan` | `#8fd8ff` |
| `--lg-violet` | `#b7a8ff` |
| `--lg-amber` | `#ffcf9a` |
| `--lg-rose` | `#ff9ec7` |
| `--lg-mint` | `#9cf0d1` |

> [!IMPORTANT]
> The shipped interface is **monochrome**. The cyan / violet / amber / rose / mint tokens remain defined for the landing experiment, but the current pages use white and grey only: no rainbow accents, no coloured status pills, no gradient text. Treat the accent tokens as reserved, not as a palette to reach for.
>
> The base muted/dim values above are also below what glass can carry. Inside `.landing-page` they are raised to `#c9cfd6` / `#a3aab1`, and per-page overlays set their own tiers — use §5.1, not this table, when choosing text colour.



### Surface
| Token | Value |
|---|---|
| `--lg-glass-tint` | `linear-gradient(145deg, rgba(255,255,255,.14) 0%, rgba(255,255,255,.05) 36%, rgba(255,255,255,.015) 62%, rgba(255,255,255,.07) 100%)` |
| `--lg-glass-edge` | `rgba(255,255,255,0.16)` |
| `--lg-glass-edge-strong` | `rgba(255,255,255,0.28)` |
| `--lg-edge` | gradient ring (white → cyan → violet) |
| `--lg-bevel` | inset highlights (top-left white, bottom-right cyan) |
| `--lg-highlight` | `inset 0 1px 0 …, inset 0 -1px 0 …, var(--lg-bevel)` |
| `--lg-shadow` | `0 34px 70px -34px rgba(0,0,0,.95), 0 12px 28px -18px rgba(0,0,0,.8), 0 0 90px -52px rgba(143,216,255,.2)` |

### Geometry / motion
| Token | Value |
|---|---|
| `--lg-radius-lg` | `28px` |
| `--lg-radius-md` | `20px` |
| `--lg-blur` | `blur(24px) saturate(170%) brightness(1.06)` |
| `--lg-blur-soft` | `blur(14px) saturate(155%) brightness(1.05)` |
| `--lg-ease` | `cubic-bezier(0.16, 1, 0.3, 1)` |
| `--lg-spring` | `cubic-bezier(0.34, 1.45, 0.64, 1)` (or `linear(...)` where supported) |

## 4. Core Recipes

### 4.1 Ambient light field (fixed, behind content)
```css
.lg-ambient { position: fixed; inset: 0; z-index: 0; pointer-events: none; opacity: 0; transition: opacity 2s var(--lg-ease); }
.site-revealed .lg-ambient { opacity: 1; }
```
Contains `.lg-orb--a/b/c` (radial gradients, animated drift), `.lg-grid-lines`, `.lg-noise`, and an aurora `::before` conic wash. All pure gradients (no `filter: blur`) for GPU cheapness.

### 4.2 Glass primitive (`.lg-glass`)
```css
.lg-glass {
  position: relative;
  background: linear-gradient(115deg, rgba(255,255,255,.12) 0%, rgba(255,255,255,0) 26%, rgba(255,255,255,0) 72%, rgba(255,255,255,.05) 100%),
    linear-gradient(115deg, transparent calc(var(--lg-sheen) - 22%), rgba(255,255,255,.12) var(--lg-sheen), transparent calc(var(--lg-sheen) + 22%)),
    var(--lg-glass-tint);
  border: 1px solid var(--lg-glass-edge);
  box-shadow: var(--lg-shadow), var(--lg-highlight);
  backdrop-filter: var(--lg-blur);
  transition: --lg-glow .6s ease, --lg-sheen 1.4s var(--lg-ease);
}
.lg-glass:hover { --lg-glow: 1; --lg-sheen: 140%; }
```

### 4.3 Edge ring (1px masked rim)
Apply `::before` to hosts (header, filter bar, cards, panels, sell panel):
```css
host::before {
  content: ""; position: absolute; inset: 0; padding: 1px;
  border-radius: inherit; pointer-events: none; z-index: 3;
  background: radial-gradient(260px circle at var(--lg-mx,50%) var(--lg-my,0%),
      rgba(255,255,255, calc(.9 * var(--lg-glow))) 0%, rgba(255,255,255,0) 62%),
    var(--lg-edge);
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  mask-composite: exclude;
}
```
**Warning:** if a host already uses `::before` for content (e.g. testimonial photos), skip the ring on that host.

### 4.4 Pointer-tracked spotlight (`.lg-spotlight`)
```css
.lg-spotlight::after {
  content: ""; position: absolute; inset: 0; border-radius: inherit;
  pointer-events: none; opacity: 0; mix-blend-mode: screen;
  transition: opacity .5s ease;
  background: radial-gradient(180px circle at var(--lg-mx,50%) var(--lg-my,0%), rgba(255,255,255,.15) 0%, transparent 70%),
    radial-gradient(420px circle at var(--lg-mx,50%) var(--lg-my,0%), rgba(143,216,255,.1) 0%, rgba(183,168,255,.05) 40%, transparent 72%);
}
.lg-spotlight:hover::after { opacity: 1; }
```
JS writes `--lg-mx` / `--lg-my` as percentages on `pointermove`.

### 4.5 Chips (small glass pieces)
```css
.chip {
  backdrop-filter: var(--lg-blur-soft);
  box-shadow: inset 0 1px 0 rgba(255,255,255,.26),
    inset 0 -6px 10px -8px rgba(143,216,255,.24),
    0 8px 20px -14px rgba(0,0,0,.8);
}
```

### 4.6 Buttons
- **Metallic primary** (white bg): cool under-glow + cursor bloom + sheen sweep on hover.
- **Ghost glass** (dark bg): conic rim that spins on hover + cursor bloom.
- **Details** (outline): fill rises from bottom on hover.
- All buttons: `transform: translateY(-2px)` on hover, `scale(0.985)` on active, spring easing.

### 4.7 Motion primitives
```css
.lg-js .lg-rise { opacity: 0; transform: translate3d(0,28px,0); transition: opacity 1s var(--lg-ease), transform 1s var(--lg-ease); transition-delay: calc(var(--lg-i,0) * 90ms); }
.lg-js .lg-rise.is-in { opacity: 1; transform: translate3d(0,0,0); }
```
Revealed via IntersectionObserver (`.is-in`).

### 4.8 Focus
```css
:focus-visible { outline: 2px solid rgba(143,216,255,.9); outline-offset: 3px; }
```

## 5. Accessibility & Fallbacks

```css
@media (prefers-reduced-motion: reduce) {
  .lg-js .lg-rise, .lg-js .lg-reveal, ... { opacity: 1 !important; transform: none !important; transition: none !important; }
  .lg-orb, .lg-hero-card, .lg-scroll-cue-line::after { animation: none !important; }
}
@supports not ((backdrop-filter: blur(2px)) or (-webkit-backdrop-filter: blur(2px))) {
  /* swap translucent glass for solid #14161a */
}
@media (prefers-reduced-transparency: reduce), (prefers-contrast: more) {
  /* solid surfaces, crisp edges, no backdrop-filter */
}
```

### 5.1 Contrast tiers (shipped)

Glass lowers contrast, so text colour is chosen against the surface it actually sits on, not against pure black. The site uses four tiers:

| Tier | Colour | Used for |
|---|---|---|
| Value | `#ffffff` | Numbers, prices, active labels, headings |
| Label | `#b6bdc4` | Field labels, small tracked uppercase labels |
| Body | `#b3bac1` | Paragraphs, descriptions, hints |
| Note | `#a2aab2` | Footnotes, timestamps, metadata, footer |

Rules that came out of the audit:

- Body copy must clear roughly **4.5:1** against the tint it sits on. `#9aa2aa` and below failed at these tint levels — do not reintroduce them.
- Small tracked labels are **10.5px minimum**. 9.5px uppercase with letter-spacing is unreadable on glass regardless of colour.
- Placeholders sit one tier below body copy so they still read as empty, but never below `#9aa2aa`.
- Hierarchy is carried by weight and size, not by dropping contrast further. No tier goes below note level.

## 6. JS Contract

- Add `html.lg-js` class as early as possible (gates hidden states).
- `glass-interactions.js` provides: header condense, mobile nav, spotlight (adds `.lg-spotlight` + writes `--lg-mx/--lg-my`), scroll reveals (`.lg-rise`/`.lg-reveal` → `.is-in`).
- Optional per-page: parallax via GSAP/ScrollTrigger.

## 7. Iconography

Library: **Phosphor** (`@phosphor-icons/web`, loaded from unpkg in each page `<head>`). The shipped site uses the default regular weight, written as a `<span>` so it inherits text styles:

```html
<span class="ph ph-<name>" aria-hidden="true"></span>
```

- Icons are **decorative**: always `aria-hidden="true"`, never the only label.
- Inside a button, the icon is the **first child**, before the label text, and the button is `display: inline-flex; align-items: center; gap: 8px`.
- Colour contrast: dark icon on white/light buttons, white icon on glass/dark buttons. An icon that inherits a text colour will disappear on a mismatched surface — set it explicitly.
- Material Symbols is legacy. Do not add a new one; convert the control to Phosphor while you are in it.
- Verify a name exists in `@phosphor-icons/web@2.1.1` before using it (`.ph.ph-<name>:before` must be in the regular `style.css`). Phosphor 2 renamed many 1.x names.

## 8. Reimplementation Checklist

- [ ] Include `glass-core.css` (shared tokens + primitives) on every page.
- [ ] Add ambient field markup (`.lg-ambient` + three `.lg-orb`).
- [ ] Use `.lg-glass` / `.lg-spotlight` / `.lg-rise` primitives.
- [ ] Load `glass-interactions.js` for interactions.
- [ ] Add the Phosphor script, convert icons, set explicit icon colours.
- [ ] Add `page-transitions.css` and the `kb-vt` head flag.
- [ ] Audit `::before` usage before applying edge ring.
- [ ] Check text against the contrast tiers in §5.1.
- [ ] Test reduced-motion / reduced-transparency / no-backdrop-filter fallbacks.
- [ ] Verify responsive breakpoints (1180/1024/900/768/600).

## 9. File Map

| File | Role |
|---|---|
| `public/css/styles.css` | Base tokens, layout primitives, shared components |
| `public/css/glass-core.css` | Shared 2.0 tokens + primitives (every page) |
| `public/css/motion.css` | Reveal/entrance motion shared across pages |
| `frontend/css/pages/landing-glass.css` | Landing layout, hero, ambient twist |
| `public/css/cars-glass.css` | Catalog: filter sidebar, card grid |
| `public/css/car-details-glass.css` | Detail showroom layout |
| `public/css/compare-glass.css` | Comparison board |
| `public/css/sell-glass.css` | Consignment dossier: hero, rail, step cards, fields |
| `public/css/contact-glass.css` | Concierge: channels, map card, FAQ, CTA |
| `public/css/admin-glass.css` | Dashboard surfaces and charts |
| `public/css/page-transitions.css` | Cross-document View Transitions + fallback fade |
| `public/js/glass-interactions.js` | Header condense, mobile nav, spotlight, reveals |
| `public/js/landing-glass.js` | Landing parallax |
| `public/js/sell-flow.js` | Sell progress rail (`is-active` / `is-done`) |
| `public/js/transitions.js` | Transition orchestration, prefetch, nav guard |
| `public/js/motion.js` | Scroll reveals gated on transition arrival |
| `DESIGN.md` | This document |

## 10. Per-page overlays and required load order

A page's base stylesheet owns structure; the glass overlay owns appearance. Never merge the two.

```html
<link rel="stylesheet" href="css/styles.css">
<link rel="stylesheet" href="css/<page>.css">
<link rel="stylesheet" href="css/motion.css">
<link rel="stylesheet" href="css/glass-core.css">
<link rel="stylesheet" href="css/<page>-glass.css">
<link rel="stylesheet" href="css/page-transitions.css">
<script src="https://unpkg.com/@phosphor-icons/web"></script>
<script>if('onpageswap' in window)document.documentElement.classList.add('kb-vt');</script>
```

Rules:

- Overlays **add**, they do not delete. A `<page>.css` rule is superseded by a later overlay rule, never removed.
- An overlay may re-group layout *inside* a section (splitting a mega-card into sub-cards, moving a list into a rail). It must not change the page's data contract, IDs other scripts query, or form field names.
- Transition rules load last so specificity conflicts resolve in their favour.
- Page-specific JS is a separate file (`<page>.js`), and anything that only decorates scroll position is its own small file (`sell-flow.js`) so a failure there cannot break the form.

## 11. Page transitions

Native cross-document View Transitions, with a CSS fallback for browsers without them.

```css
@view-transition { navigation: auto; }
```

- The `kb-vt` class is added by an inline head script when `'onpageswap' in window`, so CSS can feature-detect without JS running first.
- `transitions.js` intercepts same-origin link clicks, prefetches the destination, guards against double navigation, and lets the browser perform the actual navigation — URLs and history are never replaced by JS.
- `motion.js` holds scroll reveals until the arrival transition ends, so new content does not animate underneath a running transition.
- Motion is one continuous upward move: the old page stays opaque and drifts up (`~380ms`), the new page fades (`~60%` of the duration) and rises. Backdrop is `#0b0c0e`; `mix-blend-mode: normal`.
- **No `view-transition-name` on the navbar or logo.** Shared nav elements were tried and removed: the nav pill rescaled between pages, blew up on HiDPI, and bled across the header. The nav crossfades with the root and reads as static because it occupies the same slot every time.
- Only `opacity` and `transform` are animated. Everything respects `prefers-reduced-motion`.

## 12. Third-party embeds

- **Google Maps (contact page).** Use the no-key embed endpoints — `maps.google.com/maps?q=<lat>,<lng>&z=17&output=embed`. The `/maps/@lat,lng,.../data=...` viewer URL responds with `X-Frame-Options: SAMEORIGIN` and cannot be iframed; link to it with `target="_blank"` instead.
- Keep a solid `background` on the embed's frame so the card does not flash white while the iframe paints.
- Use `loading="lazy"` and a descriptive `title`. Give the frame a `filter: grayscale()` treatment if the palette must stay monochrome — the map stays fully interactive.
- **Never overlay the map's logo or attribution.** Google's policy requires it visible. Put your own labels and controls in a bar beneath the embed, not floating on top of it.

