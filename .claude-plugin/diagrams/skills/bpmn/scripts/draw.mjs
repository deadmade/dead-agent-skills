#!/usr/bin/env node
// Draws a process file: node draw.mjs <name>.process.json writes <name>.bpmn and <name>.png beside it.
import { readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { layoutProcess } from '../../../lib/bpmn-auto-layout.mjs';
import { BpmnModdle } from '../../../lib/bpmn-moddle.mjs';
import { AvoidLib } from '../../../lib/libavoid.mjs';
import { routeArrows } from './arrows.mjs';
import { convert } from './convert.mjs';
import { takePictures } from './picture.mjs';

const VIEWER = join(import.meta.dirname, '../../../lib/bpmn-navigated-viewer.production.min.js');
const SUFFIX = '.process.json';
const ARRANGEMENTS = 10;

// shortcut: over 100 steps get one try, because another can take the layout library over a minute, and close to 100 can
// get fewer than ten, depending on the machine's speed; matters once the library is faster or such diagrams are common.
export const triesFor = (steps) => (steps > 100 ? 1 : ARRANGEMENTS);

// The process file with the steps inside each department and the arrows in another order, which the layout library
// draws differently. Organisations and departments keep their order, and with it the ids convert gives them.
function shuffled({ pools, messages }, random) {
  const shuffle = (list) => {
    const left = [...list];
    return list.map(() => left.splice(Math.floor(random() * left.length), 1)[0]);
  };
  const mixed = (steps) => Object.fromEntries(shuffle(Object.entries(steps)));
  return {
    pools: pools.map((pool) => ({
      ...pool,
      ...(pool.lanes
        ? { lanes: Object.fromEntries(Object.entries(pool.lanes).map(([name, steps]) => [name, mixed(steps)])) }
        : { steps: mixed(pool.steps) }),
      arrows: shuffle(pool.arrows ?? []),
    })),
    messages,
  };
}

export async function draw(path) {
  if (!path?.endsWith(SUFFIX)) throw new Error(`Not a process file: ${path}. Its name must end in ${SUFFIX}.`);
  const text = readFileSync(path, 'utf8');
  const { xml, colours: stepColours, mistakes, warnings } = convert(text);
  if (mistakes.length) throw new Error(mistakes.join('\n'));
  for (const warning of warnings) console.log(`Warning: ${warning}`);

  await AvoidLib.load();
  const moddle = new BpmnModdle();
  const arrange = async (unplaced) => {
    const { rootElement: definitions, elementsById: byId } = await moddle.fromXML(unplaced);
    const leftOut = [];
    const listsWith = ({ $parent, sourceRef, targetRef }) => [
      $parent.flowElements,
      sourceRef.outgoing,
      targetRef.incoming,
    ];
    for (let source = unplaced; !definitions.diagrams?.length;) {
      try {
        definitions.diagrams = (await moddle.fromXML((await layoutProcess(source)).xml)).rootElement.diagrams;
      } catch (e) {
        // The library gives up on a process when it finds no way for one arrow. All arrows are drawn again below, so it
        // can place the boxes without that one.
        if (e.code !== 'ROUTING_FAILED') throw e;
        const flow = byId[e.elementId];
        leftOut.push(flow);
        for (const list of listsWith(flow)) list.splice(list.indexOf(flow), 1);
        source = (await moddle.toXML(definitions)).xml;
      }
    }
    const { plane } = definitions.diagrams[0];
    for (const di of [plane, ...plane.planeElement]) di.bpmnElement = byId[di.bpmnElement.id] ?? di.bpmnElement;
    for (const flow of leftOut) {
      for (const list of listsWith(flow)) list.push(flow);
      const length = 7 * (flow.name?.length ?? 0);
      const bounds = moddle.create('dc:Bounds', { width: Math.min(90, length), height: 14 * Math.ceil(length / 80) });
      const label = length ? moddle.create('bpmndi:BPMNLabel', { bounds }) : undefined;
      plane.planeElement.push(moddle.create('bpmndi:BPMNEdge', { id: `${flow.id}_di`, bpmnElement: flow, label }));
    }
    return { definitions, ...routeArrows(definitions, AvoidLib.getInstance()) };
  };

  // Numbers from a fixed seed, so the same file always gives the same diagram.
  let seed = 1;
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const file = JSON.parse(text.replace(/^\uFEFF/, ''));
  const started = performance.now();
  let best;
  const tries = triesFor(stepColours.size);
  for (let i = 0; i < tries; i++) {
    if (best && performance.now() - started > 30_000) break;
    const next = await arrange(i ? convert(JSON.stringify(shuffled(file, random))).xml : xml);
    if (!best || next.score < best.score) best = next;
  }

  const { definitions, messy } = best;
  const { planeElement: drawn } = definitions.diagrams[0].plane;
  // The library may place organisations in another order than the file's. Colours go by the drawn order, so that
  // neighbours differ.
  const top = (i) => drawn.find((di) => di.bpmnElement.id === `o_${i}`).bounds.y;
  const order = file.pools.map((_, i) => i).sort((a, b) => top(a) - top(b));
  const { colours } = convert(JSON.stringify({ ...file, pools: order.map((i) => file.pools[i]) }));
  definitions.$attrs['xmlns:bioc'] = 'http://bpmn.io/schema/bpmn/biocolor/1.0';
  definitions.$attrs['xmlns:color'] = 'http://www.omg.org/spec/BPMN/non-normative/color/1.0';
  for (const shape of drawn) {
    const colour = colours.get(shape.bpmnElement.id);
    if (!colour) continue;
    shape.$attrs['bioc:fill'] = shape.$attrs['color:background-color'] = colour.fill;
    shape.$attrs['bioc:stroke'] = shape.$attrs['color:border-color'] = colour.stroke;
  }
  const base = path.slice(0, -SUFFIX.length);
  const bpmn = (await moddle.toXML(definitions, { format: true })).xml;
  writeFileSync(`${base}.bpmn`, bpmn);
  console.log(`Wrote ${base}.bpmn`);
  if (messy.length) console.log(['Look at these arrows:', ...messy].join('\n  '));
  try {
    console.log(['Open and look at:', ...(await takePictures(bpmn, VIEWER, base))].join('\n  '));
  } catch (e) {
    console.log(`No picture: ${e.message}\nNobody has seen this diagram.`);
  }
}

// realpath: argv[1] keeps a symlinked folder while import.meta.url resolves it.
// Stryker disable next-line all: a mutant here would run the script's main() inside a test.
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    await draw(process.argv[2]);
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
