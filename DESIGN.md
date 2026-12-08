# Discord Desktop (Ash Dark) Design System Lock

## 1. Dials & Design Read
- **DESIGN_VARIANCE**: `1` (Verbatim structural compliance with Discord Desktop; zero unprompted deviation)
- **MOTION_INTENSITY**: `4` (Crisp, utilitarian desktop micro-interactions; instant channel switches, 150ms squircle morph, 150ms popouts)
- **VISUAL_DENSITY**: `8` (Compact desktop workspace density)
- **Theme Lock**: Single theme lock to Discord Ash Dark. Zero light mode leakage.
- **Copy Standard**: Zero em-dashes (`--` or `—`) across all UI copy, empty states, tooltips, and placeholders.

## 2. Discord Ash Dark Color Tokens Verbatim
- `--discord-shell`: `#111214` (Deepest frame, context menus, tooltips)
- `--discord-rail`: `#1E1F22` (Server rail, wells, search input, code blocks)
- `--discord-sidebar`: `#2B2D31` (Channel sidebar, member list, embed cards)
- `--discord-dock`: `#232428` (Bottom-left user dock)
- `--discord-canvas`: `#313338` (Primary workspace canvas, modals)
- `--discord-input`: `#383A40` (Message composer, input fills, hover pills)
- `--discord-hover`: `rgba(128, 132, 142, 0.20)` (`#35373C`)
- `--discord-active`: `rgba(128, 132, 142, 0.36)` (`#404249`)
- `--discord-message-hover`: `rgba(2, 2, 2, 0.06)`
- `--discord-border`: `#3F4147`
- `--discord-header-primary`: `#F2F3F5` (Server names, active channels, modal titles)
- `--discord-text-normal`: `#DBDEE1` (Message body, active inputs)
- `--discord-text-secondary`: `#B5BAC1` (Subheadings, icons, member names)
- `--discord-text-muted`: `#949BA4` (Timestamps, placeholders, categories)
- `--discord-blurple`: `#5865F2` (Hover: `#4752C4`, Active: `#3C45A5`)
- `--discord-link`: `#00A8FC`
- `--discord-mention-bg`: `rgba(88, 101, 242, 0.30)`
- `--discord-mention-text`: `#C9CDFB`
- `--discord-mention-row`: `rgba(240, 178, 50, 0.10)`
- `--discord-mention-border`: `#F0B232`
- `--discord-status-online`: `#23A559`
- `--discord-status-idle`: `#F0B232`
- `--discord-status-dnd`: `#F23F43`
- `--discord-status-offline`: `#80848E`
- `--discord-button-positive`: `#248046` (Hover: `#1A6334`)
- `--discord-button-destructive`: `#DA373C` (Hover: `#A12828`)

## 3. Typography & Hierarchy
- Primary Font Stack: `'gg sans', 'Noto Sans', 'Helvetica Neue', Helvetica, Arial, sans-serif`
- Code Font Stack: `'Consolas', 'JetBrains Mono', 'Monaco', monospace`
- Type Scale:
  - Header: `16px` / `600` / `20px` line-height / `#F2F3F5`
  - Category: `12px` / `700` / `16px` line-height / `uppercase` / `letter-spacing: 0.02em` / `#949BA4`
  - Channel: `16px` / `500` / `20px` line-height (`#949BA4` default, `#F2F3F5` active)
  - Username: `16px` / `500` / `22px` line-height
  - Body: `16px` / `400` / `22px` (`1.375`) / `#DBDEE1`
  - Timestamp: `12px` / `500` / `22px` / `#949BA4`
  - Form Label: `12px` / `700` / `uppercase` / `letter-spacing: 0.02em` / `#B5BAC1`

## 4. Layout Dimensions
- Guild Rail: `72px` fixed width
- Channel Sidebar: `240px` fixed width
- User Dock: `52px` fixed height at bottom of Channel Sidebar
- Channel Header: `48px` fixed height
- Member List: `240px` fixed width (collapsible via `Ctrl+U`)
- Message Composer: `44px` min-height container, `padding: 0 16px 24px 16px`
- Quick Switcher: `570px` max-width modal (`#2B2D31`)
- Settings Overlay: `218px` sidebar + `740px` content pane + `36px` circular ESC button
