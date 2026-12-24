# UI Design System: Crimson, Navy and Yellow

## 1. Source and direction
Layout ideas come from `Krikbuzz_Live_UI_Reference_Pack.pdf`: a dark broadcast look, a wide score header, a recent-balls strip, a feed column with a side column, badge tiles, and a compact mobile view. The references are not copied. Changes made on the owner's instruction: the electric-blue and purple scheme becomes **crimson, navy and yellow**, and layouts are our own arrangement. The purpose of each colour: navy is the ground, crimson is action and live, yellow is reward and big moments, blue is information.

## 2. Hard rules
No purple or purple gradients. No pill-shaped buttons or tags. No emoji anywhere in UI or data. No fake reviews, metrics, online counts or fan counters. No vague hero text. No em dashes in UI copy. No scroll-triggered or cursor animations. No stock or AI-generated photos (the header uses flat colour and lines). No "Made with AI" tag.

## 3. Colour tokens
| Token | Hex | Use | Contrast |
|---|---|---|---|
| `--color-bg` | `#0A1128` | Page | |
| `--color-surface` | `#121C3D` | Cards | |
| `--color-surface-2` | `#1A2752` | Inputs, rows, chips | |
| `--color-border` | `#2A3A6B` | Decorative dividers | decorative only |
| `--color-border-strong` | `#5A6DA8` | Input and control borders | 3.33 on surface |
| `--color-text` | `#F5F7FF` | Main text | 15.59 on surface |
| `--color-text-2` | `#AEB9D6` | Secondary | 8.51 on surface |
| `--color-text-3` | `#8E9BC0` | Timestamps | 6.04 on surface |
| `--color-crimson` | `#C8174A` | Primary button fill, live tag, wicket | white text 5.71 |
| `--color-crimson-hover` | `#A8123D` | Hover and pressed | white text 7.45 |
| `--color-crimson-text` | `#FF7096` | Crimson used as text | 6.36 on surface |
| `--color-blue` | `#2557D6` | Four chip, info fill | white text 6.15 |
| `--color-blue-text` | `#8AAEFF` | Links, AI commentary label | 7.61 on surface |
| `--color-yellow` | `#FFC93C` | Six chip, points, badges, focus ring, active tab line | navy text 12.17 |
| `--color-success` | `#3DD68C` | Connected dot, correct prediction | 9.96 with navy text |
| `--color-error-text` | `#FF9B8A` | Error text, always with an icon | 8.19 on surface |

Ratios were calculated with the WCAG 2.1 formula. White text never sits on yellow or success.

```css
@import "tailwindcss";
@theme {
  --color-bg:#0A1128; --color-surface:#121C3D; --color-surface-2:#1A2752;
  --color-border:#2A3A6B; --color-border-strong:#5A6DA8;
  --color-text:#F5F7FF; --color-text-2:#AEB9D6; --color-text-3:#8E9BC0;
  --color-crimson:#C8174A; --color-crimson-hover:#A8123D; --color-crimson-text:#FF7096;
  --color-blue:#2557D6; --color-blue-text:#8AAEFF;
  --color-yellow:#FFC93C; --color-success:#3DD68C; --color-error-text:#FF9B8A;
  --font-display:"Barlow Condensed", system-ui, sans-serif;
  --font-body:"Barlow", system-ui, sans-serif;
  --radius-sm:4px; --radius-md:8px; --radius-lg:12px;
}
```

## 4. Typography
Barlow Condensed (600, 700) for scores and headings. Barlow (400, 500, 600) for everything else. All numbers use `font-variant-numeric: tabular-nums`.

| Style | Font | Mobile | Desktop (1024+) | Weight | Line height |
|---|---|---|---|---|---|
| Score | Condensed | 44px | 64px | 700 | 1.0 |
| H1 | Condensed | 28px | 36px | 700 | 1.15 |
| H2 (card title) | Condensed | 20px | 22px | 600 | 1.2 |
| Team name | Condensed | 18px | 24px | 600 | 1.2 |
| Body | Barlow | 16px | 16px | 400 | 1.5 |
| Button, tab | Barlow | 15px | 15px | 600 | 1.2 |
| Small | Barlow | 14px | 14px | 400 | 1.45 |
| Caption | Barlow | 12px | 12px | 500 | 1.35 |

Inputs are at least 16px so iOS does not zoom. Sentence case everywhere except team codes.

