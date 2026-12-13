<div align="center">

# T O M E

### A library of worlds.

Rediscover the feeling of owning a physical game collection.

[![Version](https://img.shields.io/badge/Target-v0.1.0-819477?style=flat-square)](https://github.com/ahmedagain/Tome)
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

Tome is an independent derivative of
[Boxshelf](https://github.com/sassiestrhihno/boxshelf-source),
extending its existing foundation with new features,
improved usability and a distinct visual identity.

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

The following functionality is inherited from Boxshelf.
Independent Tome compatibility testing is ongoing.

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
- Steam and PC game integration.
- Custom themes and console models.
- Navigation sounds and optional ambient music.
- Phone companion functionality.

### Planned Tome Features

- [ ] Original Tome branding and visual identity.
- [ ] Automated builds and release validation.
- [ ] Improved controller focus and navigation.
- [ ] Integrated emulator download manager.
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

Tome's initial console targets are based on the
existing Boxshelf emulator integrations.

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

Users can select their existing folders without being
required to move their games into this structure.

## Development Status

Tome is currently targeting its first development
release, version **0.1.0**.

The initial source is based on Boxshelf
1.82.0-beta.14.

During the transition, development builds may still
display Boxshelf branding, filenames and version numbers.

The first Tome release will focus on establishing
a reliable foundation and original project identity.

## Development Roadmap

| Version | Development Focus |
|---|---|
| 0.1.0 | Project foundation, branding and build validation |
| 0.2.0 | Emulator installation and management |
| 0.3.0 | Controller navigation and gameplay experience |
| 0.4.0 | Artwork and metadata improvements |
| 0.5.0 | Themes, animation and ambient audio |
| 0.6.0 | Mod Hub |
| 0.7.0 | Save management and backups |
| 0.8.0 | Secure application updates |
| 0.9.0 | Stability, compatibility and optimisation |
| 1.0.0 | First stable public release |

This roadmap is provisional and may change as
development progresses.

## Getting Started

### Requirements

- Node.js LTS.
- npm.
- Git.
- Compatible emulators for your games.

Windows is the primary development platform.
The inherited Linux and Android source is retained,
but Tome-specific compatibility is not yet verified.

### Run from Source

    git clone https://github.com/ahmedagain/Tome.git
    cd Tome
    npm ci
    npm start

To launch in windowed mode:

    npm run windowed

To build a portable Windows executable:

    npm run dist

Build output is located in the `dist` directory.

Until the branding migration is complete, the executable
may retain its original Boxshelf name.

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

### Boxshelf

Tome is based on the original work of the
[Boxshelf project](https://github.com/sassiestrhihno/boxshelf-source)
by [@sassiestrhihno](https://github.com/sassiestrhihno)
and its contributors.

The original project provides the foundation for
Tome's interactive 3D shelves, physical game cases,
emulator integrations, inspection experience,
museum and many other existing features.

Full credit for the original implementation belongs
to the respective Boxshelf authors and contributors.

- [Original Boxshelf source](https://github.com/sassiestrhihno/boxshelf-source)
- [Official Boxshelf releases](https://github.com/sassiestrhihno/boxshelf-beta/releases)
- [Original upstream documentation](README.upstream.md)

Tome is independently developed and maintained.
It is not an official Boxshelf release and does not
imply endorsement by the original developers.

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

The original Boxshelf copyright and license notices
are retained. Tome modifications to the GPL-covered
code are distributed under the same license.

The original Boxshelf source history is preserved
in this repository.

Third-party components retain their respective licenses.

Distributions of GPL-covered binaries must comply
with GPLv3, including its corresponding-source
requirements.

This software is provided without warranty, to the
extent permitted by applicable law.

- [GNU General Public License v3.0](LICENSE)
- [Third-Party Notices](THIRD-PARTY-NOTICES.md)

The Boxshelf name and logo belong to their respective
rights holders. Tome will use its own name and original
branding for public releases.

---

<div align="center">

### T O M E

*Every generation, bound together.*

Developed by [@ahmedagain](https://github.com/ahmedagain)

Maintained with [@blackrukh](https://github.com/blackrukh)

Built upon the work of the Boxshelf project.

</div>
