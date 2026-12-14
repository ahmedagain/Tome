<div align="center">

# T O M E

### A library of worlds.

Rediscover the feeling of owning a physical game collection.

[![Version](https://img.shields.io/badge/Version-v0.1.0-819477?style=flat-square)](https://github.com/ahmedagain/Tome)
[![License](https://img.shields.io/badge/License-GPL--3.0--only-blue?style=flat-square)](LICENSE)
![Platform](https://img.shields.io/badge/Platform-Windows-0078D4?style=flat-square)

[Releases](https://github.com/ahmedagain/Tome/releases) ·
[Report an Issue](https://github.com/ahmedagain/Tome/issues) ·
[Source Code](https://github.com/ahmedagain/Tome)

</div>

---

## About Tome

Tome is an open-source, controller-first gaming frontend
designed to bring the experience of physical game collections
into the digital world.

Rather than presenting games as a conventional list of files,
Tome aims to recreate the experience of browsing a shelf,
selecting a game case, examining its artwork, reading its
manual and inserting a disc or cartridge into a console.

Every game is part of a collection.
Every collection tells a story.

## Our Vision

Tome aims to provide a complete, console-like gaming
experience that brings together:

- Interactive physical game collections.
- Seamless controller-first navigation.
- Unified emulator and game management.
- Automatic artwork and metadata.
- Convenient emulator installation and updates.
- Immersive themes and ambient audio.
- Integrated mod and save management.
- A secure application update experience.

The goal is to spend less time configuring emulators
and more time enjoying your collection.

## The Experience

### Your Digital Bookshelf

Browse your games as interactive 3D cases, complete
with cover artwork, spines, back covers and physical media.

Organise your collection by console, generation,
favourites, play history and more.

### Beyond the Cover

Inspect game cases, remove discs and cartridges,
read manuals and discover information about your games.

### Built for Controllers

Navigate your collection from the comfort of your couch
using a compatible PlayStation or Xbox controller.

Keyboard and mouse navigation remain supported.

### A Living Collection

Explore your entire library in a museum-style environment,
with console-specific shelves, lighting, artwork and
collectible game cases.

## Features

### Existing Features

These features are present in the current source. Compatibility testing is ongoing.

- Interactive 3D game shelves.
- Physical game cases, discs and cartridges.
- Game manuals and inspection mode.
- Museum-style collection view.
- Console-specific game folders.
- Emulator detection and configurable launch options.
- Fullscreen gameplay transitions.
- In-game controller menu.
- Automatic artwork and manual fetching.
- Game metadata and screenshots.
- Favourites and recently played games.
- Playtime tracking.
- RetroAchievements integration.
- Custom themes and console models.
- Navigation sounds and optional ambient music.
- Phone companion functionality.

### Planned Tome Features

- [x] Original Tome logo and application icon.
- [x] Tome branding across the primary Windows interface.
- [x] Custom animated startup screen.
- [x] Consistent typography, colours and default visual identity.
- [x] Automated Windows builds and release validation.
- [ ] Improved controller focus and navigation.
- [ ] Integrated download catalogue for every console (provider paths implemented; live validation and remaining alternative forks pending).
- [ ] Automatic emulator installation and configuration.
- [ ] Emulator version management and updates.
- [ ] Enhanced first-run setup experience.
- [ ] Improved automatic artwork matching and caching.
- [ ] Expanded animated backgrounds and themes.
- [ ] Improved game launch and return-to-shelf experience.
- [ ] Embedded gameplay where technically supported.
- [ ] Integrated Mod Hub.
- [ ] Mod installation and configuration management.
- [ ] Save backups and restoration.
- [ ] Optional save synchronisation.
- [ ] Secure in-app application updates.
- [ ] Expanded diagnostics and recovery tools.
- [ ] Additional platform support.
- [ ] Stability, compatibility and performance improvements.

Planned features are not necessarily implemented or
available in the current source.

## Console Support

Tome supports the following emulator integrations.

| Family | Console | Emulator |
|---|---|---|
| Nintendo | GameCube | Dolphin |
| Nintendo | Wii | Dolphin |
| Nintendo | Wii U | Cemu |
| Nintendo | Switch | Eden |
| Nintendo | 3DS | Azahar |
| PlayStation | PSP | PPSSPP |
| PlayStation | PlayStation 2 | PCSX2 |
| PlayStation | PlayStation 3 | RPCS3 |
| PlayStation | PlayStation 4 | shadPS4 |
| Xbox | Xbox 360 | Xenia Canary |

Additional systems and custom emulator configurations
may be available through the inherited frontend.

Game compatibility depends on the individual emulator,
hardware, operating system and game.

## Library Organisation

Tome retains the ability to choose individual game
directories for each console.

An example collection:

    Games/
    ├── GameCube/
    ├── Wii/
    ├── Wii U/
    ├── Switch/
    ├── 3DS/
    ├── PSP/
    ├── PlayStation 2/
    ├── PlayStation 3/
    ├── PlayStation 4/
    └── Xbox 360/

Every console shelf has at least one integrated Windows x64 emulator download option. In Settings → Consoles → select a console → Emulator & advanced, or in the first-run missing-emulator page, choose Download for a supported provider. Official archives are staged and checked; existing folders are not overwritten. Supported providers include Dolphin, RetroArch, Cemu, Eden, Eglantine, PPSSPP, PCSX2, RPCS3, shadPS4, Kyty, Xenia, xemu, Azahar, DuckStation, melonDS, RMG, mGBA, VisualBoyAdvance-M and Flycast. Alternative forks without a verified source (including Ryubing and Citron) still need manual selection. RetroArch cores are available through Set up for me or at launch. Live downloads, runtimes and gameplay still need Windows testing.

Users can select their existing folders without being
required to move their games into this structure.

## Getting Started

### Requirements

- Node.js LTS.
- npm.
- Git.
- Compatible emulators for your games.

Windows is the primary development platform.
The inherited Linux and Android source is retained,
but Tome-specific compatibility is not yet verified.

### Install on Windows

Download `Tome-Setup.exe` from [Releases](https://github.com/ahmedagain/Tome/releases). Choose a dedicated, writable Tome folder. Setup places `Tome.exe`, licensing files, `data/` and `reports/` together. Open Tome.exe in that folder. To upgrade, close Tome and run the next setup in the same folder; existing data and reports are not removed. Game and emulator folders remain independently configurable.

Logs are in `data/tome.log`. Settings → System → Report a problem writes a redacted diagnostic report in `reports/`. Use Settings → System → App folder to locate them.

### Run from Source

    git clone https://github.com/ahmedagain/Tome.git
    cd Tome
    npm ci
    npm start

To launch in windowed mode:

    npm run windowed

To build a portable Windows executable:

    npm run dist

The Windows build produces `dist/Tome.exe`. With NSIS available on PATH, `npm run dist:setup` also builds `dist/Tome-Setup.exe`. Tome v0.1.0 is an unsigned Windows preview build and a version-number reset. Back up your data and install this release manually over the same dedicated Tome folder if coming from a previous 1.x build.

For detailed configuration, controls, privacy information
and inherited functionality, see the
[Configuration and controls reference](README.upstream.md).

## Contributing

Tome follows a structured development workflow,
with new features and maintenance handled separately.

| Contributor | Primary Responsibilities |
|---|---|
| [@ahmedagain](https://github.com/ahmedagain) | Project ownership, features, design, new implementations and releases |
| [@blackrukh](https://github.com/blackrukh) | Bug fixes, maintenance, optimisation, security and compatibility |

### Branch Convention

| Branch | Purpose |
|---|---|
| `main` | Primary development source |
| `feature/*` | New functionality |
| `enhancement/*` | Feature improvements |
| `fix/*` | Bug fixes |
| `hotfix/*` | Urgent fixes |
| `perf/*` | Performance improvements |
| `maintenance/*` | Dependencies and maintenance |
| `docs/*` | Documentation |
| `release/*` | Release preparation |

Contributions should include meaningful commit messages,
clear pull request descriptions and appropriate testing.

## Credits and Acknowledgements

Tome is an independent derivative of [Boxshelf](https://github.com/sassiestrhihno/boxshelf-source) by Rhihno and contributors. The project was inspired by frontends such as Xora, Lichii and SUMEE.

### Open-Source Technologies

Tome builds upon open-source projects including:

- [Electron](https://www.electronjs.org/)
- [Three.js](https://threejs.org/)
- [Capacitor](https://capacitorjs.com/)
- [PDF.js](https://mozilla.github.io/pdf.js/)
- [meshoptimizer](https://github.com/zeux/meshoptimizer)
- [Fontsource](https://fontsource.org/)

### Artwork and Metadata

Credit goes to the respective providers, including:

- [Libretro Thumbnails](https://thumbnails.libretro.com/)
- [LaunchBox Games Database](https://gamesdb.launchbox-app.com/)
- [GameTDB](https://www.gametdb.com/)
- [Internet Archive](https://archive.org/)
- [GamesDatabase.org](https://www.gamesdatabase.org/)
- [RetroAchievements](https://retroachievements.org/)
- Steam and other supported services.

Game artwork, manuals, console names and associated
materials remain the property of their respective
rights holders.

See [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md)
for additional attribution and licensing information.

## Legal and Privacy

Tome does not distribute commercial games, ROMs,
BIOS files, proprietary firmware or encryption keys.

Users are responsible for obtaining and using game
content lawfully.

Emulators remain independent projects and are subject
to their respective licenses.

Artwork and metadata obtained from external services
are subject to their respective rights and terms.

Tome aims to remain local-first, without mandatory
accounts, advertising or automatic telemetry.

Optional online services may require network access
or user-provided credentials. See the inherited
documentation for existing network behaviour.

## License

Tome is free and open-source software distributed
under the **GNU General Public License, version 3
(GPL-3.0-only)**.

Third-party components retain their respective licenses.

Distributions of GPL-covered binaries must comply
with GPLv3, including its corresponding-source
requirements.

This software is provided without warranty, to the
extent permitted by applicable law.

- [GNU General Public License v3.0](LICENSE)
- [Third-Party Notices](THIRD-PARTY-NOTICES.md)

---

<div align="center">

### T O M E

*Every generation, bound together.*

Developed by [@ahmedagain](https://github.com/ahmedagain)

Maintained with [@blackrukh](https://github.com/blackrukh)

</div>

### Playing with Tome
The shelves contain games, not emulator shortcuts. Open an emulator from its console settings. While playing, hold Share/Create/View for about a second, tap PS/Guide, or press Ctrl+Shift+F12 to open Tome's control centre. Resume keeps the existing emulator process running. Game settings includes session-only overlay layout and reduced motion, plus emulator and control information. Save/load/screenshots/pause depend on the emulator's supported hotkeys. Exclusive fullscreen and controller drivers can still affect the overlay; native embedding and automatic mod management are not implemented.

Windows releases include `Tome-Setup.exe` and its SHA-256 checksum list (GitHub's automatic source archives are separate). Electron's portable `Tome.exe` is built internally. The packaged app CI launches a harmless external Windows test window and tests controller-event navigation, game settings, resume, reopening and quit; no physical controllers or actual game ROMs are supplied by the runner.

### Controller repair
In a game, open Tome → Game settings → Controller mapping. The menu detects actual XInput slots. For Dolphin Wii/GameCube, choose a connected XInput slot and remap the four face buttons (plus Wii Remote type); hold Apply mapping and quit game, then relaunch. Save first. Existing settings are backed up. A fresh unconfigured Dolphin controller is initialized automatically only if exactly one XInput slot is available. For native PlayStation/Nintendo HID devices and other emulators, hold Quit game and open emulator settings, then use that emulator's native controller configuration. Tome does not install virtual drivers or invent universal mappings. No physical controller or game test has been performed for this patch yet.

### Home, add-ons and updates
Home now shows the entire visible collection with Switch-inspired carousel and grid views and a selected-game preview. Console tabs keep their 3D shelves. The old Tome theme is retired in favor of Midnight; other saved themes stay selected. Glass surfaces and light blue-green accents add a subtle Aero influence.

Details → Your copy → Add-ons & DLC links an existing per-game folder, lists candidate packages, opens that folder, and offers the native emulator installation workflow. Linking alone does not install packages. An explicitly selected complete extracted Switch 2 update can be used at launch if its program ID matches. No universal automatic DLC installer or title/region verification for packed packages is provided.

Update now downloads a SHA-256-verified official package inside Tome, stages it separately, and uses the replacement/rollback helper before restarting. It does not replace user data, saves, artwork, reports, or emulators and will not restart during gameplay. Exact-base incremental patches can be consumed when a smaller verified patch is published; the full setup remains the fallback. The v0.1.0 version reset requires a manual installation from older 1.x builds.

### Native projects, mods and save management
Register trusted native recompilations under their original consoles, browse the offline project catalog, and extract eligible checksum-verified Windows ZIP releases. Project-specific preparation and game files remain the user's responsibility. Per-game folder mods support ZIP import and enable/disable; selected native INIs support load order. Link a dedicated save folder for local snapshots and protected restore. Supported native graphics INIs can use global presets or game-specific opt-out. These are initial implementations; universal setup, DLC installation, controller compatibility and per-project validation remain incomplete.
