// The default output style: the vendored i-have-adhd style (built at sync time), kept in <config>/output-styles. The
// installer owns that file name and rewrites it when it differs; to customise it, copy it under another file name,
// change its `name:`, and set outputStyle to that name.
import { existsSync, lstatSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { done, failures } from '../context.ts';
import { writeAtomic } from '../system/files.ts';

const ASSET = new URL('../assets/i-have-adhd/i-have-adhd.md', import.meta.url);

// Whether the style is in place (already, or written now); settings switch outputStyle to it only then.
export function ensureOutputStyle(config: string) {
  const dir = join(config, 'output-styles');
  const file = join(dir, 'i-have-adhd.md');
  try {
    const style = readFileSync(ASSET);
    if (existsSync(file) && readFileSync(file).equals(style)) return true;
    // A symlinked folder or file is managed elsewhere (home-manager): left alone, as settings.json is.
    const linked = [dir, file].find((p) => lstatSync(p, { throwIfNoEntry: false })?.isSymbolicLink());
    if (linked) throw new Error(`${linked} is a symlink; add i-have-adhd.md where it's managed`);
    writeAtomic(file, style);
    done.push(`wrote ${file}`);
    return true;
  } catch (e) {
    failures.push(`output style: ${e instanceof Error ? e.message : String(e)}; outputStyle not switched`);
    return false;
  }
}
