---
name: testing
description: "C#/.NET only. Running, writing, filtering and analyzing .NET tests (MSTest, xUnit, NUnit, TUnit), coverage, test smells, test framework migrations. Index of Microsoft's .NET skills for these."
paths:
  - "**/*.cs"
  - "**/*.csproj"
  - "**/*.sln"
  - "**/*.slnx"
  - "**/*.props"
  - "**/*.targets"
  - "**/*.razor"
  - "**/*.xaml"
  - "**/global.json"
---

# C#/.NET skills: testing

Microsoft's .NET skills for this area (vendored from dotnet/skills). Pick the one that matches the task, read its
SKILL.md with the Read tool, and follow it. When a skill names another skill, read
`${CLAUDE_PLUGIN_ROOT}/library/<that-name>/SKILL.md`.

| Skill | Use for | Path |
| --- | --- | --- |
| dotnet-test-runner | Use for non-obvious .NET test commands, flags, repository test overlays/entry points, platform detection, or MTP hot reload: MSTest/xUnit/NUnit/TUnit filters, --filter-query, --treenode-filter, TRX,… | `${CLAUDE_PLUGIN_ROOT}/library/dotnet-test-runner/SKILL.md` |
| dotnet-testability | ALWAYS USE for C#/.NET (.cs/.csproj/.sln) testability audits or production seams: locating or replacing DateTime.Now/UtcNow, DateTimeOffset, Task.Delay, File.*, Environment.*, Guid, Random,… | `${CLAUDE_PLUGIN_ROOT}/library/dotnet-testability/SKILL.md` |
| migrate-mstest-v1v2-to-v3 | Use this skill before answering or editing whenever an MSTest v1/v2 project is being upgraded or repaired for v3. | `${CLAUDE_PLUGIN_ROOT}/library/migrate-mstest-v1v2-to-v3/SKILL.md` |
| migrate-mstest-v3-to-v4 | Use this skill before answering, planning, or editing any MSTest 3.x-to-4.x upgrade or post-upgrade failure. | `${CLAUDE_PLUGIN_ROOT}/library/migrate-mstest-v3-to-v4/SKILL.md` |
| migrate-nunit-to-mstest | Convert .NET tests from NUnit 3/4 to MSTest v4 while preserving VSTest or MTP. | `${CLAUDE_PLUGIN_ROOT}/library/migrate-nunit-to-mstest/SKILL.md` |
| migrate-runsettings-to-testconfig | Converts a .NET test project's .runsettings file to testconfig.json for Microsoft.Testing.Platform (MTP). | `${CLAUDE_PLUGIN_ROOT}/library/migrate-runsettings-to-testconfig/SKILL.md` |
| migrate-vstest-to-mtp | Use this skill before answering, planning, or editing whenever .NET tests or CI are switching from VSTest to Microsoft.Testing.Platform (MTP), or an MTP migration behaves differently. | `${CLAUDE_PLUGIN_ROOT}/library/migrate-vstest-to-mtp/SKILL.md` |
| migrate-xunit-to-mstest | Convert .NET tests from xUnit.net v2/v3 to MSTest v4 while preserving VSTest or MTP. | `${CLAUDE_PLUGIN_ROOT}/library/migrate-xunit-to-mstest/SKILL.md` |
| migrate-xunit-to-xunit-v3 | Migrate .NET test projects from xUnit.net v2 to xunit.v3 and fix v3 breaks. | `${CLAUDE_PLUGIN_ROOT}/library/migrate-xunit-to-xunit-v3/SKILL.md` |
| test-authoring | ALWAYS USE before writing, adding, generating, fixing, modernizing, or scaffolding tests — or finding untested source files — in ANY language (.NET/MSTest/xUnit/NUnit, Python/pytest,… | `${CLAUDE_PLUGIN_ROOT}/library/test-authoring/SKILL.md` |
| test-evidence | ALWAYS USE when tagging or classifying tests with traits, proving tests detect a specific code change, or verifying/closing surviving mutation gaps in ANY language: tag, label, categorize, or audit… | `${CLAUDE_PLUGIN_ROOT}/library/test-evidence/SKILL.md` |
| test-review | ALWAYS USE for read-only test quality reviews, audits, or per-test grading in ANY language (C#/.NET, Python/pytest, JS/TS/Jest/Vitest, Java/JUnit, Go, Rust, C++, Ruby, Kotlin, Swift, PowerShell):… | `${CLAUDE_PLUGIN_ROOT}/library/test-review/SKILL.md` |
