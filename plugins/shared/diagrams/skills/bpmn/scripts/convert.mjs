// Checks a process file and turns it into BPMN without positions. SKILL.md describes the format.

import { COLOURS } from '../../../scripts/theme.mjs';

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
const isKind = (kind) => KINDS.has(kind) || ON_STEP.test(kind);
const DEPARTMENT_COLOURS = ['blue', 'orange', 'green', 'purple'].map((c) => COLOURS[c]);

const isTask = (step) => /task$/i.test(step.tag);
const isObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);
const isTexts = (value) => Array.isArray(value) && value.every((v) => typeof v === 'string');

// Attribute and text content alike. XML 1.0 has no way to write the other control characters, so they are dropped.
const escape = (text) =>
  text.replace(/[\0-\x08\x0B\x0C\x0E-\x1F￾￿]/g, '').replace(/[&<>"\t\n\r]/g, (c) => `&#${c.charCodeAt(0)};`);

// Where an object in this valid JSON text has a key twice, as the path to that key; JSON.parse keeps only the last one
// without a word.
function repeatedKeys(text) {
  const repeated = [];
  const open = []; // the objects ({ keys, at: key }) and lists ({}) around the current place
  for (const [token, string, colon] of text.matchAll(/("(?:[^"\\]|\\.)*")(\s*:)?|[{}[\]]/g)) {
    const inner = open.at(-1);
    if (token === '{') open.push({ keys: new Set() });
    else if (token === '[') open.push({});
    else if (token === '}' || token === ']') open.pop();
    else if (colon) {
      inner.at = JSON.parse(string);
      if (inner.keys.has(inner.at)) repeated.push(open.map((o) => o.at));
      inner.keys.add(inner.at);
    }
  }
  return repeated;
}

// Whether a value in the wrong place holds steps, departments or organisations, so that their ids are missing
// elsewhere. A single step written as an object is none: its label is no kind.
const holdsSteps = (value) => {
  if (typeof value !== 'object') return false;
  const values = Object.values(value ?? {});
  const texts = values.filter((v) => typeof v === 'string');
  return values.some(isObject) || (texts.length > 0 && texts.every((v) => isKind(splitLabel(v)[0])));
};

// What is wrong with the file's shape, and what could be read: { mistakes, stepsRead, pools, messages }, without pools
// when there is nothing to go on with. What has the wrong type is dropped, except a step: its id is still known.
// `stepsRead` and each pool's `arrowsRead` say whether something that is missing is really not in the file.
function shapeMistakes(file) {
  if (!isObject(file)) return { mistakes: ['The process file must be an object with "pools".'] };
  const mistakes = [];
  let stepsRead = true;
  // Returns the values of the unknown keys.
  const unknownKeys = (object, known, where) => {
    const unknown = Object.keys(object).filter((key) => !known.includes(key));
    for (const key of unknown) mistakes.push(`${where}: unknown key "${key}"; known are ${known.join(', ')}.`);
    const values = unknown.map((key) => object[key]);
    if (values.some(holdsSteps)) stepsRead = false;
    return values;
  };
  const texts = (list, message) => {
    if (!isTexts(list)) mistakes.push(message);
    return Array.isArray(list) ? list.filter((v) => typeof v === 'string') : [];
  };
  const textValues = (object, where) => {
    if (!isObject(object)) {
      mistakes.push(`${where} must be an object.`);
      return {};
    }
    const read = [];
    for (const [key, value] of Object.entries(object))
      if (typeof value === 'string') read.push([key, value]);
      else mistakes.push(`${where}: "${key}" must be text.`);
    return Object.fromEntries(read);
  };
  const stepValues = (object, where) => {
    textValues(object, where);
    if (!isObject(object) || Object.values(object).some(holdsSteps)) stepsRead = false;
    return isObject(object) ? object : {};
  };
  const unknownInFile = unknownKeys(file, ['pools', 'messages'], 'The process file');
  const besidePools = unknownInFile.filter((v) => isObject(v) || Array.isArray(v));
  const messages = texts(file.messages ?? [], '"messages" must be a list of texts like "a > b: Label".');
  if (!Array.isArray(file.pools) || !file.pools.length)
    return { mistakes: [...mistakes, '"pools" must be a list of organisations.'] };
  const pools = file.pools.map((pool, i) => {
    if (!isObject(pool)) {
      mistakes.push(`Pool ${i + 1} must be an object.`);
      stepsRead = false;
      return { name: `Pool ${i + 1}`, steps: {}, arrows: [], notes: {}, colours: {} };
    }
    const named = typeof pool.name === 'string';
    const where = named ? `Pool "${pool.name}"` : `Pool ${i + 1}`;
    if (!named) mistakes.push(`${where} needs a "name".`);
    const unknown = unknownKeys(pool, ['name', 'steps', 'lanes', 'arrows', 'notes', 'colours'], where);
    const read = { name: named ? pool.name : where, steps: {} };
    if ('steps' in pool === 'lanes' in pool) {
      mistakes.push(`${where} needs either "steps" or "lanes".`);
      stepsRead = false;
    } else if ('steps' in pool) read.steps = stepValues(pool.steps, `${where}, "steps"`);
    else if (!isObject(pool.lanes)) {
      mistakes.push(`${where}: "lanes" must be an object.`);
      stepsRead = false;
    } else {
      const lanes = Object.entries(pool.lanes);
      read.lanes = Object.fromEntries(lanes.map(([lane, s]) => [lane, stepValues(s, `${where}, lane "${lane}"`)]));
    }
    read.arrows = texts(pool.arrows ?? [], `${where}: "arrows" must be a list of texts like "a > b: Label".`);
    // Without "arrows" they may stand under any of these; beside "arrows" more of them, where one has a ">".
    const inSteps = Object.values(read.lanes ?? [read.steps]).flatMap(Object.values);
    const misplaced = [...unknown, ...inSteps.filter(Array.isArray)];
    read.arrowsRead =
      (pool.arrows ?? null) === null
        ? !misplaced.length && !besidePools.length
        : isTexts(pool.arrows) && !misplaced.some((v) => JSON.stringify(v).includes('>'));
    read.notes = textValues(pool.notes ?? {}, `${where}, "notes"`);
    read.colours = textValues(pool.colours ?? {}, `${where}, "colours"`);
    return read;
  });
  return { mistakes, stepsRead, pools, messages };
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
  const repeated = repeatedKeys(text);
  const shape = shapeMistakes(file);
  const mistakes = [...repeated.map((path) => `${path.at(-1)}: used twice in the same place.`), ...shape.mistakes];
  if (!shape.pools) return failed(mistakes);

  // The path to a step's id is pools, 0, steps, id or pools, 0, lanes, name, id. A note's or colour's key is an id too,
  // and hides no step.
  const isStepId = ({ length, 2: map }) => (length === 4 && map === 'steps') || (length === 5 && map === 'lanes');
  const isExtra = ({ length, 2: map }) => length === 4 && (map === 'notes' || map === 'colours');
  const repeatedSteps = new Set(repeated.filter(isStepId).map((path) => path.at(-1)));
  const stepsRead = shape.stepsRead && repeated.every((path) => isStepId(path) || isExtra(path));

  const steps = new Map();
  const departments = [];
  const pools = shape.pools.map((pool, poolIndex) => {
    const lanes = Object.entries(pool.lanes ?? { '': pool.steps }).map(([name, laneSteps]) => {
      const department = {
        name,
        steps: [],
        colour: DEPARTMENT_COLOURS[departments.length % DEPARTMENT_COLOURS.length],
      };
      departments.push(department);
      for (const [id, value] of Object.entries(laneSteps)) {
        if (!/^[A-Za-z][\w-]*$/.test(id))
          mistakes.push(`${id}: an id starts with a letter and has only letters, digits, "_" and "-".`);
        const other = steps.get(id);
        if (other) mistakes.push(`${id}: used twice; every step needs its own id.`);
        const [kind, label] = typeof value === 'string' ? splitLabel(value) : [];
        const onStep = ON_STEP.exec(kind);
        if (kind !== undefined && !isKind(kind)) mistakes.push(`${id}: unknown kind "${kind}".`);
        const role = onStep
          ? {
              tag: 'boundaryEvent',
              definition: onStep[2] === 'message' ? MESSAGE : TIMER,
              host: onStep[3],
              continuing: Boolean(onStep[1]),
            }
          : KINDS.get(kind);
        // Without a sure role a step has no tag, and the checks below say nothing about its role or its arrows.
        const step = other || repeatedSteps.has(id) ? {} : role;
        const poolIndexes = [...(other?.poolIndexes ?? []), poolIndex];
        steps.set(id, { ...step, id, label, poolIndex, poolIndexes, department, in: [], out: [] });
      }
      return department;
    });
    return { ...pool, lanes, flows: [] };
  });
  if (!steps.size && stepsRead) mistakes.push('There are no steps.');

  for (const step of steps.values()) {
    const host = steps.get(step.host);
    if (step.host && !host && stepsRead) mistakes.push(`${step.id}: no such step "${step.host}".`);
    if (host?.tag && !isTask(host))
      mistakes.push(`${step.id}: "${step.host}" is not a task, so no event can sit on it.`);
    if (host && !host.poolIndexes.includes(step.poolIndex))
      mistakes.push(`${step.id}: "${step.host}" is in another organisation.`);
    if (host) step.department = host.department;
    step.department.steps.push(step);
  }

  // The step ids and the label of "a > b > c: Label", or nothing after naming the mistake.
  const chain = (line, isMessage) => {
    const [path, label] = splitLabel(line);
    const ids = path.split('>').map((id) => id.trim());
    const unknown = ids.filter((id) => id && !steps.has(id));
    if (stepsRead) for (const id of unknown) mistakes.push(`"${line}": no such step "${id}".`);
    if (ids.length < 2 || ids.includes('')) mistakes.push(`"${line}": an arrow needs two steps, like "a > b".`);
    else if (isMessage && ids.length > 2) mistakes.push(`"${line}": a message needs exactly two steps.`);
    else if (!unknown.length) return { ids, label };
  };

  let flows = 0;
  pools.forEach((pool, poolIndex) => {
    for (const line of pool.arrows) {
      const { ids, label } = chain(line) ?? {};
      const outside = (ids ?? []).filter((id) => !steps.get(id).poolIndexes.includes(poolIndex));
      for (const id of outside) mistakes.push(`"${line}": leaves the organisation at "${id}"; use a message for that.`);
      if (!ids || outside.length) {
        pool.arrowsRead = false;
        // The arrow may belong to the organisation of a step it names.
        for (const id of splitLabel(line)[0].split('>'))
          for (const i of steps.get(id.trim())?.poolIndexes ?? []) pools[i].arrowsRead = false;
        continue;
      }
      ids.slice(1).forEach((id, i) => {
        const [from, to] = [steps.get(ids[i]), steps.get(id)];
        if (to.tag === 'startEvent' || to.host) mistakes.push(`"${line}": no arrow may lead into "${id}".`);
        if (from.tag === 'endEvent') mistakes.push(`"${line}": no arrow may lead out of "${from.id}", it is an end.`);
        if (from.tag === 'eventBasedGateway' && to.tag && !['intermediateCatchEvent', 'receiveTask'].includes(to.tag))
          mistakes.push(`"${line}": "${from.id}" can only wait for a message, timer or receive, not for "${id}".`);
        const flow = { id: `f_${++flows}`, from, to, label: i === ids.length - 2 ? label : '' };
        pool.flows.push(flow);
        from.out.push(flow);
        to.in.push(flow);
      });
    }
    for (const id of [...Object.keys(pool.notes), ...Object.keys(pool.colours)])
      if (stepsRead && !steps.get(id)?.poolIndexes.includes(poolIndex))
        mistakes.push(`${id}: no such step in "${pool.name}" for a note or colour.`);
    for (const [id, colour] of Object.entries(pool.colours))
      if (!Object.hasOwn(COLOURS, colour))
        mistakes.push(`${id}: unknown colour "${colour}"; known are ${Object.keys(COLOURS).join(', ')}.`);
  });

  const messages = [];
  for (const line of shape.messages) {
    const { ids, label } = chain(line, true) ?? {};
    if (!ids) continue;
    const [from, to] = ids.map((id) => steps.get(id));
    if ([...from.poolIndexes, ...to.poolIndexes].every((i) => i === from.poolIndex))
      mistakes.push(`"${line}": a message inside one organisation; use an arrow for that.`);
    if (from.tag && !isTask(from) && !(from.tag === 'endEvent' && from.definition))
      mistakes.push(`"${line}": "${from.id}" cannot send a message; only tasks and message ends can.`);
    if (to.tag && !isTask(to) && !(to.tag !== 'endEvent' && to.definition === MESSAGE))
      mistakes.push(`"${line}": "${to.id}" cannot receive a message; only tasks and message events can.`);
    messages.push({ id: `m_${messages.length + 1}`, from, to, label });
  }

  for (const step of steps.values()) {
    if (!step.tag || !stepsRead || !pools[step.poolIndex].arrowsRead) continue;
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
    const own = pools[step.poolIndex].colours;
    colours.set(`s_${step.id}`, Object.hasOwn(own, step.id) ? COLOURS[own[step.id]] : step.department.colour);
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
      ...(shape.pools[i].lanes
        ? ['<bpmn:laneSet id="t_' + i + '">', ...pool.lanes.map((l, j) => laneXml(l, `l_${i}_${j}`)), '</bpmn:laneSet>']
        : []),
      ...pool.lanes.flatMap((lane) => lane.steps.map(stepXml)),
      ...pool.flows.map((f) => `<bpmn:sequenceFlow id="${f.id}"${named(f.label)}${ends(f.from, f.to)}/>`),
      ...Object.entries(pool.notes).flatMap(([id, note]) => [
        `<bpmn:textAnnotation id="n_${id}"><bpmn:text>${escape(note)}</bpmn:text></bpmn:textAnnotation>`,
        `<bpmn:association id="a_${id}" associationDirection="None" sourceRef="s_${id}" targetRef="n_${id}"/>`,
      ]),
      '</bpmn:process>',
    ]),
    '</bpmn:definitions>',
  ].join('\n');
  return { xml, colours, mistakes, warnings };
}
