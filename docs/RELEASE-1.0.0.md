# Tome 1.0.0 release gate

**Status: NOT ready for publication.** Target is Windows only. The requirements source is the updated `Update_Orbit_Repository.md` development handover (14 December 2026). Do not mark a requirement complete without source and test evidence. Keep already working features and the existing Tome visual style.

## Initial source audit
- `package.json` is 0.1.2; do not bump until the release candidate is verified.
- README lists branding, 3D shelves, controller navigation, artwork and manuals, play history, achievements, themes, audio and emulator detection as existing; these require regression verification.
- `main/updateflow.js` disables automatic installation. Its inherited Windows flow stages ZIP assets, whereas Tome distributes an NSIS setup EXE. Implement a verified installer-compatible transaction with safe restart/recovery; do not merely enable the disabled switch.
- `main/updates.js`: stable-channel filtering and malformed tag rejection implemented in this branch. Six pure-logic checks passed in a JS isolate; Node/Windows CI has not yet been verified. Run `node --test tests/update-channel.test.js`.
- `main/racores.js` already contains a Windows Libretro core downloader; verify UI wiring, allowlist, download/redirect safety, extraction, interruption/retry, existing cores and real launches. Do not duplicate it.
- `main/emusetup.js` contains existing emulator configuration functionality. Standalone acquisition including Dolphin is not yet verified.
- `scripts/tome-setup.nsi` already builds a user-selectable, per-user installer preserving data/reports. Closed-book icon, upgrades, update recovery, executable locking, licensing and Windows test evidence remain to be checked.
- `main.js` retains Boxshelf and PC-related references; distinguish unwanted PC functionality from required legal attribution and migration compatibility.

## Active acceptance gates
- [ ] B01–B02: original logo/icon and consistent branding.
- [ ] C01–C06: dynamic PlayStation/Xbox prompts, selection and console memory, optional vibration, controller search/filter, visible focus.
- [ ] L01–L10: global search, hide games/empty shelves, reorder shelves, recently added, random selection, count/size, automatic rescans, artwork matching/progress/targeted retry.
- [ ] S01–S07: emulator detection, per-console folders, official links, missing prerequisites, test launch, settings export/import, window/display persistence.
- [ ] V01–V10: original theme, more animated backgrounds, intensity, lighting, selection animation, sounds, music volume/custom music, reduced motion, idle dimming.
- [ ] G01–G05: per-game launch options, resume last game, disc/launch transitions, restored controller focus, optional session summary.
- [ ] E01–E05: in-app official standalone emulator (including Dolphin) and Libretro core acquisition; safe staged extraction, registration, clear progress/failures, usable launch and manual fallback. Preserve user-managed installations.
- [ ] U01–U13: release check/notification/notes, verified installer download and progress, in-place installation, preservation, restart, game-running guard, recovery, manual option, release workflow integration.
- [ ] I01–I09: NSIS Tome-Setup.exe, user directory, one manually uploaded installer, licenses, closed-book icon, colocated data, preservation, automated Windows build/release and installation/upgrade tests.
- [ ] T01–T12: fresh installs, upgrades, renames/migration, remove unnecessary Boxshelf references, downloads/configuration/launch, Ryubing issue, failure recovery, PC feature removal, controller regression, batch fixes, automated tests before manual testing.
- [ ] R01–R07: Windows Actions builds, portable Tome.exe, build checks, logs and folders from settings, startup/gameplay tests, release packaging.

Deferred: advanced emulator version management, integrated mod hub/automatic mods, embedded gameplay, advanced saves, cloud saves and additional platform support. Basic emulator/core acquisition and secure self-updater are active.

## Final release criteria
Every active gate must have a linked commit/source and passing relevant tests; failures must be resolved, not suppressed. Run automated Windows fresh installation, upgrade with sentinel user files, packaged app startup, updater integrity/rollback, emulator/core and launch/focus regression tests; record real controller and emulator hardware limitations rather than claiming they passed. Verify Ryubing with lawful user-provided game content. Do not publish a stable release while any required feature is incomplete or any release-critical test is unverified. Only then synchronize package/lockfile/version surfaces, use the existing release workflow to publish v1.0.0 with the verified installer, and verify the public asset. Never silently overwrite an existing published tag or release.

## 1.1.0 Alpha 1 follow-up
- Implemented a controller-accessible Dolphin/RetroArch download row under Emulator & advanced, using official sources, bounded download, preflight archive validation, staged extraction, existing-folder preservation and progress. Existing core acquisition retained.
- Provider scope: Dolphin (Wii/GameCube) and RetroArch-backed consoles, Windows x64. Other standalone emulators and independent upstream checksum validation remain outstanding. The published 1.0.0 preview will need a manual upgrade to an explicit alpha.
- Provider/path/list validation tests added; Windows build and actual upstream downloads/game launches not yet verified. No completion claim for other gates; application updater remains disabled.

### Expanded 1.1.0 Alpha 1 catalogue
- Every console definition has an acquisition option through the fixed catalogue; 19 providers, including Eglantine and RPCS3, and selectable retro alternatives. Wizard and advanced settings share the main-process allowlist. GitHub asset size and available SHA-256 digests checked; Dolphin/RetroArch/Eden sources have different verification constraints. No live Windows archive or game launch claimed. Ryubing, Citron and other unverified alternative forks still require manual selection; the original Ryubing launch bug is unresolved. Keep all other gates open until evidence exists.

