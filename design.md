# Design System — Invoice Tracker

Single source of truth for the app's visual language. Derived from the
**Chitrarupa_Website** Figma file (`02CRIgorG0zlo9XcxjnVCQ`, last modified
2026-02-17), which is a **Material Design 3**-based system with a custom warm
"studio" palette. Keep this file in sync whenever the Figma design changes or new
UI is built.

> The live tokens are in [`src/app/globals.css`](src/app/globals.css) (Tailwind v4
> `@theme`). This doc explains what they mean, where they came from, and how to use
> them. When they disagree, `globals.css` is what ships — update both together.

---

## 1. Brand & tone

Warm, earthy, editorial — browns, terracotta, and cream, fitting a photography
studio. Light surfaces, high-contrast cocoa text, a single terracotta accent.
Material 3 structure (elevation, states, shape scale) under a custom color theme.

---

## 2. Color

Sampled from the Figma screens (the file has no published library styles, so
values come from actual usage frequency). Grouped by role.

### Core palette

| Hex | Name | Role in app | CSS token |
|---|---|---|---|
| `#8b4f26` | Terracotta | **Primary / brand** — primary buttons, links, focus ring, active states | `--primary`, `--ring` |
| `#743f1d` | Dark terracotta | Primary **hover** | `--primary-hover` |
| `#c2703a` | Warm amber | **Accent** — background glow, subtle highlights | `--accent` |
| `#221a15` | Cocoa | **Foreground** — body & heading text | `--foreground`, `--card-foreground` |
| `#6c5c52` | Taupe | **Muted foreground** — secondary text, captions, table headers | `--muted-foreground` |
| `#fbf4ef` | Warm paper | **Background** — app canvas (with a soft terracotta glow) | `--background` |
| `#ffffff` | White | **Card / surface** | `--card` |
| `#f4e7df` | Soft cream | **Muted surface** — hover rows, secondary button, chips | `--muted` |
| `#e9d9cd` | Warm sand | **Border** | `--border` |
| `#e2d0c3` | Warm sand (deeper) | **Input border** | `--input` |

Elevation uses **warm cocoa-tinted shadows** (`--shadow-xs/sm/md/lg`, exposed as
`shadow-xs … shadow-lg`), not neutral gray, so cards feel part of the palette.

### Supporting / palette extras (available, not all tokenised yet)

| Hex | Use |
|---|---|
| `#321300`, `#2b1709` | Deep brown — dark surfaces / strong emphasis |
| `#f0dfd7`, `#ffdbc8`, `#ffede5`, `#fff1ea` | Peach/cream tints — subtle fills, banners |
| `#48131c`, `#3b0712` | Maroon — decorative dark accents |
| `#d9d9d9`, `#dadada`, `#b1aaa7` | Neutral grays — disabled, dividers on photos |

### Semantic / status

| Hex | Meaning | CSS token | Where used |
|---|---|---|---|
| `#38761d` | Success / **Paid** | `--success` | Paid status badge |
| `#b15c1a` | Warning / **Partially Paid** | `--warning` | Partial status badge |
| `#ba1a1a` | Error / **Unpaid** + destructive | `--danger` | Unpaid badge, delete, errors |

Status badges render the semantic color at 10% opacity background + solid text +
30% border (see [`status-badge.tsx`](src/components/ui/status-badge.tsx)).

> **Dark mode:** the Figma system includes dark-surface card variants. The app is
> light-only today; if dark mode is added, derive a dark theme from the deep
> browns (`#221a15` surface, `#fff8f5` text) rather than pure black.

---

## 3. Typography

**Two typefaces** (both via `next/font` in [`layout.tsx`](src/app/layout.tsx)):

- **Roboto** — UI / body text (`--font-sans`). The Material default in the Figma file.
- **Fraunces** — a warm editorial display serif for the **wordmark and headings**
  (`--font-display`, used via the `font-display` utility / `CardTitle`). Adds
  studio character without departing from the brand. (The Figma file uses Inter
  for some display text; Fraunces is the app's chosen, more distinctive display
  voice — change here if the brand later standardizes on a specific serif.)

Apply `font-display` to page `<h1>`s, the wordmark, and card titles; everything
else stays Roboto.

Weights in use: **300** (light captions), **400** (body), **500** (labels,
buttons, emphasis), **700** (strong headings).

Type scale (px → rem at 16px base), following Material 3:

| Role | Size | Weight | Tailwind |
|---|---|---|---|
| Display | 57 / 45 / 36 | 400 | `text-5xl`–`text-3xl` |
| Headline | 32 / 28 / 24 | 400 | `text-3xl`–`text-2xl` |
| Title | 22 / 16 | 500 | `text-xl` / `text-base` |
| Body | 16 / 14 | 400 | `text-base` / `text-sm` |
| Label | 14 / 12 | 500 | `text-sm` / `text-xs` |

In-app conventions: page titles `text-2xl font-semibold`, card titles
`text-base font-semibold`, body/labels `text-sm`, helper text `text-xs
text-muted-foreground`.

