// Checks a process file and turns it into BPMN without positions. SKILL.md describes the format.

const MESSAGE = 'messageEventDefinition';
const TIMER = 'timerEventDefinition';
const KINDS = new Map([
  ['start', { tag: 'startEvent' }],
  ['message start', { tag: 'startEvent', definition: MESSAGE }],
  ['timer start', { tag: 'startEvent', definition: TIMER }],
  ['end', { tag: 'endEvent' }],
  ['message end', { tag: 'endEvent', definition: MESSAGE }],
  ['task', { tag: 'task' }],
  ['user', { tag: 'userTask' }],
  ['manual', { tag: 'manualTask' }],
  ['send', { tag: 'sendTask' }],
  ['receive', { tag: 'receiveTask' }],
  ['service', { tag: 'serviceTask' }],
  ['xor', { tag: 'exclusiveGateway' }],
  ['and', { tag: 'parallelGateway' }],
  ['wait', { tag: 'eventBasedGateway' }],
  ['message', { tag: 'intermediateCatchEvent', definition: MESSAGE }],
  ['timer', { tag: 'intermediateCatchEvent', definition: TIMER }],
]);
const ON_STEP = /^(continuing )?(message|timer) on (\S+)$/;
const COLOURS = new Map([
  ['blue', { fill: '#BBDEFB', stroke: '#0D4372' }],
  ['orange', { fill: '#FFE0B2', stroke: '#6B3C00' }],
  ['green', { fill: '#C8E6C9', stroke: '#205022' }],
  ['purple', { fill: '#E1BEE7', stroke: '#5B176D' }],
  ['red', { fill: '#FFCDD2', stroke: '#831311' }],
]);
const DEPARTMENT_COLOURS = ['blue', 'orange', 'green', 'purple'].map((c) => COLOURS.get(c));

const isTask = (step) => /task$/i.test(step.tag);
const isObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);
const isTexts = (value) => Array.isArray(value) && value.every((v) => typeof v === 'string');

