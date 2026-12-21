// Installs the bpmn and diagrams packages into the user cache, one after the other, so the node test files find them
// ready. On CI a failed install fails the run; elsewhere it is only reported, and the tests that need it stand down.
import { packagesFolder } from '../plugins/default/skills/bpmn/scripts/draw.mjs';
import { parserFolder } from '../plugins/flows/skills/diagrams/scripts/check.mjs';

// Offline, npm's default retries take about 80 s; without CI fail fast unless the caller chose.
if (!process.env.CI) {
  process.env.npm_config_fetch_retries ??= '0';
  process.env.npm_config_fetch_retry_mintimeout ??= '100';
  process.env.npm_config_fetch_retry_maxtimeout ??= '100';
}

let failed = false;
for (const [name, install] of [
  ['bpmn', packagesFolder],
  ['diagrams', parserFolder],
]) {
  const start = performance.now();
  try {
    await install();
    console.log(`install ${name}  ${((performance.now() - start) / 1000).toFixed(1)} s`);
  } catch (e) {
    failed = true;
    console.log(`install ${name} failed: ${e.message}`);
  }
}
if (failed && process.env.CI) process.exitCode = 1;
