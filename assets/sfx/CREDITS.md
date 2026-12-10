# School sound cues

Source: **Bienenkorbglocke.1133.Hz.ogg**, Membeth (2012-12-28), CC0 1.0.
Original recording and license: https://commons.wikimedia.org/wiki/File:Bienenkorbglocke.1133.Hz.ogg
Free WAV distribution used: https://github.com/code4fukui/sound-cc0/blob/main/bell1.wav
Distribution ledger: https://github.com/code4fukui/sound-cc0/blob/main/sounds.csv
License: https://creativecommons.org/publicdomain/zero/1.0/

`school-bell.mp3`, `class-chime.mp3`, `pa-chime.mp3` are game adaptations of the recorded bell: trimmed, repitched, sequenced, filtered, given a short reflection, and normalized. These are designed school cues using a real bell sample; they are not field recordings of an actual school's PA system. No recorded speech is included.

Rebuild with `python tools/build_school_sfx.py /path/to/bell1.wav` (numpy + ffmpeg). Source and output SHA-256 values are in manifest.json. CC0 permits commercial use, modification and redistribution. Attribution is retained voluntarily.

# Procedural effects (audio.js `sfx`)

`shutter`, `alarmBell`, `lockerShut`, `lockerRattle`, `fluoroFlicker`, `breathCalm` and `thunderRoll` are original sounds made by this project. They are built at runtime with Web Audio from filtered noise and oscillators, and four of them also layer one of the existing in-repo samples (`sfx-keys`, `sfx-steel-door`, `sfx-locker`, `sfx-flicker`), repitched and trimmed. No third-party recordings or generated audio were added for them. Their license is the same as the game's code.

Note: this file does not record where the pre-existing `sfx-*.mp3` samples came from. Check their provenance before a commercial release.

# Recorded samples `sfx-*.mp3`: provenance

This was checked with `git log --follow` on each file and the commit messages. No other notes on these files exist in the repo.

- **ElevenLabs sound-effect generation**, as the commit message says ("Real recorded SFX (ElevenLabs)", e7b50389 / PR #317, v334, 2026-11-02). These files are covered by the ElevenLabs plan terms of the account that generated them. No generation IDs or prompts were recorded.
  - `sfx-step-tile`, `sfx-step-wood`, `sfx-step-metal`
  - `sfx-door-creak`, `sfx-door-slam`
  - `sfx-locker`, `sfx-steel-door`
  - `sfx-paper`, `sfx-keys`, `sfx-pickup`
  - `sfx-drip`, `sfx-splash`
- **UNKNOWN.** The commit only says "More recorded SFX" (5f900f8e / PR #318, v335) and names no source or license:
  - `sfx-flicker`, `sfx-heartbeat`, `sfx-wind`
- **UNKNOWN.** The commit only says "real upright piano note sample" (28e3123f / PR #341, v359) and names no source or license:
  - `sfx-piano-c4`

For each UNKNOWN file the owner must decide to keep it once the source is confirmed, or replace it. All of them already have a synthesized fallback in audio.js. `lightsOff`, `heartbeat` and `note` synthesize the sound when the sample is missing. Without `sfx-wind`, only the extra wind loop is skipped; the synthesized outdoor wind ambience still plays.
