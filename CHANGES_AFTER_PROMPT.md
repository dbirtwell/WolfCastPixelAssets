# Wolf-Caster — Changes After PROMPTS.md

This file tracks every design decision, fix, and feature added **after** the initial game was scaffolded from `PROMPTS.md`. Each section describes what was requested, what was changed, and why.

Current public-facing game name: **Wolf-Caster**.

---

## 1. Separate Start Page

**Request:** The start button was not reliably setting focus and the game was on the same page as the start screen.

**Changes:**
- Split into two HTML files: `index.html` (landing/start) and `game.html` (game canvas).
- `index.html` shows controls, a title card, and a **START GAME** button that navigates to `game.html`.
- `game.html` shows an in-canvas **Click to Start** button that requests pointer lock and starts the game loop.
- `requestGameStart()` in `game.js` calls `canvas.requestPointerLock()` and transitions the HUD.

---

## 2. Brown Theme (replacing green)

**Request:** The green terminal theme felt harsh; replace with muted brown for a more pleasant retro look.

**Changes:**
- `style.css` rethemed with a brown/tan palette (`#3b2a1a`, `#b08050`, `#1a120b`, etc.).
- Sky and floor gradients in `drawBackground()` updated to brown tones.
- HUD, overlay, and button colours updated to match.

---

## 3. Player Spawn Fix

**Request:** Player couldn't move — appeared to be spawning inside a wall.

**Changes:**
- Player start position set to `(1.5, 1.5)` — a confirmed open tile in the top-left room.
- `canWalk()` uses a corner-test radius of `0.16` to prevent embedding in walls.

---

## 4. Keybinding Changes

**Request:** Make `Enter` fire, `Space` use doors, and `M` toggle the map.

**Changes in `game.js`:**
| Key | Action |
|---|---|
| `Enter` | `shoot()` |
| `Space` | `tryUseDoor()` |
| `M` | Toggle `mapVisible` |
| `T` | Toggle asset mode |
| `R` | `resetGame()` |

---

## 5. Stone Wall Texture

**Request:** The placeholder wall texture should look like a stone wall, not a grid.

**Changes in `generate_placeholder_assets.py`:**
- `wall_pixel()` rewritten to draw a brick/stone pattern using alternating row offsets, dark mortar lines, and per-block colour variation.

---

## 6. Generated Sprite Assets

**Request:** Generate pixel-art sprites for bullet, player weapon, and ammo crate as PNG assets.

**Added to `generate_placeholder_assets.py`:**
- `bullet_pixel(x, y)` — small cylindrical bullet shape.
- `player_pistol_pixel(x, y)` — hand holding a pistol, for the weapon view.
- `ammo_pixel(x, y)` — ammo crate/box sprite with colour banding.

All written as valid 16×16 PNGs using only Python standard library (`struct`, `zlib`).

---

## 7. Doors — Placement, Sliding, and Auto-Close

**Request:** Doors should be embedded in walls (not floating), slide open on `Space`, and auto-close after a short delay without trapping the player.

**Design decisions:**
- Doors are tile type `2` in `mapData`.
- Two doors in the map, placed at wall junctions between rooms.
- Door state is a float `0.0` (closed) → `1.0` (fully open), driving how much of the door slab retracts.
- Doors slide **right** (increasing X offset) as they open.
- `DOOR_HOLD_OPEN_TIME = 2.2` seconds before auto-close begins.
- `isDoorCloseBlockedByPlayer()` checks player corner samples against the closing slab — door will not close while the player is standing in its tile.

---

## 8. First-Person Weapon View

**Request:** Show a hand-holding-pistol sprite in the first-person view with sway when walking and a muzzle flash when firing.

**Changes in `game.js`:**
- `renderWeapon()` draws the `player_pistol` texture at the bottom-centre of the screen.
- Bob offset applied from `player.bob` (accumulated from movement distance).
- `player.muzzleTimer` drives a yellow muzzle flash overlay.
- `player.bulletTimer` drives a brief bullet streak effect across the screen centre.

---

## 9. Enemy Tuning

**Request:** Enemies were spawning inside walls and getting too close (dominating the screen).

