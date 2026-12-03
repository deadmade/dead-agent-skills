import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  symlinkSync,
  utimesSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { cleanCodexNightCity, readRulesReceipt } from './harness-setup.ts';

const LINE = 'theme = "night-city"';
const HINT = /still contains "night-city"; delete the theme file yourself once nothing uses it/;

// A Codex home holding a regular themes/night-city.tmTheme and, when given, a config.toml.
function codexHome(config?: string) {
  const root = mkdtempSync(join(tmpdir(), 'night city '));
  const home = join(root, 'home');
  mkdirSync(join(home, 'themes'), { recursive: true });
  const theme = join(home, 'themes/night-city.tmTheme');
  writeFileSync(theme, 'theme');
  const file = join(home, 'config.toml');
  if (config !== undefined) writeFileSync(file, config);
  return { root, home, theme, config: file, close: () => rmSync(root, { recursive: true, force: true }) };
}

test('the [tui] theme line goes first, then the tmTheme, and the result names both', () => {
  const h = codexHome(`model="x"\n[tui]\n${LINE}\nalt = 1\n`);
  try {
    const out = cleanCodexNightCity(h.home);
    assert.equal(readFileSync(h.config, 'utf8'), 'model="x"\n[tui]\nalt = 1\n');
    assert.equal(existsSync(h.theme), false);
    assert.equal(out.length, 2);
    assert.ok(out[0].includes(h.config) && out[1].includes(h.theme));
  } finally {
    h.close();
  }
});

for (const [kind, text] of [
  ['a single-quoted value', "[tui]\ntheme = 'night-city'\n"],
  ['a trailing comment', `[tui]\n${LINE} # x\n`],
])
  test(`the tmTheme stays while config.toml still names night-city through ${kind}`, () => {
    const h = codexHome(text);
    try {
      const out = cleanCodexNightCity(h.home);
      assert.equal(readFileSync(h.config, 'utf8'), text);
      assert.equal(existsSync(h.theme), true);
      assert.equal(out.length, 1);
      assert.match(out[0], HINT);
    } finally {
      h.close();
    }
  });

test('a symlinked config.toml is never edited: a theme line in it keeps the tmTheme, none lets it go', () => {
  const h = codexHome();
  try {
    const target = join(h.root, 'managed.toml');
    symlinkSync(target, h.config);
    writeFileSync(target, `[tui]\n${LINE}\n`);
    const out = cleanCodexNightCity(h.home);
    assert.equal(readFileSync(target, 'utf8'), `[tui]\n${LINE}\n`);
    assert.equal(existsSync(h.theme), true);
    assert.match(out.join('\n'), HINT);
    writeFileSync(target, 'model = "x"\n');
    const next = cleanCodexNightCity(h.home);
    assert.equal(readFileSync(target, 'utf8'), 'model = "x"\n');
    assert.equal(existsSync(h.theme), false);
    assert.equal(next.length, 1);
  } finally {
    h.close();
  }
});

test('a missing config.toml, or a dangling symlink in its place, does not keep the tmTheme', () => {
  const h = codexHome();
  try {
    assert.equal(cleanCodexNightCity(h.home).length, 1);
    assert.equal(existsSync(h.theme), false);
    writeFileSync(h.theme, 'theme');
    symlinkSync(join(h.root, 'nowhere.toml'), h.config);
    assert.equal(cleanCodexNightCity(h.home).length, 1);
    assert.equal(existsSync(h.theme), false);
  } finally {
    h.close();
  }
});

test('a path that only contains night-city is not a name: the line goes, the tmTheme goes, no hint', () => {
  const h = codexHome(`[projects."/home/u/projects/remove-night-city"]\ntrust = "trusted"\n[tui]\n${LINE}\n`);
  try {
    const out = cleanCodexNightCity(h.home);
    assert.equal(
      readFileSync(h.config, 'utf8'),
      '[projects."/home/u/projects/remove-night-city"]\ntrust = "trusted"\n[tui]\n',
    );
    assert.equal(existsSync(h.theme), false);
    assert.equal(out.length, 2);
    assert.ok(!out.some((line) => HINT.test(line)));
  } finally {
    h.close();
  }
});

test('only a regular tmTheme in a real themes folder is deleted', () => {
  const arrangements: [string, (h: ReturnType<typeof codexHome>) => void][] = [
    [
      'a symlinked file',
      (h) => {
        writeFileSync(join(h.root, 'other'), 'x');
        rmSync(h.theme);
        symlinkSync(join(h.root, 'other'), h.theme);
      },
    ],
    [
      'a directory',
      (h) => {
        rmSync(h.theme);
        mkdirSync(h.theme);
      },
    ],
    [
      'a symlinked themes folder',
      (h) => {
        rmSync(join(h.home, 'themes'), { recursive: true });
        mkdirSync(join(h.root, 'real'));
        writeFileSync(join(h.root, 'real/night-city.tmTheme'), 'theme');
        symlinkSync(join(h.root, 'real'), join(h.home, 'themes'), 'dir');
      },
    ],
  ];
  for (const [kind, arrange] of arrangements) {
    const h = codexHome();
    try {
      arrange(h);
      const before = lstatSync(h.theme);
      assert.deepEqual(cleanCodexNightCity(h.home), [], kind);
      assert.equal(lstatSync(h.theme).ino, before.ino, kind);
      assert.equal(lstatSync(h.theme).mode, before.mode, kind);
    } finally {
      h.close();
    }
  }
});

test('a symlinked home is cleaned like a real one', () => {
  const h = codexHome(`[tui]\n${LINE}\n`);
  try {
    const link = join(h.root, 'link');
    symlinkSync(h.home, link, 'dir');
    cleanCodexNightCity(link);
    assert.equal(readFileSync(h.config, 'utf8'), '[tui]\n');
    assert.equal(existsSync(h.theme), false);
  } finally {
    h.close();
  }
});

test('a missing home or themes folder does nothing, and a config.toml without the line is not rewritten', () => {
  const h = codexHome('model = "x"\n');
  try {
    assert.deepEqual(cleanCodexNightCity(join(h.root, 'nowhere')), []);
    rmSync(join(h.home, 'themes'), { recursive: true });
    utimesSync(h.config, 1_000, 1_000);
    const before = statSync(h.config);
    assert.deepEqual(cleanCodexNightCity(h.home), []);
    assert.equal(readFileSync(h.config, 'utf8'), 'model = "x"\n');
    assert.equal(statSync(h.config).mtimeMs, before.mtimeMs);
    assert.equal(statSync(h.config).ino, before.ino);
  } finally {
    h.close();
  }
});

test('the rules receipt is untrusted data', () => {
  const home = mkdtempSync(join(tmpdir(), 'receipt '));
  try {
    assert.equal(readRulesReceipt(home), undefined);
    mkdirSync(join(home, 'dead-agent-skills'));
    writeFileSync(join(home, 'dead-agent-skills/rules-hook.json'), 'invalid');
    assert.equal(readRulesReceipt(home), undefined);
    writeFileSync(join(home, 'dead-agent-skills/rules-hook.json'), '{"source":"agents"}');
    assert.deepEqual(readRulesReceipt(home), { source: 'agents' });
  } finally {
    rmSync(home, { recursive: true, force: true });
  }
});
