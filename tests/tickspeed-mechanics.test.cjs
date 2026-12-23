const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, 'src', file), 'utf8');

const Decimal = require('break_eternity.js');
Decimal.prototype.valueOf = () => { throw new Error('Implicit conversion from Decimal to number'); };

function setup({ ascension = false, alpha = false, galacticUnlocked = true } = {}) {
  const player = { disablePostReality: false,
    galaxies: new Decimal(2), dilation: { totalTachyonGalaxies: new Decimal(7) } };
  const ctx = vm.createContext({
    Decimal, Slabdrill: { isCursed: false },
    DC: { D0: new Decimal(0), D1: new Decimal(1), BEMAX: new Decimal('10^^9000000000000000'), NUMMAX: new Decimal(Number.MAX_VALUE) },
    player,
    Replicanti: { amount: new Decimal(1e6), galaxies: {
      bought: new Decimal(4), extra: new Decimal(1), total: new Decimal(5) } },
    AlchemyResource: { alternation: { effectValue: new Decimal(1) } },
    Alpha: { currentStage: alpha ? 3 : 0 },
    GalaxyGenerator: { galaxies: new Decimal(3) },
    GalacticPower: { freeGalaxies: new Decimal(galacticUnlocked ? 5 : 0) },
    GalacticPowers: { freeGalaxies: { isUnlocked: galacticUnlocked },
      galacticAscension: { isUnlocked: ascension } },
    ReplicantiUpgrade: { galaxies: { value: new Decimal(2) } },
    TimeStudy: id => ({ value: id === 132 ? 0.5 : 0.25 }),
    EternityChallenge: () => ({ reward: { value: 0.25 } }),
    Effects: { sum: (...sources) => sources.reduce((sum, source) => sum + source.value, 0) }
  });
  const source = read('core/tickspeed.js');
  vm.runInContext(read('core/finite-decimal.js').replace(/^export /gm, ''), ctx);
  const start = source.indexOf('function combineGalaxyCounts(');
  const end = source.indexOf('export function getTickSpeedMultiplier(', start);
  assert.ok(start >= 0 && end > start);
  vm.runInContext(source.slice(start, end).replace(/^export /gm, '') +
    '\nthis.audit = effectiveBaseGalaxies;', ctx);
  return ctx;
}

for (const ascension of [false, true]) {
  for (const alpha of [false, true]) {
    test(`source diagnostics recompose exact gameplay count: ascension=${ascension}, alpha=${alpha}`, () => {
      const ctx = setup({ ascension, alpha });
      const before = ctx.player.galaxies.toNumber();
      const details = {};
      const actual = ctx.audit(null, details);
      const factors = details.sources.map(source => ascension ? source.effective.max(1) : source.effective);
      const derived = factors.reduce((result, factor) => ascension
        ? result.times(factor) : result.add(factor), new Decimal(ascension ? 1 : 0));
      assert.ok(Math.abs(actual.toNumber() - derived.toNumber()) < 1e-9, 'reported inputs must recombine to gameplay result');
      assert.equal(details.sources.length, 5);
      assert.equal(details.sources.find(s => s.key === 'replicanti').raw.toNumber(), 4);
      assert.equal(details.replicantiExtra.toNumber(), 1);
      assert.equal(details.sources.find(s => s.key === 'replicanti').effective.toNumber() > 4, true);
      assert.equal(ctx.player.galaxies.toNumber(), before, 'diagnostic must not mutate player state');
      assert.equal(ctx.audit().toNumber(), actual.toNumber(), 'collecting diagnostics must not change gameplay value');
      for (const source of details.sources) {
        const without = ctx.audit(source.key);
        assert.ok(Number.isFinite(without.toNumber()), `exclusion ${source.key} must remain finite in test case`);
      }
    });
  }
}

test('instability preserves the remaining cube root through double exponents and towers', () => {
  for (const input of ['1e600', 'ee50', Decimal.fromComponents(1, 16, 2.078e266)]) {
    const ctx = setup({ ascension: true });
    const x = new Decimal(input);
    ctx.player.galaxies = x;
    ctx.Replicanti.galaxies.total = x;
    ctx.Replicanti.galaxies.bought = x;
    ctx.player.dilation.totalTachyonGalaxies = x;
    ctx.GalacticPower.freeGalaxies = x;
    ctx.GalaxyGenerator.galaxies = new Decimal(0);
    const expectedLog = x.log10().times(4).add(ctx.DC.NUMMAX.log10().times(2)).div(3);
    for (const count of [ctx.actualBaseGalaxies(), ctx.actualBaseGalaxiesWithoutGeneration()]) {
      assert.ok(count.gt(ctx.DC.NUMMAX) && count.log10().eq_tolerance(expectedLog, 1e-12));
    }
    assert.ok(ctx.audit().gt(ctx.DC.NUMMAX));
    const text = read('components/tabs/antimatter-dimensions/galaxy-count.js');
    vm.runInContext(text.replace('export function', 'function'), ctx);
    assert.ok(ctx.galaxyCountText(v => v.toString()).endsWith('≈ ' + ctx.actualBaseGalaxies().toString()));
  }
});

test('generator is outside the instability base and does not erase the underlying galaxies', () => {
  const ctx = setup({ ascension: true });
  ctx.player.galaxies = new Decimal('1e500');
  const without = ctx.actualBaseGalaxiesWithoutGeneration();
  assert.ok(ctx.actualBaseGalaxies().eq_tolerance(without.times(3), 1e-12));
  ctx.GalaxyGenerator.galaxies = new Decimal('10^^15');
  assert.ok(ctx.actualBaseGalaxiesWithoutGeneration().eq(without));
  assert.ok(ctx.actualBaseGalaxies().eq(ctx.GalaxyGenerator.galaxies));
});

test('unlocked GP reward #12 is the only reason its source is shown', () => {
  const ctx = setup({ galacticUnlocked: false });
  const details = {};
  ctx.audit(null, details);
  const gp = details.sources.find(source => source.key === 'galactic');
  assert.equal(gp.unlocked, false);
  assert.equal(gp.raw.toNumber(), 0);
});

test('Tickspeed uses original-style expandable analysis rows, not a separate algorithm panel', () => {
  const trace = read('core/secret-formula/multiplier-tab/tickspeed-breakdown.js');
  const values = read('core/secret-formula/multiplier-tab/tickspeed.js');
  const tree = read('core/secret-formula/multiplier-tab/tree.js');
  const tab = read('components/tabs/statistics/MultiplierBreakdownTab.vue');
  assert.match(trace, /effectiveBaseGalaxies\(null, galaxyDetails\)/);
  assert.match(trace, /addOrderedTransform\(steps, "upgrades"/);
  assert.match(values, /upgrades:\s*\{[\s\S]*?transformValue: \(\) => TickspeedBreakdown\.transform\("upgrades"\)/);
  assert.match(values, /tickspeedUpgrades = \{[\s\S]*?transformValue: \(\) => TickspeedBreakdown\.transform\("purchased"\)/);
  assert.match(tree, /tickspeed_total: \[\s*\["tickspeed_base", "tickspeed_upgrades", "tickspeed_galaxies"/);
  assert.match(tree, /tickspeed_upgrades: \[\s*\["tickspeedUpgrades_purchased", "tickspeedUpgrades_free", "tickspeedUpgrades_equalizer"\]/);
  assert.doesNotMatch(tab, /TickspeedMechanicsSummary/);
  assert.match(tab, /<MultiplierBreakdownEntry/);
});
