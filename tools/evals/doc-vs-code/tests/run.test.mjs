import { test } from 'node:test';
import assert from 'node:assert/strict';
import { claudeEnv } from '../run.mjs';

test('the claude under test keeps the login and drops the calling session and the repo paths', () => {
  const login = {
    PATH: '/bin',
    HOME: '/home/u',
    ANTHROPIC_API_KEY: 'key',
    CLAUDE_CODE_OAUTH_TOKEN: 'oauth',
    GITHUB_TOKEN: 'gh',
  };
  const session = {
    CLAUDECODE: '1',
    CLAUDE_EFFORT: 'high',
    CLAUDE_PID: '42',
    OLDPWD: '/repo',
    PWD: '/repo',
    out: '/repo/outputs/out',
    dev: '/repo/outputs/dev',
    DIRENV_DIR: '-/repo',
    DIRENV_FILE: '/repo/.envrc',
    CLAUDE_CODE_ENTRYPOINT: 'cli',
    CLAUDE_CODE_CHILD_NOTES_DIR: '/notes',
    CLAUDE_CODE_MESSAGING_TOKEN: 'session',
    CLAUDE_AGENT_SDK_VERSION: '1.0',
  };
  assert.deepEqual(claudeEnv({ ...login, ...session }), login);
});
