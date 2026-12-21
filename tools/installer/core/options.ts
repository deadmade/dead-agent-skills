// The installer's pages and toggles.
import { OFFICIAL, nameOf } from './plugins.ts';
import { CLEAN_TARGETS } from './settings.ts';

export interface Page {
  id: string;
  title: string;
  blurb: string;
  keys: string[];
}

// The installer's pages, in order. keys: plugin names and installer toggles; an opt-in not listed here lands in Other,
// so a new marketplace plugin is never left out.
export const TOGGLES = ['strip-defaults', 'clean', 'web-builtins-off'];
export const CATEGORIES: Page[] = [
  {
    id: 'workflow',
    title: 'Conductors & skills',
    blurb: 'flows runs the other skills in order and brings the ones it uses; plus standalone skills.',
    keys: ['flows', 'shop', 'skill-creator'],
  },
  {
    id: 'languages',
    title: 'Languages',
    blurb: 'Best-practice skills per language.',
    keys: ['rust-skills', 'csharp-skills'],
  },
  {
    id: 'database',
    title: 'Databases',
    blurb: 'Best-practice skills for the databases you work with.',
    keys: ['postgres'],
  },
  {
    id: 'mcp',
    title: 'Integrations',
    blurb: 'MCP servers for the services you work with.',
    keys: ['mcp-azure', 'http-runner', 'second-brain'],
  },
  {
    id: 'tools',
    title: 'Tools',
    blurb: 'Settings for web-mcp, which comes with the default bundle.',
    keys: ['web-builtins-off'],
  },
  {
    id: 'danger',
    title: 'Danger zone',
    blurb: 'Take over the whole Claude Code config. Leave empty unless you mean it.',
    keys: ['strip-defaults', 'clean'],
  },
];

// keys: opt-in plugin ids and toggle names. Returns the non-empty categories with their keys, in page order.
export function categorize(keys: string[]) {
  const known = CATEGORIES.flatMap((c) => c.keys);
  const pages = CATEGORIES.map((c) => ({ ...c, keys: c.keys.flatMap((n) => keys.filter((k) => nameOf(k) === n)) }));
  const rest = keys.filter((k) => !known.includes(nameOf(k)));
  if (rest.length) pages.push({ id: 'other', title: 'Other', blurb: 'Not sorted into a category yet.', keys: rest });
  return pages.filter((c) => c.keys.length);
}

// Short descriptions for what marketplace.json doesn't describe: the official opt-ins and the toggles.
export const HINTS: Record<string, string> = {
  'skill-creator': "Anthropic's skill for writing and testing skills",
  'strip-defaults': `remove other marketplaces + plugins (keeps the ${OFFICIAL} ones used here), claude.ai connectors, synced skills/plugins, builtins`,
  'web-builtins-off': 'Turn off the built-in WebSearch and WebFetch (web-mcp replaces them)',
  clean: `clean slate: back up, then reset settings.json and delete ${CLEAN_TARGETS.join(', ')}`,
};
