# Changelog

All notable changes to the **Luminia Sovereign OS** project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.1.0] - 2026-09-08

### Added
- **Project Structure Reorganization**:
  - Moved design reference mockups into dedicated [`docs/design_references/`](docs/design_references/) directory.
  - Added root [`README.md`](README.md), [`CHANGELOG.md`](CHANGELOG.md), [`LICENSE`](LICENSE), [`.env.example`](.env.example), [`.editorconfig`](.editorconfig), and [`.gitattributes`](.gitattributes).
  - Enhanced root [`.gitignore`](.gitignore) with complete rules for virtualenvs, runtime databases, OS files, and caches.
- **Frontend Architecture Documentation**: Added component structure guide in [`frontend/README.md`](frontend/README.md).

### Changed
- Updated [`frontend/package.json`](frontend/package.json) with standardized package name (`luminia-os-ui`) and description.
- Removed unused template boilerplate assets (`react.svg`, `vite.svg`, `hero.png`, `icons.svg`).

### Fixed
- Fixed React client `TypeError` in AI Hub view when rendering KernelSHAP telemetry attributions returned as dictionary mappings.
- Fixed 14-day trajectory spark bar rendering by safely normalizing daily score objects.

---

## [1.0.0] - 2026-09-07

### Added
- **Apple Human Interface Guidelines (HIG) Design Overhaul**:
  - Established canonical design token foundation in [`frontend/src/index.css`](frontend/src/index.css) supporting both signature off-white (`#F5F5F7`) Light Mode and OLED (`#000000`/`#1C1C1E`) Dark Mode.
  - Standardized SF Pro typography scale (`Large Title` to `Caption 2` and `--text-micro: 10px`).
  - Implemented continuous squircle radii tokens (`10px`, `18px`, `24px`, `9999px`) on an 8pt spacing grid.
  - Added persistent translucent macOS-style bottom dock with glassmorphism and active indicators.
  - Added iOS-style segmented controls, spring toggle switches, and grouped inset cards.
- **Air-Gapped Sovereign AI Engines**:
  - 2-Layer PyTorch Bi-LSTM continuous burnout prediction model with KernelSHAP telemetry attribution.
  - $(\epsilon, \delta)$-Differentially Private RAG engine implementing Grislain's Exponential Noise Mechanism.
  - Socratic Project Scoping Agent with ALIGNAgent-inspired 3-stage brief decomposition.
  - Tone Guard for professional boundary preservation and constructive message rewriting.
  - Real-time OpenCV ergonomics engine for posture and blink-rate monitoring.
- **5-Stage Robust CI/CD Pipeline**:
  - Created [`run_ci.sh`](run_ci.sh) local test runner and [`.github/workflows/ci.yml`](.github/workflows/ci.yml) GitHub Actions pipeline.
  - 15 unit and AI integration tests across all engine modules.
  - Live system smoke probes testing 8 active endpoints.
  - Dynamic test database isolation via `LUMINIA_DB_PATH`.
