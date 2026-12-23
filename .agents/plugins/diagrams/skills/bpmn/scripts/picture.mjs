// Takes pictures of a .bpmn diagram with a browser that is already on the machine.
import { copyFileSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { withBrowser } from '../../../scripts/browser.mjs';
import { LIGHT } from '../../../scripts/theme.mjs';

// The longest side of the whole picture, and a close-up's size and its overlap with the next, in pixels.
const LONGEST = 2000;
const CLOSE_UP = { width: 1600, height: 1000 };
const OVERLAP = 200;

// Draws `xml`, the text of a .bpmn file, with the bpmn-js viewer in `viewerFile`. Writes <base>.png and, when the
// diagram is too large to be read in one picture, <base>.part-1.png and so on. Returns their paths.
export async function takePictures(xml, viewerFile, base) {
  const folder = dirname(base);
  const isOld = (name) =>
    name.startsWith(basename(base)) && /^(\.part-\d+)?\.png$/.test(name.slice(basename(base).length));
  for (const name of readdirSync(folder).filter(isOld)) rmSync(join(folder, name));

  const points = [...xml.matchAll(/<(?:dc:Bounds|di:waypoint) ([^>]*)>/g)].map(([, text]) => {
    const {
      x,
      y,
      width = 0,
      height = 0,
    } = Object.fromEntries([...text.matchAll(/(\w+)="([-\d.]+)"/g)].map(([, key, value]) => [key, Number(value)]));
    return { x, y, right: x + width, bottom: y + height };
  });
  const least = (key) => Math.floor(Math.min(...points.map((p) => p[key]))) - 20;
  const most = (key) => Math.ceil(Math.max(...points.map((p) => p[key]))) + 20;
  const whole = { x: least('x'), y: least('y') };
  // The viewer's mark covers the bottom right corner.
  Object.assign(whole, { width: most('right') - whole.x, height: most('bottom') + 30 - whole.y });
  const count = (tag) => xml.split(`<bpmndi:${tag} `).length - 1;
  const inFile = `${count('BPMNShape')} boxes and ${count('BPMNEdge')} arrows`;

  const temp = mkdtempSync(join(tmpdir(), 'bpmn-picture-'));
  try {
    const shots = await withBrowser(async (load) => {
      const scale = Math.min(1, LONGEST / Math.max(whole.width, whole.height));
      const drawn = await shoot(load, whole, scale, 'whole.png');
      if (drawn !== inFile)
        throw new Error(`Steps or arrows are missing from it: the file has ${inFile}, it shows ${drawn}.`);

      const names = ['whole.png'];
      if (scale < 1)
        for (const y of starts('y', 'height'))
          for (const x of starts('x', 'width')) {
            const name = `part-${names.length}.png`;
            const width = Math.min(CLOSE_UP.width, whole.width);
            await shoot(load, { x, y, width, height: Math.min(CLOSE_UP.height, whole.height) }, 1, name);
            names.push(name);
          }
      return names;
    });
    return shots.map((name) => {
      const file = name === 'whole.png' ? `${base}.png` : `${base}.${name}`;
      copyFileSync(join(temp, name), file);
      return file;
    });
  } finally {
    try {
      rmSync(temp, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    } catch {}
  }

  // Where the close-ups start along one side, so that they overlap and the last one ends with the diagram.
  function starts(at, side) {
    const last = Math.max(0, whole[side] - CLOSE_UP[side]);
    const many = Math.ceil(last / (CLOSE_UP[side] - OVERLAP)) + 1;
    return Array.from({ length: many }, (_, i) => whole[at] + Math.min(last, i * (CLOSE_UP[side] - OVERLAP)));
  }

  // Takes a picture of one part of the diagram, and returns what the page says it drew.
  async function shoot(load, view, scale, name) {
    const [width, height] = [Math.round(view.width * scale), Math.round(view.height * scale)];
    const dom = await load(
      `<!doctype html><meta charset="utf-8"><title>nothing</title>
<style>body{margin:0;background:${LIGHT.bg}}#c{width:${width}px;height:${height}px}</style><div id="c"></div>
<script src="${pathToFileURL(viewerFile)}"></script><script>
const viewer = new BpmnJS(${JSON.stringify({ container: '#c', bpmnRenderer: { defaultFillColor: LIGHT.bg, defaultStrokeColor: LIGHT.muted, defaultLabelColor: LIGHT.text } })});
viewer.importXML(${JSON.stringify(xml).replaceAll('<', '\\u003c')}).then(({ warnings }) => {
  const drawn = viewer.get('elementRegistry').filter((e) => e.parent && !e.labelTarget);
  const arrows = drawn.filter((e) => e.waypoints).length;
  viewer.get('canvas').viewbox(${JSON.stringify(view)});
  const warned = warnings.length ? ' and warned: ' + warnings[0].message : '';
  document.title = drawn.length - arrows + ' boxes and ' + arrows + ' arrows' + warned;
}).catch((e) => (document.title = 'nothing: ' + e.message));
</script>`,
      { size: [width, height], picture: join(temp, name) },
    );
    return /<title>([^<]*)/.exec(dom)?.[1];
  }
}
