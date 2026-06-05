# Wolf-Caster

A browser-playable Wolfenstein-style FPS demo using pure JavaScript and Canvas 2D raycasting. No build tools, no dependencies.

## Project Provenance

- The original [PROMPTS.md](/home/dbirtwell/Dave_dev_copilot_2/wolf_free_assets_from_prompt/PROMPTS.md) prompt document was generated using Anthropic's Claude AI.
- This actual Wolf-Caster project was created using GitHub Copilot Pro, with [PROMPTS.md](/home/dbirtwell/Dave_dev_copilot_2/wolf_free_assets_from_prompt/PROMPTS.md) used as the implementation guide and starting specification.

## Tags

JavaScript, Raycasting, Wolfenstein-like, Browser Game, AI-generated, GitHub Copilot Pro, Canvas 2D

## Features

- Classic raycasting wall renderer using DDA grid stepping
- Per-column texture mapping for walls and doors with distance-based fog
- Sliding doors with auto-close timer and player-safety close guard
- Billboard enemy sprites with depth sorting and z-buffer occlusion
- First-person hand-and-pistol weapon view with muzzle flash and bullet effect
- Floor-plane projected ammo pickup decals — anchored to the world floor, not floating billboards
- Three ammo crate pickups on the map with pickup rules (see Pickups below)
- Popup overhead map with player, enemies, doors, ammo, and a legend
- Muted brown retro HUD with HP, ammo, and enemy count
- Separate start page and game page; pointer-lock mouse look
- Runtime toggle between generated placeholder textures and external PNG assets
- Python asset generator included — no asset downloads needed to play

## Run

1. Open `index.html` in a browser (or run a local server — see below).
2. Click **START** to open the game page.
3. Click **Click to Start** inside the game canvas to lock the pointer and play.

Generate placeholder PNG assets (only needed once):

```bash
python3 generate_placeholder_assets.py
```

If your browser blocks pointer lock from `file://` URLs, run a local server:

```bash
python3 -m http.server 8080
```

Then open `http://localhost:8080`.

## Controls

| Key | Action |
|---|---|
| `W` `A` `S` `D` / arrow keys | Move |
| Mouse / left/right arrows | Turn |
| `Enter` or left click | Fire |
| `Space` | Use door |
| `M` | Toggle popup map |
| `T` | Toggle placeholder / external textures |
| `R` | Restart after death |

## Pickups

Three ammo crates are placed in the map. Each crate:

- Is rendered as a **floor-plane decal** — projected onto the floor surface using perpendicular-distance math, so it stays anchored to the world as you move.
- Adds **+10 bullets** when collected.
- Can only be collected when ammo is **below 30**.
- Stays visible (and walkable-through) until the pickup rules are satisfied.
- Shows up on the popup map (`M`) with a teal marker.

Starting ammo: **50 rounds**.

## Popup Map

Press `M` to toggle the overhead map. The legend shows:

| Symbol | Meaning |
|---|---|
| Dark tile | Wall |
| Orange tile | Door |
| Red dot | Enemy |
| Teal dot | Ammo crate |
| Yellow arrow | Player position and facing |

## Ammo Pickup Rendering — Design Notes

The ammo decal uses a **floor-plane projection** instead of a billboard:

- `perpDist = dot(pickup_offset, camera_forward)` — perpendicular (fish-eye corrected) distance, matching what the z-buffer stores.
- `screenX` is derived from the camera-plane lateral formula (same math as `renderWalls`).
- `screenY = HALF_H + HALF_H / perpDist` — the actual floor row for this world point.
- The decal is drawn wide and flat (height ≈ 30% of width) to read as lying on the floor tile.
- Z-buffer comparison uses `perpDist` so wall occlusion is correct.
- Fades at range with a distance-based brightness factor.

## Asset Notes

The game runs immediately using generated placeholder pixel textures. Optional external PNGs are loaded from `assets/` at runtime.

Expected files:
- `assets/wall.png`
- `assets/door.png`
- `assets/enemy.png`
- `assets/bullet.png`
- `assets/player_pistol.png`
- `assets/ammo.png`

When all files load, press `T` during play to switch between `PLACEHOLDER` and `EXTERNAL` modes.

## Replacing Generated Sprites With Real Pixel Art

The Python generator is only a fallback. To use real hand-made pixel art instead:

1. Put replacement PNG files into `assets/` using the exact filenames listed above.
2. Prefer square `16x16` images for walls, doors, enemies, bullets, player weapon, and ammo.
3. If your source art is larger than `16x16`, keep it pixel crisp and let the game resample it down to `16x16`.
4. Keep transparent backgrounds for `enemy.png`, `bullet.png`, `player_pistol.png`, and `ammo.png`.
5. Reload the page and press `T` to switch from `PLACEHOLDER` to `EXTERNAL`.

Revision notes:

- `wall.png` and `door.png` should read clearly at tiny scale with strong contrast.
- `enemy.png` should have a readable front-facing silhouette because it renders as a billboard sprite.
- `player_pistol.png` should place the weapon low in frame with empty space around it so the screen-space render does not clip badly.
- `ammo.png` works best as a compact top-down crate because it is projected onto the floor plane, not rendered as a floating sprite.

The fallback behavior stays in place. If any optional external sprite is missing, the game keeps using the generated placeholder for that asset type.

## GitHub

This project now includes a GitHub Pages workflow in `.github/workflows/pages.yml` so it can be deployed as a static site from a GitHub repository.

Suggested GitHub setup:

1. Create a GitHub repository and push this folder.
2. In the repository settings, enable GitHub Pages using the GitHub Actions source.
3. The workflow will publish the static files (`index.html`, `game.html`, `game.js`, `style.css`, `assets/`) automatically on push.

The repository also includes a `.gitignore` for Python cache files, virtual environments, and editor noise.

See `ASSET_SOURCES.md` for free GitHub sprite sources and replacement instructions.

## License

Wolf-Caster is released under the MIT License.

That means you may use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the software, provided the license notice is included.

The software is provided **as is**, without warranty of any kind. The author and contributors are not responsible for data loss, damages, or any other claims arising from use of this project.
