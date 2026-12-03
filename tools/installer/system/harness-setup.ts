import { existsSync, lstatSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { withoutNightCityTheme } from '../core/codex.ts';
import { writeAtomic } from './files.ts';

function stat(path: string) {
  try {
    return lstatSync(path);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
    throw error;
  }
}
export function readRulesReceipt(home: string): unknown {
  try {
    const directory = join(home, 'dead-agent-skills');
    const file = join(directory, 'rules-hook.json');
    if (!stat(directory)?.isDirectory() || !stat(file)?.isFile()) return undefined;
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return undefined;
  }
}
// Earlier versions copied a Night City theme into Codex's home and the picker saved it in config.toml. Removes the
// line from a regular config.toml, then the regular theme file unless config.toml still names night-city (a symlinked
// one is never edited). Returns a summary line per change, and a hint when the file stays. Errors throw.
export function cleanCodexNightCity(home: string): string[] {
  const out: string[] = [];
  const config = join(home, 'config.toml');
  if (stat(config)?.isFile()) {
    const raw = readFileSync(config, 'utf8');
    const next = withoutNightCityTheme(raw);
    if (next !== raw) {
      writeAtomic(config, next);
      out.push(`removed theme = "night-city" from ${config}`);
    }
  }
  const file = join(home, 'themes', 'night-city.tmTheme');
  if (!stat(join(home, 'themes'))?.isDirectory() || !stat(file)?.isFile()) return out;
  // A quoted whole value only: a path such as "/x/remove-night-city" is not the theme's name.
  if (existsSync(config) && /(["'])night-city\1/.test(readFileSync(config, 'utf8')))
    out.push(
      `kept ${file}: ${config} still contains "night-city"; delete the theme file yourself once nothing uses it`,
    );
  else {
    rmSync(file);
    out.push(`deleted ${file}`);
  }
  return out;
}
