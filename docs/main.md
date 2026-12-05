# Dragon Ball Z: browser fighting game

A 2D Dragon Ball Z battle game that runs in the browser. You fly around a scrolling arena, punch, charge ki and fire blasts and beams, fighting alongside and against AI-controlled characters. It's built with React (Create React App) and draws everything on a single `<canvas>` at 60 frames per second.

## Game modes

| Mode | What it is | Where it's defined |
|---|---|---|
| **Story Mode** | 55 battles across 8 sagas (Saiyan → Cell Games). Each battle has a team line-up, an arena, an objective and sometimes a timer. You pick which fighter on your team to play as. | `src/components/StoryModeMenu/storyMode.json` |
| **Protect the Nexus** | Two bases (nexuses) at opposite ends of a huge arena. Destroy the enemy nexus so they can't respawn, then finish off the survivors. Both teams arrive in timed waves. | `src/components/ProtectTheNexusMenu/nexusBattleConfig.tsx` |

### Story Mode
- **Sagas:** Saiyan (9 battles), Namek (4), Ginyu Force (8), Frieza (9), Trunks (2), Androids (6), Cell (11), Cell Games (6).
- **Before a fight:** the menu shows the title card, objectives, both teams and a stats comparison. You can preview transformed forms there.
- **A battle ends when:**
  - you die,
  - every opponent is down, or
  - the timer runs out (survival battles).
- **Per-battle settings:** a battle can set custom health per fighter, a maximum number of transformations, and AI difficulty and personality for both teams.

### Protect the Nexus ("Siege of Capsule Corp")
- **Nexuses:**
  - Each nexus has 1000 health and only takes damage from punches.
  - It heals teammates standing near it.
  - It revives fallen teammates after 10 seconds, as long as it's still standing.
- **Fighter roles:**
  - **Attacker:** pushes toward the enemy nexus and punches it. Stops to fight enemies within its personality's `engageRange`, or whoever hits it, then pushes on. Brawlers get distracted easily; zoners stay on task.
  - **Defender:** holds a post in front of its own nexus and fights anything that comes close, without chasing past a leash radius. Tien fires tri beams instead.
  - **Hunter:** ignores the nexuses and hunts fighters, preferring the player. Goes for the nexus once nobody is left to fight.
- **Waves:** each team arrives in waves at set times, announced on screen. A countdown shows when the next enemy wave arrives. The default line-up:
  - **Villains:**
    - 0s: the Frieza Force, with two Cell Jrs guarding their nexus.
    - 45s: the Cell Games, led by Perfect Cell.
    - 2:00: three Majin Buus.
  - **Z Fighters:**
    - 0s: the starting team.
    - 1:15: SSJ3 Goku and Mystic Gohan.
    - 2:30: Vegito.
- **Editing the line-up:** on the start screen, **Edit line-up** makes every wave editable for both teams.
  - × removes a fighter, + adds one from a searchable picker of the whole roster, and clicking a role tag cycles Attack → Defend → Hunt.
  - Up to 7 fighters per wave. Your starting wave always keeps at least one fighter for you to play as.
  - Edits are saved in localStorage (`dragonballz.nexusLineup`). **Reset to default** goes back to the line-up in `nexusBattleConfig.tsx`.
- **When a nexus falls:**
  - That team can no longer respawn: revives already counting down are cancelled, and its remaining reinforcement waves never arrive.
  - The match keeps going, and the survivors can still take out the other nexus.
  - Defenders whose nexus is gone become attackers. If the enemy nexus is gone, everyone hunts the remaining enemies.
- **Result:** a team loses when its nexus is destroyed **and** all its fighters are down. You get VICTORY when that happens to the enemy and DEFEAT when it happens to you.

## Controls

| Key | Action |
|---|---|
| WASD / arrow keys | Fly |
| **C** | Charge energy. Hold while moving for super speed. |
| **X** | Punch. Hold to keep punching. |
| **Z** | Hold to charge a ki attack, release to fire it (see below). |
| **X + C** at full energy | Transform into your next form, or self-destruct for characters with that move. |
| **Esc** | Pause. The pause menu lets you resume or quit to the menu. |