---

## 4. Spacing

8-pt-leaning grid (with 4 and 10 also common in the source). Use Tailwind spacing
that maps to these values; prefer the bolded steps.

`4` · **`8`** · `10` · `12` · **`16`** · **`24`** · `32` · `40` · `48`

- Component inner padding: 16px (`p-4`) for cards, 8–12px for controls.
- Section gaps: 24px (`gap-6`) between cards; 16px (`gap-4`) within forms.
- Control height: inputs/buttons 40px (`h-10`), small buttons 32px (`h-8`).

---

## 5. Shape (corner radius)

Material 3 shape scale, from observed radii (4 / 8 / 12 / 20 / full):

| Token | Value | Use | CSS |
|---|---|---|---|
| sm | ~6px | small chips, nested elements | `--radius-sm` |
| md | ~8px | **buttons, inputs** | `--radius-md` (`rounded-md`) |
| lg | ~10–12px | **cards, panels** | `--radius-lg` (`rounded-lg`) |
| full | 9999px | status badges, pills, avatars | `rounded-full` |

Base `--radius` is `0.75rem` (12px); `--radius-sm/md/lg/xl` derive from it in `globals.css`.

---

## 6. Components

The Figma file has 336 components / 25 component sets (Material 3). The app
implements the subset it needs as primitives in
[`src/components/ui/`](src/components/ui/), themed by the tokens above. Map:

| Figma component | App primitive | States / variants |
|---|---|---|
| Button (Elevated / **Primary** / Secondary / Text) | [`button.tsx`](src/components/ui/button.tsx) | `primary`, `secondary`, `outline`, `ghost`, `danger` × `sm`/`md`/`lg`; hover, disabled, focus-ring |
| Text field (Filled / Outlined) | [`input.tsx`](src/components/ui/input.tsx), [`textarea.tsx`](src/components/ui/textarea.tsx), [`select.tsx`](src/components/ui/select.tsx) | outlined style; focus ring = primary |
| Card (Primary/Secondary, Elevated/Flat) | [`card.tsx`](src/components/ui/card.tsx) | `Card` + `CardHeader`/`CardTitle`/`CardBody`; flat with subtle shadow |
| Filter chip / Banner | [`status-badge.tsx`](src/components/ui/status-badge.tsx) | Paid / Partially Paid / Unpaid |
| Dividers | Tailwind `divide-*` / `border-*` | list rows, card headers |
| Label / Field | [`label.tsx`](src/components/ui/label.tsx) | `Label`, `Field` (label + control + hint) |

Figma component **states** to honor when extending: **Enabled / Hover / Pressed
/ Disabled** (buttons), and Filled vs Outlined (fields). The app currently styles
enabled/hover/disabled/focus; add pressed (`active:`) if you build richer buttons.

Components present in Figma but **not yet built** (add from here if needed):
Breadcrumb, Pricing card, Carousel/slider, Hero section, Icon button, Image
gallery/container/placeholder, FAQ, Contact form, Video container, Bento blocks,
Pagination, Menu icon.

### Icons
The system uses Material Symbols (search, check, error, cancel, more_vert,
arrow_drop_down) plus Calendar, Call, Camera alt, Clock, Close, Email, Home,
Location, Play circle, Check circle, Error outline. If adding an icon library,
prefer **Material Symbols** to match.

---

## 7. Usage rules

- **Never hardcode hex values** in components. Use the theme tokens / Tailwind
  classes (`bg-primary`, `text-muted-foreground`, `border-border`, …). The tokens
  are the swap point if the brand changes.
- One accent only: terracotta `--primary`. Don't introduce a second brand color;
  use the supporting tints for subtle fills.
- Status color is reserved for payment state — don't use green/red decoratively.
- Keep surfaces light and text cocoa for contrast; reserve deep browns for
  intentional dark sections.
- Respect the spacing/radius scales above rather than arbitrary values.

---

## 8. Regenerating from Figma

Two ways to pull design data again after the Figma file changes:

**A. Framelink Figma MCP (preferred, interactive).** Configured in
[`.mcp.json`](.mcp.json). It needs the Figma token in the **shell environment**
(Claude Code does not read `.env.local` for MCP servers). One-time fix:

```bash
# add to ~/.zshrc (use your real token), then restart the terminal + Claude Code
export FIGMA_API_KEY="figd_your_token_here"
```

Then in Claude Code: "use the figma MCP to read file 02CRIgorG0zlo9XcxjnVCQ".

**B. REST API (no MCP needed).** Uses the token already in `.env.local`:

```bash
curl -s -H "X-Figma-Token: $FIGMA_API_KEY" \
  "https://api.figma.com/v1/files/02CRIgorG0zlo9XcxjnVCQ"
```

The file has **no published library styles**, so colors/type are read from node
usage (frequency), not from a styles endpoint. If the team later publishes color
and text styles in Figma, switch to `/v1/files/<key>/styles` for exact named
tokens.

---

_Last synced from Figma: 2026-06-28._
