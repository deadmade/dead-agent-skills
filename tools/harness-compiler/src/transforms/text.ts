// Rewrites every shipped Markdown file.
import { relative, sep } from 'node:path';
import { applyRules } from './rules.ts';

export function transformMarkdown(
  text: string,
  file: string,
  root: string,
  pluginRoot = '${CLAUDE_PLUGIN_ROOT}',
): string {
  // Vendored text writes Claude Code's variable, ours the neutral one; both become the target's.
  return applyRules(relative(root, file).split(sep).join('/'), text).replaceAll(
    /\$\{(?:CLAUDE_)?PLUGIN_ROOT\}/g,
    () => pluginRoot,
  );
}
