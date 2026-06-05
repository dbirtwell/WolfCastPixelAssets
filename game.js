/* eslint-disable no-magic-numbers */
(() => {
  "use strict";

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const hpEl = document.getElementById("hp");
  const ammoEl = document.getElementById("ammo");
  const enemiesEl = document.getElementById("enemies");
  const assetModeEl = document.getElementById("assetMode");
  const centerMessage = document.getElementById("centerMessage");

  const W = canvas.width;
  const H = canvas.height;
  const HALF_H = H / 2;
  const FOV = Math.PI / 3;
  const MAX_DIST = 20;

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

  const MAP_H = mapData.length;
  const MAP_W = mapData[0].length;

  const doorState = Array.from({ length: MAP_H }, () => Array(MAP_W).fill(0));
  const doorTarget = Array.from({ length: MAP_H }, () => Array(MAP_W).fill(0));
  const doorHoldTimer = Array.from({ length: MAP_H }, () => Array(MAP_W).fill(0));
  const DOOR_HOLD_OPEN_TIME = 2.2;

  const player = {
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
  };

  const keys = Object.create(null);

  const enemies = [
    { x: 6.5, y: 3.5, alive: true, cooldown: 1.0 },
    { x: 12.5, y: 3.5, alive: true, cooldown: 2.0 },
    { x: 11.5, y: 9.5, alive: true, cooldown: 1.5 },
    { x: 5.5, y: 12.5, alive: true, cooldown: 1.2 },
    { x: 13.5, y: 13.5, alive: true, cooldown: 2.3 }
  ];

  const ammoPickups = [
    { x: 3.5, y: 3.5, active: true },
    { x: 11.5, y: 7.5, active: true },
    { x: 8.5, y: 13.5, active: true }
  ];

  const zBuffer = new Float32Array(W);
  const texSize = 16;
  const textureSets = {
    placeholder: {
      wall: makeTexture("wall"),
      door: makeTexture("door"),
      enemy: makeTexture("enemy"),
      bullet: makeTexture("bullet"),
      player: makeTexture("player"),
      ammo: makeTexture("ammo")
    },
    external: null
  };

  let useExternalAssets = false;
  let externalAssetsReady = false;
  let mapVisible = false;

  let lastTs = performance.now();
  let gameStarted = false;

  function makeTexture(kind) {
    const c = document.createElement("canvas");
    c.width = texSize;
    c.height = texSize;
    const cctx = c.getContext("2d");

    if (kind === "wall") {
      cctx.fillStyle = "#5f5850";
      cctx.fillRect(0, 0, texSize, texSize);
      cctx.fillStyle = "#6e655a";
      for (let y = 0; y < texSize; y += 4) {
        cctx.fillRect(0, y, texSize, 1);
      }
      cctx.fillStyle = "#7d7368";
      for (let x = 0; x < texSize; x += 4) {
        cctx.fillRect(x, 0, 1, texSize);
      }
      cctx.fillStyle = "#9b8f7f";
      cctx.fillRect(2, 2, 2, 2);
      cctx.fillRect(11, 11, 2, 2);
    } else if (kind === "door") {
      cctx.fillStyle = "#3f2a11";
      cctx.fillRect(0, 0, texSize, texSize);
      cctx.fillStyle = "#7c5624";
      for (let x = 1; x < texSize; x += 3) {
        cctx.fillRect(x, 0, 1, texSize);
      }
      cctx.fillStyle = "#9fbf3d";
      cctx.fillRect(11, 7, 2, 2);
    } else if (kind === "enemy") {
      cctx.fillStyle = "#4c4138";
      cctx.fillRect(0, 0, texSize, texSize);
      cctx.fillStyle = "#c6b09a";
      cctx.fillRect(4, 2, 8, 3);
      cctx.fillStyle = "#2b211a";
      cctx.fillRect(5, 3, 2, 1);
      cctx.fillRect(9, 3, 2, 1);
      cctx.fillStyle = "#8a725f";
      cctx.fillRect(4, 6, 8, 7);
      cctx.fillStyle = "#3e3026";
      cctx.fillRect(2, 6, 2, 6);
      cctx.fillRect(12, 6, 2, 6);
      cctx.fillStyle = "#d9c3ad";
      cctx.fillRect(6, 7, 4, 1);
    } else if (kind === "bullet") {
      cctx.clearRect(0, 0, texSize, texSize);
      cctx.fillStyle = "#d9b271";
      cctx.fillRect(6, 2, 4, 8);
      cctx.fillStyle = "#8f6c45";
      cctx.fillRect(6, 10, 4, 4);
      cctx.fillStyle = "#f2d7a2";
      cctx.fillRect(6, 1, 4, 2);
      cctx.fillStyle = "#725235";
      cctx.fillRect(5, 10, 1, 4);
      cctx.fillRect(10, 10, 1, 4);
    } else if (kind === "player") {
      cctx.clearRect(0, 0, texSize, texSize);
      cctx.fillStyle = "#563e2c";
      cctx.fillRect(3, 12, 12, 4);
      cctx.fillStyle = "#916c4f";
      cctx.fillRect(5, 9, 9, 5);
      cctx.fillStyle = "#736e68";
      cctx.fillRect(7, 5, 8, 4);
      cctx.fillStyle = "#4e4a45";
      cctx.fillRect(8, 8, 4, 5);
      cctx.fillRect(12, 3, 3, 3);
      cctx.fillStyle = "#b7b0a7";
      cctx.fillRect(7, 5, 8, 1);
      cctx.fillRect(13, 2, 1, 1);
    } else {
      cctx.clearRect(0, 0, texSize, texSize);
      cctx.fillStyle = "#604933";
      cctx.fillRect(2, 4, 12, 11);
      cctx.fillStyle = "#836549";
      cctx.fillRect(3, 5, 10, 9);
      cctx.fillStyle = "#a0825e";
      cctx.fillRect(3, 7, 10, 1);
      cctx.fillRect(3, 10, 10, 1);
      cctx.fillStyle = "#4a453f";
      cctx.fillRect(6, 4, 4, 11);
      cctx.fillStyle = "#d7b87a";
      cctx.fillRect(4, 1, 3, 4);
      cctx.fillRect(9, 1, 3, 4);
      cctx.fillStyle = "#a7844d";
      cctx.fillRect(4, 2, 3, 3);
      cctx.fillRect(9, 2, 3, 3);
    }

    return cctx.getImageData(0, 0, texSize, texSize).data;
  }

  function getTexel(tex, tx, ty) {
    const i = (ty * texSize + tx) * 4;
    return [tex[i], tex[i + 1], tex[i + 2], tex[i + 3]];
  }

  function sample(tex, u, v) {
    const tx = Math.max(0, Math.min(texSize - 1, (u * texSize) | 0));
    const ty = Math.max(0, Math.min(texSize - 1, (v * texSize) | 0));
    return getTexel(tex, tx, ty);
  }

  function getActiveTexture(kind) {
    if (useExternalAssets && externalAssetsReady && textureSets.external) {
      return textureSets.external[kind];
    }
    return textureSets.placeholder[kind];
  }

  function setAssetModeLabel() {
    if (!assetModeEl) return;
    if (useExternalAssets && externalAssetsReady) {
      assetModeEl.textContent = "EXTERNAL";
      return;
    }
    if (externalAssetsReady) {
      assetModeEl.textContent = "PLACEHOLDER*";
      return;
    }
    assetModeEl.textContent = "PLACEHOLDER";
  }

  function loadImageTexture(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement("canvas");
        c.width = texSize;
        c.height = texSize;
        const cctx = c.getContext("2d");
        cctx.drawImage(img, 0, 0, texSize, texSize);
        resolve(cctx.getImageData(0, 0, texSize, texSize).data);
      };
      img.onerror = () => reject(new Error(`Failed to load ${src}`));
      img.src = `${src}?v=${Date.now()}`;
    });
  }

  async function tryLoadExternalTextures() {
    try {
      const [wall, door, enemy] = await Promise.all([
        loadImageTexture("assets/wall.png"),
        loadImageTexture("assets/door.png"),
        loadImageTexture("assets/enemy.png")
      ]);

      let bullet = null;
      try {
        bullet = await loadImageTexture("assets/bullet.png");
      } catch (err) {
        bullet = null;
      }

      let playerTex = null;
      try {
        playerTex = await loadImageTexture("assets/player_pistol.png");
      } catch (err) {
        playerTex = null;
      }

      let ammoTex = null;
      try {
        ammoTex = await loadImageTexture("assets/ammo.png");
      } catch (err) {
        ammoTex = null;
      }

      textureSets.external = {
        wall,
        door,
        enemy,
        bullet: bullet || textureSets.placeholder.bullet,
        player: playerTex || textureSets.placeholder.player,
        ammo: ammoTex || textureSets.placeholder.ammo
      };
      externalAssetsReady = true;
      setAssetModeLabel();
    } catch (err) {
      externalAssetsReady = false;
      textureSets.external = null;
      useExternalAssets = false;
      setAssetModeLabel();
    }
  }

  function inBounds(x, y) {
    return x >= 0 && y >= 0 && x < MAP_W && y < MAP_H;
  }

  function isWallAt(x, y) {
    const tileX = Math.floor(x);
    const tileY = Math.floor(y);
    if (!inBounds(tileX, tileY)) return true;
    const t = mapData[tileY][tileX];
    if (t === 1) return true;
    if (t === 2) {
      const openness = doorState[tileY][tileX];
      const localX = x - tileX;
      // Door retracts toward the right side of its tile as it opens.
      return localX >= openness;
    }
    return false;
  }

  function canWalk(nx, ny) {
    const r = 0.16;
    const tests = [
      [nx - r, ny - r], [nx + r, ny - r], [nx - r, ny + r], [nx + r, ny + r]
    ];
    for (const [tx, ty] of tests) {
      if (isWallAt(tx, ty)) return false;
    }
    return true;
  }

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function normalizeAngle(a) {
    while (a < -Math.PI) a += Math.PI * 2;
    while (a > Math.PI) a -= Math.PI * 2;
    return a;
  }

  function castRay(rayAngle) {
    const dirX = Math.cos(rayAngle);
    const dirY = Math.sin(rayAngle);

    let mapX = Math.floor(player.x);
    let mapY = Math.floor(player.y);

    const deltaDistX = Math.abs(1 / (dirX || 1e-6));
    const deltaDistY = Math.abs(1 / (dirY || 1e-6));

    let stepX;
    let stepY;
    let sideDistX;
    let sideDistY;

    if (dirX < 0) {
      stepX = -1;
      sideDistX = (player.x - mapX) * deltaDistX;
    } else {
      stepX = 1;
      sideDistX = (mapX + 1 - player.x) * deltaDistX;
    }

    if (dirY < 0) {
      stepY = -1;
      sideDistY = (player.y - mapY) * deltaDistY;
    } else {
      stepY = 1;
      sideDistY = (mapY + 1 - player.y) * deltaDistY;
    }

    let side = 0;
    let hit = 0;
    let dist = MAX_DIST;

    while (!hit) {
      if (sideDistX < sideDistY) {
        sideDistX += deltaDistX;
        mapX += stepX;
        side = 0;
      } else {
        sideDistY += deltaDistY;
        mapY += stepY;
        side = 1;
      }

      if (!inBounds(mapX, mapY)) {
        hit = 1;
        dist = MAX_DIST;
        break;
      }

      const cell = mapData[mapY][mapX];
      if (cell === 1 || cell === 2) {
        let candidateDist;
        if (side === 0) {
          candidateDist = (mapX - player.x + (1 - stepX) / 2) / (dirX || 1e-6);
        } else {
          candidateDist = (mapY - player.y + (1 - stepY) / 2) / (dirY || 1e-6);
        }

        let candidateWallX;
        if (side === 0) candidateWallX = player.y + candidateDist * dirY;
        else candidateWallX = player.x + candidateDist * dirX;
        candidateWallX -= Math.floor(candidateWallX);

        if (cell === 1) {
          hit = 1;
          dist = candidateDist;
          break;
        }

        const openness = doorState[mapY][mapX];
        const doorEdge = openness;
        if (candidateWallX >= doorEdge) {
          hit = 2;
          dist = candidateDist;
          break;
        }
      }
    }

    let wallX;
    if (side === 0) wallX = player.y + dist * dirY;
    else wallX = player.x + dist * dirX;
    wallX -= Math.floor(wallX);

    return {
      dist,
      side,
      tileType: hit,
      mapX,
      mapY,
      texX: wallX
    };
  }

  function lineOfSight(x0, y0, x1, y1) {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const steps = Math.ceil(Math.hypot(dx, dy) * 8);
    for (let i = 1; i < steps; i += 1) {
      const t = i / steps;
      const x = x0 + dx * t;
      const y = y0 + dy * t;
      if (isWallAt(x, y)) return false;
    }
    return true;
  }

  function updateDoors(dt) {
    function isDoorCloseBlockedByPlayer(doorX, doorY, nextOpen) {
      const r = 0.16;
      const samples = [
        [player.x, player.y],
        [player.x - r, player.y - r],
        [player.x + r, player.y - r],
        [player.x - r, player.y + r],
        [player.x + r, player.y + r]
      ];

      for (const [sx, sy] of samples) {
        if (Math.floor(sx) !== doorX || Math.floor(sy) !== doorY) continue;
        const localX = sx - doorX;
        if (localX >= nextOpen) return true;
      }

      return false;
    }

    for (let y = 0; y < MAP_H; y += 1) {
      for (let x = 0; x < MAP_W; x += 1) {
        if (mapData[y][x] !== 2) continue;
        const target = doorTarget[y][x];
        const current = doorState[y][x];

        if (target > current) {
          doorState[y][x] = Math.min(target, current + dt * 1.7);
          if (doorState[y][x] > 0.98 && doorTarget[y][x] > 0.5) {
            doorHoldTimer[y][x] = Math.max(doorHoldTimer[y][x], DOOR_HOLD_OPEN_TIME);
          }
        } else if (target < current) {
          const nextOpen = Math.max(target, current - dt * 1.7);
          if (!isDoorCloseBlockedByPlayer(x, y, nextOpen)) {
            doorState[y][x] = nextOpen;
          }
        }

        if (doorTarget[y][x] > 0.5 && doorState[y][x] > 0.98) {
          doorHoldTimer[y][x] = Math.max(0, doorHoldTimer[y][x] - dt);
          if (doorHoldTimer[y][x] <= 0) {
            doorTarget[y][x] = 0;
          }
        }
      }
    }
  }

  function tryUseDoor() {
    const useDist = 1.2;
    const tx = Math.floor(player.x + Math.cos(player.angle) * useDist);
    const ty = Math.floor(player.y + Math.sin(player.angle) * useDist);
    if (!inBounds(tx, ty) || mapData[ty][tx] !== 2) return;
    doorTarget[ty][tx] = 1;
    doorHoldTimer[ty][tx] = DOOR_HOLD_OPEN_TIME;
  }

  function updatePlayer(dt) {
    let moveForward = 0;
    let moveSide = 0;

    if (keys.KeyW || keys.ArrowUp) moveForward += 1;
    if (keys.KeyS || keys.ArrowDown) moveForward -= 1;
    if (keys.KeyA) moveSide -= 1;
    if (keys.KeyD) moveSide += 1;

    if (keys.ArrowLeft) player.angle -= player.rotSpeed * dt;
    if (keys.ArrowRight) player.angle += player.rotSpeed * dt;

    const sin = Math.sin(player.angle);
    const cos = Math.cos(player.angle);

    const vx = (cos * moveForward + Math.cos(player.angle + Math.PI / 2) * moveSide) * player.moveSpeed * dt;
    const vy = (sin * moveForward + Math.sin(player.angle + Math.PI / 2) * moveSide) * player.moveSpeed * dt;

    const nx = player.x + vx;
    const ny = player.y + vy;

    if (canWalk(nx, player.y)) player.x = nx;
    if (canWalk(player.x, ny)) player.y = ny;

    player.bob += Math.hypot(vx, vy) * 8;
  }

  function shoot() {
    if (!gameStarted || player.ammo <= 0) return;
    player.ammo -= 1;
    player.muzzleTimer = 0.1;
    player.bulletTimer = 0.12;

    let bestIdx = -1;
    let bestDist = Infinity;

    for (let i = 0; i < enemies.length; i += 1) {
      const e = enemies[i];
      if (!e.alive) continue;
      const dx = e.x - player.x;
      const dy = e.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 12) continue;

      const angleTo = Math.atan2(dy, dx);
      const diff = Math.abs(normalizeAngle(angleTo - player.angle));
      if (diff > 0.08) continue;
      if (!lineOfSight(player.x, player.y, e.x, e.y)) continue;

      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }

    if (bestIdx >= 0) enemies[bestIdx].alive = false;
  }

  function updateEnemies(dt) {
    for (const e of enemies) {
      if (!e.alive) continue;
      const dx = player.x - e.x;
      const dy = player.y - e.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 1.45) {
        e.cooldown -= dt;
        if (e.cooldown <= 0) {
          player.hp = Math.max(0, player.hp - 7);
          e.cooldown = 0.8;
        }
        continue;
      }

      if (dist < 8 && lineOfSight(e.x, e.y, player.x, player.y)) {
        const stopDist = 1.7;
        if (dist <= stopDist) continue;
        const speed = 1.0;
        const nx = e.x + (dx / dist) * speed * dt;
        const ny = e.y + (dy / dist) * speed * dt;
        if (canWalk(nx, e.y)) e.x = nx;
        if (canWalk(e.x, ny)) e.y = ny;
      }
    }
  }

  function updateAmmoPickups() {
    for (const pickup of ammoPickups) {
      if (!pickup.active) continue;
      const dist = Math.hypot(player.x - pickup.x, player.y - pickup.y);
      if (dist > 0.4) continue;  // only collect on real overlap; player walks through freely
      if (player.ammo >= 30) continue;
      player.ammo = Math.min(75, player.ammo + 10);
      pickup.active = false;
    }
  }

  function drawBackground() {
    const skyGrad = ctx.createLinearGradient(0, 0, 0, HALF_H);
    skyGrad.addColorStop(0, "#3c2f24");
    skyGrad.addColorStop(1, "#1a140f");
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, W, HALF_H);

    const floorGrad = ctx.createLinearGradient(0, HALF_H, 0, H);
    floorGrad.addColorStop(0, "#241a13");
    floorGrad.addColorStop(1, "#120d09");
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, HALF_H, W, HALF_H);

    ctx.strokeStyle = "rgba(185,138,95,0.06)";
    for (let y = HALF_H; y < H; y += 12) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
  }

  function shade(rgb, brightness) {
    return `rgb(${(rgb[0] * brightness) | 0}, ${(rgb[1] * brightness) | 0}, ${(rgb[2] * brightness) | 0})`;
  }

  function renderWalls() {
    const img = ctx.createImageData(W, H);
    const pix = img.data;

    for (let x = 0; x < W; x += 1) {
      const camX = (2 * x) / W - 1;
      const rayAngle = player.angle + Math.atan(camX * Math.tan(FOV / 2));
      const ray = castRay(rayAngle);

      const correctedDist = ray.dist * Math.cos(rayAngle - player.angle);
      const lineH = Math.min(H, (H / Math.max(correctedDist, 0.0001)) | 0);
      const start = Math.max(0, ((H - lineH) / 2) | 0);
      const end = Math.min(H - 1, ((H + lineH) / 2) | 0);

      zBuffer[x] = correctedDist;

      const tex = ray.tileType === 2 ? getActiveTexture("door") : getActiveTexture("wall");
      const sideDim = ray.side === 1 ? 0.78 : 1;

      for (let y = start; y <= end; y += 1) {
        const v = (y - start) / Math.max(1, lineH);
        const rgb = sample(tex, ray.texX, v);
        const brightness = clamp((1 - correctedDist / 17) * sideDim, 0.15, 1);

        const i = (y * W + x) * 4;
        pix[i] = (rgb[0] * brightness) | 0;
        pix[i + 1] = (rgb[1] * brightness) | 0;
        pix[i + 2] = (rgb[2] * brightness) | 0;
        pix[i + 3] = 255;
      }
    }

    // Floor pass with perspective-like darkening.
    for (let y = HALF_H; y < H; y += 1) {
      const rowDist = H / Math.max(1, (y - HALF_H));
      const fog = clamp(1 - rowDist / 20, 0.08, 0.6);
      for (let x = 0; x < W; x += 1) {
        const i = (y * W + x) * 4;
        if (pix[i + 3] === 255) continue;
        pix[i] = (42 * fog) | 0;
        pix[i + 1] = (31 * fog) | 0;
        pix[i + 2] = (23 * fog) | 0;
        pix[i + 3] = 255;
      }
    }

    ctx.putImageData(img, 0, 0);
  }

  function renderSprites() {
    const live = enemies.filter((e) => e.alive).map((e) => {
      const dx = e.x - player.x;
      const dy = e.y - player.y;
      return { e, dist: Math.hypot(dx, dy), angle: Math.atan2(dy, dx) };
    });

    live.sort((a, b) => b.dist - a.dist);

    for (const s of live) {
      const rel = normalizeAngle(s.angle - player.angle);
      if (Math.abs(rel) > FOV * 0.65) continue;

      const renderDist = Math.max(1.35, s.dist);
      const size = Math.min(H * 0.58, H / renderDist);
      const screenX = ((rel / (FOV / 2)) * (W / 2) + W / 2) | 0;
      const top = ((H - size) / 2) | 0;
      const left = (screenX - size / 2) | 0;

      for (let sx = 0; sx < size; sx += 1) {
        const x = left + sx;
        if (x < 0 || x >= W) continue;
        if (s.dist >= zBuffer[x]) continue;

        const u = sx / size;
        for (let sy = 0; sy < size; sy += 1) {
          const y = top + sy;
          if (y < 0 || y >= H) continue;
          const v = sy / size;
          const rgb = sample(getActiveTexture("enemy"), u, v);
          if (rgb[0] < 20 && rgb[1] < 60 && rgb[2] < 20) continue;

          const brightness = clamp(1 - s.dist / 16, 0.2, 1);
          ctx.fillStyle = shade(rgb, brightness);
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }

    // Floor-decal rendering: project each pickup onto the actual floor plane.
    // Uses the same perpendicular-distance math as renderWalls so z-buffer
    // comparisons are correct and the item stays anchored to the floor.
    const halfFovTan = Math.tan(FOV / 2);

    for (const pickup of ammoPickups) {
      if (!pickup.active) continue;

      const dx = pickup.x - player.x;
      const dy = pickup.y - player.y;

      // Perpendicular (corrected) distance — same as what zBuffer stores.
      const perpDist = dx * Math.cos(player.angle) + dy * Math.sin(player.angle);
      if (perpDist <= 0.2) continue;  // behind player or overlapping

      // Don't render if a living enemy is standing right on this pickup.
      const nearEnemy = enemies.some((e) => e.alive &&
        Math.hypot(e.x - pickup.x, e.y - pickup.y) < 1.5);
      if (nearEnemy) continue;

      // Lateral offset on the camera plane → screen X (matches renderWalls camX math).
      const lateral = -dx * Math.sin(player.angle) + dy * Math.cos(player.angle);
      const screenX = (W / 2 + (lateral / perpDist) * (W / 2) / halfFovTan) | 0;

      // Floor-plane Y: where this world point lands on the floor on screen.
      const screenY = (HALF_H + HALF_H / perpDist) | 0;
      if (screenY <= HALF_H || screenY >= H - 2) continue;

      // Wide & flat decal — looks like it's lying on the floor tile.
      const decalW = clamp((H * 0.52) / perpDist, 8, H * 0.30) | 0;
      const decalH = Math.max(2, (decalW * 0.30) | 0);

      const left = (screenX - decalW / 2) | 0;
      const top  = (screenY - decalH / 2) | 0;

      // Shadow ellipse on the floor.
      ctx.fillStyle = "rgba(0,0,0,0.45)";
      ctx.beginPath();
      ctx.ellipse(screenX, screenY + decalH * 0.4,
        decalW * 0.38, Math.max(1, decalH * 0.28), 0, 0, Math.PI * 2);
      ctx.fill();

      const brightness = clamp(1 - perpDist / 18, 0.25, 1);
      for (let sx = 0; sx < decalW; sx += 1) {
        const x = left + sx;
        if (x < 0 || x >= W) continue;
        if (perpDist >= zBuffer[x]) continue;   // behind a wall

        const u = sx / decalW;
        for (let sy = 0; sy < decalH; sy += 1) {
          const y = top + sy;
          if (y < 0 || y >= H) continue;
          const v = sy / decalH;
          const rgba = sample(getActiveTexture("ammo"), u, v);
          if (rgba[3] < 16) continue;
          ctx.fillStyle = `rgba(${(rgba[0] * brightness) | 0},${(rgba[1] * brightness) | 0},${(rgba[2] * brightness) | 0},${rgba[3] / 255})`;
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
  }

  function renderWeapon() {
    const swayX = Math.sin(player.bob * 0.5) * 6;
    const swayY = Math.abs(Math.cos(player.bob * 0.5)) * 4;

    const gunW = 220;
    const gunH = 220;
    const gx = (W / 2 - gunW / 2 + swayX) | 0;
    const gy = (H - gunH + 44 + swayY) | 0;

    const playerTex = getActiveTexture("player");
    for (let sx = 0; sx < gunW; sx += 1) {
      const u = sx / Math.max(1, gunW - 1);
      for (let sy = 0; sy < gunH; sy += 1) {
        const v = sy / Math.max(1, gunH - 1);
        const rgba = sample(playerTex, u, v);
        if (rgba[3] < 16) continue;
        const px = gx + sx;
        const py = gy + sy;
        if (px < 0 || px >= W || py < 0 || py >= H) continue;
        ctx.fillStyle = `rgba(${rgba[0]}, ${rgba[1]}, ${rgba[2]}, ${rgba[3] / 255})`;
        ctx.fillRect(px, py, 1, 1);
      }
    }

    if (player.muzzleTimer > 0) {
      ctx.fillStyle = "rgba(255,214,156,0.9)";
      ctx.beginPath();
      ctx.moveTo(gx + gunW * 0.62, gy + gunH * 0.20);
      ctx.lineTo(gx + gunW * 0.54, gy + gunH * 0.06);
      ctx.lineTo(gx + gunW * 0.70, gy + gunH * 0.08);
      ctx.closePath();
      ctx.fill();
    }

    if (player.bulletTimer > 0) {
      const lifetime = 0.12;
      const t = 1 - clamp(player.bulletTimer / lifetime, 0, 1);
      const bulletTex = getActiveTexture("bullet");
      const scale = Math.max(10, (28 - t * 10) | 0);
      const bx = (W / 2 - scale / 2 + Math.sin(player.bob * 0.35) * 2) | 0;
      const by = (gy + 16 - t * 70) | 0;

      for (let sx = 0; sx < scale; sx += 1) {
        const u = sx / Math.max(1, scale - 1);
        for (let sy = 0; sy < scale; sy += 1) {
          const v = sy / Math.max(1, scale - 1);
          const rgba = sample(bulletTex, u, v);
          if (rgba[3] < 16) continue;
          const px = bx + sx;
          const py = by + sy;
          if (px < 0 || px >= W || py < 0 || py >= H) continue;
          ctx.fillStyle = `rgba(${rgba[0]}, ${rgba[1]}, ${rgba[2]}, ${Math.max(0.35, 1 - t * 0.4)})`;
          ctx.fillRect(px, py, 1, 1);
        }
      }
    }

  }

  function renderCrosshair() {
    const cx = W / 2;
    const cy = H / 2;
    ctx.strokeStyle = "#d4b08a";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - 8, cy);
    ctx.lineTo(cx + 8, cy);
    ctx.moveTo(cx, cy - 8);
    ctx.lineTo(cx, cy + 8);
    ctx.stroke();
  }

  function renderVignette() {
    const grd = ctx.createRadialGradient(W / 2, H / 2, 120, W / 2, H / 2, W * 0.7);
    grd.addColorStop(0, "rgba(0,0,0,0)");
    grd.addColorStop(1, "rgba(0,0,0,0.45)");
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, W, H);
  }

  function renderPopupMap() {
    if (!mapVisible) return;

    const padding = 12;
    const panelW = 240;
    const panelH = 296;
    const panelX = W - panelW - padding;
    const panelY = padding;
    const innerPad = 10;
    const mapAreaW = panelW - innerPad * 2;
    const legendH = 74;
    const mapAreaH = panelH - innerPad * 2 - legendH;
    const cell = Math.min(mapAreaW / MAP_W, mapAreaH / MAP_H);
    const mapW = cell * MAP_W;
    const mapH = cell * MAP_H;
    const mapX = panelX + (panelW - mapW) / 2;
    const mapY = panelY + (panelH - mapH) / 2;

    ctx.fillStyle = "rgba(20, 14, 10, 0.88)";
    ctx.fillRect(panelX, panelY, panelW, panelH);
    ctx.strokeStyle = "rgba(195, 156, 116, 0.9)";
    ctx.lineWidth = 1;
    ctx.strokeRect(panelX + 0.5, panelY + 0.5, panelW - 1, panelH - 1);

    for (let y = 0; y < MAP_H; y += 1) {
      for (let x = 0; x < MAP_W; x += 1) {
        const tile = mapData[y][x];
        let fill = "#2a2119";
        if (tile === 1) fill = "#7b6a57";
        if (tile === 2) {
          const openness = doorState[y][x];
          fill = openness > 0.75 ? "#9e8c74" : "#c19667";
        }
        ctx.fillStyle = fill;
        ctx.fillRect(mapX + x * cell, mapY + y * cell, cell - 0.5, cell - 0.5);
      }
    }

    for (const e of enemies) {
      if (!e.alive) continue;
      ctx.fillStyle = "#cd7f62";
      ctx.beginPath();
      ctx.arc(mapX + e.x * cell, mapY + e.y * cell, Math.max(2, cell * 0.25), 0, Math.PI * 2);
      ctx.fill();
    }

    for (const ammo of ammoPickups) {
      if (!ammo.active) continue;
      ctx.fillStyle = "#d8b67b";
      const s = Math.max(2.5, cell * 0.4);
      ctx.fillRect(mapX + ammo.x * cell - s / 2, mapY + ammo.y * cell - s / 2, s, s);
    }

    const px = mapX + player.x * cell;
    const py = mapY + player.y * cell;
    ctx.fillStyle = "#efe0cf";
    ctx.beginPath();
    ctx.arc(px, py, Math.max(2.5, cell * 0.28), 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#efe0cf";
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(
      px + Math.cos(player.angle) * Math.max(8, cell * 1.2),
      py + Math.sin(player.angle) * Math.max(8, cell * 1.2)
    );
    ctx.stroke();

    ctx.fillStyle = "#d9be9f";
    ctx.font = "12px Courier New";
    ctx.fillText("MAP (M)", panelX + 10, panelY + 16);

    const legendX = panelX + 10;
    const legendY = panelY + panelH - legendH + 12;
    const legendLine = 13;

    ctx.fillStyle = "#d9be9f";
    ctx.fillText("LEGEND", legendX, legendY);

    function legendSwatch(y, color, label) {
      ctx.fillStyle = color;
      ctx.fillRect(legendX, y - 8, 10, 10);
      ctx.fillStyle = "#d9be9f";
      ctx.fillText(label, legendX + 16, y);
    }

    legendSwatch(legendY + legendLine, "#7b6a57", "WALL");
    legendSwatch(legendY + legendLine * 2, "#c19667", "DOOR");
    legendSwatch(legendY + legendLine * 3, "#cd7f62", "ENEMY");
    legendSwatch(legendY + legendLine * 4, "#d8b67b", "AMMO");
    legendSwatch(legendY + legendLine * 5, "#efe0cf", "PLAYER");
  }

  function render() {
    drawBackground();
    renderWalls();
    renderSprites();
    renderCrosshair();
    renderWeapon();
    renderPopupMap();
    renderVignette();
  }

  function updateHud() {
    hpEl.textContent = String(player.hp | 0);
    ammoEl.textContent = String(player.ammo | 0);
    enemiesEl.textContent = String(enemies.filter((e) => e.alive).length);
  }

  function gameLoop(ts) {
    const dtRaw = (ts - lastTs) / 1000;
    lastTs = ts;
    // Keep simulation stable while allowing visual timers to track real elapsed time.
    const dtSim = Math.min(dtRaw, 0.033);
    const dtFx = Math.min(dtRaw, 0.12);

    player.muzzleTimer = Math.max(0, player.muzzleTimer - dtFx);
    player.bulletTimer = Math.max(0, player.bulletTimer - dtFx);

    if (gameStarted && player.hp > 0) {
      updatePlayer(dtSim);
      updateDoors(dtSim);
      updateEnemies(dtSim);
      updateAmmoPickups();
    }

    render();
    updateHud();

    if (player.hp <= 0) {
      centerMessage.textContent = "YOU DIED - PRESS R TO RESTART";
      centerMessage.classList.remove("hidden");
    } else if (enemies.every((e) => !e.alive)) {
      centerMessage.textContent = "AREA CLEARED";
      centerMessage.classList.remove("hidden");
    }

    requestAnimationFrame(gameLoop);
  }

  function resetGame() {
    player.x = 1.5;
    player.y = 1.5;
    player.angle = 0;
    player.hp = 100;
    player.ammo = 30;
    player.muzzleTimer = 0;
    player.bulletTimer = 0;

    enemies[0] = { x: 6.5, y: 3.5, alive: true, cooldown: 1.0 };
    enemies[1] = { x: 12.5, y: 3.5, alive: true, cooldown: 2.0 };
    enemies[2] = { x: 11.5, y: 9.5, alive: true, cooldown: 1.5 };
    enemies[3] = { x: 5.5, y: 12.5, alive: true, cooldown: 1.2 };
    enemies[4] = { x: 13.5, y: 13.5, alive: true, cooldown: 2.3 };

    ammoPickups[0].x = 3.5; ammoPickups[0].y = 3.5; ammoPickups[0].active = true;
    ammoPickups[1].x = 11.5; ammoPickups[1].y = 7.5; ammoPickups[1].active = true;
    ammoPickups[2].x = 8.5; ammoPickups[2].y = 13.5; ammoPickups[2].active = true;

    for (let y = 0; y < MAP_H; y += 1) {
      for (let x = 0; x < MAP_W; x += 1) {
        doorState[y][x] = 0;
        doorTarget[y][x] = 0;
        doorHoldTimer[y][x] = 0;
      }
    }

    centerMessage.textContent = "Click to Start";
    centerMessage.classList.remove("hidden");
  }

  function requestGameStart() {
    centerMessage.classList.add("hidden");
    canvas.focus();
    canvas.requestPointerLock();
    gameStarted = true;
  }

  document.addEventListener("keydown", (e) => {
    if (
      e.code === "ArrowUp" ||
      e.code === "ArrowDown" ||
      e.code === "ArrowLeft" ||
      e.code === "ArrowRight" ||
      e.code === "Enter" ||
      e.code === "Space"
    ) {
      e.preventDefault();
    }

    keys[e.code] = true;

    if (!gameStarted && (e.code === "Enter" || e.code === "Space")) {
      requestGameStart();
    }

    if (e.code === "Space") {
      tryUseDoor();
    }
    if (e.code === "Enter") {
      shoot();
    }
    if (e.code === "KeyR" && player.hp <= 0) {
      resetGame();
    }
    if (e.code === "KeyT") {
      if (externalAssetsReady) {
        useExternalAssets = !useExternalAssets;
        setAssetModeLabel();
      } else {
        centerMessage.textContent = "EXTERNAL ASSETS NOT FOUND";
        centerMessage.classList.remove("hidden");
      }
    }
    if (e.code === "KeyM") {
      mapVisible = !mapVisible;
    }
  });

  document.addEventListener("keyup", (e) => {
    if (
      e.code === "ArrowUp" ||
      e.code === "ArrowDown" ||
      e.code === "ArrowLeft" ||
      e.code === "ArrowRight" ||
      e.code === "Enter" ||
      e.code === "Space"
    ) {
      e.preventDefault();
    }

    keys[e.code] = false;
  });

  document.addEventListener("mousemove", (e) => {
    if (document.pointerLockElement !== canvas) return;
    player.angle += e.movementX * 0.002;
  });

  canvas.addEventListener("click", () => {
    requestGameStart();
  });

  centerMessage.addEventListener("click", () => {
    requestGameStart();
  });

  document.addEventListener("pointerlockchange", () => {
    if (document.pointerLockElement === canvas) {
      canvas.focus();
      centerMessage.classList.add("hidden");
    } else if (player.hp > 0 && enemies.some((e) => e.alive)) {
      centerMessage.textContent = "Click to Start";
      centerMessage.classList.remove("hidden");
    }
  });

  document.addEventListener("mousedown", (e) => {
    if (e.button === 0) shoot();
  });

  setAssetModeLabel();
  tryLoadExternalTextures();
  updateHud();
  canvas.focus();
  requestAnimationFrame(gameLoop);
})();
