# Wolf-Caster Reconstruction Prompt

Use this prompt to recreate the current playable prototype as closely as possible.

## Goal

Build a browser-playable first-person raycasting game named **Wolf-Caster** using plain JavaScript, HTML, CSS, and Canvas 2D. The result should feel like a compact Wolfenstein-style prototype with brown retro presentation, sliding doors, enemy sprites, a first-person pistol view, a popup map, and floor-anchored ammo pickups.

## Project Shape

Create these files:

- `index.html` — separate start page
- `game.html` — game page containing the canvas and HUD
- `style.css` — brown retro UI and layout
- `game.js` — complete game logic and renderer
- `generate_placeholder_assets.py` — standard-library-only PNG generator for placeholder assets
- `README.md` — run instructions and design notes
- `ASSET_SOURCES.md` — notes for swapping in free external assets
- `assets/README.md` — asset folder guidance

Do not require a build step, npm, or external dependencies.

## High-Level Experience

The game should open on a start page with the title **WOLF-CASTER**, a subtitle describing it as a Wolfenstein-style JavaScript raycaster, a compact control list, and a **START** link that opens the game page.

The game page should show:

- A 960x540 canvas
- A HUD with HP, ammo, enemy count, and current asset mode
- A center button labeled **Click to Start** that requests pointer lock
- Brown, muted retro styling rather than a green terminal look

## Rendering Requirements

Implement a classic raycaster with these details:

- Use DDA grid stepping for walls
- Use a field of view of `Math.PI / 3`
- Use a max ray distance of `20`
- Render textured walls and doors column-by-column
- Apply distance-based dimming / fog
- Maintain a per-column `zBuffer` using perpendicular corrected distance
- Render enemies as billboard sprites with depth sorting and z-buffer occlusion
- Render the weapon sprite in screen space at the bottom center

## Exact World Layout

Use this exact `16 x 16` map, where `1` is a wall, `0` is open floor, and `2` is a sliding door:

```js
const mapData = [
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
  [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
  [1,0,1,1,1,0,0,1,0,0,1,1,1,0,0,1],
  [1,0,1,0,0,0,0,0,0,0,2,0,0,0,0,1],
  [1,0,1,0,1,1,1,2,1,0,1,0,1,1,0,1],
  [1,0,0,0,1,0,0,1,1,0,0,0,1,0,0,1],
  [1,0,1,0,1,0,1,0,1,1,1,0,1,0,1,1],
  [1,0,1,0,0,0,1,0,0,0,1,0,1,0,0,1],
  [1,0,1,1,1,0,1,1,1,0,1,0,1,1,0,1],
  [1,0,0,0,1,0,0,0,1,0,1,0,0,0,0,1],
  [1,1,1,0,1,1,1,0,1,0,1,1,1,1,0,1],
  [1,0,0,0,0,0,1,0,0,0,0,0,0,1,0,1],
  [1,0,1,1,1,0,1,1,1,1,1,1,0,1,0,1],
  [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
  [1,0,0,0,1,1,1,1,1,1,0,0,0,0,0,1],
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
];
```

## Player, Enemies, and Pickups

Use these exact starting values:

```js
player = {
  x: 1.5,
  y: 1.5,
  angle: 0,
  moveSpeed: 3.0,
  rotSpeed: 2.2,
  hp: 100,
  ammo: 50,
  bob: 0,
  muzzleTimer: 0,
  bulletTimer: 0
}
```

Use these enemy spawns:

```js
[
  { x: 6.5, y: 3.5, alive: true, cooldown: 1.0 },
  { x: 12.5, y: 3.5, alive: true, cooldown: 2.0 },
  { x: 11.5, y: 9.5, alive: true, cooldown: 1.5 },
  { x: 5.5, y: 12.5, alive: true, cooldown: 1.2 },
  { x: 13.5, y: 13.5, alive: true, cooldown: 2.3 }
]
```

Use these ammo pickup positions:

```js
[
  { x: 3.5, y: 3.5, active: true },
  { x: 11.5, y: 7.5, active: true },
  { x: 8.5, y: 13.5, active: true }
]
```

## Controls

Implement these exact controls:

- `W`, `A`, `S`, `D` or arrow keys: move
- Mouse or left/right arrows: turn
- Left click or `Enter`: fire
- `Space`: use door
- `M`: toggle popup map
- `T`: toggle placeholder vs external textures when available
- `R`: restart after death

