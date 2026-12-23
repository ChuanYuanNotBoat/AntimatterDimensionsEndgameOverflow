<script>
import { createEntryInfo } from "./breakdown-entry-info";
import {
  availableMultiplierTabGroups,
  resolveMultiplierTab,
} from "./multiplier-tab-navigation";
import MultiplierBreakdownEntry from "./MultiplierBreakdownEntry";
import AntimatterProductionBreakdown from "./AntimatterProductionBreakdown";
import MultiplierStateSummary from "./MultiplierStateSummary";
import { antimatterProductionSnapshot } from "@/core/secret-formula/multiplier-tab/antimatter-production-audit";
import { MultiplierTabIcons } from "@/core/secret-formula/multiplier-tab/icons";
import { machineAnalysisUnlocked } from "@/core/secret-formula/multiplier-tab/expansion-rewards";
import ExpansionAnalysisSummary from "./ExpansionAnalysisSummary";
import SlabdrillHuntFactors from "./SlabdrillHuntFactors";

export default {
  name: "MultiplierBreakdownTab",
  components: {
    MultiplierBreakdownEntry,
    AntimatterProductionBreakdown,
    MultiplierStateSummary,
    ExpansionAnalysisSummary,
    SlabdrillHuntFactors
  },
  data() {
    return {
      availableGroups: [],
      availableGroupsSignature: "",
      currentID: player.options.multiplierTab.currTab,
      amSnapshot: null,
      // Inline Overall/tier analysis view for dimension resources; UI state only and never a
      // new saved tab ID (player.options.multiplierTab.currTab keeps the dimension's own ID).
      dimensionTier: 0,
      dimensionPresentation: "classic",
      valueMode: "all",
      // Navigation memory is local UI state, not a new save field. Existing numeric IDs are preserved.
      lastSelectedTabs: {},
      inCursedCore: false,
      machineType: "RM",
      rmCapacityMode: false,
      unlockedMachineTypes: ["RM"],
    };
  },
  computed: {
    currentGroup() {
      return this.availableGroups.find(group => group.options.some(option => option.id === this.currentID)) ?? null;
    },
    currentGroupKey() {
      return this.currentGroup?.key ?? null;
    },
    currentOption() {
      return this.currentGroup?.options.find(option => option.id === this.currentID) ?? null;
    },
    availableOptions() {
      return this.currentGroup?.options ?? [];
    },
    currentKey() {
      return this.isMachineAnalysis ? this.machineType : this.currentOption?.key ?? null;
    },
    isMachineAnalysis() {
      return this.currentOption?.key === "machines";
    },
    machineOptions() {
      return this.unlockedMachineTypes.map(key => ({ key,
        name: this.$t({ RM: "terms.realityMachine", IM: "terms.imaginaryMachine", DM: "terms.dualMachine" }[key]) }));
    },
    isExpansionAnalysis() {
      return ["CD", "DD", "RM", "IM", "DM", "realities", "endgames", "TR", "HR"].includes(this.currentKey);
    },
    resource() {
      if (!this.currentKey) return null;
      if (this.currentKey === "RM" && this.rmCapacityMode) return createEntryInfo("RMCap_total");
      if (["IM", "DM"].includes(this.currentKey)) return createEntryInfo(`${this.currentKey}_projectedTotal`);
      const tierSuffix = this.isDimensionBreakdown && this.dimensionTier > 0 ? `_${this.dimensionTier}` : "";
      return createEntryInfo(`${this.currentKey}_total${tierSuffix}`);
    },
    isDimensionBreakdown() {
      return (this.currentOption?.dimensionTiers ?? 0) > 0;
    },
    // Inline analysis-header switch: Overall plus every currently unlocked tier, in order.
    // Locked tiers are excluded; an out-of-range tier falls back to Overall in update().
    dimensionOptions() {
      if (!this.isDimensionBreakdown) return [];
      const options = [{ tier: 0, text: "Overall" }];
      const maxTier = this.currentOption.dimensionTiers;
      for (let tier = 1; tier <= maxTier; tier++) {
        if (this.checkActiveKey(this.currentKey, tier)) {
          options.push({ tier, text: `${this.currentKey} ${tier}` });
        }
      }
      return options;
    },
    presentation() {
      if (!["AD", "ID", "TD"].includes(this.currentKey)) return "classic";
      return this.dimensionTier && this.dimensionPresentation === "tiers" ? "classic" : this.dimensionPresentation;
    },
    dimensionPrevDisabled() {
      return !this.isDimensionBreakdown ||
        !this.dimensionOptions.some(option => option.tier > 0 && option.tier < this.dimensionTier);
    },
    dimensionNextDisabled() {
      return !this.isDimensionBreakdown ||
        !this.dimensionOptions.some(option => option.tier > this.dimensionTier);
    },
    resourceSymbols() {
      if (this.inCursedCore) return [MultiplierTabIcons.SLABDRILL.symbol];
      return GameDatabase.multiplierTabValues[this.currentKey]?.total?.overlay ?? [];
    },
    analysisModeLabel() {
      if (this.presentation === "stages" || this.presentation === "tiers") return this.$t(`analysis.view.${this.presentation}`);
      if (this.currentKey === "AM") return "Production sources and gameplay limits";
      if (this.isDimensionBreakdown && this.dimensionPresentation === "classic") return "Classic source breakdown";
      if (!this.resource?.isOrdered) return "Multiplier breakdown";
      if (this.isDimensionBreakdown && this.dimensionTier === 0) return "Combined source impacts";
      return "Ordered formula";
    }
  },
  created() {
    // Resolve invalid or newly locked save selections before the first render.
    this.update();
  },
  methods: {
    update() {
      this.inCursedCore = Slabdrill.coreActive;
      // Use the source formula's own unlock predicate rather than hardcoding progression milestones.
      const groups = availableMultiplierTabGroups(key => this.checkActiveKey(key));
      const signature = groups.map(group => `${group.key}:${group.options.map(option => option.id).join(",")}`).join("|");
      if (signature !== this.availableGroupsSignature) {
        this.availableGroups = groups;
        this.availableGroupsSignature = signature;
      }

      const selected = this.inCursedCore
        ? this.availableGroups.flatMap(group => group.options).find(option => option.key === "AD")
        : resolveMultiplierTab(this.availableGroups, this.currentID);
      if (selected && selected.id !== this.currentID) {
        this.selectTab(selected);
      } else if (selected) {
        if (player.options.multiplierTab.currTab !== selected.id) {
          player.options.multiplierTab.currTab = selected.id;
        }
        if (this.lastSelectedTabs[this.currentGroupKey] !== selected.id) {
          this.$set(this.lastSelectedTabs, this.currentGroupKey, selected.id);
        }
      }
      // A tier that became locked (or a resource that lost its tiers) falls back to Overall.
      if (!this.isDimensionBreakdown ||
        (this.dimensionTier !== 0 &&
          !this.dimensionOptions.some(option => option.tier === this.dimensionTier))) {
        this.dimensionTier = 0;
      }
      if (this.currentKey === "AM") this.updateAntimatterSnapshot();
      if (this.isMachineAnalysis) {
        this.unlockedMachineTypes = ["RM", "IM", "DM"].filter(machineAnalysisUnlocked);
        if (!this.unlockedMachineTypes.includes(this.machineType)) this.machineType = this.unlockedMachineTypes[0];
      }
    },
    checkActiveKey(key, tier) {
      const total = GameDatabase.multiplierTabValues[key]?.total;
      if (!total) return false;
      const active = total.isActive;
      return Boolean(typeof active === "function" ? active(tier) : active);
    },
    selectTab(option) {
      if (!option) return;
      if (this.inCursedCore && option.key !== "AD") return;
      this.currentID = option.id;
      player.options.multiplierTab.currTab = option.id;
      this.dimensionTier = 0;
      const group = this.availableGroups.find(g => g.options.some(o => o.id === option.id));
      if (group && this.lastSelectedTabs[group.key] !== option.id) {
        this.$set(this.lastSelectedTabs, group.key, option.id);
      }
      if (option.key === "AM") this.updateAntimatterSnapshot(true);
    },
    selectPresentation(view) {
      this.dimensionPresentation = view;
      if (view === "tiers") this.selectDimension(0);
    },
    selectDimension(tier) {
      if (!this.isDimensionBreakdown) return;
      if (tier !== 0 && !this.dimensionOptions.some(option => option.tier === tier)) return;
      if (tier && this.dimensionPresentation === "tiers") this.dimensionPresentation = "classic";
      this.dimensionTier = tier;
    },
    selectMachine(type) {
      if (this.unlockedMachineTypes.includes(type)) this.machineType = type;
    },
    toggleRMView() { this.rmCapacityMode = !this.rmCapacityMode; },
    selectValueMode(mode) {
      if (!["all", "multiplier", "exponent"].includes(mode)) return;
      this.valueMode = mode;
    },
    stepDimension(delta) {
      if (!this.isDimensionBreakdown) return;
      const tiers = this.dimensionOptions.map(option => option.tier).filter(tier => tier > 0);
      const target = delta < 0
        ? tiers.filter(tier => tier < this.dimensionTier).pop()
        : tiers.find(tier => tier > this.dimensionTier);
      if (target === undefined) return;
      this.selectDimension(target);
    },
    clickCategory(group) {
      const remembered = this.lastSelectedTabs[group.key];
      this.selectTab(group.options.find(option => option.id === remembered) ?? group.options[0]);
    },
    categoryClassObject(group) {
      return {
        "c-multiplier-nav-btn": true,
        "c-multiplier-nav-btn--active": group.key === this.currentGroupKey,
      };
    },
    subtabClassObject(option) {
      return {
        "c-multiplier-nav-btn": true,
        "c-multiplier-nav-btn--active": option.key === this.currentOption?.key,
      };
    },
    updateAntimatterSnapshot(force = false) {
      const now = Date.now();
      if (!force && this.amSnapshot && now - this.amSnapshot.at < 150) return;
      this.amSnapshot = { ...antimatterProductionSnapshot(), at: Date.now() };
    },
  }
};
</script>

