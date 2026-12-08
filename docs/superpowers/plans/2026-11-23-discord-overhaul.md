# Implementation Plan: 100% Discord Desktop (Ash Dark) UI & UX Overhaul

## 1. Interaction Brief (/emil-design-eng)
- **High-Frequency Actions (100+/day: Channel Hops, Quick Switcher Jump, Keyboard Navigation)**:
  - Duration: `0ms` (Instant). No lag, no sluggish transition between channel contents.
- **Guild Icon Circle-to-Squircle Morph & White Pill**:
  - Purpose: Spatial indication of active guild selection.
  - Duration: `150ms` (Enter) / `100ms` (Exit).
  - Easing: `cubic-bezier(0.2, 0, 0, 1)`.
  - Properties: `border-radius`, `height`, `background-color` (GPU accelerated).
- **Hover Action Bar on Message Rows**:
  - Purpose: Rapid contextual actions (React, Reply, More).
  - Duration: `60ms` fade in.
  - Easing: `ease-out`.
- **Modals, Quick Switcher & User Profile Popouts**:
  - Purpose: Elevation hierarchy.
  - Duration: `150ms` enter (`transform: scale(0.96); opacity: 0 -> scale(1); opacity: 1`), `100ms` exit.
  - Easing: `cubic-bezier(0.16, 1, 0.3, 1)`.
- **Full-Screen Settings Overlay**:
  - Purpose: Complete distraction-free context change.
  - Duration: `120ms` opacity fade + `scale(0.98)` entry.

### Motion Upgrade Review
| Before | After | Why |
| --- | --- | --- |
| `transition: all 0.24s` on buttons | `transition: background-color 100ms ease, transform 60ms ease` | Eliminate layout recalculation; explicit properties only |
| Static square navigation dock | Morphing `50% -> 16px` border-radius squircle with left white pill indicator | Exact Discord desktop guild rail visual signature |
| Generic floating modal overlays | Centered Discord `#2B2D31` surfaces with `#111214` shell backdrops | Authentic Discord dialog elevation |
| Sluggish 300ms tab transitions | `0ms` instant DOM view swap on channel click | 100+/day actions must never make the user wait |
| Bubble-style message containers | Flat IRC-style grouped messages with avatar gutter and hover timestamp | Discord Desktop IRC format with zero chat bubbles |

---

## 2. Phase Breakdown

### Phase 1: Verbatim Discord Token Layer & Reset
- Target: `frontend/src/styles/discord-tokens.css`, `frontend/src/styles/discord-layout.css`, `frontend/src/styles/discord-components.css`.
- Implement all `--discord-*` custom properties verbatim.
- Import `Noto Sans` font weights (`400, 500, 600, 700`) as fallback for `gg sans`.
- Set body to `#313338`, text to `#DBDEE1`, `overflow: hidden`, `height: 100vh`.

### Phase 2: 4-Column Layout Framework
- Build `frontend/src/components/discord/GuildRail.jsx` (`72px` fixed width, `#1E1F22`).
- Build `frontend/src/components/discord/ChannelSidebar.jsx` (`240px` fixed width, `#2B2D31`).
- Build `frontend/src/components/discord/UserDock.jsx` (`52px` bottom panel, `#232428`).
- Build `frontend/src/components/discord/ChannelHeader.jsx` (`48px` top bar, `#313338`).
- Build `frontend/src/components/discord/MemberPanel.jsx` (`240px` collapsible right panel).

### Phase 3: Flat IRC Message Stream & Composer
- Build `frontend/src/components/discord/DiscordMessageRow.jsx` (Grouped continuation vs author start, hover timestamp, floating toolbar).
- Build `frontend/src/components/discord/DiscordEmbed.jsx` (Discord-spec embed card with 4px colored accent bar, fields, media).
- Build `frontend/src/components/discord/DiscordComposer.jsx` (`#383A40` container, auto-expanding textarea, `+` button, reply pill, typing indicator).
- Refactor `TimelineView` and `InboxView` to render tasks as native Discord message stream items.

### Phase 4: Full-Screen Settings Overlay, Popouts & Context Menus
- Build `frontend/src/components/discord/DiscordSettingsOverlay.jsx` (218px nav sidebar + 740px content + circular `ESC` button).
- Build `frontend/src/components/discord/UserProfilePopout.jsx` (300px profile card with banner, avatar cutout, and badges).
- Build `frontend/src/components/discord/DiscordContextMenu.jsx` (`#111214` right-click menu with Blurple hover).
- Build `frontend/src/components/discord/QuickSwitcher.jsx` (`Ctrl+K` modal with channel and view fuzzy search).

### Phase 5: Keyboard Shortcuts & Mobile Responsive Drawers
- Wire global keydown listeners: `Ctrl+K`, `Alt+Up/Down`, `Ctrl+U`, `Ctrl+F`, `Esc`.
- Implement responsive slide-over drawer for viewports `< 768px`.

### Phase 6: Automated Verification & Anti-Slop Audit
- Write Vitest tests for Discord components (`GuildRail`, `ChannelSidebar`, `DiscordMessageRow`, `QuickSwitcher`).
- Run Playwright E2E verification test checking computed styles, interactions, shortcuts, and 0 console errors.
- Run `impeccable detect` live scans on desktop and mobile (`390x844`).
- Clean up obsolete CSS files and run `verification-before-completion`.
