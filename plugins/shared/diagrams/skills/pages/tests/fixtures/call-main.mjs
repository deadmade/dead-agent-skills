import { mock } from 'node:test';

// Sets variables on process.env; `undefined` deletes one, because an assignment would store the text 'undefined'.
const setEnv = (env) => {
  for (const [name, value] of Object.entries(env)) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
};

// Calls a script's `main` in this process, where Stryker sees its code, and returns its exit code and output.
// One call at a time: the console and the environment belong to the whole process. There is no `cwd` to set: Stryker
// writes its result into the current working directory when it stops a failing file, and loses it when a test moved.
export async function callMain(main, args, env = {}) {
  const before = Object.fromEntries(Object.keys(env).map((name) => [name, process.env[name]]));
  let [out, err] = ['', ''];
  const mocks = [
    mock.method(console, 'log', (line) => (out += `${line}\n`)),
    mock.method(console, 'error', (line) => (err += `${line}\n`)),
  ];
  setEnv(env);
  try {
    return { code: await main(args), out, err };
  } finally {
    for (const { mock } of mocks) mock.restore();
    setEnv(before);
  }
}

// The environment of a user whose home is the folder `home`, whose PATH holds only `bin` and who has no browser.
export const isolatedEnv = (home, bin) => ({
  PATH: bin,
  HOME: home,
  USERPROFILE: home,
  XDG_CACHE_HOME: home,
  LOCALAPPDATA: home,
  ProgramFiles: undefined,
  'ProgramFiles(x86)': undefined,
  WEB_MCP_CHROME: undefined,
});

// The environment in which a Node process, and each one it starts, writes a file `log` when it opens a connection.
export const networkGuardEnv = (log) => {
  const code = `import { appendFileSync } from 'node:fs';
import net from 'node:net';
net.Socket.prototype.connect = () => {
  appendFileSync(process.env.NETWORK_LOG, 'a connection\\n');
  throw new Error('no network in this test');
};`;
  return { NETWORK_LOG: log, NODE_OPTIONS: `--import=data:text/javascript,${encodeURIComponent(code)}` };
};
