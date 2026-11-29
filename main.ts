// Ember Clash — make.fun entrypoint.
//
// What this script does, in plain terms: it gathers the playable game and
// its screenshots into one output folder, then asks the kit library to
// summarise that folder into dossier.json, the file the bounty scorer
// reads. Nothing here fetches anything from the network and nothing runs
// the game itself; it is purely a packaging step.
//
// Run it with `node main.ts`. The destination folder comes from the
// MAKEFUN_OUTPUT_DIR environment variable and falls back to /output.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

// Limits taken from this competition's gate: how much dossier text the
// scorer accepts, how many screenshots and how big each may be, and how
// large the game tree may grow.
const DOSSIER_LIMITS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const DOSSIER_FILENAME = 'dossier.json';
const GAME_FOLDER = 'game';
const SHOTS_FOLDER = 'screenshots';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

// The folder this file lives in — the game and screenshots sit next to it,
// wherever the repo happens to be checked out.
function repoRoot(): string {
  return dirname(fileURLToPath(import.meta.url));
}

// Where the packaged entry goes. The environment wins; /output is the
// platform default when nothing is set (an empty value counts as unset).
function destinationRoot(): string {
  const fromEnv = process.env.MAKEFUN_OUTPUT_DIR;
  if (fromEnv !== undefined && fromEnv.trim() !== '') return fromEnv;
  return '/output';
}

// Copy one folder tree into the destination, creating the target first.
// Returns true when the source existed and was copied.
function mirrorTree(source: string, target: string): boolean {
  if (!existsSync(source)) return false;
  mkdirSync(target, { recursive: true });
  cpSync(source, target, { recursive: true });
  return true;
}

// ---------------------------------------------------------------------------
// Main flow
// ---------------------------------------------------------------------------

function packageEntry(): void {
  const here = repoRoot();
  const out = destinationRoot();

  // Make sure the destination (and its screenshots corner) exist before
  // anything is copied in.
  mkdirSync(out, { recursive: true });
  mkdirSync(join(out, SHOTS_FOLDER), { recursive: true });

  // The playable game is mandatory; the screenshots are copied when the
  // folder is present (a repo without them simply has none to copy).
  mirrorTree(join(here, GAME_FOLDER), join(out, GAME_FOLDER));
  mirrorTree(join(here, SHOTS_FOLDER), join(out, SHOTS_FOLDER));

  // Ask the kit to read the packaged folder back and build the dossier.
  // Any problem with the contents (a missing index.html, an oversized
  // screenshot, a tree past the caps) surfaces here as a DossierError.
  const dossierBytes = buildDossier(out, DOSSIER_LIMITS);

  const dossierPath = join(out, DOSSIER_FILENAME);
  writeFileSync(dossierPath, dossierBytes);
  console.log(`Dossier written to ${dossierPath}`);
}

try {
  packageEntry();
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`Dossier failed: ${err.message}`);
    process.exit(1);
  }
  throw err;
}
