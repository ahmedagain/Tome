# Tome 0.1.0 — Switch-inspired library and management

## Goal
Keep the name Tome and the physical-collection identity. Replace the awkward Windows Home layout with a Mango-inspired console carousel and all-games grid, retaining existing console shelves, cases, spines, manuals, museum, and launch transitions. Use subtle Aero-like glass, user-selected themes, clear focus, and consistent controller navigation. The retired Tome theme stays retired.

## Audited baselines
- Tome main: 4d9b3435e1ff7b54f7788fa830505b6f067c9de1 (v1.1.3).
- Mango main: 80b03887b5ff02e01a2cdfeddafa1514d2a53b5b (README v0.7.0; Linux beta also exists). Both GPL v3; retain provenance and corresponding source for any direct port. No third-party artwork or binaries automatically become redistributable.
- Mango is Tauri v2/Rust/React; Tome is Electron/JS. Port behavior using Tome adapters; do not graft two runtime stacks together.
- Tome deliberately disabled PC/Steam/streaming channels. Native recomp support needs an explicitly scoped new entry kind and launch adapter, not wholesale restoration of those old integrations.

## Feature parity matrix

| Area | Mango reference | Tome implementation target |
|---|---|---|
| Library | src/components/library/CarouselView.tsx, GridView.tsx; hooks/useAppNavigation.ts | Home carousel/grid, persistent view, actions dock; preserve existing console shelves and stable IDs |
| Discovery | scanner/*, drives/*, dumps/* | Opt-in multi-drive discovery, missing vs unplugged state, reconciliation, manifests, manual native recomp entries |
| Catalog | catalog.json, catalog/*, CatalogView.tsx | 311-entry offline directory, console filtering, official project links and checksum-verified Windows ZIP extraction added; remote refresh, variant grouping and automatic setup still outstanding |
| Setup | recomp_setup.rs, PrepareWizardModal.tsx, updater/prepare.rs | Select local lawful dumps/update/DLC and build options; validate identities, stream progress, no game/key distribution |
| Mods | mods.rs, GameModsTab.tsx | Folder toggle/import, bounded ZIP staging, and native INI order for supported recompilation INIs now; conflict handling and controller-first in-app panel later |
| Saves | backups.rs, GameBackupsTab.tsx | Manual per-game folder linking, snapshots and transactional pre-restore protection now; automatic discovery and pre-update snapshots still outstanding |
| Graphics | graphics.rs, GraphicsView.tsx, runtimes.rs | Global graphics presets, explicit INI linking and opt-out for supported native titles added; full adapter coverage and local runtime vault outstanding |
| Launch | launcher/*, emulation/* | Preserve Tome emulator support; manually registered native recomp path and history added; adapter discovery, preparation, graceful-stop verification and optional pinned gopher64/ares still outstanding |
| Artwork | artwork/*, CoverArt.tsx | Keep Tome physical art and artwork studio; add official-cover provider and offline thumbnail cache |
| Updates | self_update/*, updater/*, UpdatesModal.tsx | Per-game releases plus verified app update/restart; optional checksum-verified delta tied to exact base; full installer fallback; generation not automated |
| Diagnostics | diagnostics/*, GameDiagnosticsTab.tsx | Controller backend and slot diagnosis, game logs and anonymized reports |
| Settings | settings/*, SetupGuide.tsx | Folder/drive wizard, console toggles, per-game overrides, optional sounds and localization |

## Prior requests to preserve
- Home stays named Home; other console tabs largely unchanged; add all games including never played.
- Per-game add-ons/DLC must be actually consumed through a validated native installer or supported launch adapter, not merely linked. Keep unsupported cases honest.
- Fix controller detected by UI but unavailable in-game (XInput is not the same as SDL/HID). Preserve existing mappings; diagnose hotplug, focus, native device names and virtual-pad conflicts.
- Install app updates inside Tome, verify downloads, restart automatically after approved update when no game is running. Prefer delta updates rather than redownloading the entire ~83 MB package; safe full fallback.
- Retain branding, custom themes, saved selection, favorites, search, hidden games, order, random game, recent additions, collection counts and artwork progress/retry. Preserve existing settings and data.

## Current branch implementation
- Home carousel + grid, persisted view, search/add buttons and play/details/inspect/favorite dock. Keyboard F or controller Y tap toggles Home view (hold Y still favorites); shoulder buttons page Home; console shelf controls unchanged.
- Folder mod manager exposed in Details > Your copy and More. User explicitly selects actual per-game folder. Local folder import stages before publish; disable/enable moves whole directories into/out of an adjacent .tome-disabled folder. No destructive delete, no arbitrary automatic DLC installation, ZIP import and selected native INI support added. Launch/restart guard while manager open; kid mode blocked.
- Added source-level Home view and folder-mod tests, wired Windows CI. JS syntax checked; Windows GUI, game compatibility and packaged CI require verification. The owner requested a v0.1.0 preview release despite remaining feature and hardware validation gates.

## Release gates
1. Windows packaged smoke, existing test suite and mod tests pass; Home with zero/one/large libraries and missing art, theme changes, scaling, reduced motion, keyboard, Xbox, DualSense and Switch controllers.
2. Launch game from both Home views and console shelf; return to same selection; inspect/manual/museum and all legacy behavior work.
3. Add native recomp schema, manifest and launch integration; verify real supported games; scanner cannot treat DLC, update files or arbitrary executables as base games.
4. Complete adapter-specific mods, save backups, game install/update catalog, graphics/diagnostics and safe self-update delta. Never claim unsupported engine operations work.
5. Verify migration from existing installs; protect saves/settings and rollback; no unpublished game binaries or keys.
6. Package, lock, README and What's New use v0.1.0. Publish only after automated Windows packaging and validation; remaining hardware and feature gates are explicitly outstanding.

## Sources
- https://github.com/therealshulgin/mango/tree/80b03887b5ff02e01a2cdfeddafa1514d2a53b5b
- https://github.com/ahmedagain/Tome/tree/4d9b3435e1ff7b54f7788fa830505b6f067c9de1
- Project chat excerpts supplied to the current conversation; full original transcript was not available.
