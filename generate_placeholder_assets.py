#!/usr/bin/env python3
"""Generate 16x16 placeholder PNG assets for the raycaster game.

This script uses only Python's standard library and writes:
- assets/wall.png
- assets/door.png
- assets/enemy.png
- assets/bullet.png
- assets/player_pistol.png
- assets/ammo.png
"""

from __future__ import annotations

import os
import struct
import zlib
from pathlib import Path
from typing import Callable


RGBA = tuple[int, int, int, int]


def _chunk(chunk_type: bytes, payload: bytes) -> bytes:
    crc = zlib.crc32(chunk_type + payload) & 0xFFFFFFFF
    return struct.pack(">I", len(payload)) + chunk_type + payload + struct.pack(">I", crc)


def write_png(path: Path, width: int, height: int, pixel_fn: Callable[[int, int], RGBA]) -> None:
    signature = b"\x89PNG\r\n\x1a\n"

    ihdr = struct.pack(
        ">IIBBBBB",
        width,
        height,
        8,  # bit depth
        6,  # color type RGBA
        0,  # compression method
        0,  # filter method
        0,  # no interlace
    )

    rows = bytearray()
    for y in range(height):
        rows.append(0)  # filter type: None
        for x in range(width):
            r, g, b, a = pixel_fn(x, y)
            rows.extend((r & 0xFF, g & 0xFF, b & 0xFF, a & 0xFF))

    idat = zlib.compress(bytes(rows), level=9)
    png_bytes = signature + _chunk(b"IHDR", ihdr) + _chunk(b"IDAT", idat) + _chunk(b"IEND", b"")
    path.write_bytes(png_bytes)


def wall_pixel(x: int, y: int) -> RGBA:
    mortar = (62, 66, 72, 255)
    stone_dark = (88, 93, 101, 255)
    stone_mid = (112, 118, 126, 255)
    stone_light = (140, 146, 154, 255)

    # Brick layout: two rows with offset blocks and 1px mortar lines.
    if y in {0, 7, 8, 15}:
        return mortar
    if (y <= 7 and x in {0, 5, 10, 15}) or (y >= 8 and x in {0, 8, 15}):
        return mortar

    # Deterministic noise keeps it pixel-art and readable as stone.
    n = (x * 17 + y * 31 + x * y * 7) & 15
    if n <= 4:
        color = stone_dark
    elif n <= 11:
        color = stone_mid
    else:
        color = stone_light

    # Small chips/specular bits for weathered stone feel.
    if (x, y) in {(3, 3), (6, 4), (12, 5), (2, 11), (10, 12), (13, 10)}:
        return stone_light

    return color


def door_pixel(x: int, y: int) -> RGBA:
    dark = (64, 43, 17, 255)
    plank = (125, 86, 36, 255)
    knob = (159, 191, 61, 255)

    if x % 3 == 1:
        return plank
    if 11 <= x <= 12 and 7 <= y <= 8:
        return knob
    return dark


def enemy_pixel(x: int, y: int) -> RGBA:
    transparent = (0, 0, 0, 0)
    outline = (18, 42, 18, 255)
    skin = (137, 255, 152, 255)
    armor = (83, 233, 94, 255)
    detail = (187, 255, 148, 255)

    # Transparent outside a simple silhouette.
    if y < 2 or y > 14:
        return transparent

    # Head
    if 4 <= x <= 11 and 2 <= y <= 4:
        if (x, y) in {(5, 3), (9, 3)}:
            return outline
        return skin

    # Torso
    if 4 <= x <= 11 and 5 <= y <= 11:
        if y == 7 and 6 <= x <= 9:
            return detail
        return armor

    # Arms
    if ((2 <= x <= 3) or (12 <= x <= 13)) and 6 <= y <= 11:
        return outline

    return transparent


