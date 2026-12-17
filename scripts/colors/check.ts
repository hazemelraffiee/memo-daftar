import { palettes } from '../../src/theme/tokens';
import { audit } from './audit';

for (const [theme, p] of Object.entries(palettes)) {
  const { checks, pairs } = audit(p);
  const failures = checks.filter((c) => c.ratio < c.minimum);
  console.log(`${theme}: ${checks.length} contrast checks, ${failures.length} failures`);
  for (const c of failures)
    console.error(`${theme} ${c.name}: ${c.fg} on ${c.bg} = ${c.ratio.toFixed(4)} < ${c.minimum}`);
  if (failures.length) process.exitCode = 1;
  for (const minimum of [4.5, 3]) {
    const worst = checks.filter((c) => c.minimum === minimum).sort((a, b) => a.ratio - b.ratio)[0]!;
    console.log(`  minimum for ${minimum}:1 — ${worst.name} ${worst.ratio.toFixed(3)}:1`);
  }
  console.log(`${pairs.length} simulated distances (advisory, flag <25). Keep glyphs and labels.`);
  for (const group of new Set(pairs.map((p) => p.context + ' ' + p.mode))) {
    const rows = pairs
      .filter((p) => p.context + ' ' + p.mode === group)
      .sort((a, b) => a.distance - b.distance);
    const closest = rows[0]!;
    console.log(
      `  ${group}: ${rows.filter((p) => p.distance < 25).length}/${rows.length} flagged, closest ${closest.a}/${closest.b} ${closest.distance.toFixed(2)}`,
    );
  }
}
