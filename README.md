# Ember Clash

![Ember Clash](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)
![Rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/aldisahreva28-tech/best-two-player-fighting-game-20261129-1200/rank.svg)
![Reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/aldisahreva28-tech/best-two-player-fighting-game-20261129-1200/reward.svg)

A complete, original two-player fighting game that plays offline in a desktop browser.
Two fighters share one screen and one keyboard in a dusk-lit stone arena: Kira, the
Ember Fist, against Bram, the Stone Guard. First to two rounds takes the match.

## The fighters

- **Kira — Ember Fist.** Fast on her feet, quick fists, and her special is the Ember Bolt:
  a fireball that travels across the arena.
- **Bram — Stone Guard.** Slower and heavier, with longer reach and harder hits; his
  special is the Stone Rush, a shoulder-first dash that carries him through his foe.

## Moves

Every move has its own reach, wind-up and recovery, so spacing and timing matter:

- **Light punch** — fast, short reach, small damage.
- **Heavy kick** — slower, longer reach, heavy damage and knockback.
- **Special** — costs 35 meter; meter builds as you land and take hits.
- **Block** — hold to guard; blocked blows do only 1 chip damage and no hitstun.
- **Jump** — hop over a low blow or a fireball; you cannot attack in the air.

A round lasts 60 seconds. If the clock runs out, the fighter with more health takes the
round. A knockout freezes the action for a beat (hitstop), shakes the screen, and plays
the KO in slow motion. Landing hits builds a small hit spark, floating damage numbers,
and synthesized sound effects — all generated in code, no audio files.

## Controls

| | Player 1 — Kira | Player 2 — Bram |
| --- | --- | --- |
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S | ↓ |
| Light punch | F | , |
| Heavy kick | G | . |
| Special | H | / |

Enter starts the match (and fights again after it ends), P pauses, R restarts.

## How to run

No build step and no network. Serve the `game/` folder with any static server and open
`index.html` in desktop Chrome:

```sh
node serve.ts
# then open http://localhost:8080
```

Or: `python3 -m http.server --directory game 8080`.

The game is plain canvas JavaScript (ES modules, no libraries, no external assets). The
source is split by job: `src/config.js` (tuning, fighters, palette), `src/fighters.js`
(fighter state), `src/combat.js` (the match: hits, rounds, projectiles), `src/render.js`
(the arena, fighters and screens), `src/input.js` (keyboard), `src/audio.js`
(synthesized WebAudio sounds), `src/shots.js` (the staged screenshot scenes) and
`src/main.js` (boot and the game loop).

Screenshot scenes are deterministic: `?shot=start`, `?shot=play` and `?shot=end`
(with `&seed=N`) stage the title screen, a mid-fight blow, and the winner screen from
the real rules, so the same seed always gives the same frame.

## Entry

Built for the make.fun bounty
[best-two-player-fighting-game-20261129-1200](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
("Make the best two-player fighting game"). `main.ts` (Node 22, standard library only)
copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with
the vendored `vendor/makefun-game.ts` library:

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see [LICENSE](LICENSE).
