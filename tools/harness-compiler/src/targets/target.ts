import type { HookEvent, HookTool, Plugin, TargetId } from '../model.ts';

export interface NativeEvent {
  event: string;
  matcher?: string;
}
// Everything a target needs to write one plugin.
export interface EmitContext {
  version: string;
  repository: string;
  plugin: Plugin;
  all: Plugin[];
  dest: string; // output directory of this plugin
}
export interface Target {
  id: TargetId;
  // Where the target's plugins are written inside the output (a repository-shaped tree).
  pluginsDir: string;
  // The marketplace at the repository root, and the path from there to the plugins directory.
  marketplaceFile: string;
  marketplacePrefix: string;
  manifestFile: string;
  // What the shared hook code (hooks.ts) needs; a target that writes its own hooks has none of the three.
  // pluginRoot is the installed plugin's folder in this target's own variable.
  pluginRoot?: string;
  events?: Record<HookEvent, NativeEvent>;
  tools?: Record<HookTool, string>;
  // What a shipped Markdown file (a `/` path inside the plugin) writes for the plugin's folder.
  pluginRootIn?(file: string): string;
  // Replaces hooks.ts' rendering of a skill's hooks line.
  renderSkillHooks?(skill: string): string;
  // Files generated for one plugin, after its resources were copied.
  emit(context: EmitContext): void;
  marketplace(plugins: Plugin[], version: string, pluginsPrefix: string): object;
}