<template>
  <div class="c-stats-tab">
    <div
      v-if="!inCursedCore && availableGroups.length"
      class="l-multiplier-category-btn-container"
      role="group"
      :aria-label="$t('analysis.nav.categories')"
    >
      <button
        v-for="group in availableGroups"
        :key="group.key"
        type="button"
        :class="categoryClassObject(group)"
        :aria-pressed="group.key === currentGroupKey"
        @click="clickCategory(group)"
      >
        {{ $t('analysis.group.' + group.key) }}
      </button>
    </div>
    <div
      v-if="!inCursedCore && availableOptions.length > 1"
      class="l-multiplier-subtab-btn-container"
      role="group"
      :aria-label="$t('analysis.nav.resources')"
    >
      <button
        v-for="option in availableOptions"
        :key="option.key"
        type="button"
        :class="subtabClassObject(option)"
        :aria-pressed="option.key === currentOption.key"
        @click="selectTab(option)"
      >
        {{ option.nameKey ? $t(option.nameKey) : $legacyText(_s(option.text)) }}
      </button>
    </div>
    <div
      v-if="resource"
      class="c-list-container"
    >
      <MultiplierStateSummary :key="currentKey" :resource-key="currentKey" />
      <div class="c-multiplier-context">
        <h3 class="c-multiplier-resource-title">
          {{ currentOption.nameKey ? $t(currentOption.nameKey) : $legacyText(_s(currentOption.text)) }}
        </h3>
        <span class="c-multiplier-analysis-kind">{{ $legacyText(_s(analysisModeLabel)) }}</span>
        <div
          v-if="isDimensionBreakdown"
          class="l-dimension-inline-switch"
        >
          <button
            type="button"
            class="c-dimension-step-btn"
            :disabled="dimensionPrevDisabled"
            :aria-label="$t('analysis.nav.prev')"
            @click="stepDimension(-1)"
          >
            <i class="fas fa-chevron-left" />
          </button>
          <select
            class="c-dimension-inline-select"
            :aria-label="$t('analysis.nav.tier')"
            :value="dimensionTier"
            @change="selectDimension(Number($event.target.value))"
          >
            <option
              v-for="opt in dimensionOptions"
              :key="opt.tier"
              :value="opt.tier"
            >
              {{ opt.tier === 0 ? $t('analysis.view.all') : $legacyText(opt.text) }}
            </option>
          </select>
          <button
            type="button"
            class="c-dimension-step-btn"
            :disabled="dimensionNextDisabled"
            :aria-label="$t('analysis.nav.next')"
            @click="stepDimension(1)"
          >
            <i class="fas fa-chevron-right" />
          </button>
        </div>
      </div>
      <div v-if="isMachineAnalysis" class="l-breakdown-view-controls">
        <div class="l-breakdown-view-group" role="group" :aria-label="$t('analysis.expansion.machineSelector')">
          <button v-for="machine in machineOptions" :key="machine.key" type="button"
            class="c-multiplier-nav-btn" :class="{ 'c-multiplier-nav-btn--active': machine.key === machineType }"
            :aria-pressed="machine.key === machineType" @click="selectMachine(machine.key)">
            {{ machine.name }}
          </button>
        </div>
        <button v-if="machineType === 'RM'" type="button" class="c-multiplier-nav-btn c-rm-view-toggle"
          @click="toggleRMView">{{ $t(rmCapacityMode ? 'analysis.expansion.rmShowGain' : 'analysis.expansion.rmShowCap') }}</button>
      </div>
      <ExpansionAnalysisSummary v-if="isExpansionAnalysis" :key="currentKey"
        :resource-key="currentKey" :dimension-tier="dimensionTier" :capacity-mode="rmCapacityMode" />
      <p
        v-if="currentKey === 'AD'"
        class="c-multiplier-coverage-warning"
      >{{ $t('analysis.ad.coverage') }}</p>
      <p v-if="['ID', 'TD'].includes(currentKey) && !dimensionTier" class="c-multiplier-coverage-warning">
        {{ $t('analysis.dimension.scope') }}
      </p>
      <div v-if="currentKey !== 'AM'" class="l-breakdown-view-controls">
        <div
          v-if="['AD', 'ID', 'TD'].includes(currentKey)"
          class="l-breakdown-view-group"
          role="group"
          :aria-label="$t('analysis.nav.grouping')"
        >
          <button
            v-for="view in ['classic', 'stages', 'tiers']"
            :key="view"
            type="button"
            class="c-multiplier-nav-btn"
            :class="{ 'c-multiplier-nav-btn--active': presentation === view }"
            :aria-pressed="presentation === view"
            @click="selectPresentation(view)"
          >
            {{ $t('analysis.view.' + view) }}
          </button>
        </div>
        <div class="l-breakdown-view-group" role="group" :aria-label="$t('analysis.nav.effects')">
          <button
            v-for="mode in [
              { key: 'all', text: 'Overall' },
              { key: 'multiplier', text: 'Multipliers' },
              { key: 'exponent', text: 'Exponents' }
            ]"
            :key="mode.key"
            type="button"
            class="c-multiplier-nav-btn"
            :class="{ 'c-multiplier-nav-btn--active': valueMode === mode.key }"
            :aria-pressed="valueMode === mode.key"
            @click="selectValueMode(mode.key)"
          >
            {{ $t('analysis.view.' + mode.key) }}
          </button>
        </div>
      </div>
      <p v-if="isDimensionBreakdown && presentation === 'classic'" class="c-multiplier-tab-text-line">{{ $t('analysis.sources.explanation') }}</p>
      <p v-if="presentation === 'stages'" class="c-multiplier-tab-text-line">{{ $t('analysis.note.stages') }}</p>
      <p v-if="currentKey === 'AM'" class="c-multiplier-coverage-warning">{{ $t('analysis.am.coverage') }}</p>
      <span
        v-for="symbol in resourceSymbols"
        :key="symbol"
      >
        <span
          class="c-symbol-overlay"
          :style="inCursedCore ? { color: 'var(--color-slabdrill--base)' } : {}"
          v-html="symbol"
        />
      </span>
      <AntimatterProductionBreakdown
        v-if="currentKey === 'AM' && amSnapshot"
        :snapshot="amSnapshot"
      />
      <MultiplierBreakdownEntry
        v-else-if="currentKey !== 'AM'"
        :key="`${resource.key}-${presentation}-${valueMode}`"
        :resource="resource"
        :is-root="true"
        :presentation="presentation"
        :value-mode="valueMode"
      />
      <div class="c-multiplier-tab-text-line">{{ $t('analysis.expansion.note') }}<br>
        <b>{{ $t('analysis.expansion.performance') }}</b>
      </div>
      <SlabdrillHuntFactors v-if="inCursedCore" />
    </div>
  </div>
