# Design System: Lumina

Generated via `uiux-designer` design intelligence engine.

## Visual Identity & Philosophy
- **System**: Apple Human Interface Guidelines (HIG) with Dark Mode (OLED) Sovereign Theme.
- **Surface Mode**: Operate & Read (High-density creator cockpit with zero cognitive drag).
- **Primary Typography**: `-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", Inter, sans-serif`
- **Monospace Typography**: `"SF Mono", Monaco, Menlo, Consolas, monospace`

## 3 Dials Calibration (`design-taste-frontend`)
- **DESIGN_VARIANCE: 6** — Asymmetric workspace balance, intentional micro-surfaces, docked navigation.
- **MOTION_INTENSITY: 4** — Subtle spatial continuity, GPU-accelerated transforms (`transform`, `opacity` only), zero bounce easing.
- **VISUAL_DENSITY: 7** — High-efficiency dashboard grid, 8pt spatial rhythm, tight metric cards.

## Semantic Palette (Dark Mode OLED Native)
| Role | Token Name | Value | Usage |
|------|------------|-------|-------|
| Canvas Background | `--color-background` | `#000000` | Pure OLED black deep canvas |
| Elevated Surface | `--color-card` | `#1C1C1E` | Card containers, modals, sheets |
| Secondary Surface | `--color-card-subtle` | `#2C2C2E` | Hover states, secondary sections |
| Primary Label | `--color-foreground` | `#FFFFFF` | High-contrast readable headings & body |
| Secondary Label | `--color-muted-foreground`| `#98989D` | Footnotes, timestamps, metadata |
| Terse Border / Hairline | `--color-border` | `rgba(84, 84, 88, 0.36)` | 1px retinal hairlines |
| Apple System Blue | `--color-primary` | `#0071E3` | Primary active actions, focus rings |
| Apple System Green | `--color-success` | `#34C759` | Health status, positive delta, on-track |
| Apple System Orange | `--color-accent` | `#FF9500` | Warning, energy load alerts, burn rate |
| Apple System Red | `--color-destructive` | `#FF3B30` | Destructive operations, high risk |
| Glass Frosting | `--glass-blur` | `blur(25px) saturate(190%)` | Docks, headers, floating sheets |

## Layout & Spatial Geometry
- **Grid Unit**: 8pt strict geometric scale (`4px`, `8px`, `16px`, `24px`, `32px`, `48px`, `64px`).
- **Radii Continuous**:
  - Small / Badge: `6px`
  - Control / Button: `10px`
  - Card / Panel: `16px`
  - Sheet / Modal: `24px`
  - Pill / Status: `9999px`

## Strict Anti-Slop Discipline
1. Zero side-tab border cards (`borderLeft: 4px solid ...` banned).
2. Zero bounce or elastic spring easing curves (smooth cubic deceleration only).
3. Zero emoji used as interface icons (Lucide SVG vectors exclusively).
4. Zero em-dashes (`—`) in user-facing UI copy.
5. All interactive buttons have minimum 44x44px touch targets.
