// Proves that moving text between the flows' files lost no line. Prints each line of an old built SKILL.md that is in
// no file the new flow reads, as `<conductor>:<old line number>: <line>`, and exits 1 when there is any.
// It does not prove everything:
// - every .md file of the skill's own references/ counts as read, linked or not, and review-code's for the build flows;
// - of two equal lines, one can be lost without a word;
// - it says nothing about the order of the lines, or whether the flow opens a file at the right moment.
// Usage: node compare-lines.mjs <old flows> <new flows>
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const [oldFlows, newFlows] = process.argv.slice(2);
if (!oldFlows || !newFlows) throw new Error('usage: node compare-lines.mjs <old flows> <new flows>');
// These run /review-code in every run, so a line may also be in its references.
const BUILD_FLOWS = ['fix', 'implement', 'refactor', 'upgrade'];

const lines = (file) =>
  readFileSync(file, 'utf8')
    .split(/\r?\n/)
    .map((line) => line.trim());
const references = (conductor) => {
  const dir = join(newFlows, 'skills', conductor, 'references');
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { recursive: true })
    .filter((file) => file.endsWith('.md'))
    .map((file) => join(dir, file));
};

const conductors = readdirSync(join(oldFlows, 'skills')).sort();
if (!conductors.length) throw new Error(`${oldFlows} has no conductors`);
let lost = 0;
for (const conductor of conductors) {
  const files = new Set([join(newFlows, 'skills', conductor, 'SKILL.md'), ...references(conductor)]);
  if (BUILD_FLOWS.includes(conductor)) for (const file of references('review-code')) files.add(file);
  const kept = new Set();
  // The Set grows while it is walked: a shared file counts only when a file already read names its path.
  for (const file of files)
    for (const line of lines(file)) {
      kept.add(line);
      for (const [, path] of line.matchAll(/`<flow-root>\/(references\/[^\s`]+\.md)`/g))
        files.add(join(newFlows, path));
    }
  lines(join(oldFlows, 'skills', conductor, 'SKILL.md')).forEach((line, i) => {
    if (!line || kept.has(line)) return;
    console.log(`${conductor}:${i + 1}: ${line}`);
    lost++;
  });
}
process.exitCode = lost ? 1 : 0;