**Changes:**
- Enemy spawn at `(10.5, 9.5)` moved to `(11.5, 9.5)` — confirmed open tile.
- Close-range stop distance added: enemies halt at `1.7` world units from the player.
- Sprite size capped: `size = Math.min(H * 0.58, H / renderDist)` with `renderDist = Math.max(1.35, dist)`.
- Separate simulation and visual delta time (`dtSim` / `dtFx`) to prevent bullet-timer slowdown when enemies are very close.

---

## 10. Popup Overhead Map

**Request:** Press `M` to show a popup map of the level with a legend.

**Design:**
- `mapVisible` toggled on `M` keydown.
- `renderPopupMap()` draws a scaled-down version of `mapData`:
  - Walls: dark brown fill
  - Doors: orange fill
  - Enemies: red dots (alive only)
  - Ammo crates: teal dots (active only)
  - Player: yellow arrow showing position and facing angle
- A legend panel is drawn to the right of the map grid.

---

## 11. Ammo Pickup System

**Request:** Add collectable ammo crates to the world with specific rules.

**Final rules:**
- **3 pickups** placed at open tiles: `(3.5, 3.5)`, `(11.5, 7.5)`, `(8.5, 13.5)`.
- Starting ammo: **50 rounds**.
- Each pickup gives **+10 rounds**.
- Pickup only applies when player ammo is **below 30**.
- Ammo is capped at **75** after pickup.
- Pickup only disappears when the rules are satisfied — the player can walk through it freely otherwise.
- Collision radius: `0.4` (real overlap required, not proximity trigger).

---

## 12. Ammo Pickup Rendering — Floor-Plane Decal

**Request (iterative):** The ammo sprite kept appearing to "back away" from the player. Multiple billboard approaches were tried before settling on a floor-plane projection.

**Root cause of backing-away perception:**
- Billboard sprites use Euclidean distance for z-buffer comparison, which mismatches the perpendicular distance stored in `zBuffer` — causing incorrect occlusion and visual drift.
- Centering the sprite at `HALF_H` (horizon) made it float upward as it grew, reading as retreat.

**Final approach — floor-plane decal:**

```
perpDist = dot(pickup_offset, camera_forward)   // perpendicular (corrected) distance
lateral  = cross(pickup_offset, camera_forward) // lateral camera-plane offset
screenX  = W/2 + (lateral/perpDist) * (W/2) / tan(FOV/2)  // same math as renderWalls
screenY  = HALF_H + HALF_H / perpDist           // actual floor row for this world point
```

- The decal is drawn **wide and flat** (height ≈ 30% of width) to read as lying on the floor tile.
- Z-buffer comparison uses `perpDist` — consistent with how `renderWalls` fills `zBuffer`.
- A shadow ellipse is drawn under the decal.
- Distance-based brightness fades the crate naturally with the room lighting.
- Pickup is hidden when a living enemy is standing within `1.5` units of it (prevents visual overlap).
- Pickup is not rendered when `perpDist <= 0.2` (player overlapping — avoids full-screen artefact).

This is functionally equivalent to how floor tiles are textured in the renderer — the item is projected onto the floor surface, not placed as a camera-facing sprite.

---

## 13. Asset Runtime Toggle

**Request:** Support switching between generated placeholder textures and external PNG assets at runtime.

**Implementation:**
- `textureSets.placeholder` — generated at startup via `makeTexture(kind)`.
- `textureSets.external` — loaded asynchronously via `loadImageTexture(src)`.
- `getActiveTexture(kind)` returns from the active set (falls back to placeholder if external not loaded).
- `T` key calls `setAssetModeLabel()` and toggles `activeTextures`.
- HUD shows current mode: `PLACEHOLDER` or `EXTERNAL`.

---

## 14. MIT License

**Request:** Add an MIT-style license note that makes the project usable as-is and states that the author is not responsible for data loss or other damages.

**Changes:**
- Added a top-level `LICENSE` file containing the MIT License text.
- Updated `README.md` with a license section stating that Wolf-Caster is provided **as is**, without warranty, and that the author and contributors are not responsible for data loss, damages, or other claims arising from use of the project.
