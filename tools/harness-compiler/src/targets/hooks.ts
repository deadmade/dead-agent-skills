// Neutral hooks to a native hooks.json, for any target.
import { statSync } from 'node:fs';
import { join } from 'node:path';
import type { Hook } from '../model.ts';
import { SchemaError } from '../schema/check.ts';
import { parseHooks } from '../schema/manifest.ts';
import type { Target } from './target.ts';

interface Native {
  type: string;
  command?: string;
  args?: string[];
  url?: string;
  async?: boolean;
  timeout?: number;
  onFailure?: 'block';
}
type NativeHooks = Record<string, { matcher?: string; hooks: Native[] }[]>;
export function nativeHooks(hooks: Hook[], target: Target, pluginRoot: string): NativeHooks {
  const events: NativeHooks = {};
  for (const hook of hooks) {
    const mapping = target.events![hook.event];
    const common = {
      ...(hook.background ? { async: true } : {}),
      ...(hook.timeoutSeconds ? { timeout: hook.timeoutSeconds } : {}),
    };
    const run = (): Native => {
      if (hook.script)
        return {
          type: 'command',
          command: 'node',
          args: [`${pluginRoot}/${hook.script}`, ...(hook.args ?? [])],
          ...common,
        };
      if (hook.command) return { type: 'command', command: hook.command.join(' '), ...common };
      return { type: 'http', url: hook.http!, ...(hook.timeoutSeconds ? { timeout: hook.timeoutSeconds } : {}) };
    };
    let matcher = mapping.matcher;
    if (hook.tools) matcher = hook.tools.includes('*') ? '*' : hook.tools.map((t) => target.tools![t]).join('|');
    (events[mapping.event] ??= []).push({ ...(matcher ? { matcher } : {}), hooks: [run()] });
  }
  return events;
}

// A built SKILL.md's `hooks: '<JSON array of neutral hooks>'` frontmatter line becomes the target's native hooks
// line. dest is the plugin's built folder.
export function renderSkillHooks(text: string, target: Target, dest: string): string {
  const lines = text.split('\n');
  const close = lines[0] === '---' ? lines.indexOf('---', 1) : -1;
  const found = lines.flatMap((line, i) => (i > 0 && i < close && /^hooks\s*:/.test(line) ? [i] : []));
  if (!found.length) return text;
  // a second one would ship unrendered, and the skill would run without its hook
  if (found.length > 1) throw new SchemaError(`flows: one hooks line per skill, found ${found.length}`);
  const at = found[0];
  const quoted = /^hooks:\s*'(.*)'\s*$/.exec(lines[at]);
  if (!quoted) throw new SchemaError(`flows: ${lines[at]}: expected a single-quoted JSON array of hooks`);
  let list: unknown;
  try {
    list = JSON.parse(quoted[1].replaceAll("''", "'"));
  } catch {
    throw new SchemaError(`flows: ${lines[at]}: the hooks are not JSON`);
  }
  const { hooks } = parseHooks({ hooks: list }, 'flows');
  // A missing script would refuse every tool, and a source check passes one that never ships (emit/fs.ts).
  for (const { script, background, timeoutSeconds } of hooks) {
    // A background hook can't deny, and onFailure has no effect on one.
    if (!script || background || timeoutSeconds)
      throw new SchemaError(
        `flows: ${lines[at]}: script hooks only, foreground (no command, http, background or timeoutSeconds)`,
      );
    if (!statSync(join(dest, script), { throwIfNoEntry: false })?.isFile())
      throw new SchemaError(`flows: skill hook script ${script} is not in the built plugin`);
  }
  const native = nativeHooks(hooks, target, target.pluginRoot!);
  // A skill hook guards something: without this, a crash or a missing `node` would let the call through.
  for (const hook of Object.values(native).flatMap((groups) => groups.flatMap((g) => g.hooks)))
    hook.onFailure = 'block';
  lines[at] = `hooks: ${JSON.stringify(native)}`;
  return lines.join('\n');
}
