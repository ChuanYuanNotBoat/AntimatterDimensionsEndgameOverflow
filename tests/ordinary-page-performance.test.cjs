const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const Decimal = require('break_eternity.js');

const read = name => fs.readFileSync(path.join(__dirname, '../src/core', name), 'utf8').replace(/\r\n/g, '\n');

test('AD purchase checks only read the preceding tier when needed', () => {
  const source = read('dimensions/antimatter-dimension.js');
  const start = source.indexOf('  get isAvailableForPurchase() {');
  const end = source.indexOf('  reset() {', start);
  let reads = 0;
  const context = {
    EternityMilestone: { unlockAllND: { isReached: false } },
    DimBoost: { totalBoosts: new Decimal(10) },
    AntimatterDimension: () => { reads++; return { totalAmount: new Decimal(0) }; },
    Slabdrill: { isCursed: false },
    NormalChallenge: () => ({ isRunning: false }),
    player: { celestials: { slabdrill: { goodbyeTick: 0 } } },
  };
  const dimensions = vm.runInNewContext(`({${source.slice(start, end)}})`, context);
  dimensions.tier = 3;
  assert.equal(dimensions.isAvailableForPurchase, false);
  assert.equal(reads, 1);
  context.EternityMilestone.unlockAllND.isReached = true;
  assert.equal(dimensions.isAvailableForPurchase, true);
  assert.equal(reads, 1);
  dimensions.tier = 8;
  context.NormalChallenge = () => ({ isRunning: true });
  assert.equal(dimensions.isAvailableForPurchase, false);
  context.Slabdrill.isCursed = true;
  dimensions.tier = 1;
  assert.equal(dimensions.isAvailableForPurchase, true);
  assert.equal(reads, 1);
});

test('owned machines unlock without evaluating their hardcaps', () => {
  const source = read('machines.js');
  const getters = ['isIMUnlocked', 'isDMUnlocked'].map(name => {
    const start = source.indexOf(`  get ${name}() {`);
    return source.slice(start, source.indexOf('\n  }', start) + 4);
  });
  const currencies = {
    realityMachines: { value: new Decimal(10) },
    imaginaryMachines: { value: new Decimal(1), gt: () => true },
    dualMachines: { gt: () => true },
  };
  const handler = vm.runInNewContext(`({${getters.join(',')}})`, { Currency: currencies });
  for (const cap of ['hardcapRM', 'hardcapIM']) {
    Object.defineProperty(handler, cap, { configurable: true, get() { throw new Error('Unexpected hardcap read'); } });
  }
  assert.equal(handler.isIMUnlocked, true);
  assert.equal(handler.isDMUnlocked, true);
  currencies.imaginaryMachines.gt = () => false;
  currencies.dualMachines.gt = () => false;
  Object.defineProperty(handler, 'hardcapRM', { get: () => new Decimal(10) });
  Object.defineProperty(handler, 'hardcapIM', { get: () => new Decimal(2) });
  assert.equal(handler.isIMUnlocked, true);
  assert.equal(handler.isDMUnlocked, false);
  currencies.imaginaryMachines.value = new Decimal(2);
  assert.equal(handler.isDMUnlocked, true);
});

test('Imaginary Machine base and exponent share one RM read per evaluation', () => {
  const context = vm.createContext({
    Decimal,
    DC: { D0: new Decimal(0), D1: new Decimal(1), BEMAX: new Decimal('10^^9000000000000000') },
    Pelle: { isDoomed: false },
    EtherealStars: { green: { reward: new Decimal(1) } },
    DivineDimensions: { conversionFormula2: new Decimal(1) },
    EndgameMastery: () => ({ applyEffect() {} }),
    Ra: { unlocks: { imaginaryMachines: { applyEffect() {} }, imaginaryMachineEternityPower: { applyEffect() {} } } },
    ResurgenceUpgrade: { imSurge: { applyEffect() {} }, machineSurge: { applyEffect() {} } },
    CompressionUpgrade: { entanglementSplit: { applyEffect() {} } },
  });
  let reads = 0;
  context.MachineHandler = { get uncappedRM() { reads++; return new Decimal('1e2000'); } };
  vm.runInContext(read('finite-decimal.js').replace(/^export /gm, ''), context);
  vm.runInContext(read('analysis-steps.js').replace(/^export /gm, ''), context);
  vm.runInContext(read('machine-formulas.js').replace(/^import\s+[^;]+;\s*/gm, '').replace(/^export /gm, ''), context);
  const result = context.uncappedImaginaryMachineCapacity();
  assert.ok(result.eq(1e6));
  assert.equal(reads, 1);
  const observer = { skip: new Set(['rmInput']), steps: {} };
  assert.ok(context.uncappedImaginaryMachineCapacity(observer).eq(0));
  assert.equal(reads, 2);
});
