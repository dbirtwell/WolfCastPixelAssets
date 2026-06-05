# Free Asset Sources (16x16 Pixel Art)

Wolf-Caster can run entirely on generated placeholder art, but it is designed to let you swap in real pixel sprites from GitHub-hosted or otherwise freely licensed art packs.

## Good Source Types

- CC0 public domain pixel packs
- MIT-licensed sprite sheets
- OpenGameArt mirrors hosted on GitHub

## Files To Replace

Drop replacement art into `assets/` with these exact filenames:

- `assets/wall.png`
- `assets/door.png`
- `assets/enemy.png`
- `assets/bullet.png`
- `assets/player_pistol.png`
- `assets/ammo.png`

## How To Integrate

1. Find art with a license that allows reuse and redistribution.
2. Download or export each sprite as a PNG.
3. Rename the files to match the expected names above.
4. Prefer `16x16` source images, but larger source images can work because the game rescales them to `16x16`.
5. Keep transparent backgrounds for sprite-style assets (`enemy`, `bullet`, `player_pistol`, `ammo`).
6. Put the files in `assets/`.
7. Launch the game and press `T` to switch between placeholder and external assets.
8. Keep licenses with the asset files and credit authors in your repository.

## Art-Specific Guidance

- `wall.png`: use bold brick or stone patterns with clear mortar lines.
- `door.png`: keep strong vertical edges so the sliding animation reads clearly.
- `enemy.png`: use a readable front-facing silhouette; tiny details disappear at runtime.
- `bullet.png`: keep the shape simple and centered.
- `player_pistol.png`: compose it for bottom-center screen placement, not as a standalone character sprite.
- `ammo.png`: design it as a crate or pickup marker that still reads from a slightly top-down angle because the game projects it onto the floor plane.

## Suggested Search Queries

Use GitHub search with:

- `pixel art 16x16 tileset license:MIT`
- `pixel shooter sprites CC0`
- `raycasting textures 16x16 open source`

## License Reminder

Always verify each asset's license before redistribution.
If licenses differ per folder/file, follow the per-file license text.