## 5. Spacing, radius, borders, shadows
- Spacing scale (px): 4, 8, 12, 16, 20, 24, 32, 48, 64.
- Page gutter 16 mobile, 24 tablet, 32 desktop. Max content width 1280. Grid gap 16 mobile, 20 desktop. Card padding 16 mobile, 20 desktop.
- Radius: 4 (tags), 8 (buttons, inputs), 12 (cards, modals). Circles only for ball chips, avatars and status dots.
- Borders: 1px `--color-border` on cards; 1px `--color-border-strong` on inputs; 3px left crimson bar on the newest feed row.
- Shadows: cards none (the border separates them); dropdown and toast `0 8px 24px rgba(0,0,0,.40)`; modal `0 16px 48px rgba(0,0,0,.55)`.

## 6. Components
| Component | Specification |
|---|---|
| Button primary | 44px high, padding 0 16, crimson fill, white text, radius 8. Disabled: opacity .5 and `not-allowed` |
| Button secondary | Same size, transparent, 1px border-strong, text colour |
| Button text | No border, blue-text, underline on hover |
| Input | 44px, surface-2, border-strong, radius 8, label above, error below |
| Card | surface, border, radius 12, header = H2 plus optional action on the right |
| Tag | 4px radius, 2px 8px, caption 600. LIVE = crimson fill, "Simulated match" = yellow outline |
| Tabs | 44px, text-2; selected text with 3px yellow underline |
| Segmented choice (buckets) | 3 equal radio buttons, 52px, border-strong; selected: yellow fill, navy text, check icon |
| Toast | surface-2, radius 8, left 3px bar (yellow badge, success result, error-text failure) |
| Skeleton | surface-2 block, opacity pulse |
| Focus | `outline: 2px solid var(--color-yellow); outline-offset: 2px` on every control |

Ball chips are 36px circles, 16px condensed 700. Meaning is carried by the label, never colour alone.

| Outcome | Label | Style |
|---|---|---|
| Dot | 0 | surface-2, text-3 |
| 1, 2, 3 | 1, 2, 3 | surface-2, text |
| Four | 4 | blue fill, white |
| Six | 6 | yellow fill, navy |
| Wicket | W | crimson fill, white |
| Wide | Wd (Wd+n) | yellow outline, yellow text |
| No-ball | Nb (Nb+n) | yellow outline, yellow text |
| Bye, leg bye | B1, Lb1 | border-strong outline |

Achievement badge: 72px hexagon drawn with inline SVG. Unlocked: yellow fill, navy Lucide icon (Crown KING, Gem MASTER, Trophy CHAMPION, Star LEGEND, Eye ORACLE). Locked: surface-2 with Lock icon. Name and threshold always written below.

Icons: Lucide, 20px (16 in captions), stroke 2, `aria-hidden` unless it is the only label.

## 7. Responsive rules
| Range | Layout |
|---|---|
| 320 to 767 | One column. Compact score sticks to top. Match sections are tabs. Bottom nav |
| 768 to 1023 | Top nav. Score full width. Two columns 3fr 2fr |
| 1024+ | Top nav. 12-column grid: feed column 8, side column 4 |

No horizontal page scroll at 320px. Touch targets at least 44px. Bottom nav respects `env(safe-area-inset-bottom)`.

## 8. Animation
| Event | Animation |
|---|---|
| New ball row | 180ms fade and 8px slide down |
| Score change | 250ms yellow background flash fading out |
| Four, six, wicket chip | one 250ms scale 1 to 1.15 to 1 |
| Tab change | 150ms fade |
| Toast | 200ms in, 150ms out, stays 5 s |
| Badge unlock | 400ms scale .8 to 1, once, no confetti |

Ease-out only. Replayed balls after reconnect are inserted without animation. `prefers-reduced-motion: reduce` disables all of the above.

## 9. Favicon and logo
`client/public/favicon.svg`: 32x32, crimson square with radius 6, one white circle (ball) with a yellow curved seam. Logo: the same mark plus "Krikbuzz Live" in Barlow Condensed 700, "Live" in yellow.

## 10. Reference issues fixed
| In the mockups | Problem | Our rule |
|---|---|---|
| "You have 1 prediction left in this match" | Rule is one per over | "Predict over 4" |
| 124/3 in 11.1 overs, RR 11.18 | 124 / 11.1 is decimal math; correct is 124 x 6 / 67 = 11.10 | Server computes from legal balls |
| Ball labelled 11.0 | No such delivery | Labels run x.1 to x.6 |
| Two rows ranked 1 | Ranking bug | Server assigns unique ranks |
| Google, GitHub, forgot password | Not in scope | Removed |
| 1.2k online, Match Insight, Users, Analytics | No real data behind them | Removed |
| Season and overall leaderboard tabs | No such requirement | Match leaderboard only |
| Emoji in commentary and chat mock | Owner rule | Icons only; commentary strips emoji |
| Sun and moon toggle | Second theme doubles testing | Dark only |
