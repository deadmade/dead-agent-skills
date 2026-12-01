// web-mcp's `browser` tool drives agent-browser. Claude Code's web-mcp package carries it (libexec/); Codex gets the
// installer's own download (steps/codex.ts). installAgentBrowser installs its browser with the copy it is given and
// says whether web-mcp's browser window can open. Every failure is a summary line.
import { homedir } from 'node:os';
import { windowProblem } from '../core/binaries.ts';
import { ask, failures } from '../context.ts';
import { findChromeForTesting, searchBrowserWorks } from '../system/browser.ts';
import { errCode, startSync, which } from '../system/proc.ts';
import { log } from '../ui/ui.ts';

// path: the agent-browser to run, or undefined when there is none (then it only warns).
export async function installAgentBrowser(path: string | undefined): Promise<{ path?: string; works: boolean }> {
  if (!path) {
    windowWorks();
    return { works: false };
  }
  // --with-deps runs sudo, so it is offered only while no Chrome for Testing is there, behind its own prompt (default no).
  const deps =
    process.platform === 'linux' &&
    !findChromeForTesting(homedir(), 'linux') &&
    (await ask('Also install the browser system packages (agent-browser install --with-deps, runs sudo)?', false));
  return useAgentBrowser(path, deps);
}

// Runs `agent-browser install` (the browser download) on the copy in use, every run, so a download that failed before
// is retried. works: web-mcp's browser window can open (windowWorks), whether or not the install succeeded (Helium on
// PATH is enough).
function useAgentBrowser(path: string, deps: boolean) {
  const args = deps ? ['install', '--with-deps'] : ['install'];
  log('info', `Running agent-browser ${args.join(' ')}`);
  const run = startSync(path, args, { stdio: 'inherit' });
  if (run.status !== 0)
    failures.push(
      `agent-browser: \`${path} ${args.join(' ')}\` failed (${errCode(run.error) ?? `exit ${run.status}`})`,
    );
  return { path, works: windowWorks() };
}

// Warns when web-mcp's one browser window can't open; returns whether it can.
function windowWorks() {
  const browserRuns = searchBrowserWorks(homedir(), process.platform);
  const problem = windowProblem({
    browserRuns,
    platform: process.platform,
    display: !!(process.env.DISPLAY || process.env.WAYLAND_DISPLAY),
    xvfb: !!which('Xvfb'),
  });
  if (problem) log('warn', problem);
  return browserRuns && !problem;
}
