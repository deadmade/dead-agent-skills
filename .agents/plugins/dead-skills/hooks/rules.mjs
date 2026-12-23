import { readFileSync } from 'node:fs';

process.stdout.write(readFileSync(new URL('../rules.md', import.meta.url)));