## Door System

Doors should behave like sliding wall panels:

- Use tile value `2` for doors
- Track `doorState`, `doorTarget`, and `doorHoldTimer`
- `DOOR_HOLD_OPEN_TIME = 2.2`
- When activated, the door slides toward the right side of its tile as it opens
- Fully open doors stay open briefly, then auto-close
- Do not allow a closing door to close on the player; sample the player center and corners before reducing door openness

## Combat and AI

Implement these mechanics:

- Firing consumes one ammo
- Shooting triggers a brief muzzle flash and a bullet streak effect
- Hitscan enemy detection: kill the closest alive enemy within a narrow aim cone and line of sight
- Enemies advance only when they can see the player and are within range
- Enemies stop advancing at about `1.7` world units
- Enemies damage the player in close range using cooldown timers

## Ammo Pickup Rules

Implement these exact pickup rules:

- Player starts with `50` ammo
- Each ammo pickup gives `+10`
- Pickup only applies when ammo is below `30`
- Ammo is capped at `75`
- Player can walk through the pickup tile freely
- Pickup only disappears when the ammo was actually applied
- Use a pickup collision radius of about `0.4`

## Ammo Rendering Requirement

Do not render ammo as a free-floating billboard sprite. Render it as a floor-anchored decal or floor-plane-projected pickup so it stays visually attached to the world floor as the player approaches.

Use this behavior:

- Compute pickup offset from player: `dx`, `dy`
- Compute perpendicular distance using camera forward direction:
  `perpDist = dx * cos(player.angle) + dy * sin(player.angle)`
- Compute lateral camera-plane offset:
  `lateral = -dx * sin(player.angle) + dy * cos(player.angle)`
- Compute screen X from the same camera-plane math used for walls
- Compute screen Y from the floor-plane formula:
  `screenY = HALF_H + HALF_H / perpDist`
- Draw the pickup wide and flat so it reads as lying on the floor tile
- Compare against the z-buffer using `perpDist`, not Euclidean distance
- Fade brightness with distance
- Optionally suppress pickup rendering when an enemy stands very close to the same tile area

The goal is to avoid the common “pickup backs away from the player” artifact that happens with naive billboard rendering.

## Popup Map

Render a popup overhead map toggled by `M` with a legend. It should show:

- Walls
- Doors
- Enemies
- Ammo pickups
- Player position and facing direction

The legend should label each symbol clearly.

## Asset System

Support two runtime texture modes:

- `PLACEHOLDER` — generated internally or from the included Python generator
- `EXTERNAL` — PNG files loaded from `assets/`

Support these asset files:

- `assets/wall.png`
- `assets/door.png`
- `assets/enemy.png`
- `assets/bullet.png`
- `assets/player_pistol.png`
- `assets/ammo.png`

If some optional files fail to load, fall back to generated textures without breaking the game.

## Placeholder Asset Generator

Create `generate_placeholder_assets.py` that writes valid `16x16` PNG files using only Python standard library modules such as `pathlib`, `struct`, and `zlib`.

Generate:

- stone wall texture
- door texture
- enemy sprite
- bullet sprite
- player pistol sprite
- ammo crate sprite

## Visual Direction

The game should not use a green terminal theme.

Use:

- muted browns
- warm tans
- dark coffee-colored shadows
- a readable retro UI feel

The tone should feel like a restrained retro shooter prototype, not neon sci-fi.

## Documentation Requirements

Write documentation that explains:

- how to run the game
- how the controls work
- how the asset fallback system works
- how the ammo floor-projection works
- how to revise the map, spawns, door behavior, pickup rules, and assets
- how the project evolved after the original prompt

## Revision Guidance

When implementing, keep the code easy to revise:

- Keep map data near the top of `game.js`
- Keep player, enemy, and ammo spawn arrays explicit
- Isolate functions for `renderWalls`, `renderSprites`, `renderWeapon`, `renderPopupMap`, `updatePlayer`, `updateEnemies`, `updateDoors`, and `updateAmmoPickups`
- Keep door constants and pickup rules in obvious constants or simple conditionals
- Keep start-screen text and HUD text in the HTML files so a developer can revise them quickly

## Build Target

The final result should be a compact, understandable prototype that matches the current Wolf-Caster behavior and visuals as closely as possible, rather than a generic raycasting demo.