The longer you hold **Z** (it drains energy), the bigger the attack:

| Charge | Attack |
|---|---|
| under 30 | Death beam, for characters with that move |
| up to 100 | Ki blast |
| over 100 | Ki wave, a beam that grows while you hold it |
| 198 and up | Signature move: Special Beam Cannon, Tri Beam or Big Bang Attack |

## Characters

- **Roster:** 88 character forms live in `src/player/stats.tsx`, one entry per saga version, e.g. `raditz_saga_goku` and `cell_saga_fpssj_goku`.
- **Stats:** each form has attack, defense, special attack and speed. Damage comes from the attacker's stat against the defender's defense.
- **Forms:** a form can have a `transform` pointing to its next form, plus optional size and aura colour.
- **Special moves:**

| Move | Characters |
|---|---|
| Special Beam Cannon | Piccolo, Cell, Cell Jr. Drills through everyone in its path. |
| Death Beam | Frieza (all forms), King Cold, Cell, Cell Jr, Vegito. A tiny, very fast beam. |
| Tri Beam | Tien. Pins enemies and drags them along. |
| Big Bang Attack | Super Saiyan Vegeta (Android and Cell sagas), Vegito |
| Self-destruct | Saibamen, Chiaotzu |
| Regeneration | Majin Buu |
| Energy absorption | Android 19, Dr. Gero. Ki attacks feed them instead of hurting them. |
| Infinite energy | Androids 16, 17 and 18 |
| Healer | Dende. Heals nearby teammates. |

## Combat systems

- **Energy:** energy runs 0–200. Charging fills it, and holding Z spends it. Transforming needs it full.
- **Damage:** punches use attack vs defense. Blasts and beams use their charge and special attack vs defense. Every formula goes through one damage scaler.
- **Knockback:** being hit by a ki wave knocks you back.
  - The push scales with special attack vs defense, so a much tougher defender barely moves.
  - While you're being pushed hard, you can't steer.
- **Projectiles carry through:** a blast or beam spends power on whatever it hits.
  - A hit that doesn't kill uses up the projectile.
  - A kill with power to spare keeps it going, weaker. A big beam can tear through a line of weak enemies.
  - When two projectiles collide, the stronger one (charge × special attack) wins and loses the weaker one's power. A tie destroys both.
  - Special Beam Cannon and Tri Beam never lose power.
- **Corpses:** bodies stay where they fell and are ignored by projectiles. Once overkilled (health past -100), a body evaporates in place over ¾ of a second, brightening, fading and shedding sparks, then is cleared away.
- **Knockout replays:** when a fighter goes down in a battle with three or more fighters, the game freezes and replays the knockout.
  - The replay covers the last ~1.4 seconds, zoomed in on the fallen fighter in slow motion, with TV-style framing.
  - Nothing moves while it plays, so nobody can be attacked during it. Space, Enter or Esc skips it.
  - A battle-ending knockout replays before the end-of-battle card.
  - Turned on or off in **Settings** on the home screen. The choice is saved in the browser's localStorage.

## AI

- **Who uses it:** every non-player fighter runs the same AI (`src/AI.tsx`), configured by **difficulty** and **personality**.
- **Difficulty** (easy / medium / hard) controls how human the AI is:
  - reaction delay: it sees where you *were*, so you can outrun it
  - how often it re-steers, aim error and aim patience
  - how often it notices and dodges incoming shots, and how much it overshoots the dodge
  - use of super speed, mistakes and hesitation
  - how readily it changes plans when hit, and punch speed
- **Personality** decides what it likes to do:

| Personality | Plays like |
|---|---|
| balanced | A bit of everything |
| aggressive | Rushes in, punches, rapid-fires, rarely backs off |
| tactical | Switches tactics often, backs off when hurt, finishes weak targets |
| brawler | Hand-to-hand specialist |
| zoner | Keeps its distance and beams you |

