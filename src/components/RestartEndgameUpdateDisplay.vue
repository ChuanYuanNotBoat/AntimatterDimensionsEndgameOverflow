<script>
export default {
  name: "RestartEndgameUpdateDisplay",
  data() {
    return {
      opacity: 0,
      visible: false,
      currentCompletions: 0,
      performingAction: false
    };
  },
  computed: {
    style() {
      return {
        opacity: this.opacity,
        visibility: this.visible ? "visible" : "hidden",
      };
    }
  },
  methods: {
    update() {
      this.visible = player.endgame.creditsTick > 13005000 && player.endgame.creditsTick < 13017500;
      this.opacity = Math.min((player.endgame.creditsTick - 13005000) / 5000, (13017500 - player.endgame.creditsTick) / 2500);
      this.currentCompletions = player.endgame.fullCompletions + 1;
    },
    restartGame() {
      if (this.performingAction) return;
      this.performingAction = true;
      GameStorage.export();
      NewGame.restartGame();
    },
    keepGoing() {
      if (this.performingAction) return;
      this.performingAction = true;
      GameStorage.export();
      player.endgame.creditsTick = 13015000;
    }
  }
};
</script>

<template>
  <div
    class="c-new-game-container"
    :style="style"
  >
    <h2>
      {{ $t("endgame.restart.congratulations") }}
    </h2>
    <h3>
      {{ $t("endgame.restart.option", { count: currentCompletions, multiplier: formatX(currentCompletions) }) }}
    </h3>
    <div class="c-new-game-button-container">
      <button
        class="c-new-game-button"
        :class="{ 'c-new-game-button--unclickable': performingAction }"
        @click="restartGame"
      >
        {{ $t("endgame.restart.restart") }}
      </button>
    </div>
    <br>
    <h3>
      {{ $t("endgame.restart.continueOption") }}
    </h3>
    <div class="c-new-game-button-container">
      <button
        class="c-new-game-button"
        :class="{ 'c-new-game-button--unclickable': performingAction }"
        @click="keepGoing"
      >
        {{ $t("endgame.restart.continue") }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.c-new-game-container {
  display: flex;
  flex-direction: column;
  position: absolute;
  top: 50%;
  left: 50%;
  z-index: 9;
  justify-content: center;
  align-items: center;
  transform: translate(-50%, -50%);
  pointer-events: auto;
}

.t-s12 .c-new-game-container {
  color: white;
}

.c-new-game-button-container {
  display: flex;
  flex-direction: column;
  align-items: stretch;
}

.c-new-game-button {
  font-family: Typewriter;
  background: grey;
  border: black;
  border-radius: var(--var-border-radius, 0.5rem);
  margin-top: 1rem;
  padding: 1rem;
  cursor: pointer;
}

.c-new-game-button--unclickable {
  cursor: default;
}
</style>
