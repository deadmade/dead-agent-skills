# Vendoring a pack

A checklist of the places a new vendored source touches. Tick each or say why not.

## Sync

- [ ] `tools/upstream-sync/src/adapters/<name>.ts` exporting `run(context)`; the transform is where upstream is changed, never the
      copied files. Add an adjacent `<name>.test.mjs` when the transform has logic.
- [ ] An entry in `sources(root)` (`tools/upstream-sync/src/sources.ts`): the adapter, the paths its PR adds, its checks (skill
      counts and the like) and its PR text. The weekly `.github/workflows/sync.yml` runs it with check-repo and the
      skill scan before opening its PR; an adapter that reports new upstream skills (`reportNew`) gets `newSkills`.

## Where it lives

- [ ] Packs the conductors read live at `plugins/flows/packs/<pack>/`, not as a marketplace entry. Only a pack that
      brings tools (a binary, an MCP server, hooks) is its own plugin under `plugins/shared/` or `plugins/opt-in/`,
      with a marketplace entry and `plugin.json`.
- [ ] A pack under `packs/` carries no `plugin.json`: it is a plain resource folder the compiler never loads as a
      plugin (ADR 0015). Its upstream `LICENSE` and `UPSTREAM` stamp sit where its adapter writes them (the pack
      root, or the skill folder for paper-lookup).
- [ ] A pack skill is read by path (`<packs>/<pack>/skills/<name>/SKILL.md`), so add the pack to the **Packs** list in
      `plugins/flows/steps/run-rules.toml` (**Loading skills**).

## Docs and config

- [ ] `THIRD_PARTY.md`: source, license, what is vendored.
- [ ] `AGENTS.md`: add the path to "Vendored content: don't edit".
- [ ] `treefmt.toml`: add the vendored path to `excludes`. The formatters and the flake's hooks both read it from there;
      `.pre-commit-config.yaml` is generated, so don't edit it.

## Checks and wiring

- [ ] `scripts/check-repo.mjs`: it must pass; extend it if the pack adds a new kind of file.
- [ ] Where a conductor overrides or pastes a pack sentence, quote it with a marker,
      `<!-- overrides <pack>/<path inside the pack>: "<sentence>" -->`. `checkOverrides` in `scripts/flows-uses.mjs`
      fails when the pack no longer holds the sentence.
- [ ] Each conductor's `uses:` frontmatter (or a step's `uses`) lists the pack skills it runs; then `node scripts/flows-uses.mjs` regenerates
      flows' `dependencies`, README tree and both native distributions.
- [ ] READMEs (root, flows, the plugin's) and the plugin/marketplace `description`s say what the code now does.
- [ ] `npm test`.

- [ ] Run `npm run build:harnesses` and review both generated trees and root catalogs (gitignored, so they stay out of
      the PR). Never edit generated packages.