// Attribute and text content alike. XML 1.0 has no way to write the other control characters, so they are dropped.
const escape = (text) =>
  text.replace(/[\0-\x08\x0B\x0C\x0E-\x1F￾￿]/g, '').replace(/[&<>"\t\n\r]/g, (c) => `&#${c.charCodeAt(0)};`);

// Keys an object in this valid JSON text has twice; JSON.parse keeps only the last one without a word.
function repeatedKeys(text) {
  const repeated = [];
  const open = [];
  for (const [token, string, colon] of text.matchAll(/("(?:[^"\\]|\\.)*")(\s*:)?|[{}]/g)) {
    if (token === '{') open.push(new Set());
    else if (token === '}') open.pop();
    else if (colon) {
      const key = JSON.parse(string);
      if (open.at(-1).has(key)) repeated.push(key);
      open.at(-1).add(key);
    }
  }
  return repeated;
}

// What is wrong with the file's shape, so the rest can rely on it.
function shapeMistakes(file) {
  if (!isObject(file)) return ['The process file must be an object with "pools".'];
  const mistakes = [];
  const unknownKeys = (object, known, where) => {
    for (const key of Object.keys(object))
      if (!known.includes(key)) mistakes.push(`${where}: unknown key "${key}"; known are ${known.join(', ')}.`);
  };
  const textValues = (object, where) => {
    if (!isObject(object)) return mistakes.push(`${where} must be an object.`);
    for (const [key, value] of Object.entries(object))
      if (typeof value !== 'string') mistakes.push(`${where}: "${key}" must be text.`);
  };
  unknownKeys(file, ['pools', 'messages'], 'The process file');
  if (!isTexts(file.messages ?? [])) mistakes.push('"messages" must be a list of texts like "a > b: Label".');
  if (!Array.isArray(file.pools) || !file.pools.length)
    return [...mistakes, '"pools" must be a list of organisations.'];
  file.pools.forEach((pool, i) => {
    if (!isObject(pool)) return mistakes.push(`Pool ${i + 1} must be an object.`);
    const where = typeof pool.name === 'string' ? `Pool "${pool.name}"` : `Pool ${i + 1}`;
    if (typeof pool.name !== 'string') mistakes.push(`${where} needs a "name".`);
    unknownKeys(pool, ['name', 'steps', 'lanes', 'arrows', 'notes', 'colours'], where);
    if ('steps' in pool === 'lanes' in pool) mistakes.push(`${where} needs either "steps" or "lanes".`);
    else if ('steps' in pool) textValues(pool.steps, `${where}, "steps"`);
    else if (!isObject(pool.lanes)) mistakes.push(`${where}: "lanes" must be an object.`);
    else for (const [lane, steps] of Object.entries(pool.lanes)) textValues(steps, `${where}, lane "${lane}"`);
    if (!isTexts(pool.arrows ?? [])) mistakes.push(`${where}: "arrows" must be a list of texts like "a > b: Label".`);
    textValues(pool.notes ?? {}, `${where}, "notes"`);
    textValues(pool.colours ?? {}, `${where}, "colours"`);
  });
  return mistakes;
}

const splitLabel = (text) => {
  const at = text.indexOf(':');
  return at < 0 ? [text.trim(), ''] : [text.slice(0, at).trim(), text.slice(at + 1).trim()];
};

// `text` is the process file. Returns { xml, colours, mistakes, warnings }: BPMN without positions, each step's
// { fill, stroke } by its BPMN id, and lines that name the step. With mistakes, xml is ''.
export function convert(text) {
  const failed = (mistakes) => ({ xml: '', colours: new Map(), mistakes, warnings: [] });
  text = text.replace(/^﻿/, '');
  let file;
  try {
    file = JSON.parse(text);
  } catch (e) {
    return failed([`Not valid JSON: ${e.message}`]);
  }
  const mistakes = [
    ...repeatedKeys(text).map((key) => `${key}: used twice in the same place.`),
    ...shapeMistakes(file),
  ];
  if (mistakes.length) return failed(mistakes);

  const steps = new Map();
  const departments = [];
  const pools = file.pools.map((pool, poolIndex) => {
    const lanes = Object.entries(pool.lanes ?? { '': pool.steps }).map(([name, laneSteps]) => {
      const department = {
        name,
        steps: [],
        colour: DEPARTMENT_COLOURS[departments.length % DEPARTMENT_COLOURS.length],
      };
      departments.push(department);
      for (const [id, value] of Object.entries(laneSteps)) {
        const [kind, label] = splitLabel(value);
        if (!/^[A-Za-z][\w-]*$/.test(id))
          mistakes.push(`${id}: an id starts with a letter and has only letters, digits, "_" and "-".`);
        if (steps.has(id)) mistakes.push(`${id}: used twice; every step needs its own id.`);
        const onStep = ON_STEP.exec(kind);
        if (!onStep && !KINDS.has(kind)) mistakes.push(`${id}: unknown kind "${kind}".`);
        const step = onStep
          ? {
              tag: 'boundaryEvent',
              definition: onStep[2] === 'message' ? MESSAGE : TIMER,
              host: onStep[3],
              continuing: Boolean(onStep[1]),
            }
          : (KINDS.get(kind) ?? KINDS.get('task')); // an unknown kind is named once, not again by every check below
        steps.set(id, { ...step, id, label, poolIndex, department, in: [], out: [] });
      }
      return department;
    });
    return { ...pool, lanes, flows: [] };
  });
  if (!steps.size) mistakes.push('There are no steps.');

  for (const step of steps.values()) {
    const host = steps.get(step.host);
    if (step.host && !host) mistakes.push(`${step.id}: no such step "${step.host}".`);
    if (host && !isTask(host)) mistakes.push(`${step.id}: "${step.host}" is not a task, so no event can sit on it.`);
    if (host && host.poolIndex !== step.poolIndex)
      mistakes.push(`${step.id}: "${step.host}" is in another organisation.`);
    if (host) step.department = host.department;
    step.department.steps.push(step);
  }

  // The step ids and the label of "a > b > c: Label", or nothing after naming the mistake.
  const chain = (line, isMessage) => {
    const [path, label] = splitLabel(line);
    const ids = path.split('>').map((id) => id.trim());
    const unknown = ids.filter((id) => id && !steps.has(id));
    for (const id of unknown) mistakes.push(`"${line}": no such step "${id}".`);
    if (ids.length < 2 || ids.includes('')) mistakes.push(`"${line}": an arrow needs two steps, like "a > b".`);
    else if (isMessage && ids.length > 2) mistakes.push(`"${line}": a message needs exactly two steps.`);
    else if (!unknown.length) return { ids, label };
  };

  let flows = 0;
  pools.forEach((pool, poolIndex) => {
    for (const line of pool.arrows ?? []) {
      const { ids = [], label } = chain(line) ?? {};
      const outside = ids.filter((id) => steps.get(id).poolIndex !== poolIndex);
      for (const id of outside) mistakes.push(`"${line}": leaves the organisation at "${id}"; use a message for that.`);
      if (outside.length) continue;
      ids.slice(1).forEach((id, i) => {
        const [from, to] = [steps.get(ids[i]), steps.get(id)];
        if (to.tag === 'startEvent' || to.host) mistakes.push(`"${line}": no arrow may lead into "${id}".`);
        if (from.tag === 'endEvent') mistakes.push(`"${line}": no arrow may lead out of "${from.id}", it is an end.`);
        if (from.tag === 'eventBasedGateway' && to.tag !== 'intermediateCatchEvent' && to.tag !== 'receiveTask')
          mistakes.push(`"${line}": "${from.id}" can only wait for a message, timer or receive, not for "${id}".`);
        const flow = { id: `f_${++flows}`, from, to, label: i === ids.length - 2 ? label : '' };
        pool.flows.push(flow);
        from.out.push(flow);
        to.in.push(flow);
      });
    }
    for (const id of [...Object.keys(pool.notes ?? {}), ...Object.keys(pool.colours ?? {})])
      if (steps.get(id)?.poolIndex !== poolIndex)
        mistakes.push(`${id}: no such step in "${pool.name}" for a note or colour.`);
    for (const [id, colour] of Object.entries(pool.colours ?? {}))
      if (!COLOURS.has(colour))
        mistakes.push(`${id}: unknown colour "${colour}"; known are ${[...COLOURS.keys()].join(', ')}.`);
  });

  const messages = [];
  for (const line of file.messages ?? []) {
    const { ids, label } = chain(line, true) ?? {};
    if (!ids) continue;
    const [from, to] = ids.map((id) => steps.get(id));
    if (from.poolIndex === to.poolIndex)
      mistakes.push(`"${line}": a message inside one organisation; use an arrow for that.`);
    if (!isTask(from) && !(from.tag === 'endEvent' && from.definition))
      mistakes.push(`"${line}": "${from.id}" cannot send a message; only tasks and message ends can.`);
    if (!isTask(to) && !(to.tag !== 'endEvent' && to.definition === MESSAGE))
      mistakes.push(`"${line}": "${to.id}" cannot receive a message; only tasks and message events can.`);
    messages.push({ id: `m_${messages.length + 1}`, from, to, label });
  }

  for (const step of steps.values()) {
    if (!step.in.length && step.tag !== 'startEvent' && !step.host) mistakes.push(`${step.id}: nothing leads to it.`);
    if (!step.out.length && step.tag !== 'endEvent') mistakes.push(`${step.id}: leads nowhere and is not an end.`);
  }
  if (mistakes.length) return failed(mistakes);

  const warnings = [...steps.values()]
    .filter((s) => pools.length > 1 && s.definition === MESSAGE && s.tag !== 'endEvent')
    .filter((s) => !messages.some((m) => m.to === s))
    .map((s) => `${s.id}: waits for a message, but no message arrives there.`);

  const colours = new Map();
  for (const step of steps.values()) {
    const own = pools[step.poolIndex].colours ?? {};
    colours.set(`s_${step.id}`, Object.hasOwn(own, step.id) ? COLOURS.get(own[step.id]) : step.department.colour);
  }

  const named = (label) => (label ? ` name="${escape(label)}"` : '');
  const ends = (from, to) => ` sourceRef="s_${from.id}" targetRef="s_${to.id}"`;
  const stepXml = (step) =>
    [
      `<bpmn:${step.tag} id="s_${step.id}"${named(step.label)}`,
      step.host ? ` attachedToRef="s_${step.host}"` : '',
      step.continuing ? ' cancelActivity="false"' : '',
      '>',
      ...step.in.map((f) => `<bpmn:incoming>${f.id}</bpmn:incoming>`),
      ...step.out.map((f) => `<bpmn:outgoing>${f.id}</bpmn:outgoing>`),
      step.definition ? `<bpmn:${step.definition} id="d_${step.id}"/>` : '',
      `</bpmn:${step.tag}>`,
    ].join('');
  const laneXml = (lane, id) =>
    `<bpmn:lane id="${id}"${named(lane.name)}>${lane.steps.map((s) => `<bpmn:flowNodeRef>s_${s.id}</bpmn:flowNodeRef>`).join('')}</bpmn:lane>`;
  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<bpmn:definitions xmlns:bpmn="http://www.omg.org/spec/BPMN/20100524/MODEL" id="definitions" targetNamespace="http://bpmn.io/schema/bpmn">',
    '<bpmn:collaboration id="c_1">',
    ...pools.map((p, i) => `<bpmn:participant id="o_${i}"${named(p.name)} processRef="p_${i}"/>`),
    ...messages.map((m) => `<bpmn:messageFlow id="${m.id}"${named(m.label)}${ends(m.from, m.to)}/>`),
    '</bpmn:collaboration>',
    ...pools.flatMap((pool, i) => [
      `<bpmn:process id="p_${i}" isExecutable="false">`,
      ...(file.pools[i].lanes
        ? ['<bpmn:laneSet id="t_' + i + '">', ...pool.lanes.map((l, j) => laneXml(l, `l_${i}_${j}`)), '</bpmn:laneSet>']
        : []),
      ...pool.lanes.flatMap((lane) => lane.steps.map(stepXml)),
      ...pool.flows.map((f) => `<bpmn:sequenceFlow id="${f.id}"${named(f.label)}${ends(f.from, f.to)}/>`),
      ...Object.entries(pool.notes ?? {}).flatMap(([id, note]) => [
        `<bpmn:textAnnotation id="n_${id}"><bpmn:text>${escape(note)}</bpmn:text></bpmn:textAnnotation>`,
        `<bpmn:association id="a_${id}" associationDirection="None" sourceRef="s_${id}" targetRef="n_${id}"/>`,
      ]),
      '</bpmn:process>',
    ]),
    '</bpmn:definitions>',
  ].join('\n');
  return { xml, colours, mistakes, warnings };
}
