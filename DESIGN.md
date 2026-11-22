# DESIGN.md: Lumina Design Specification

## 1. Design Direction: Apple Human Interface Guidelines (OLED Native)
Lumina follows Apple's desktop and iPadOS design language, adapted for dark-mode workstations. The visual tone is precise, disciplined, and calm.

## 2. Surfaces & Hierarchy
- **Canvas (`#000000`)**: Deep black background allowing high-contrast text and vibrant Apple accents to emerge naturally.
- **Frosted Header (`backdrop-filter: blur(25px) saturate(190%)`)**: Fixed top bar providing system status, active capacity badge, and quick time indicator.
- **Floating Dock**: Bottom-docked macOS style navigation with icon tooltips, responsive overflow scrolling on mobile/tablet viewports, and active indicator dot.
- **Surface Cards (`#1C1C1E`)**: Elevated cards with 1px hairline border (`rgba(84, 84, 88, 0.36)`) and continuous 16px corner smoothing.

## 3. Modular CSS Architecture
To replace the 1,400-line monolithic `index.css`, styling is structured into modular layers:
- `tokens.css`: Colors, spacing, radii, typography scales, z-indices.
- `base.css`: CSS reset, typography base, smooth scroll, reduced motion overrides.
- `components.css`: Buttons, cards, modals, form inputs, header, dock, badges.
- `responsive.css`: Mobile breakpoints (max-width 950px, 768px, 480px) and viewport adjustments.

## 4. Micro-Interactions & Animation Standards
- **Duration**: Fast transitions (150ms for hovers, 250ms for sheet modals, 300ms for view transitions).
- **Easing**: Exponential ease-out (`cubic-bezier(0.16, 1, 0.3, 1)`). Banned: bounce, spring wobbles, and elastic oscillations.
- **Hardware Acceleration**: Only animate `transform` and `opacity`.

## 5. Anti-Pattern Enforcements
- Banned: 4px side-tab border cards (`borderLeft: 4px solid ...`).
- Banned: Em-dashes in UI labels and descriptions.
- Banned: Emoji icons in place of SVG vectors.
