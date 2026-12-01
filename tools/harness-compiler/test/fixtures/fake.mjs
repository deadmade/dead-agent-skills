// The script a test's fake binary (a copy of node named `fake`) runs; FAKE_MODE picks what it does.
import { writeFileSync } from 'node:fs';

const mode = process.env.FAKE_MODE;
if (mode === 'echo') {
  process.exitCode = 3;
  process.stdin.pipe(process.stdout);
} else if (mode === 'wait') {
  writeFileSync(process.env.FAKE_PID_FILE, String(process.pid));
  setInterval(() => {}, 1 << 30);
} else if (mode === 'args') {
  console.log(JSON.stringify(process.argv.slice(2)));
} else {
  console.error(`fake: unknown FAKE_MODE ${mode}`);
  process.exit(2);
}
