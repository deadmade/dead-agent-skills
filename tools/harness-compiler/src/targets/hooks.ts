// Neutral hooks to a native hooks.json, for any target.
import { statSync } from 'node:fs';
import { join } from 'node:path';
import type { Hook } from '../model.ts';
import { SchemaError } from '../schema/check.ts';
import { parseHooks } from '../schema/manifest.ts';
import type { Diagnostic, Target } from './target.ts';

export function selectHooks(
  hooks: Hook[],
  target: Target,
  plugin: string,
): { hooks: Hook[]; diagnostics: Diagnostic[] } {
  const selected: Hook[] = [],
    diagnostics: Diagnostic[] = [];
  for (const hook of hooks) {
    if (target.events[hook.event]) selected.push(hook);
    else {
      const message = `${hook.required ? 'Required' : 'Optional'} hook ${hook.event} is unavailable on ${target.id}`;
      if (hook.required) throw new SchemaError(`${plugin}: ${message}`);
      diagnostics.push({ target: target.id, plugin, message });
    }
  }
  return { hooks: selected, diagnostics };
}

interface Native {
  type: string;
  command?: string;
  args?: string[];
  url?: string;
  async?: boolean;
  timeout?: number;
}
export function nativeHooks(hooks: Hook[], target: Target, pluginRoot: string): Record<string, object[]> {
  const events: Record<string, { matcher?: string; hooks: Native[] }[]> = {};
  for (const hook of hooks) {
    const mapping = target.events[hook.event]!;
    const common = {
      ...(hook.background ? { async: true } : {}),
      ...(hook.timeoutSeconds ? { timeout: hook.timeoutSeconds } : {}),
    };
    const run = (): Native => {
      if (hook.handler)
        return {
          type: 'command',
          command: `node "${pluginRoot}/hooks/runtime/run.mjs" --harness ${target.id} --event ${hook.event} --handler ${hook.handler}`,
          ...common,
        };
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
    if (hook.tools) matcher = hook.tools.includes('*') ? '*' : hook.tools.map((t) => target.tools[t]).join('|');
    (events[mapping.event] ??= []).push({ ...(matcher ? { matcher } : {}), hooks: [run()] });
  }
  return events;
}

// A built SKILL.md's `hooks: '<JSON array of neutral hooks>'` frontmatter line becomes the target's native hooks
// line, or goes with a diagnostic when the target maps none of them. dest is the plugin's built folder.
export function renderSkillHooks(
  text: string,
  target: Target,
  dest: string,
): { text: string; diagnostics: Diagnostic[] } {
  const lines = text.split('\n');
  const close = lines[0] === '---' ? lines.indexOf('---', 1) : -1;
  const found = lines.flatMap((line, i) => (i > 0 && i < close && /^hooks\s*:/.test(line) ? [i] : []));
  if (!found.length) return { text, diagnostics: [] };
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
  // A missing script would let every tool run, and a source check passes one that never ships (emit/fs.ts).
  for (const { script, background, timeoutSeconds } of hooks) {
    // A handler's runtime isn't copied for skills, and a background or timed-out hook can't deny: all would fail open.
    if (!script || background || timeoutSeconds)
      throw new SchemaError(
        `flows: ${lines[at]}: script hooks only, foreground (no handler, command, http, background or timeoutSeconds)`,
      );
    if (!statSync(join(dest, script), { throwIfNoEntry: false })?.isFile())
      throw new SchemaError(`flows: skill hook script ${script} is not in the built plugin`);
  }
  const selected = selectHooks(hooks, target, 'flows');
  const native = selected.hooks.length
    ? [`hooks: ${JSON.stringify(nativeHooks(selected.hooks, target, target.pluginRoot))}`]
    : [];
  lines.splice(at, 1, ...native);
  return { text: lines.join('\n'), diagnostics: selected.diagnostics };
}