def bullet_pixel(x: int, y: int) -> RGBA:
    transparent = (0, 0, 0, 0)
    shell = (217, 178, 113, 255)
    shell_dark = (143, 108, 69, 255)
    tip = (242, 215, 162, 255)
    shadow = (114, 82, 53, 255)

    if not (5 <= x <= 10 and 1 <= y <= 14):
        return transparent
    if 5 <= x <= 10 and 1 <= y <= 2:
        return tip
    if 6 <= x <= 9 and 3 <= y <= 9:
        return shell
    if 6 <= x <= 9 and 10 <= y <= 13:
        return shell_dark
    if (x in {5, 10}) and 10 <= y <= 13:
        return shadow
    if 6 <= x <= 9 and y == 14:
        return shadow

    return transparent


def player_pistol_pixel(x: int, y: int) -> RGBA:
    transparent = (0, 0, 0, 0)

    sleeve = (86, 62, 44, 255)
    hand = (191, 150, 112, 255)
    hand_shadow = (145, 108, 75, 255)
    metal = (118, 116, 112, 255)
    metal_dark = (79, 76, 72, 255)
    metal_light = (167, 165, 159, 255)

    # Sleeve / forearm at bottom.
    if 3 <= x <= 14 and 12 <= y <= 15:
        if x in {3, 14} or y == 15:
            return hand_shadow
        return sleeve

    # Hand wrapping grip.
    if 5 <= x <= 13 and 9 <= y <= 13:
        if x in {5, 13} or y in {9, 13}:
            return hand_shadow
        return hand

    # Pistol grip and frame.
    if 8 <= x <= 11 and 8 <= y <= 12:
        return metal_dark if x in {8, 11} or y == 12 else metal

    # Slide.
    if 7 <= x <= 14 and 5 <= y <= 8:
        if y == 5:
            return metal_light
        if x in {7, 14} or y == 8:
            return metal_dark
        return metal

    # Barrel extension.
    if 12 <= x <= 14 and 3 <= y <= 5:
        if x == 14 or y == 5:
            return metal_dark
        return metal

    # Front sight.
    if x == 13 and y == 2:
        return metal_light

    return transparent


def ammo_pixel(x: int, y: int) -> RGBA:
    transparent = (0, 0, 0, 0)
    crate_dark = (96, 73, 51, 255)
    crate_mid = (131, 101, 72, 255)
    crate_light = (161, 128, 94, 255)
    band = (73, 68, 61, 255)
    round_tip = (214, 184, 121, 255)
    round_body = (166, 129, 77, 255)

    # Crate body.
    if 2 <= x <= 13 and 4 <= y <= 14:
        if x in {2, 13} or y in {4, 14}:
            return crate_dark
        if y in {7, 10}:
            return crate_light
        return crate_mid

    # Metal strap.
    if 6 <= x <= 9 and 4 <= y <= 14:
        return band

    # Two visible rounds at top.
    if 4 <= x <= 6 and 1 <= y <= 4:
        if y == 1:
            return round_tip
        return round_body
    if 9 <= x <= 11 and 1 <= y <= 4:
        if y == 1:
            return round_tip
        return round_body

    return transparent


def main() -> None:
    root = Path(__file__).resolve().parent
    assets_dir = root / "assets"
    os.makedirs(assets_dir, exist_ok=True)

    write_png(assets_dir / "wall.png", 16, 16, wall_pixel)
    write_png(assets_dir / "door.png", 16, 16, door_pixel)
    write_png(assets_dir / "enemy.png", 16, 16, enemy_pixel)
    write_png(assets_dir / "bullet.png", 16, 16, bullet_pixel)
    write_png(assets_dir / "player_pistol.png", 16, 16, player_pistol_pixel)
    write_png(assets_dir / "ammo.png", 16, 16, ammo_pixel)

    print("Generated placeholder assets:")
    print(f"- {assets_dir / 'wall.png'}")
    print(f"- {assets_dir / 'door.png'}")
    print(f"- {assets_dir / 'enemy.png'}")
    print(f"- {assets_dir / 'bullet.png'}")
    print(f"- {assets_dir / 'player_pistol.png'}")
    print(f"- {assets_dir / 'ammo.png'}")


if __name__ == "__main__":
    main()
