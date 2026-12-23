<script>
import { galaxyCountText } from "./galaxy-count";

export default {
  name: "ModernAntimatterGalaxyRow",
  data() {
    return {
      type: GALAXY_TYPE.NORMAL,
      sumText: "",
      requirement: {
        tier: 1,
        amount: 0
      },
      canBeBought: false,
      distantStart: 0,
      remoteStart: 0,
      lockText: null,
      canBulkBuy: false,
      creditsClosed: false,
      scalingText: {
        distant: null,
        remote: null,
      },
      hasTutorial: false,
      isFlipped: false
    };
  },
  computed: {
    isDoomed: () => Pelle.isDoomed,
    dimName() {
      return this.$t("ui.dimensionName", {
        ordinal: this.$t(`terms.dimension.ordinal${this.requirement.tier}`, {}, "ordinal"),
        dimension: this.$t(this.isFlipped ? "terms.matterDimension" : "terms.antimatterDimension", {}, "plural")
      });
    },
    requirementTextDisplay() {
      return this.$t("ui.dimensionRequirement", {
        amount: formatHybridLarge(this.requirement.amount, 3), dimension: this.dimName
      });
    },
    buttonText() {
      if (this.lockText !== null) return this.lockText;
      const resetsDimensions = !Achievement(111).isUnlocked ||
        (player.disablePostReality && !(Alpha.isRunning && Alpha.currentStage >= 12) &&
          !(LHC.voidRunning && NullUpgrade.limerick1.isBought) &&
          !SlabdrillUnlocks.eternityChallengeTen.isUnlocked);
      const resetsDimensionBoosts = !Achievement(143).isUnlocked ||
        (player.disablePostReality && !(Alpha.isRunning && Alpha.currentStage >= 20) &&
          !(LHC.voidRunning && NullUpgrade.limerick2.isBought));
      let reset = "none";
      if (resetsDimensions && resetsDimensionBoosts) reset = "both";
      else if (resetsDimensions) reset = "dimensions";
      else if (resetsDimensionBoosts) reset = "boosts";
      return this.$t("dimensions.galaxy.button", {
        reset,
        dimensions: this.$t(
          this.isFlipped ? "terms.matterDimension" : "terms.antimatterDimension", {}, "plural"
        ),
        boosts: this.$t("terms.dimensionBoost", {}, "plural")
      });
    },
    typeName() {
      const galaxies = this.$t(this.isFlipped ? "terms.matterGalaxy" : "terms.antimatterGalaxy", {}, "plural");
      switch (this.type) {
        case GALAXY_TYPE.NORMAL: return galaxies;
        case GALAXY_TYPE.DISTANT: return this.$t("dimensions.galaxy.distantName", { galaxies });
        case GALAXY_TYPE.REMOTE: return this.$t("dimensions.galaxy.remoteName", { galaxies });
      }
      return galaxies;
    },
    hasIncreasedScaling() {
      return this.type !== GALAXY_TYPE.NORMAL;
    },
    costScalingText() {
      switch (this.type) {
        case GALAXY_TYPE.DISTANT:
          return this.$t("dimensions.galaxy.distantCost", { amount: this.formatGalaxies(this.distantStart) });
        case GALAXY_TYPE.REMOTE: {
          const scalings = [
            { key: "dimensions.galaxy.distantScaling", amount: this.distantStart },
            { key: "dimensions.galaxy.remoteScaling", amount: this.remoteStart }
          ].sort((a, b) => new Decimal(a.amount).cmp(new Decimal(b.amount)))
            .map(scaling => this.$t(scaling.key, { amount: this.formatGalaxies(scaling.amount) })).join(", ");
          return this.$t("dimensions.galaxy.scalingHeader", { scalings });
        }
      }
      return undefined;
    },
    classObject() {
      return {
        "o-primary-btn o-primary-btn--new o-primary-btn--dimension-reset": true,
        "tutorial--glow": this.canBeBought && this.hasTutorial,
        "o-primary-btn--disabled": !this.canBeBought,
        "o-pelle-disabled-pointer": this.creditsClosed
      };
    }
  },
  methods: {
    update() {
      this.type = Galaxy.type;
      this.sumText = galaxyCountText(this.formatGalaxies);
      const requirement = Galaxy.requirement;
      this.requirement.amount = requirement.amount;
      this.requirement.tier = requirement.tier;
      this.canBeBought = requirement.isSatisfied && Galaxy.canBeBought;
      this.distantStart = EternityChallenge(5).isRunning ? 0 : Galaxy.costScalingStart;
      this.remoteStart = Galaxy.remoteStart;
      this.lockText = Galaxy.lockText;
      this.canBulkBuy = EternityMilestone.autobuyMaxGalaxies.isReached;
      this.creditsClosed = GameEnd.creditsEverClosed;
      if (this.isDoomed) {
        this.scalingText = {
          distant: this.formatGalaxies(this.distantStart),
          remote: this.formatGalaxies(Galaxy.remoteStart),
        };
      }
      this.hasTutorial = Tutorial.isActive(TUTORIAL_STATE.GALAXY);
      this.isFlipped = player.universes.current === 2;
    },
    buyGalaxy(bulk) {
      if (!this.canBeBought) return;
      manualRequestGalaxyReset(this.canBulkBuy && bulk);
    },
    formatGalaxies(num) {
      return new Decimal(num).gt(1e8) ? formatPostBreak(num, 2, 0) : formatInt(num);
    },
  }
};
</script>

<template>
  <div class="reset-container galaxy">
    <h4>{{ $legacyText(_s(typeName)) }} ({{ sumText }})</h4>
    <span>{{ requirementTextDisplay }}</span>
    <span v-if="hasIncreasedScaling">{{ $legacyText(_s(costScalingText)) }}</span>
    <button
      :class="classObject"
      @click.exact="buyGalaxy(true)"
      @click.shift.exact="buyGalaxy(false)"
    >
      {{ $legacyText(_s(buttonText)) }}
      <div
        v-if="hasTutorial"
        class="fas fa-circle-exclamation l-notification-icon"
      />
    </button>
  </div>
</template>
