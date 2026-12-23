import { mock } from 'node:test';
import { draw } from '../../scripts/draw.mjs';

// Calls draw in this process, where Stryker sees its code, and returns what the command would: its exit code and output.
// One call at a time: the console and the environment belong to the whole process.
export async function callDraw(path, env = {}) {
  const before = Object.keys(env).map((name) => [name, process.env[name]]);
  let out = '';
  const log = mock.method(console, 'log', (line) => (out += `${line}\n`));
  Object.assign(process.env, env);
  try {
    await draw(path);
    return { code: 0, out, err: '' };
  } catch (e) {
    return { code: 1, out, err: `${e.message}\n` };
  } finally {
    log.mock.restore();
    for (const [name, value] of before) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  }
}