</template>

<style scoped>
.l-breakdown-view-controls,
.l-breakdown-view-group {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  margin: 0.5rem 0;
}

.l-breakdown-view-controls {
  justify-content: space-between;
}

.c-multiplier-coverage-warning {
  margin: 0.7rem 0;
  padding: 0.2rem;
  line-height: 1.4;
  font-size: 1.05rem;
  text-align: left;
}

.c-list-container {
  position: relative;
  width: 100%;
  max-width: 100rem;
  min-width: 0;
}

.l-multiplier-category-btn-container,
.l-multiplier-subtab-btn-container {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(12rem, 100%), 1fr));
  gap: 0.5rem;
  width: 100%;
  max-width: 100rem;
  margin-bottom: 0.7rem;
}

.l-multiplier-subtab-btn-container {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-bottom: 0;
}

.l-multiplier-subtab-btn-container .c-multiplier-nav-btn {
  flex: 1;
  border-radius: var(--var-border-radius, 0.5rem) var(--var-border-radius, 0.5rem) 0 0;
}

.l-dimension-inline-switch {
  display: flex;
  align-items: center;
  gap: 0.4rem;
}

.c-dimension-step-btn {
  width: 2.8rem;
  min-height: 2.8rem;
  padding: 0.2rem;
  font-family: Typewriter;
  font-size: 1.1rem;
  font-weight: bold;
  color: var(--color-text);
  background-color: var(--color-base);
  border: var(--var-border-width, 0.2rem) solid var(--color-text);
  border-radius: var(--var-border-radius, 0.4rem);
  cursor: pointer;
}

