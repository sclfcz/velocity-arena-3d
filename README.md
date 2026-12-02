# Velocity Arena 3D

Maintained by [sclfcz](https://github.com/sclfcz).

A browser-based 3D first-person shooter built with Three.js. Survive three escalating waves of enemies across distinct arena levels. No install required.

## Demo

> Open `index.html` in a modern browser (Chrome/Firefox recommended for WebGL performance).

## Features

- **3D rendering** via Three.js r128 with a perspective camera and WebGL renderer
- **Three enemy types** - Basic (50 HP, slow), Fast (30 HP, quick), Tank (150 HP, high damage)
- **Wave-based progression** - 3 levels, each clearing all enemies before advancing
- **Weapon system** - Semi-auto fire at 600 RPM, 30-round magazine, 2-second reload animation, idle sway and recoil
- **Player movement** - WASD + sprint (Shift) + jump (Space) + mouse look via Pointer Lock API
- **Audio system** - Spatial sound effects for shots, hits, and ambient atmosphere
- **Full HUD** - Health bar, lives, score, level counter, enemy count, ammo display, crosshair, hit marker, damage overlay
- **Score tracking** - Kill streaks, time bonus, accuracy bonus at level end; final stats on game over screen
- **Pause / restart / quit** at any time with ESC

## Controls

| Input | Action |
|-------|--------|
| W A S D | Move |
| Shift | Sprint |
| Space | Jump |
| Mouse | Look |
| Left Click | Shoot |
| R | Reload |
| ESC | Pause |

## Tech Stack

| Layer | Details |
|-------|---------|
| 3D Engine | [Three.js r128](https://threejs.org/) (CDN) |
| Language | Vanilla JavaScript (ES6 classes) |
| Rendering | WebGL via `THREE.WebGLRenderer` |
| Audio | Web Audio API wrapped in a custom `AudioSystem` |
| Markup/Style | HTML5 + CSS3 |

## How to Run

```bash
# Option 1: open directly (some browsers block pointer lock on file://)
open index.html

# Option 2: serve locally (recommended)
npx serve .
# then visit http://localhost:3000
```

## Project Structure

```
game/
├── index.html    # Game shell, HUD markup, CDN script tags
├── style.css     # HUD and menu styles
├── audio.js      # AudioSystem class
├── weapon.js     # Weapon class (model, fire, reload, animations)
├── enemy.js      # EnemyManager + enemy AI and spawning
├── player.js     # Player movement, collision, health
├── level.js      # LevelManager, arena geometry, spawn points
└── game.js       # Game class, main loop, scene setup
```
