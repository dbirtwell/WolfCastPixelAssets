(() => {
  "use strict";

  function initGameInput(config) {
    const {
      canvas,
      centerMessage,
      keys,
      isEscPromptOpen,
      isGameplayActive,
      isGameStarted,
      isPlayerDead,
      requestGameStart,
      tryUseDoor,
      shoot,
      resetGame,
      toggleMap,
      openEscPrompt,
      closeEscPrompt,
      setEscSelection,
      confirmEscSelection,
      onMouseLook,
      onPointerLockChange
    } = config;

    const isEscOpen = () => Boolean(isEscPromptOpen?.());

    document.addEventListener("keydown", (e) => {
      if (isEscOpen()) {
        e.preventDefault();
        if (e.code === "ArrowLeft") {
          setEscSelection?.("yes");
        } else if (e.code === "ArrowRight") {
          setEscSelection?.("no");
        } else if (e.code === "Enter") {
          confirmEscSelection?.();
        } else if (e.code === "Escape") {
          closeEscPrompt?.(true);
        }
        return;
      }

      if (e.code === "Escape") {
        e.preventDefault();
        if (isGameplayActive?.()) {
          openEscPrompt?.();
        }
        return;
      }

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

      if (!isGameStarted?.() && (e.code === "Enter" || e.code === "Space")) {
        requestGameStart?.();
      }

      if (e.code === "Space") {
        tryUseDoor?.();
      }
      if (e.code === "Enter") {
        shoot?.();
      }
      if (e.code === "KeyR" && isPlayerDead?.()) {
        resetGame?.();
      }
      if (e.code === "KeyM") {
        toggleMap?.();
      }
    });

    document.addEventListener("keyup", (e) => {
      if (isEscOpen()) {
        keys[e.code] = false;
        return;
      }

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
      onMouseLook?.(e.movementX);
    });

    canvas.addEventListener("click", () => {
      if (isEscOpen()) return;
      requestGameStart?.();
    });

    centerMessage.addEventListener("click", () => {
      if (isEscOpen()) return;
      requestGameStart?.();
    });

    document.addEventListener("pointerlockchange", () => {
      onPointerLockChange?.(document.pointerLockElement === canvas);
    });

    document.addEventListener("mousedown", (e) => {
      if (isEscOpen()) return;
      if (e.button === 0) shoot?.();
    });
  }

  window.GameInput = {
    initGameInput
  };
})();
