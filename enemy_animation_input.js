(() => {
  "use strict";

  // Update this in one place if extracted sprite files are moved.
  const SPRITE_BASE_DIR = "assets/extracted_asset";

  function fileNameFromPath(path) {
    const parts = String(path || "").split("/");
    return parts[parts.length - 1] || "";
  }

  function sanitizeFileName(inputName) {
    const trimmed = String(inputName || "").trim();
    if (!trimmed) return "";
    const baseName = trimmed.split("/").pop();
    return baseName.endsWith(".png") ? baseName : `${baseName}.png`;
  }

  function pathFromFileName(inputName) {
    const fileName = sanitizeFileName(inputName);
    if (!fileName) return "";
    return `${SPRITE_BASE_DIR}/${fileName}`;
  }

  function initEnemyAnimationInput(config) {
    const {
      getSelections,
      setSelection,
      getChoices,
      startPreview,
      startName,
      startSaved,
      startPrev,
      startNext,
      endPreview,
      endName,
      endSaved,
      endPrev,
      endNext,
      startInput,
      startApply,
      endInput,
      endApply,
      viewportPreview,
      startBtn,
      stopBtn,
      fpsInput,
      fpsValue,
      statusEl
    } = config;

    if (!getSelections || !setSelection || !getChoices || !startPreview || !startName || !startSaved ||
      !startPrev || !startNext || !endPreview || !endName || !endSaved || !endPrev || !endNext ||
      !startInput || !startApply || !endInput || !endApply ||
      !viewportPreview || !startBtn || !stopBtn || !fpsInput || !fpsValue || !statusEl) {
      return;
    }

    const choices = getChoices();
    if (!Array.isArray(choices) || choices.length === 0) return;

    let selections = getSelections();
    let startIndex = Math.max(0, choices.findIndex((c) => c.path === selections.enemyAnimStart));
    let endIndex = Math.max(0, choices.findIndex((c) => c.path === selections.enemyAnimEnd));
    if (startIndex < 0) startIndex = 0;
    if (endIndex < 0) endIndex = Math.max(0, choices.length - 1);

    let focusTarget = "start";
    let startGuard = 0;
    let endGuard = 0;
    let animationTimer = null;
    let animationFrames = [];
    let animationPos = 0;
    let frameIntervalMs = 1000 / Number(fpsInput.value || 8);

    function selectedStartChoice() {
      return choices[startIndex] ?? choices[0];
    }

    function selectedEndChoice() {
      return choices[endIndex] ?? choices[0];
    }

    function setFocus(next) {
      focusTarget = next;
      startPreview.classList.toggle("active", focusTarget === "start");
      endPreview.classList.toggle("active", focusTarget === "end");
      statusEl.textContent = focusTarget === "start"
        ? "Beginning sprite focused. Left/Right to browse, Enter to save."
        : "Ending sprite focused. Left/Right to browse, Enter to save.";
    }

    function updateSavedLabels() {
      const startFile = fileNameFromPath(selections.enemyAnimStart);
      const endFile = fileNameFromPath(selections.enemyAnimEnd);
      startSaved.textContent = startFile;
      endSaved.textContent = endFile;
      startInput.value = startFile;
      endInput.value = endFile;
    }

    function stopAnimation(silent) {
      if (animationTimer) {
        clearInterval(animationTimer);
        animationTimer = null;
      }
      startBtn.disabled = false;
      stopBtn.disabled = true;
      if (!silent) {
        statusEl.textContent = "Animation stopped.";
      }
    }

    function buildAnimationFrames() {
      selections = getSelections();
      const begin = selections.enemyAnimStart;
      const end = selections.enemyAnimEnd;
      let beginIdx = choices.findIndex((c) => c.path === begin);
      let endIdx = choices.findIndex((c) => c.path === end);
      if (beginIdx < 0) beginIdx = startIndex;
      if (endIdx < 0) endIdx = endIndex;

      const frames = [];
      const step = beginIdx <= endIdx ? 1 : -1;
      for (let i = beginIdx; step > 0 ? i <= endIdx : i >= endIdx; i += step) {
        frames.push(choices[i].path);
      }
      return frames;
    }

    function startAnimation() {
      stopAnimation(true);
      animationFrames = buildAnimationFrames();
      if (animationFrames.length === 0) {
        statusEl.textContent = "Could not build animation frame range.";
        return;
      }

      animationPos = 0;
      viewportPreview.src = animationFrames[animationPos];
      animationTimer = setInterval(() => {
        animationPos = (animationPos + 1) % animationFrames.length;
        viewportPreview.src = animationFrames[animationPos];
      }, frameIntervalMs);
      startBtn.disabled = true;
      stopBtn.disabled = false;
      statusEl.textContent = `Animation running (${animationFrames.length} frame${animationFrames.length === 1 ? "" : "s"}).`;
    }

    function setStartByFileName(rawName) {
      const path = pathFromFileName(rawName);
      if (!path) {
        statusEl.textContent = "Beginning filename is empty.";
        return;
      }
      const idx = choices.findIndex((c) => c.path === path);
      if (idx < 0) {
        statusEl.textContent = "Beginning sprite is outside the allowed range (sprite_r09_c12.png to sprite_r42_c02.png).";
        return;
      }
      setSelection("enemyAnimStart", path);
      selections = getSelections();
      startIndex = idx;
      renderStart();
      updateSavedLabels();
      viewportPreview.src = selections.enemyAnimStart;
      statusEl.textContent = `Saved beginning sprite: ${fileNameFromPath(path)}`;
    }

    function setEndByFileName(rawName) {
      const path = pathFromFileName(rawName);
      if (!path) {
        statusEl.textContent = "Ending filename is empty.";
        return;
      }
      const idx = choices.findIndex((c) => c.path === path);
      if (idx < 0) {
        statusEl.textContent = "Ending sprite is outside the allowed range (sprite_r09_c12.png to sprite_r42_c02.png).";
        return;
      }
      setSelection("enemyAnimEnd", path);
      selections = getSelections();
      endIndex = idx;
      renderEnd();
      updateSavedLabels();
      statusEl.textContent = `Saved ending sprite: ${fileNameFromPath(path)}`;
    }

    function renderStart() {
      const choice = selectedStartChoice();
      startGuard = 0;
      startPreview.src = choice.path;
      startName.textContent = choice.label;
    }

    function renderEnd() {
      const choice = selectedEndChoice();
      endGuard = 0;
      endPreview.src = choice.path;
      endName.textContent = choice.label;
    }

    function moveStart(delta) {
      startIndex = (startIndex + delta + choices.length) % choices.length;
      renderStart();
      statusEl.textContent = "Beginning preview updated. Press Enter to save.";
    }

    function moveEnd(delta) {
      endIndex = (endIndex + delta + choices.length) % choices.length;
      renderEnd();
      statusEl.textContent = "Ending preview updated. Press Enter to save.";
    }

    function saveFocusedSelection() {
      if (focusTarget === "start") {
        const choice = selectedStartChoice();
        setSelection("enemyAnimStart", choice.path);
        statusEl.textContent = `Saved beginning sprite: ${choice.label}`;
      } else {
        const choice = selectedEndChoice();
        setSelection("enemyAnimEnd", choice.path);
        statusEl.textContent = `Saved ending sprite: ${choice.label}`;
      }
      selections = getSelections();
      updateSavedLabels();
      viewportPreview.src = selections.enemyAnimStart;
    }

    startPreview.addEventListener("click", () => setFocus("start"));
    endPreview.addEventListener("click", () => setFocus("end"));

    startPrev.addEventListener("click", () => moveStart(-1));
    startNext.addEventListener("click", () => moveStart(1));
    endPrev.addEventListener("click", () => moveEnd(-1));
    endNext.addEventListener("click", () => moveEnd(1));

    startApply.addEventListener("click", () => {
      setStartByFileName(startInput.value);
    });

    endApply.addEventListener("click", () => {
      setEndByFileName(endInput.value);
    });

    startInput.addEventListener("keydown", (event) => {
      if (event.key !== "Enter") return;
      event.preventDefault();
      setStartByFileName(startInput.value);
    });

    endInput.addEventListener("keydown", (event) => {
      if (event.key !== "Enter") return;
      event.preventDefault();
      setEndByFileName(endInput.value);
    });

    fpsInput.addEventListener("input", () => {
      const nextFps = Math.max(1, Number(fpsInput.value || 1));
      fpsValue.textContent = String(nextFps);
      frameIntervalMs = 1000 / nextFps;
      if (animationTimer) startAnimation();
    });

    startPreview.addEventListener("error", () => {
      startGuard += 1;
      if (startGuard > choices.length) {
        statusEl.textContent = "Beginning sprite list contains no loadable files.";
        return;
      }
      startIndex = (startIndex + 1) % choices.length;
      renderStart();
      statusEl.textContent = "Skipped missing beginning sprite entry.";
    });

    endPreview.addEventListener("error", () => {
      endGuard += 1;
      if (endGuard > choices.length) {
        statusEl.textContent = "Ending sprite list contains no loadable files.";
        return;
      }
      endIndex = (endIndex + 1) % choices.length;
      renderEnd();
      statusEl.textContent = "Skipped missing ending sprite entry.";
    });

    startPreview.addEventListener("load", () => {
      startGuard = 0;
    });

    endPreview.addEventListener("load", () => {
      endGuard = 0;
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        if (focusTarget === "start") moveStart(-1);
        else moveEnd(-1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        if (focusTarget === "start") moveStart(1);
        else moveEnd(1);
      } else if (event.key === "Enter") {
        event.preventDefault();
        saveFocusedSelection();
      }
    });

    startBtn.addEventListener("click", () => {
      startAnimation();
    });

    stopBtn.addEventListener("click", () => {
      stopAnimation(false);
    });

    window.addEventListener("beforeunload", () => {
      stopAnimation(true);
    });

    renderStart();
    renderEnd();
    updateSavedLabels();
    setFocus("start");
    viewportPreview.src = selections.enemyAnimStart;
    stopBtn.disabled = true;
    fpsValue.textContent = String(Math.max(1, Number(fpsInput.value || 1)));
  }

  function bootEnemyAnimationInput() {
    const api = window.SelectExtractedSprites;
    if (!api) return;

    initEnemyAnimationInput({
      getSelections: api.getSelectedAssets,
      setSelection: api.setSelectedAsset,
      getChoices: api.getExtractedSpriteChoices,
      startPreview: document.getElementById("enemyAnimStartPreview"),
      startName: document.getElementById("enemyAnimStartName"),
      startSaved: document.getElementById("enemyAnimStartSaved"),
      startPrev: document.getElementById("enemyAnimStartPrev"),
      startNext: document.getElementById("enemyAnimStartNext"),
      endPreview: document.getElementById("enemyAnimEndPreview"),
      endName: document.getElementById("enemyAnimEndName"),
      endSaved: document.getElementById("enemyAnimEndSaved"),
      endPrev: document.getElementById("enemyAnimEndPrev"),
      endNext: document.getElementById("enemyAnimEndNext"),
      startInput: document.getElementById("enemyAnimStartInput"),
      startApply: document.getElementById("enemyAnimStartApply"),
      endInput: document.getElementById("enemyAnimEndInput"),
      endApply: document.getElementById("enemyAnimEndApply"),
      viewportPreview: document.getElementById("enemyAnimViewport"),
      startBtn: document.getElementById("enemyAnimStartBtn"),
      stopBtn: document.getElementById("enemyAnimStopBtn"),
      fpsInput: document.getElementById("enemyAnimFps"),
      fpsValue: document.getElementById("enemyAnimFpsValue"),
      statusEl: document.getElementById("enemyAnimStatus")
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootEnemyAnimationInput);
  } else {
    bootEnemyAnimationInput();
  }
})();
