export function galaxyCountText(formatCount) {
  const product = GalacticPowers.galacticAscension.isUnlocked;
  const counts = [player.galaxies, Replicanti.galaxies.total, player.dilation.totalTachyonGalaxies,
    GalacticPower.freeGalaxies];
  const generated = GalaxyGenerator.galaxies;
  if (!product) counts[0] = counts[0].add(generated);
  const parts = counts.filter((value, index) => index === 0 || value.gt(product ? 1 : 0));
  if (product) parts[0] = parts[0].max(1);
  const expression = parts.map(formatCount).join(product ? " × " : " + ");
  const generator = product && generated.gt(1) ? ` × ${formatCount(generated)}` : "";
  if (parts.length === 1 && !generator && parts[0].lte(DC.NUMMAX)) return expression;
  const details = {};
  const total = actualBaseGalaxies(details);
  if (details.base.lte(DC.NUMMAX)) {
    return `${expression}${generator} = ${formatCount(total)}`;
  }
  const result = formatCount(total);
  if (product || generated.eq(0)) {
    return `∛((${expression}) × (${formatCount(DC.NUMMAX)})²)${generator} ≈ ${result}`;
  }
  return `(${expression}) / ${formatCount(galacticInstability(details.base))} ≈ ${result}`;
}
