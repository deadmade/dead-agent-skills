# Changelog

## [0.8.0](https://github.com/deadmade/dead-agent-skills/compare/v0.7.0...v0.8.0) (2027-01-02)


### Features

* check a design against the code before its approval, and make builds notice newer code ([#317](https://github.com/deadmade/dead-agent-skills/issues/317)) ([697b853](https://github.com/deadmade/dead-agent-skills/commit/697b85390a033adba01fce60ff0f16c833cf8595))
* check documents and security with fewer agents in /review-code and mark bugs older than the change ([#299](https://github.com/deadmade/dead-agent-skills/issues/299)) ([bbddd5b](https://github.com/deadmade/dead-agent-skills/commit/bbddd5bad3930eb9b220cc98ef6d5c884eb3f5c5))
* let Claude Code uninstall dropped plugins, name the version an update reached and pass proxies on in Codex ([#305](https://github.com/deadmade/dead-agent-skills/issues/305)) ([d035c8f](https://github.com/deadmade/dead-agent-skills/commit/d035c8ff39914ef81369381ac22f670abeb58801))
* make rows wait for late lists and keep prices whole, and teach shop Galaxus, idealo and price timelines ([#318](https://github.com/deadmade/dead-agent-skills/issues/318)) ([63b6e16](https://github.com/deadmade/dead-agent-skills/commit/63b6e1681d31beddf911990689f4420db3c88cd1))
* make the flows show big choices and let a harder design win when it pays off ([#323](https://github.com/deadmade/dead-agent-skills/issues/323)) ([73bf6ee](https://github.com/deadmade/dead-agent-skills/commit/73bf6eed6c6f9a8a2dee0890b3be9b90ad3af0b8))
* note which /factory tasks ended, keep /tidy's backups in the project and write research evidence as a list ([#322](https://github.com/deadmade/dead-agent-skills/issues/322)) ([dc5e6dc](https://github.com/deadmade/dead-agent-skills/commit/dc5e6dcc823665f43ac4c14a46512edbe2b2d757))
* refuse a tool call when /tutor's guard fails, keep Claude's co-author line off commits and add review rules ([#297](https://github.com/deadmade/dead-agent-skills/issues/297)) ([9be6ff9](https://github.com/deadmade/dead-agent-skills/commit/9be6ff9a8c9a9d6171aeb2d06439707200fbbb28))
* **web-mcp:** open DOI links and say when a browser session's page is gone ([#293](https://github.com/deadmade/dead-agent-skills/issues/293)) ([bd4c8d1](https://github.com/deadmade/dead-agent-skills/commit/bd4c8d179b3d2bed5f564bd537b877a6d2acfe2c))


### Bug Fixes

* count an analysed failed test as failed in pipeline_view and clear the docs and Azure follow-ups ([#312](https://github.com/deadmade/dead-agent-skills/issues/312)) ([e51b037](https://github.com/deadmade/dead-agent-skills/commit/e51b037816b1b672553dba564658a33b10d9a59a))
* count only typed prompts and hide more secrets in /audit-prompts ([#294](https://github.com/deadmade/dead-agent-skills/issues/294)) ([1bb5d91](https://github.com/deadmade/dead-agent-skills/commit/1bb5d91a76c7dfc7afb5d889e964ed0bb131255b))
* **deps:** bump marked from 18.4.2 to 18.4.4 in the diagrams group ([#301](https://github.com/deadmade/dead-agent-skills/issues/301)) ([1fa469a](https://github.com/deadmade/dead-agent-skills/commit/1fa469aee3ffeb9be4b48f84f65525c340233b9c))
* **deps:** bump the cargo group with 6 updates ([#302](https://github.com/deadmade/dead-agent-skills/issues/302)) ([8a4a2a8](https://github.com/deadmade/dead-agent-skills/commit/8a4a2a8be652656adcd7d7be05bcd44d818154f9))
* **deps:** sync mattpocock-picks to a4351dd7ce7ab86cc94a183efb05abaccbae2470 ([#303](https://github.com/deadmade/dead-agent-skills/issues/303)) ([03aff47](https://github.com/deadmade/dead-agent-skills/commit/03aff47498821fd5b7015fda0eee2df90010c348))
* **deps:** update cargo ([#309](https://github.com/deadmade/dead-agent-skills/issues/309)) ([8e0aded](https://github.com/deadmade/dead-agent-skills/commit/8e0aded46f749c9863fffbc9ccd575316064f11b))
* **deps:** update dependency marked to v18.4.5 ([#314](https://github.com/deadmade/dead-agent-skills/issues/314)) ([436beb8](https://github.com/deadmade/dead-agent-skills/commit/436beb8a86f9ad5797253fee4a9d13a416cc5758))
* do the diagrams follow-ups, from quiet finished pages to clear event names ([#298](https://github.com/deadmade/dead-agent-skills/issues/298)) ([7c47dc0](https://github.com/deadmade/dead-agent-skills/commit/7c47dc0f22b6c6c66ea8b8794d6d60351eb04f26))
* hide logins and tokens in more spellings and ask for a login per host and port ([#313](https://github.com/deadmade/dead-agent-skills/issues/313)) ([2e0e5e4](https://github.com/deadmade/dead-agent-skills/commit/2e0e5e4e577813ebc1d8c67fb600c57d07df289f))
* leave the auto-compact window to Claude Code ([#295](https://github.com/deadmade/dead-agent-skills/issues/295)) ([a1434f5](https://github.com/deadmade/dead-agent-skills/commit/a1434f587898fdbad45c2a896ee00b7480efcd05))
* tell agents to delete the temp folders their tests and scripts create ([#304](https://github.com/deadmade/dead-agent-skills/issues/304)) ([bd7c506](https://github.com/deadmade/dead-agent-skills/commit/bd7c5063d14b4f7c8e2a3b74cd69eaa9d10ae6fc))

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
