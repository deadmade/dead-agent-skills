import { fileURLToPath } from 'node:url';

const skills = fileURLToPath(new URL('../skills/', import.meta.url));
console.log(`This session was just compacted. If a skill of the flows plugin is running in it (/fix, /implement, /review-code or
another), its rules are gone, and the summary doesn't replace them. Before you do anything else, open its SKILL.md
again, \`${skills}<name>/SKILL.md\`, then the files its current phase names. If none is running, ignore this.`);
