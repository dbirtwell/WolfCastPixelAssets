# External PNG Asset Folder

Drop PNG files in this folder to replace the generated placeholder art used by Wolf-Caster.

Required files:
- wall.png
- door.png
- enemy.png

Optional file:
- bullet.png
- player_pistol.png
- ammo.png

When all 3 files are present and loadable, press T in-game to switch between:
- PLACEHOLDER (generated textures)
- EXTERNAL (assets/*.png)

Notes:
- Missing files keep the game in PLACEHOLDER mode.
- If `bullet.png` is missing, bullet visuals use the generated placeholder bullet sprite.
- If `player_pistol.png` is missing, the first-person hand+pistol sprite uses the generated placeholder asset.
- If `ammo.png` is missing, ammo pickup visuals use the generated placeholder ammo sprite.
- Textures are resampled to 16x16 if source dimensions differ.
- Transparent backgrounds are recommended for `enemy.png`, `bullet.png`, `player_pistol.png`, and `ammo.png`.
- `ammo.png` should read as a compact crate or marker from a slightly top-down view because it is rendered on the floor plane.
- `player_pistol.png` should leave breathing room around the sprite so it frames well in the lower center of the screen.
