# Luminia OS — Frontend UI Architecture

This directory contains the single-page application (SPA) interface for **Luminia Sovereign OS**, engineered with React 19, Vite, and an Apple Human Interface Guidelines (HIG) design system.

## Key Principles & Design System
- **Pure Apple HIG Aesthetics**: Adheres to macOS Sequoia / iOS 18 design principles with clean solid background hierarchy (`#F5F5F7` light canvas / `#000000` OLED dark canvas), hairline separators, and continuous squircle border radii.
- **Strict 8pt Grid & Typography**: Built on Apple's standard system typography scale (`Large Title` to `Caption 2` and `--text-micro: 10px`) with consistent 8pt spacing tokens.
- **Zero Heavy External UI Frameworks**: Pure Vanilla CSS design tokens (`src/index.css`) and lightweight SVG icons via `lucide-react`.

## Structure Overview
```
frontend/
├── public/
│   └── favicon.svg           # Application SVG icon
├── src/
│   ├── components/           # Reusable Apple HIG UI components
│   │   ├── Dock.jsx          # macOS-style persistent bottom dock with indicators
│   │   ├── Header.jsx        # Translucent top navigation with real-time status
│   │   ├── SubtasksModal.jsx # Checklist modal with spring-checked states
│   │   └── TaskModal.jsx     # Apple sheet task creation dialog
│   ├── views/                # Core domain views
│   │   ├── TimelineView.jsx  # Primary schedule & circadian focus timeline
│   │   ├── InboxView.jsx     # Unstructured task capture and triage
│   │   ├── AIHubView.jsx     # Air-gapped AI: Bi-LSTM, DP-RAG, Socratic, Tone Guard
│   │   ├── HealthView.jsx    # Daily energy point budget & ergonomic postures
│   │   ├── ReplanView.jsx    # Dynamic rescheduling and backlog reallocation
│   │   ├── FinanceView.jsx   # Cashflow forecasting & client health metrics
│   │   └── SettingsView.jsx  # Sovereign preferences & chronotype configuration
│   ├── App.jsx               # Top-level state orchestration & routing
│   ├── index.css             # Apple HIG design tokens & component classes
│   └── main.jsx              # React DOM 19 client mount
├── vite.config.js            # Vite build configuration
└── package.json              # Dependencies and scripts
```

## Development & Build Commands
- `npm run dev`: Start local Vite development server with Hot Module Replacement (HMR).
- `npm run build`: Compile production bundle into `frontend/dist/`.
- `npm run lint`: Run `oxlint` static code analysis.
- `npm test`: Run linting and production build verification.