## v1.1.1 follow-up — numeric-version preview
- Removed the emulator launch cases from shelf construction and the obsolete setting, including cached legacy emulator tiles. Manual emulator launch remains available in settings/details.
- Existing loading and independent Windows emulator processes retained. Game session control centre takes focus, supports held Share/Create/View, PS/Guide and a session-scoped Ctrl+Shift+F12 fallback. Session layout and reduced-motion settings use restricted overlay IPC. Resume preserves the game process. Pause/save/load remain emulator-specific; native rendering embedding, reliable controller suppression in all games, mods and full live graphics settings are NOT completed.
- Added executable Node regression suites for menu lifecycle, hotkey races, library scanning and legacy shelf tiles, plus installed Windows smoke harness using a real external WinForms window and native controller helper. New tests are wired into the release gate; actual Windows CI and physical controller / real emulator tests are pending. No stable designation. Public asset remains NSIS Tome-Setup.exe only; Actions retains its internal transport archive. Older installed alpha clients may need to download this numeric preview manually.

### v1.1.1 CI failure and corrective change
- Windows run 49197829765, job 151347974813: all 23 Node application regression tests passed, along with portable/NSIS build and custom-folder install/reinstall checks. Packaged startup reached fresh setup, but the PowerShell-based external test fixture exited after about 244 ms before showing its window. The exact PowerShell error was not captured. Publication was skipped.
- Replaced the shell-based fixture with a compiled, CI-only WinForms executable and exercise the normal diagnostic game launch path. Added immediate early-exit/fixture-error reporting; kept all six session checks and the required publication gate. New Windows run still required. The fixture is not included in the installer or release assets.

### v1.1.1 second CI failure
- Run 49199463341, job 151353318713: all 23 Node regression tests, build and NSIS install/reinstall checks passed again. Compilation of the CI fixture failed with CS1504: the legacy Windows C# compiler interpreted the forward-slash relative source path incorrectly and looked for TomeCiGame.cs in the repository root. The packaged session test was never reached.
- Resolve the source to an absolute Windows path before invoking csc.exe. Compile and independently exercise the external window fixture before the lengthy portable/NSIS build so fixture failures fail fast. Copy the verified fixture only into the installed CI data folder. Keep the packaged six-check session test and all publication gates mandatory. New Windows run pending.

## v1.1.2 controller repair
- User reported v1.1.1 overlay works but game input does not. A controller that navigates Tome is not necessarily mapped in the emulator. Correct focus-handoff ordering, add native helper retry while Tome still owns focus, log handoff outcome and retry after overlay fade. Root cause on user's hardware is not confirmed.
- Added real Windows XInput slot detection; conservative automatic empty-profile initialization for Dolphin Wii/GameCube when one XInput slot is connected. Added controller mapping submenu with slot, face-button remapping and Wii Remote type, explicit apply-and-quit (emulator config written after exit; existing files backed up). Native controller settings handoff uses the actual session emulator, including per-game override, for other emulators and native HID controllers. No universal virtual driver, no runtime config writes, no claim of universal controller compatibility. Native configuration may require mouse/keyboard and relaunch. Wii motion-specific games still need their own profiles.
- New regression tests cover XInput parsing, mapping validation, config/backup preservation, trusted session metadata and native remap handoff. Windows CI and physical device/game testing pending. Existing v1.1.1 release is not overwritten; v1.1.2 retains preview status without suffix.

- Before pushing the controller patch, 18 isolated test groups passed (actual mapping/slot parsing, menu lifecycle/IPC logic with mocked Electron, release-channel logic), plus aligned version metadata. Real portable-config backup test and Windows packaged smoke will run in CI. Auto setup respects the existing opt-out and does not replace a nonstandard GameCube port. XInput selection is revalidated before requesting game exit.

## v1.1.3 collection / add-ons / updater
- Home all-games grid (15 games per page, recent/favorite priority, remaining visible games alphabetically), selected game preview and direct play, while console shelves retain existing 3D cases. Retired Tome theme migrates to Midnight; other themes retained, subtle Aero styling. New Home logic regression test; visual layout/controller testing pending.
- Game-specific add-on folder links survive config normalization; read-only package inventory, unlink, open folder and actual emulator handoff. Complete extracted Switch 2 update with matching NPDM program ID can be selected at launch. No automatic installation of packed DLC or universal emulator mapping; no changes made to add-on files. Native emulator must install them. Tests cover inventory, preservation, ID matching.
- Updater supports official SHA-256-verified Tome-Setup.exe, stages in an empty directory, swaps only executable and license files through backup/rollback helper, auto restarts after user clicks Update now when no game is active. Full installer download remains required due portable single-executable packaging and setup-only release policy. Previous version must be manually upgraded once. Tests cover asset trust, target paths, real Windows NSIS staging and injected copy failure rollback; pending CI. No signed executable or delta support. No claim of stable release.

### v1.1.3 failed check and controller repair
- Run 49207387107 stopped at the retired-theme migration assertion: normalize uses sanitize, not the legacy migration. Apply the retirement in sanitize as well, retaining all other themes. Remaining Windows checks were skipped, not passed.
- User reports controller connected but no XInput shown and no gameplay input. Reuse the active native controller helper to query XInput and Sony/Nintendo HID slots; fallback probe uses encoded PowerShell, both documented XInput DLLs, explicit success/error, and a longer timeout. Display native controller family and configured emulator device, and distinguish no XInput from probe failure. Allow explicit slot selection on probe failure; native devices still require the emulator's native SDL/HID mapping. No physical device available, no universal input remapping claim. Added detection regression coverage. Full Windows CI pending.

- Direct native Dolphin SDL mapping is now available when the emulator's own shared SDL library enumerates a gamepad or its existing config supplies the exact SDL qualifier; no guessed device names. A single detected device can initialize an otherwise unconfigured profile. Statically linked SDL builds still use the native emulator GUI for initial device selection. This path needs real Windows/HID verification.
