# Changelog

## [0.8.0](https://github.com/deadmade/dead-agent-skills/compare/v0.7.0...v0.8.0) (2026-12-26)


### Features

* check documents and security with fewer agents in /review-code and mark bugs older than the change ([#299](https://github.com/deadmade/dead-agent-skills/issues/299)) ([bbddd5b](https://github.com/deadmade/dead-agent-skills/commit/bbddd5bad3930eb9b220cc98ef6d5c884eb3f5c5))
* refuse a tool call when /tutor's guard fails, keep Claude's co-author line off commits and add review rules ([#297](https://github.com/deadmade/dead-agent-skills/issues/297)) ([9be6ff9](https://github.com/deadmade/dead-agent-skills/commit/9be6ff9a8c9a9d6171aeb2d06439707200fbbb28))


### Bug Fixes

* count only typed prompts and hide more secrets in /audit-prompts ([#294](https://github.com/deadmade/dead-agent-skills/issues/294)) ([1bb5d91](https://github.com/deadmade/dead-agent-skills/commit/1bb5d91a76c7dfc7afb5d889e964ed0bb131255b))
* do the diagrams follow-ups, from quiet finished pages to clear event names ([#298](https://github.com/deadmade/dead-agent-skills/issues/298)) ([7c47dc0](https://github.com/deadmade/dead-agent-skills/commit/7c47dc0f22b6c6c66ea8b8794d6d60351eb04f26))
* leave the auto-compact window to Claude Code ([#295](https://github.com/deadmade/dead-agent-skills/issues/295)) ([a1434f5](https://github.com/deadmade/dead-agent-skills/commit/a1434f587898fdbad45c2a896ee00b7480efcd05))

## [0.7.0](https://github.com/deadmade/dead-agent-skills/compare/v0.6.96...v0.7.0) (2026-12-23)


### ⚠ BREAKING CHANGES

* remove Context7 and let the flows read library docs through web-mcp ([#292](https://github.com/deadmade/dead-agent-skills/issues/292))
* draw every diagram from one plugin, without a download ([#288](https://github.com/deadmade/dead-agent-skills/issues/288))
* drop Codex, old clean-ups and the parts nobody uses ([#263](https://github.com/deadmade/dead-agent-skills/issues/263))

### Features

* add /audit-prompts, a conductor that audits your typed prompts ([#270](https://github.com/deadmade/dead-agent-skills/issues/270)) ([5efea2e](https://github.com/deadmade/dead-agent-skills/commit/5efea2ea4b02487de712df1545bd2c8b5b4755f8))
* add second-brain as an opt-in MCP plugin ([#277](https://github.com/deadmade/dead-agent-skills/issues/277)) ([27bd9a8](https://github.com/deadmade/dead-agent-skills/commit/27bd9a82d6f73bfa623881cbeb5b4353afb2a49a))
* draw every diagram from one plugin, without a download ([#288](https://github.com/deadmade/dead-agent-skills/issues/288)) ([0e71bec](https://github.com/deadmade/dead-agent-skills/commit/0e71bec76a369193a44a2224c7b11b2489c849ec))
* drop Codex, old clean-ups and the parts nobody uses ([#263](https://github.com/deadmade/dead-agent-skills/issues/263)) ([57f88ce](https://github.com/deadmade/dead-agent-skills/commit/57f88ceda8edb0f0ab8333b12b0193251a4b4611))
* **flows:** /tidy audits instruction files and docs ([#269](https://github.com/deadmade/dead-agent-skills/issues/269)) ([192bbf7](https://github.com/deadmade/dead-agent-skills/commit/192bbf773984a9179e97a6a56e44c40569555d98))
* **flows:** add /factory, a supervisor that runs several tasks at once ([#281](https://github.com/deadmade/dead-agent-skills/issues/281)) ([604bffc](https://github.com/deadmade/dead-agent-skills/commit/604bffc9f9e786ea96bf4b7a29e628fd09e93d5e))
* **flows:** let /evaluate judge claims, tools and ideas ([#286](https://github.com/deadmade/dead-agent-skills/issues/286)) ([626f65e](https://github.com/deadmade/dead-agent-skills/commit/626f65e38f8dd9653a400ee17ddd2cda81fce841))
* **flows:** make the flows much shorter and run the review as an agent ([#283](https://github.com/deadmade/dead-agent-skills/issues/283)) ([b833c1f](https://github.com/deadmade/dead-agent-skills/commit/b833c1f2042d62cf854fa2d74bdeb32b5427b3d7))
* one shared light and dark theme for the pages, pictures and login page ([#268](https://github.com/deadmade/dead-agent-skills/issues/268)) ([e094169](https://github.com/deadmade/dead-agent-skills/commit/e0941698094d515b88fea65a7f743739fcc32ea6))
* remove Context7 and let the flows read library docs through web-mcp ([#292](https://github.com/deadmade/dead-agent-skills/issues/292)) ([f473790](https://github.com/deadmade/dead-agent-skills/commit/f473790d2c46a66770bf43dfeaff732614f8bd06))
* support Codex, Antigravity and opencode ([#284](https://github.com/deadmade/dead-agent-skills/issues/284)) ([6000826](https://github.com/deadmade/dead-agent-skills/commit/6000826d400a33ad7e7f44775099b19f9a2c78bb))


### Bug Fixes

* **deps:** bump the cargo group across 1 directory with 4 updates ([#266](https://github.com/deadmade/dead-agent-skills/issues/266)) ([0e0c415](https://github.com/deadmade/dead-agent-skills/commit/0e0c415e66fee4e3adff75f1101ce6bc6bd9ec19))
* **deps:** bump the cargo group with 2 updates ([#272](https://github.com/deadmade/dead-agent-skills/issues/272)) ([c33e202](https://github.com/deadmade/dead-agent-skills/commit/c33e202a7028159efbb59da151f45829eaf70e11))
* **deps:** bump the cargo group with 3 updates ([#290](https://github.com/deadmade/dead-agent-skills/issues/290)) ([02d9fec](https://github.com/deadmade/dead-agent-skills/commit/02d9fec7c450ac559b1213d00cd576842c7fd585))
* **deps:** bump the diagrams group with 2 updates ([#289](https://github.com/deadmade/dead-agent-skills/issues/289)) ([1141df9](https://github.com/deadmade/dead-agent-skills/commit/1141df93dc4a6aa41653d97af0471aed630133b1))
* **deps:** sync csharp-skills to 33c0c744b09ba5c8c0f73b0ec12cbedbc8806412 ([#273](https://github.com/deadmade/dead-agent-skills/issues/273)) ([3229ed4](https://github.com/deadmade/dead-agent-skills/commit/3229ed4443b0251cbd61fdd1fd76307882f35669))
* **deps:** sync mattpocock-picks to 6634aff3416b6cd9cc6ac825ab68349096ff35eb ([#274](https://github.com/deadmade/dead-agent-skills/issues/274)) ([5d3500e](https://github.com/deadmade/dead-agent-skills/commit/5d3500e644a878b5911be229665fcac9ca7d9bb1))
* **flows:** remind the agent after a compaction to open the flow's files again ([#285](https://github.com/deadmade/dead-agent-skills/issues/285)) ([13b024d](https://github.com/deadmade/dead-agent-skills/commit/13b024d10cc36f4063cc1d5173c7c6563e77dded))
* **flows:** run Claude Code's built-in review in every build and settle six contradictions ([#287](https://github.com/deadmade/dead-agent-skills/issues/287)) ([70e34a2](https://github.com/deadmade/dead-agent-skills/commit/70e34a2abb223f3b30f9c5499e7d4407b1db138b))


### Performance Improvements

* speed up Rust builds and CI, add cargo-deny and mimalloc on musl ([#282](https://github.com/deadmade/dead-agent-skills/issues/282)) ([5eae5d9](https://github.com/deadmade/dead-agent-skills/commit/5eae5d9385f1278a69a292eb5217d88af4667793))
