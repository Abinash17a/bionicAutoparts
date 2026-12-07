// Extract unique make/model pairs from inventoryData.ts and write a CSV
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs';
import { resolve, dirname } from 'path';

const src = readFileSync(resolve('src/app/data/inventoryData.ts'), 'utf8');

// Grab all make: '...' and model: '...' pairs from the INVENTORY_ITEMS array
const makeRe = /make:\s*'([^']+)'/g;
const modelRe = /model:\s*'([^']+)'/g;

const makes: string[] = [];
const models: string[] = [];
let m: RegExpExecArray | null;
while ((m = makeRe.exec(src))) makes.push(m[1]);
while ((m = modelRe.exec(src))) models.push(m[1]);

if (makes.length !== models.length) {
  throw new Error(`Mismatched counts: ${makes.length} makes vs ${models.length} models`);
}

// Deduplicate
const seen = new Set<string>();
const rows: { make: string; model: string }[] = [];
for (let i = 0; i < makes.length; i++) {
  const key = `${makes[i]}|${models[i]}`;
  if (!seen.has(key)) {
    seen.add(key);
    rows.push({ make: makes[i], model: models[i] });
  }
}

// Write CSV
const outPath = resolve('src/data/inventory_spreadsheet.csv');
if (!existsSync(dirname(outPath))) mkdirSync(dirname(outPath), { recursive: true });
const csv = ['make,model', ...rows.map(r => `"${r.make}","${r.model}"`)].join('\n');
writeFileSync(outPath, csv, 'utf8');
console.log(`Done: ${rows.length} unique make/model pairs → ${outPath}`);
