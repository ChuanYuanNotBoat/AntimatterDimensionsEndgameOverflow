<script>
import { gameplayLimitSnapshot } from "@/core/secret-formula/multiplier-tab/gameplay-limit-audit";

export default {
  name: "GameplayLimitSummary",
  props: { resourceKey: { type: String, required: true } },
  data() {
    return { expanded: true, details: {}, snapshot: { groups: [], endpoint: "" } };
  },
  beforeCreate() {
    this._lastLimitScan = -Infinity;
  },
  methods: {
    update(force = false) {
      const now = Date.now();
      // Eight real production/multiplier getters can be costly in ADE.
      // Recalculate collapsed summaries more slowly than an open inspector.
      const interval = this.expanded ? 750 : 2000;
      if (!force && now - this._lastLimitScan < interval) return;
      this.snapshot = gameplayLimitSnapshot(this.resourceKey);
      this._lastLimitScan = Date.now();
    },
    toggle() {
      this.expanded = !this.expanded;
      if (this.expanded) this.update(true);
    },
    toggleDetail(key) {
      this.$set(this.details, key, !this.details[key]);
    },
    limitLabel(group) {
      if (group.key === "overflow1") return this.$t("analysis.limits.overflow.first");
      if (group.key === "overflow2") return this.$t("analysis.limits.overflow.second");
      return this.$t(`analysis.limits.${group.key}`);
    },
    lossText(loss) {
      return loss === null ? this.$t("analysis.limits.endpoint.zero") : `−${format(loss, 2, 2)} OoM`;
    },
  }
};
</script>

<template>
  <div class="c-gameplay-limits">
    <div v-if="snapshot.groups.length" class="c-gameplay-limit-bar" :aria-label="$t('analysis.limits.bar')">
      <div v-for="(share, index) in snapshot.shares" :key="index"
        :style="{ height: `${100 * share}%` }" :class="{ 'c-gameplay-limit-loss': index > 0 }"
        :title="index === 0 ? $t('analysis.limits.retained') : limitLabel(snapshot.groups[index - 1])">
        <i :class="index === 0 ? 'fas fa-arrow-up' : 'fas fa-arrow-down'" />
      </div>
    </div>
    <button type="button" class="c-gameplay-limits-title" :aria-expanded="expanded" @click="toggle">
      <i :class="expanded ? 'far fa-minus-square' : 'far fa-plus-square'" />
      {{ $t("analysis.limits.title") }}
      <span v-if="snapshot.groups.length">{{ $t("analysis.limits.active", { count: formatInt(snapshot.groups.length) }) }}</span>
      <span v-else>{{ $t('analysis.limits.none') }}</span>
    </button>
    <div v-if="expanded" class="c-gameplay-limits-body">
      <p>{{ $t("analysis.limits.explanation", { endpoint: $t('analysis.limits.endpoint.' + resourceKey.toLowerCase()) }) }}</p>
      <div v-if="!snapshot.groups.length">{{ $t('analysis.limits.noBinding') }}</div>
      <div v-for="group in snapshot.groups" :key="group.key" class="c-gameplay-limit-row">
        <button type="button" class="c-gameplay-limit-row-title" :aria-expanded="!!details[group.key]"
          @click="toggleDetail(group.key)">
          <i :class="details[group.key] ? 'far fa-minus-square' : 'far fa-plus-square'" />
          <b>{{ limitLabel(group) }}</b>
          <span>{{ $t('analysis.limits.count', {
            count: group.tiers.length,
            loss: group.zero ? $t('analysis.limits.endpoint.includesZero') : lossText(group.combinedOoM)
          }) }}</span>
        </button>
        <div v-if="details[group.key]" class="c-gameplay-limit-tiers">
          <div v-if="group.threshold">{{ $t('analysis.limits.threshold', { value: format(group.threshold, 2, 2) }) }}</div>
          <div v-for="tier in group.tiers" :key="tier.tier" class="c-gameplay-limit-tier">
            <b>{{ $legacyText(_s(resourceKey)) }}{{ $legacyText(_s(tier.tier)) }}: {{ $legacyText(_s(lossText(tier.loss))) }}</b>
            <span>{{ $legacyText(_s(format(tier.before, 2, 2))) }} → {{ $legacyText(_s(format(tier.after, 2, 2))) }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.c-gameplay-limits { box-sizing: border-box; width: 100%; max-width: 100rem; margin-top: 0.6rem;
  padding: 0.4rem; border: 0.2rem solid var(--color-text); color: var(--color-text); background: var(--color-base);
  position: relative; padding-left: 3.5rem; }
.c-gameplay-limit-bar { position: absolute; display: flex; flex-direction: column;
  left: 0.4rem; top: 0.4rem; bottom: 0.4rem; width: 2.5rem; border: 0.1rem solid var(--color-text); }
.c-gameplay-limit-bar > div { display: flex; align-items: center; justify-content: center;
  overflow: hidden; background: var(--color-accent); color: var(--color-text); }
.c-gameplay-limit-bar > .c-gameplay-limit-loss {
  background: repeating-linear-gradient(-45deg, var(--color-bad), transparent 0.8rem); }
.c-gameplay-limits-title, .c-gameplay-limit-row-title { display: flex; flex-wrap: wrap; align-items: center;
  gap: 0.6rem; width: 100%; padding: 0.5rem; border: 0; color: inherit; background: transparent;
  text-align: left; font-family: Typewriter; font-size: 1.12rem; cursor: pointer; }
.c-gameplay-limits-title span, .c-gameplay-limit-row-title span { margin-left: auto; }
.c-gameplay-limits-title:hover, .c-gameplay-limit-row-title:hover { background: var(--color-disabled); }
.c-gameplay-limits-body { padding: 0.5rem; text-align: left; font-size: 1.1rem; line-height: 1.4; }
.c-gameplay-limits-body p { margin: 0 0 0.7rem; }
.c-gameplay-limit-row { margin: 0.35rem 0; border: 0.1rem dashed var(--color-text); }
.c-gameplay-limit-row-title b { flex: 1; }
.c-gameplay-limit-tiers { padding: 0.4rem 0.7rem; }
.c-gameplay-limit-tier { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0.3rem 1rem;
  padding: 0.4rem 0; border-bottom: 0.1rem dashed var(--color-text); }
.c-gameplay-limit-tier span { overflow-wrap: anywhere; }
</style>
