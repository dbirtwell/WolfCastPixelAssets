(() => {
  "use strict";

  function initStartScreenInput(config) {
    const {
      modal,
      toggleButton,
      closeButton,
      wallPreview,
      wallSpriteName,
      wallFocusStatus,
      wallCurrentSaved,
      wallPrev,
      wallNext,
      weaponSaved,
      enemySaved,
      getSelections,
      setSelection,
      getWallChoices
    } = config;

    if (!modal || !toggleButton || !closeButton || !wallPreview || !wallSpriteName || !wallFocusStatus ||
      !wallCurrentSaved || !wallPrev || !wallNext || !weaponSaved || !enemySaved ||
      !getSelections || !setSelection || !getWallChoices) {
      return;
    }

    const wallChoices = getWallChoices();
    if (!Array.isArray(wallChoices) || wallChoices.length === 0) return;

    let selections = getSelections();
    let wallIndex = Math.max(0, wallChoices.findIndex((c) => c.path === selections.wall));
    if (wallIndex < 0) wallIndex = 0;
    let wallKeyboardActive = false;
    let previewGuard = 0;

    function selectedWallChoice() {
      return wallChoices[wallIndex] ?? wallChoices[0];
    }

    function updateSavedLabels() {
      weaponSaved.textContent = selections.weapon.split("/").pop();
      enemySaved.textContent = selections.enemy.split("/").pop();
      wallCurrentSaved.textContent = selections.wall.split("/").pop();
    }

    function renderWallChoice() {
      const choice = selectedWallChoice();
      previewGuard = 0;
      wallPreview.src = choice.path;
      wallSpriteName.textContent = choice.label;
    }

    function setWallKeyboardActive(next) {
      wallKeyboardActive = next;
      wallPreview.classList.toggle("active", next);
    }

    function moveWall(delta) {
      wallIndex = (wallIndex + delta + wallChoices.length) % wallChoices.length;
      renderWallChoice();
      wallFocusStatus.textContent = "Preview ready. Press Enter to save this wall.";
    }

    function saveWallSelection() {
      const choice = selectedWallChoice();
      setSelection("wall", choice.path);
      selections = getSelections();
      updateSavedLabels();
      wallFocusStatus.textContent = `Saved: ${choice.label}`;
    }

    function openModal() {
      selections = getSelections();
      wallIndex = Math.max(0, wallChoices.findIndex((c) => c.path === selections.wall));
      if (wallIndex < 0) wallIndex = 0;
      setWallKeyboardActive(false);
      modal.classList.remove("hidden");
      modal.setAttribute("aria-hidden", "false");
      toggleButton.setAttribute("aria-expanded", "true");
      renderWallChoice();
      updateSavedLabels();
      wallFocusStatus.textContent = "Click the wall preview, then use left/right and Enter to save.";
    }

    function closeModal() {
      modal.classList.add("hidden");
      modal.setAttribute("aria-hidden", "true");
      toggleButton.setAttribute("aria-expanded", "false");
      setWallKeyboardActive(false);
    }

    toggleButton.addEventListener("click", () => {
      if (modal.classList.contains("hidden")) openModal();
      else closeModal();
    });

    closeButton.addEventListener("click", closeModal);

    modal.addEventListener("click", (event) => {
      if (event.target === modal) closeModal();
    });

    wallPreview.addEventListener("click", () => {
      setWallKeyboardActive(true);
      wallFocusStatus.textContent = "Wall preview focused. Use left/right and press Enter to save.";
    });

    modal.addEventListener("click", (event) => {
      if (event.target !== wallPreview && !wallPreview.contains(event.target)) {
        setWallKeyboardActive(false);
      }
    });

    wallPrev.addEventListener("click", () => moveWall(-1));
    wallNext.addEventListener("click", () => moveWall(1));

    wallPreview.addEventListener("error", () => {
      previewGuard += 1;
      if (previewGuard > wallChoices.length) {
        wallFocusStatus.textContent = "No valid wall preview images were found.";
        return;
      }
      wallIndex = (wallIndex + 1) % wallChoices.length;
      const choice = selectedWallChoice();
      wallPreview.src = choice.path;
      wallSpriteName.textContent = `${choice.label} (auto-skipped missing entries)`;
      wallFocusStatus.textContent = "Some listed wall sprites are missing; moved to next available file.";
    });

    wallPreview.addEventListener("load", () => {
      previewGuard = 0;
    });

    document.addEventListener("keydown", (event) => {
      if (modal.classList.contains("hidden")) return;

      if (event.key === "Escape") {
        closeModal();
        return;
      }

      if (!wallKeyboardActive) return;

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        moveWall(-1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        moveWall(1);
      } else if (event.key === "Enter") {
        event.preventDefault();
        saveWallSelection();
      }
    });

    renderWallChoice();
    updateSavedLabels();
  }

  function bootStartInput() {
    const api = window.SelectExtractedSprites;
    if (!api) return;

    initStartScreenInput({
      modal: document.getElementById("tileSelectorModal"),
      toggleButton: document.getElementById("openTileSelector"),
      closeButton: document.getElementById("closeTileSelector"),
      wallPreview: document.getElementById("wallSpritePreview"),
      wallSpriteName: document.getElementById("wallSpriteName"),
      wallFocusStatus: document.getElementById("wallFocusStatus"),
      wallCurrentSaved: document.getElementById("wallCurrentSaved"),
      wallPrev: document.getElementById("wallSpritePrev"),
      wallNext: document.getElementById("wallSpriteNext"),
      weaponSaved: document.getElementById("weaponCurrentSaved"),
      enemySaved: document.getElementById("enemyCurrentSaved"),
      getSelections: api.getSelectedAssets,
      setSelection: api.setSelectedAsset,
      getWallChoices: api.getWallChoices
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootStartInput);
  } else {
    bootStartInput();
  }
})();
