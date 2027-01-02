# A harder design wins when it names its payoff

The flows leaned to the easy way in their wording: options showed at most their effort, never what more effort pays
back, and builders were told to take the first thing that works. The clearest rework came from choices nobody had shown
the user, such as hand-written SQL. The opposite had happened too: one project came out overengineered.

So a flow now lists every choice that is hard to change later, and recommends the harder option when it names the later
change or harm it saves the user from, with a reason that can be pointed to: the request, the project or its history, or
real harm such as lost data. A guess about what the user might want doesn't count. When such a choice is open and has
more than one sensible way, three agents each draft a design from a different goal (the simplest that works, the one
that makes the next likely changes easy, left out when nothing shows one, and the one you would get if it had been
planned from the start), and another checks what they claim. That happens once per run, for all such choices together.
The rules are in `plugins/flows/references/options.md`.

Every builder follows the same idea, also without a picked design: the simplest way that fits and is easy to change, not
the shortest code. A bug still gets the smallest fix. Ponytail's "first option that fully works", "minimum code" and
"shortest working diff" are replaced in `steps/builder-brief.toml` on purpose, so a ponytail sync must not bring them
back.

Competing designs are mattpocock's Design It Twice. The goals, the scope, the check and the text are our own.

## Considered options

- **Only change the wording that favours the easy way.** Rejected: nobody would be shown the choices that caused the
  rework.
- **One agent that compares the options.** Rejected by the user in favour of competing designs, as long as they run only
  for big choices.
- **One round of designs per choice.** Rejected: the choices depend on each other, and the agents add up.
- **Three designs in every run.** Rejected: small work would get slower for nothing.
- **Scores for options.** Rejected: they make the message longer, not the pick better.

## Consequences

- A run with an open big choice starts up to four more agents.
- Agents judge the reasons, and can still be wrong. The user sees what the check couldn't confirm.
- A supervised `/factory` run may fix a "too easy" finding without asking. The pull request shows it.
- What a good choice is stands in options.md and, for builders, in `builder-brief.toml`. `deviations.toml`,
  `gate-1.md`, `plan-review.md` and `lenses.md` point to options.md, and `plan-shape.toml` carries the `Big choice:`
  lines into the plan. They have to change together, or one of them pulls the other way again.
