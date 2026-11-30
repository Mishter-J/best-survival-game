// Emberfall Vale hand-in: copy game/ and screenshots/ to the output
// directory and write dossier.json with the kit's buildDossier.
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

function copyTreeIntoOutput(name: string): void {
  mkdirSync(join(outputDir, name), { recursive: true });
  cpSync(join(repoRoot, name), join(outputDir, name), { recursive: true });
}

mkdirSync(outputDir, { recursive: true });
copyTreeIntoOutput('game');
copyTreeIntoOutput('screenshots');

const dossierBytes = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
if (dossierBytes.length > 1572864) {
  throw new Error(`dossier.json is ${dossierBytes.length} bytes, over the 1.5 MiB gate cap`);
}
writeFileSync(join(outputDir, 'dossier.json'), dossierBytes);
console.log(`wrote dossier.json (${dossierBytes.length} bytes) to ${outputDir}`);
