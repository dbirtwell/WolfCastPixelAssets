(() => {
  "use strict";

  const STORAGE_KEY = "wolfCaster.selectedSprites.session.v1";
  const DEFAULT_SELECTIONS = {
    weapon: "assets/player_pistol.png",
    enemy: "assets/enemy.png",
    wall: "assets/wall.png",
    enemyAnimStart: "assets/extracted_asset/sprite_r09_c12.png",
    enemyAnimEnd: "assets/extracted_asset/sprite_r42_c02.png"
  };

  const ANIM_RANGE_START = { row: 9, col: 12 };
  const ANIM_RANGE_END = { row: 42, col: 2 };
  const ANIM_RANGE_MAX_COL = 12;

  function buildWallChoices() {
    const choices = [{
      id: "default",
      label: "Default Wall",
      path: "assets/wall.png"
    }];

    for (let row = 0; row <= 1; row += 1) {
      for (let col = 0; col <= 6; col += 1) {
        const rowStr = String(row).padStart(2, "0");
        const colStr = String(col).padStart(2, "0");
        const file = `sprite_r${rowStr}_c${colStr}.png`;
        choices.push({
          id: file,
          label: file,
          path: `assets/extracted_asset/${file}`
        });
      }
    }

    return choices;
  }

  const WALL_CHOICES = buildWallChoices();

  function buildExtractedSpriteChoices() {
    const choices = [];
    for (let row = ANIM_RANGE_START.row; row <= ANIM_RANGE_END.row; row += 1) {
      const minCol = row === ANIM_RANGE_START.row ? ANIM_RANGE_START.col : 0;
      const maxCol = row === ANIM_RANGE_END.row ? ANIM_RANGE_END.col : ANIM_RANGE_MAX_COL;
      for (let col = minCol; col <= maxCol; col += 1) {
        const rowStr = String(row).padStart(2, "0");
        const colStr = String(col).padStart(2, "0");
        const file = `sprite_r${rowStr}_c${colStr}.png`;
        choices.push({
          id: file,
          label: file,
          path: `assets/extracted_asset/${file}`
        });
      }
    }
    return choices;
  }

  const EXTRACTED_CHOICES = buildExtractedSpriteChoices();
  const VALID_EXTRACTED_PATHS = new Set(EXTRACTED_CHOICES.map((c) => c.path));

  function normalizeAnimSelection(path, fallback) {
    return VALID_EXTRACTED_PATHS.has(path) ? path : fallback;
  }

  function readSelections() {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...DEFAULT_SELECTIONS };
      const parsed = JSON.parse(raw);
      return {
        weapon: typeof parsed.weapon === "string" ? parsed.weapon : DEFAULT_SELECTIONS.weapon,
        enemy: typeof parsed.enemy === "string" ? parsed.enemy : DEFAULT_SELECTIONS.enemy,
        wall: typeof parsed.wall === "string" ? parsed.wall : DEFAULT_SELECTIONS.wall,
        enemyAnimStart: normalizeAnimSelection(
          typeof parsed.enemyAnimStart === "string" ? parsed.enemyAnimStart : DEFAULT_SELECTIONS.enemyAnimStart,
          DEFAULT_SELECTIONS.enemyAnimStart
        ),
        enemyAnimEnd: normalizeAnimSelection(
          typeof parsed.enemyAnimEnd === "string" ? parsed.enemyAnimEnd : DEFAULT_SELECTIONS.enemyAnimEnd,
          DEFAULT_SELECTIONS.enemyAnimEnd
        )
      };
    } catch (err) {
      return { ...DEFAULT_SELECTIONS };
    }
  }

  function saveSelections(next) {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }

  function getSelectedAssets() {
    return readSelections();
  }

  function setSelectedAsset(kind, path) {
    if (!["weapon", "enemy", "wall", "enemyAnimStart", "enemyAnimEnd"].includes(kind)) return;
    const current = readSelections();
    current[kind] = path;
    saveSelections(current);
  }

  function getWallChoices() {
    return WALL_CHOICES.slice();
  }

  function getExtractedSpriteChoices() {
    return EXTRACTED_CHOICES.slice();
  }

  window.SelectExtractedSprites = {
    STORAGE_KEY,
    DEFAULT_SELECTIONS,
    getSelectedAssets,
    setSelectedAsset,
    getWallChoices,
    getExtractedSpriteChoices
  };
})();
