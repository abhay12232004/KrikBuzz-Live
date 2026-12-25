# UI Design System: Ice Silver, Deep Aubergine and Marigold

## 1. Source and direction
Editorial broadcast look combining **Ice Silver (`#DDE3E8`)**, **Deep Aubergine (`#3A0F34`)**, and **Marigold (`#EAAA00`)** per the owner's reference palette (25 Dec 2026). Deep Aubergine forms the dark canvas and layered surfaces (`#160514` -> `#240921` -> `#3A0F34`), Ice Silver drives crisp typography, fine 1px editorial hairlines and cool info chips, Marigold drives primary actions, live status, sixes, rewards and focus rings, and semantic ruby (`--color-crimson`) is reserved strictly for wicket chips (`W`).

## 2. Hard rules
No purple gradients. No pill-shaped buttons or tags. No emoji anywhere in UI or data. No fake reviews, metrics, online counts or fan counters. No vague hero text. No em dashes in UI copy. No scroll-triggered or cursor animations. No stock or AI-generated photos (the header uses flat colour and lines). No "Made with AI" tag.

## 3. Colour tokens
| Token | Hex | Use | Contrast |
|---|---|---|---|
| `--color-bg` | `#160514` | Deep Aubergine ground | |
| `--color-surface` | `#240921` | Elevated Aubergine cards | |
| `--color-surface-2` | `#3A0F34` | Deep Aubergine panels, inputs, rows | |
| `--color-border` | `#54214C` | Hairline card dividers | decorative only |
| `--color-border-strong` | `#8B5A83` | Input and control borders | 3.00 on surface-2 |
| `--color-text` | `#EDF1F4` | Bright Ice Silver main text | 14.25 on surface-2 |
| `--color-text-2` | `#DDE3E8` | Ice Silver secondary text | 12.50 on surface-2 |
| `--color-text-3` | `#A8B3BE` | Ice Silver labels & timestamps | 7.59 on surface-2 |
| `--color-yellow` | `#EAAA00` | Marigold primary CTA, LIVE tag, six chip, points, badges, focus ring, active tab line | `#160514` text 9.61 |
| `--color-marigold-hover` | `#F5B818` | Marigold hover and pressed | `#160514` text 10.65 |
| `--color-crimson` | `#C81E4B` | Wicket chip (`W`) | `#EDF1F4` text 4.94 |
| `--color-crimson-hover` | `#A5153C` | Semantic hover | `#EDF1F4` text 6.65 |
| `--color-crimson-text` | `#FF85A6` | Semantic highlight text | 6.80 on surface-2 |
| `--color-blue` | `#4A6378` | Metallic Ice-Steel four chip | `#EDF1F4` text 5.52 |
| `--color-blue-text` | `#DDE3E8` | Ice Silver links, AI commentary label | 12.50 on surface-2 |
| `--color-success` | `#3DD68C` | Connected dot, correct prediction | `#160514` text 10.50 |
| `--color-error-text` | `#FF9B8A` | Error text, always with an icon | 7.94 on surface-2 |

Ratios were calculated with the WCAG 2.1 formula. White text never sits on marigold or success.

```css
@import "tailwindcss";
@theme {
  --color-bg:#160514; --color-surface:#240921; --color-surface-2:#3A0F34;
  --color-border:#54214C; --color-border-strong:#8B5A83;
  --color-text:#EDF1F4; --color-text-2:#DDE3E8; --color-text-3:#A8B3BE;
  --color-crimson:#C81E4B; --color-crimson-hover:#A5153C; --color-crimson-text:#FF85A6;
  --color-blue:#4A6378; --color-blue-text:#DDE3E8;
  --color-yellow:#EAAA00; --color-marigold-hover:#F5B818;
  --color-success:#3DD68C; --color-error-text:#FF9B8A;
  --font-display:"Barlow Condensed", system-ui, sans-serif;
  --font-body:"Barlow", system-ui, sans-serif;
  --radius-sm:4px; --radius-md:8px; --radius-lg:12px;
}
```

## 4. Typography, Depth & Ambient Backdrop
Barlow Condensed (600, 700) with `-0.02em` tracking for scores and headings. Barlow (400, 500, 600) for UI copy, with `font-variant-numeric: tabular-nums` on all numeric figures. Per the owner's instruction (25 Dec 2026), the fixed background layer renders soft animated Ice Silver/White corner blooms (`bg-corner-tl`, `bg-corner-br`, `bg-corner-tr`) drifting slowly (`18s-22s`) into Deep Aubergine, paired with translucent frosted cards (`bg-surface/85 backdrop-blur-md`) and a subtle `inset 0 1px 0 rgba(221, 227, 232, 0.10)` top specular edge. Disabled automatically under `prefers-reduced-motion: reduce`.

## 5. Components & Favicon
- `client/public/favicon.svg`: 32x32, Marigold (`#EAAA00`) square with radius 6, Deep Aubergine (`#3A0F34`) cricket ball with Ice Silver (`#DDE3E8`) curved seam.
- All other component rules, responsive breakpoints (`320-767`, `768-1023`, `1024+`), accessibility requirements, and animation budgets remain strictly enforced.
