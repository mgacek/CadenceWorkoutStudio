import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const required = ['LICENSE', 'README.md', '.env.example', 'docs/PRODUCT_BRIEF.md', 'docs/WEBMCP_TOOL_CONTRACTS.md'];
const failures = [];

for (const path of required) {
  try { await readFile(new URL(path, root)); } catch { failures.push(`Missing required release file: ${path}`); }
}

async function sourceFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await sourceFiles(path));
    else if (/\.(ts|tsx|css)$/.test(entry.name)) files.push(path);
  }
  return files;
}

const runtimeFiles = await sourceFiles(fileURLToPath(new URL('../app', import.meta.url)));
const forbidden = [
  ['Wahoo runtime reference', /wahooligan|\/api\/wahoo/i],
  ['HealthKit runtime reference', /\/api\/healthkit|HealthKitManager/i],
  ['private database runtime reference', /DATABASE_URL|env\.DB|\.prepare\(/],
  ['network request in challenge runtime', /\bfetch\s*\(|XMLHttpRequest|WebSocket\s*\(/],
  ['original personal fixture', /\bMatt\b|mgacek/i],
  ['legacy five-tool workflow', /inspect_training_context|inspect_activity|preview_workout_adjustment|apply_workout_adjustment|discard_workout_adjustment/],
  ['removed dashboard route', /href=["']\/dashboard|app\/dashboard/],
];

for (const path of runtimeFiles) {
  const source = await readFile(path, 'utf8');
  for (const [label, pattern] of forbidden) if (pattern.test(source)) failures.push(`${label}: ${path}`);
}

if (failures.length) {
  console.error(failures.join('\n'));
  process.exitCode = 1;
} else {
  console.log(`Release source check passed across ${runtimeFiles.length} runtime files.`);
}
