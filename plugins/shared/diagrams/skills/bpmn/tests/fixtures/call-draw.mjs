import { callMain } from '../../../pages/tests/fixtures/call-main.mjs';
import { draw } from '../../scripts/draw.mjs';

// Calls draw in this process, where Stryker sees its code, and returns what the command would: its exit code and output.
// From the second call on, the output starts with a line of the arrow library's own, that it is already initialized.
export const callDraw = (path, env) =>
  callMain(
    () =>
      draw(path).then(
        () => 0,
        (e) => (console.error(e.message), 1),
      ),
    [],
    env,
  );
