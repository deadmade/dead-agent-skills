# Review instructions

Rules that no check in this repository enforces. AGENTS.md has the reasons and the rest.

## Always check

- A new plugin has an entry in `plugins/catalog.json`. Without one it doesn't ship.
- A new conductor is in the places that **A new conductor** in `docs/components/flows.md` lists.
- A renamed plugin or marketplace is a finding: installs are keyed on these names.
- A moved plugin folder leaves its old path nowhere in the repository.
- README.md, the plugin READMEs and the `description`s still say what the changed code does.
- A crate's `Cargo.toml` takes dependency versions from the workspace and sets none itself.
- A changed vendored file comes with a change to its adapter in `tools/upstream-sync/src/adapters/`, or from the sync.
- What is vendored, or its license, changed: THIRD_PARTY.md changed too.
- `mermaid`, `bpmn-js` or `bpmn-auto-layout` was updated: `plugins/shared/diagrams/licences.txt` was too.
- Code that runs git on a repository of its own drops every `GIT_*` variable; only `GIT_CEILING_DIRECTORIES`, which
  names no repository, may stay.
- No version is changed by hand: release-please does that.

## Do not report

- Problems inside vendored files (`treefmt.toml`'s `excludes` lists them). Name the adapter instead.
- Formatting, lint and type errors: CI checks them.
- Old statements in `docs/features/`, `docs/audits/` and `docs/history.md`: they record what was true then.
