// Rewrites every shipped Markdown file.
import { relative, sep } from 'node:path';
import { applyRules } from './rules.ts';

export function transformMarkdown(text: string, file: string, root: string): string {
  // The neutral root token becomes the agent's own variable.
  return applyRules(relative(root, file).split(sep).join('/'), text).replaceAll(
    '${PLUGIN_ROOT}',
    '${CLAUDE_PLUGIN_ROOT}',
  );
}