.c-dimension-step-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.c-dimension-inline-select {
  min-height: 2.8rem;
  padding: 0.2rem 0.5rem;
  font-family: Typewriter;
  font-size: 1.1rem;
  color: var(--color-text);
  background-color: var(--color-base);
  border: var(--var-border-width, 0.2rem) solid var(--color-text);
  border-radius: var(--var-border-radius, 0.4rem);
}

.c-multiplier-nav-btn {
  box-sizing: border-box;
  min-width: 0;
  min-height: 3.4rem;
  padding: 0.4rem 0.8rem;
  font-family: Typewriter;
  font-size: 1.1rem;
  font-weight: bold;
  color: var(--color-text);
  background-color: var(--color-base);
  border: var(--var-border-width, 0.2rem) solid var(--color-text);
  border-radius: var(--var-border-radius, 0.4rem);
}

.c-multiplier-nav-btn {
  cursor: pointer;
}

.c-multiplier-nav-btn--active {
  color: var(--color-base);
  background-color: var(--color-text);
  cursor: default;
}

.c-multiplier-nav-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.c-multiplier-nav-btn:focus-visible {
  outline: 0.2rem solid var(--color-accent);
  outline-offset: 0.2rem;
}

.c-multiplier-context {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem 1rem;
  padding: 0.3rem 0.2rem 0.7rem;
  color: var(--color-text);
}

.c-multiplier-resource-title {
  margin: 0;
  font-size: 1.4rem;
  font-weight: bold;
}

.c-multiplier-analysis-kind {
  font-size: 1.05rem;
  opacity: 0.75;
}

.c-multiplier-tab-text-line {
  padding: 0.8rem 0.2rem;
  color: var(--color-text);
  font-size: 1.15rem;
  line-height: 1.5;
  text-align: left;
}

.c-symbol-overlay {
  display: flex;
  width: 100%;
  height: 100%;
  top: -5%;
  position: absolute;
  justify-content: center;
  align-items: center;
  font-size: clamp(12rem, 35vw, 40rem);
  color: var(--color-text);
  text-shadow: 0 0 3rem;
  pointer-events: none;
  user-select: none;
  opacity: 0.2;
  z-index: 1;
}
</style>
