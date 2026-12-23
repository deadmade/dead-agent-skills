// The shapes shared by the loader, the schemas and the target emitters.
export type TargetId = 'claude-code' | 'codex-antigravity';

// Neutral hook events. A target maps each to a native event.
export const HOOK_EVENTS = [
  'session.started',
  'session.compacted',
  'session.ended',
  'prompt.submitted',
  'turn.finished',
  'subagent.started',
  'subagent.stopped',
  'permission.requested',
  'permission.prompted',
  'question.asked',
  'question.answered',
  'question.failed',
  'notification.received',
  'notification.any',
  'tool.starting',
  'tool.completed',
] as const;
export type HookEvent = (typeof HOOK_EVENTS)[number];

// Neutral tool names for hook matchers. `*` matches every tool.
export const HOOK_TOOLS = [
  '*',
  'shell',
  'search',
  'file.read',
  'file.find',
  'file.write',
  'file.edit',
  'ask-user',
] as const;
export type HookTool = (typeof HOOK_TOOLS)[number];

export interface Hook {
  event: HookEvent;
  // Exactly one of the three ways to run something.
  script?: string; // a node script inside the plugin
  command?: string[]; // an executable on PATH and its arguments
  http?: string; // a local endpoint that receives the payload
  args?: string[]; // extra arguments for `script`
  tools?: HookTool[]; // for tool.starting / tool.completed
  background: boolean;
  timeoutSeconds?: number;
}

export interface ConfigField {
  type: 'string' | 'boolean';
  title: string;
  description?: string;
  default?: string | boolean;
  sensitive?: boolean;
  required?: boolean;
  env?: string; // environment variable that carries this setting where the harness has no prompt for it
}
export interface McpServer {
  command?: string;
  args?: string[];
  url?: string;
  headers?: Record<string, string>;
  env?: Record<string, string>;
  oauth?: { clientId: string; callbackPort: number; scopes?: string }; // a pre-registered OAuth client of the server
}
export interface Dependency {
  name: string;
  marketplace?: string;
}

export interface Manifest {
  description: string;
  author?: { name: string; url?: string; email?: string };
  homepage?: string;
  license?: string;
  keywords?: string[];
  dependencies: Dependency[];
  config: Record<string, ConfigField>;
  mcpServers: Record<string, McpServer>;
  hooks?: string;
}

export interface CatalogEntry {
  name: string;
  source: string;
  resources: string[];
  dependencies: string[];
}

export interface Plugin {
  name: string;
  description: string;
  source: string;
  dir: string; // absolute path of the plugin directory
  resources: string[];
  dependencies: string[];
  manifest: Manifest;
  hooks: Hook[];
  hooksDescription?: string;
}
