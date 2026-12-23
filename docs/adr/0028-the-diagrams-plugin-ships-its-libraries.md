# The diagrams plugin ships its libraries

BPMN pictures and the spec, plan and gate pages were drawn by two skills in two plugins. Each ran `npm ci` into a cache
folder on first use, about 410 MB together, and the pages loaded Mermaid from a CDN whose address held the version, so
Dependabot couldn't update it. Offline, such a page was empty.

Now one shared plugin, `plugins/shared/diagrams/`, draws everything. Its libraries are listed in its `package.json`, a
workspace of the root. The build copies the 19 files they need, unchanged but for the import lines of four, into the
plugin's gitignored `lib/`, and they ship inside both packages, about 19 MB on disk and 3 MB of download. No script on a
user's machine installs or downloads a library. The installed browser draws a page's diagrams when the page is made.

This replaces "downloaded from npm at exact versions and are not shipped" in
[ADR 0020](0020-bpmn-diagrams-come-from-a-process-file.md). The process file stays as it is.

## Considered options

- **Claude Code installs them** from a `package.json` and lockfile at the plugin's root, as it does by itself. Rejected:
  409 MB per plugin version, stopped after 60 seconds, and Codex and Antigravity don't do it.
- **One shared install on first use.** Rejected: still a download by a script.
- **A bundler.** Rejected: copied files draw the same bytes, and a bundler is one more tool whose update changes what
  ships.
- **Everything in flows, or in the default bundle.** Rejected: without flows a machine loses BPMN; the bundle is the
  rules' home, not a drawing tool's.
- **Mermaid inside each page.** Rejected: 5.8 MB a page, and T3 Code sometimes showed it with diagrams missing.

## Consequences

- We hand the libraries on, so their licence texts ship too. What sits inside Mermaid's and bpmn-js's ready-made files is
  listed in one hand-kept file, which an update can make stale. libavoid-js (LGPL) stays a separate, unchanged file.
- An update needs Claude Code 2.1.319 or newer. An older one doesn't install the new dependency, and then loads neither
  flows nor the default bundle until the user installs it.
- The plugin must never have a `package.json` with a lockfile at its built root: Claude Code would install it all.
- The library files stay out of `skills/`: the required skill scan doesn't finish on Mermaid's file.
- Every checkout's `npm ci` takes about 390 MB more.
- A page needs an installed browser to show drawn diagrams; without one it shows their text and the reason.
- The plan parser `glance.mjs` exists twice, in flows and here, because no plugin can read another's files. check-repo
  fails when the two differ.
