const DATA = {
  gate: 'Gate 1',
  title: '/design-feature',
  summary:
    'The design run writes a customer-facing spec and a wired plan, then stops at Gate&nbsp;2; <code>/implement</code> builds it.',
  problem:
    'Runs of /build-feature approve the spec before anyone knows the wiring: in 21 of 44 runs Gate 1 reopened, and 19 of 22 reasons name the plan review. The user and the agent build before they understand the problem.',
  goals: [
    ['G1', 'The wiring is known before the spec is approved.'],
    ['G2', 'A spec reads as what users get, in under one screen per requirement.'],
    ['G3', 'A gate page can be judged in two minutes.'],
  ],
  nongoals: [
    'Building inside the design run (moves to /implement).',
    'A new phase key for parked runs.',
    'Changing /evaluate, /fix or the bundle beyond the rename’s wording.',
  ],
  REQ: [
    [
      'R1',
      'P0',
      'A design run stops at an approved plan.',
      'Given Gate 2 passed, when the run ends, then flow.md shows `phase: execute` and /implement continues it with no new gate.',
    ],
    [
      'R2',
      'P0',
      'Agents draw the wiring map before the first question.',
      'Given a new run, when Phase 1 ends, then plan.md holds a Design section with entry points, call sites and must-not-change behaviour, each with file:line.',
    ],
    [
      'R3',
      'P0',
      'The spec says what users get, not how.',
      'Given a written spec, when it is checked, then it has Problem, Goals, Non-goals, Requirements with acceptance criteria and Open questions, and no file paths.',
    ],
    [
      'R4',
      'P0',
      'Each gate shows a page built from spec.md and plan.md.',
      'Given a requirement or decision with no block on the page, when the page renders, then the render fails and names it.',
    ],
    [
      'R5',
      'P1',
      'Decisions and the verdict are asked in chat; the page is read-only.',
      'Given a gate with open decisions, when the page renders, then each shows its options and recommendation with no controls, and the agent asks it in chat.',
    ],
    [
      'R6',
      'P1',
      'Old runs still resume.',
      'Given a flow.md with `flow: feature` from /build-feature, when /design-feature or /implement starts on its slug, then it resumes.',
    ],
  ],
  /* the wiring rows of kind "must not change" */
  MUST: [
    ['plugins/flows/skills/review-code/SKILL.md:83', 'intent = first run not done'],
    ['plugins/flows/skills/tidy/SKILL.md:51', 'remove needs phase done'],
  ],
  /* decisions: the picked answer, or null while it is open (asked in chat) */
  DEC: [
    ['D1', 'Which phase does a run show after Gate 2?', null],
    ['D2', "May our renderer run upstream's figure modules in-process?", null],
    ['D3', "Keep write-spec's Success Metrics and Timeline?", null],
  ],
  /* open questions for the user that no decision already asks (Q1 is asked as D3) */
  askQ: 0,
  files: { add: 4, change: 3, remove: 1 },
  footnote: 'Sample content, written for the mocks only (not the approved spec).',
  GRAPH: {
    aria: 'Flow. You start the wiring map, which feeds /design-feature. It writes spec.md and plan.md, which render the gate page; once approved, /implement builds it. Gone: Execute inside the design run, which moves to /implement.',
    boxes: {
      wire: { t: 'Wiring map', tag: 'new' },
      conductor: { t: '/design-feature', key: true, sub: 'renamed conductor' },
      docs: { t: 'spec.md, plan.md', db: true },
      gate: { t: 'Gate page', tag: 'new' },
      impl: { t: '/implement', sub: 'builds it' },
    },
    gone: {
      t: 'Execute',
      wide: ['inside the design run'],
      col: ['inside the', 'design run'],
      title: 'Gone: Execute inside the design run. Non-goal: building inside the design run (moves to /implement).',
    },
    layouts: {
      /* full: one row left to right, for the whole page width; the gone box sits above the chain */
      full: {
        W: 1740,
        H: 256,
        n: {
          you: [0, 172, 140, 56],
          wire: [240, 150, 220, 100],
          conductor: [560, 150, 220, 100],
          gone: [880, 20, 220, 84],
          docs: [880, 150, 220, 100],
          gate: [1200, 150, 220, 100],
          impl: [1520, 150, 220, 100],
        },
        e: {
          'you-wire': ['M140 200H237', 190, 191, 'middle'],
          'wire-conductor': ['M460 200H557', 510, 191, 'middle'],
          'conductor-docs': ['M780 200H877', 830, 191, 'middle'],
          'docs-gate': ['M1100 200H1197', 1150, 191, 'middle'],
          'gate-impl': ['M1420 200H1517', 1470, 191, 'middle'],
          'conductor-gone': ['M670 150V62H880', 0, 0, '', [775, 62]],
          'gone-impl': ['M1100 62H1630V147', 1365, 53, 'middle'],
        },
      },
      wide: {
        W: 1008,
        H: 352,
        n: {
          you: [0, 64, 128, 56],
          wire: [208, 40, 212, 104],
          conductor: [500, 40, 212, 104],
          gone: [792, 52, 212, 80],
          docs: [208, 244, 212, 104],
          gate: [500, 244, 212, 104],
          impl: [792, 244, 212, 104],
        },
        e: {
          'you-wire': ['M128 92H205', 167, 80, 'middle'],
          'wire-conductor': ['M420 92H497', 460, 80, 'middle'],
          'conductor-docs': ['M606 144V194H314V241', 460, 186, 'middle'],
          'docs-gate': ['M420 296H497', 460, 284, 'middle'],
          'gate-impl': ['M712 296H789', 751, 284, 'middle'],
          'conductor-gone': ['M712 92H789', 0, 0, '', [750, 92]],
          'gone-impl': ['M898 132V241', 910, 192, 'start'],
        },
      },
      col: {
        W: 360,
        H: 472,
        n: {
          you: [48, 2, 132, 34],
          wire: [8, 64, 212, 58],
          conductor: [8, 150, 212, 58],
          gone: [256, 144, 100, 70],
          docs: [8, 236, 212, 58],
          gate: [8, 322, 212, 58],
          impl: [8, 408, 212, 58],
        },
        e: {
          'you-wire': ['M114 36V61', 126, 53, 'start'],
          'wire-conductor': ['M114 122V147', 126, 139, 'start'],
          'conductor-docs': ['M114 208V233', 126, 225, 'start'],
          'docs-gate': ['M114 294V319', 126, 311, 'start'],
          'gate-impl': ['M114 380V405', 126, 397, 'start'],
          'conductor-gone': ['M220 179H253', 0, 0, '', [237, 179]],
          'gone-impl': ['M306 214V437H223', 296, 330, 'end'],
        },
      },
    },
    edges: [
      ['you', 'wire', 'starts', 1],
      ['wire', 'conductor', 'feeds', 2],
      ['conductor', 'docs', 'writes', 2],
      ['docs', 'gate', 'renders', 3],
      ['gate', 'impl', 'approved', 4],
      ['conductor', 'gone', '', 2, 'is-gone'],
      ['gone', 'impl', 'moves to', 4, 'is-moves'],
    ],
    nstep: { you: 0, wire: 1, conductor: 2, docs: 2, gone: 2, gate: 3, impl: 4 },
    steps: [
      { name: 'wiring map', r: 'R2' },
      { name: 'spec and plan', r: 'R3' },
      { name: 'gate page', r: 'R4' },
      { name: '/implement', r: 'R1' },
    ],
  },
};
