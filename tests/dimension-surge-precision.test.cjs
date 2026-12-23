const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const Decimal = require("break_eternity.js");
const read = file => fs.readFileSync(path.join(__dirname, "../src/core", file), "utf8");

function setup(boosts, charged, challenge10 = false) {
  const dimension = { totalAmount: new Decimal(0) };
  const ctx = vm.createContext({
    Decimal,
    player: { dimensionBoosts: new Decimal(boosts), disablePostReality: true },
    DC: { D0: new Decimal(0), D1: new Decimal(1), D15: new Decimal(15), D20: new Decimal(20),
      BEMAX: new Decimal("10^^9000000000000000") },
    AntimatterDimension: () => dimension,
    Slabdrill: { isCursed: false },
    Ascensions: { dbA: { isUnlocked: true } },
    TimeStudy: () => ({}),
    Effects: { sum: () => 0 },
    InfinityUpgrade: { resetBoost: { chargedEffect: { effectOrDefault: () => 1 } } },
    NormalChallenge: id => ({
      isRunning: id === 10 && challenge10,
      isCharged: id === 4 && charged,
      config: ctx.challenges[id - 1],
      get chargedEffect() { return this.isCharged ? this.config.charged.effect() : ctx.DC.D1; }
    })
  });
  vm.runInContext(read("secret-formula/challenges/normal-challenges.js")
    .replace("export const normalChallenges", "this.challenges"), ctx);
  vm.runInContext(read("dimboost.js").replace(/^import .*;$/gm, "").replace(/^export /gm, "") +
    "\nthis.DimBoost = DimBoost;", ctx);
  return { dimension, DimBoost: ctx.DimBoost };
}

test("surge bulk limit agrees with the forward price at ordinary integer boundaries", () => {
  for (const c10 of [false, true]) {
    const { dimension, DimBoost } = setup(10, false, c10);
    dimension.totalAmount = new Decimal("1e20");
    assert.ok(DimBoost.requirement.amount.eq(1e7));
    const bulk = DimBoost.maxBuyableDimBoosts;
    assert.ok(bulk.eq(14));
    assert.ok(DimBoost.bulkRequirement(bulk).isSatisfied);
    assert.ok(!DimBoost.bulkRequirement(bulk.add(1)).isSatisfied);
  }
});

test("charged challenge 4 preserves a tiny log step and the corresponding bulk inverse", () => {
  const { dimension, DimBoost } = setup("1e500", true);
  const logCost = new Decimal("1e500").times(Decimal.pow(0.9, 500));
  assert.ok(DimBoost.requirement.amount.log10().eq_tolerance(logCost, 1e-12));
  dimension.totalAmount = Decimal.pow10(logCost.times(3));
  assert.ok(DimBoost.maxBuyableDimBoosts.eq_tolerance("2e500", 1e-12));
});

test("tower-scale charged surge costs retain the exponent instead of collapsing to one", () => {
  const count = Decimal.fromComponents(1, 13, 2.078e266);
  const { dimension, DimBoost } = setup(count, true);
  const price = DimBoost.requirement.amount;
  assert.ok(price.log10().eq(count));
  dimension.totalAmount = new Decimal(1);
  assert.ok(!DimBoost.requirement.isSatisfied);
  assert.ok(DimBoost.maxBuyableDimBoosts.eq(0));
});
