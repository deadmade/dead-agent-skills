import pathlib
def sub(path, pairs):
    p = pathlib.Path(path); t = p.read_text()
    for a, b in pairs:
        assert t.count(a) == 1, (path, a); t = t.replace(a, b)
    p.write_text(t)
sub('docs/adr/0024-one-theme-file-with-a-generated-copy-per-part.md', [
 ("login page) and the installer's terminal colours take their look from one **Theme**, `tools/theme/theme.json`. Plugins\ncan't",
  "login page) take their look from one **Theme**, `tools/theme/theme.json`. Plugins can't"),
 ("bpmn-js take hex colours only. So `scripts/theme.mjs` writes", "bpmn-js take hex colours only. So `scripts/theme-copies.mjs` writes"),
 ("files: change the theme file and run the script, never a copy.",
  "files: change the theme file and run the script, never a copy. The installer takes no copy: a terminal has no exact\ncolours, so it only uses the terminal's blue as its accent."),
 ("edits four files in two\n  languages", "edits three files in two\n  languages"),
 ("- Five generated files are committed;", "- Three generated files are committed;"),
])
sub('GLOSSARY.md', [("The one set of colours, fonts and sizes, in a light and a dark form,", "The one set of colours in a light and a dark form, and fonts,")])
sub('docs/features/shared-theme/plan.md', [
 ("+ docs/adr/0024-one-theme-file-with-a-generated-copy-per-part.md  why there are copies", "~ docs/adr/0024-one-theme-file-with-a-generated-copy-per-part.md  why there are copies"),
 ("- Create: `docs/adr/0024-one-theme-file-with-a-generated-copy-per-part.md`", "- Modify: `docs/adr/0024-one-theme-file-with-a-generated-copy-per-part.md`"),
])
