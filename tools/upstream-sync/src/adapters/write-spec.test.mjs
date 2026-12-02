import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dropConnectorsLink } from './write-spec.ts';

// Upstream product-management/skills/write-spec/SKILL.md:1-11 at 0f94653, plus one later sentence.
const HEAD = `---
name: write-spec
description: Write a feature spec or PRD from a problem statement or feature idea.
argument-hint: "<feature or problem statement>"
---

# Write Spec

> If you see unfamiliar placeholders or need to check which tools are connected, see [CONNECTORS.md](../../CONNECTORS.md).

Write a feature specification or product requirements document (PRD).
`;
const BODY = `
If these tools are not connected, work entirely from what the user provides.
`;
const STRIPPED = `---
name: write-spec
description: Write a feature spec or PRD from a problem statement or feature idea.
argument-hint: "<feature or problem statement>"
---

# Write Spec

Write a feature specification or product requirements document (PRD).
`;

test('dropConnectorsLink drops the CONNECTORS.md line and the blank line after it, nothing else', () => {
  assert.equal(dropConnectorsLink(HEAD + BODY), STRIPPED + BODY);
});

test('dropConnectorsLink is idempotent', () => {
  assert.equal(dropConnectorsLink(STRIPPED + BODY), STRIPPED + BODY);
});

test('dropConnectorsLink refuses a CONNECTORS.md mention it cannot remove', () => {
  assert.equal(dropConnectorsLink(STRIPPED + '\nSee CONNECTORS.md for the tool list.\n'), null);
});