- **Strategy:** the AI picks weighted-random strategies (melee, ki blast, ki wave, full-power wave, rapid fire, retreat). Repeats are penalized, and the weights shift with health, distance and energy.
- **Targeting:** it retaliates against whoever hit it, focuses weak targets, and periodically re-picks targets.

**Configuring it.** Battle-level settings apply to the whole team. A fighter's own `ai` overrides them, and any individual number or strategy weight can be overridden too:

```json
"opponentAi": {"difficulty": "hard"},
"opponentTeam": [
    {"name": "raditz", "ai": {"personality": "brawler", "reactionFrames": 8, "weights": {"retreat": 0}}}
]
```

Story Mode assigns personalities by character and arc: Vegeta aggressive, Tien tactical, Krillin and Trunks zoners, Saibamen brawlers, and Frieza changing with each form. Final bosses are hard.

## Tuning

All gameplay numbers live in **`src/GameSettings.tsx`**: screen size, speeds, energy, charge thresholds, damage scaler, knockback, projectile speeds and lifetimes, healer and nexus values, the difficulty and personality presets, and the Protect the Nexus role settings. Times are in frames (60 per second) unless the name ends in `Ms`.

## Code map

```
src/
  App.js                      menus + Story Mode battle loop
  gameLoop.tsx                the running battle: start/stop, pause, replays
  replay.tsx                  knockout replays (records each frame's drawing, plays it back zoomed)
  settings.tsx                player settings in localStorage
  hud.tsx                     in-battle bars, text and colours
  GameSettings.tsx            every tuning knob
  Objects.tsx                 world container (player, NPCs, projectiles, nexuses, effects)
  Camera.tsx                  follows the player, draws the world (through the replay recorder when on)
  Controls.tsx                keyboard → actions {up, down, left, right, c, x, z}
  AI.tsx, AISettings.tsx      fighter AI and its difficulty/personality presets
  ProjectileCollisions.tsx    hit / clash / carry-through rules
  KiBlast, KiWave, DeathBeam, SpecialBeamCannon, BigBangAttack, waves/TriBeam, SelfExplosion
  player/
    Character.tsx             movement, combat, energy, transforming, knockback
    NPC.tsx                   Character + AI
    stats.tsx                 the roster
  components/
    MainMenu, MenuScreen (shared menu styles), LoadImages (preloads sprites)
    SettingsMenu/             settings screen
    BattleOverlay/            pause menu, end-of-battle card
    StoryModeMenu/            saga browser, team/stats displays, storyMode.json
    ProtectTheNexusMenu/      Nexus, NexusAI (roles), NexusBattle (match logic), nexusBattleConfig (default line-up),
                              nexusLineup (saved edits), FighterPicker
  __tests__/                  projectile rendering, collisions, Protect the Nexus, stat bars, replays, nexus line-up editing
public/sprites, public/sounds, public/menus   art and audio
```

**How a frame runs:**
1. Read the controls.
2. Update the player.
3. Update each NPC: its AI produces the same action object a keyboard would, then the Character applies it.
4. Update projectiles: move, hit, clash.
5. Move the camera to follow the player.
6. Draw everything in view.
7. Check for knockouts. If a replay is due, the next frames play it instead of steps 1–6.

## Development

- `npm start`: dev server on http://localhost:3000
- `npm test`: Jest tests
- `CI=true npm run build`: production build. With `CI=true`, lint warnings fail the build, as they do in CI, so keep it warning-free.
- There's no `tsconfig.json`, so TypeScript isn't type-checked. Imports use explicit `.tsx` extensions preceded by `// @ts-ignore`.
- **Hosting:**
  - **GitHub Pages:** `.github/workflows/pages.yml` runs the tests, builds with `PUBLIC_URL=/dragonballz` and publishes on every push to `master`, at https://richardlam772001.github.io/dragonballz/.
  - **GitLab Pages:** `.gitlab-ci.yml` still builds and publishes there, and the `homepage` field in `package.json` points to it.
- `TODOs.txt` tracks ideas and done items, e.g. Final Flash, taunts and senzu beans.
