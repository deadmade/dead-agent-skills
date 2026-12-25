// Draws the arrows of a diagram whose boxes are placed, and puts the labels.

// The pins an arrow attaches to on a step, by the kind of arrow.
const IN_PIN = 1;
const OUT_PIN = 2;
const MESSAGE_PIN = 3;

const hits = (a, b, gap = 0) =>
  a.x < b.x + b.width + gap && b.x < a.x + a.width + gap && a.y < b.y + b.height + gap && b.y < a.y + a.height + gap;

// The straight parts of a path, each also as a box.
const partsOf = (points) =>
  points.slice(1).map((to, i) => {
    const from = points[i];
    const [x, y] = [Math.min(from.x, to.x), Math.min(from.y, to.y)];
    return { from, to, x, y, width: Math.abs(to.x - from.x), height: Math.abs(to.y - from.y) };
  });

// Whether a part of a path, slanted or not, comes closer to a box than `gap`: the corners of the box with that gap
// around it then lie on both sides of the line.
const isNear = (part, box, gap) => {
  const { from, to } = part;
  const corners = [box.x - gap, box.x + box.width + gap].flatMap((x) =>
    [box.y - gap, box.y + box.height + gap].map((y) => (to.x - from.x) * (y - from.y) - (to.y - from.y) * (x - from.x)),
  );
  return hits(part, box, gap) && Math.min(...corners) < 0 && Math.max(...corners) > 0;
};

// `definitions` is the tree bpmn-moddle read; its arrows, labels and the gaps between its organisations are changed in
// place. Returns { score, messy }: how untidy the result is, and a line for each place that is hard to follow.
export function routeArrows(definitions, Avoid) {
  const drawn = definitions.diagrams[0].plane.planeElement;
  const all = (...types) => drawn.filter((di) => types.some((type) => di.bpmnElement.$instanceOf(type)));
  const create = (type, values) => definitions.$model.create(type, values);

  const pools = all('bpmn:Participant').sort((a, b) => a.bounds.y - b.bounds.y);
  const poolIndexOf = (element) => {
    const at = pools.findIndex((p) => p.bpmnElement === element || p.bpmnElement.processRef === element);
    return at < 0 && element.$parent ? poolIndexOf(element.$parent) : at;
  };
  const steps = new Map();
  for (const { bpmnElement: element, bounds: box, label } of all('bpmn:FlowNode')) {
    const kind = /(event|gateway|task)$/i.exec(element.$type)[0].toLowerCase();
    steps.set(element, {
      element,
      kind,
      box,
      nameBox: label?.bounds,
      poolIndex: poolIndexOf(element),
      host: element.attachedToRef,
    });
  }
  const arrows = all('bpmn:SequenceFlow', 'bpmn:MessageFlow').map((di) => {
    const { sourceRef, targetRef, $type } = di.bpmnElement;
    return { di, from: steps.get(sourceRef), to: steps.get(targetRef), isMessage: $type === 'bpmn:MessageFlow' };
  });
  const messages = arrows.filter((a) => a.isMessage);

  widenGaps();
  const notes = all('bpmn:TextAnnotation').map((di) => di.bounds);
  const noteLines = all('bpmn:Association').flatMap((di) => partsOf(di.waypoint));
  const withNote = new Set(all('bpmn:Association').map((di) => di.bpmnElement.sourceRef));
  // Twice, because a name can only take a place that another one has left.
  moveNames();
  moveNames();
  route();
  placeLabels();
  return judge();

  // Gives every message between two organisations room for a line of its own.
  function widenGaps() {
    for (let i = 1; i < pools.length; i++) {
      const crossing = messages.filter(({ from, to }) => from.poolIndex < i !== to.poolIndex < i).length;
      const [above, below] = [pools[i - 1].bounds, pools[i].bounds];
      const down = Math.max(0, 50 + 34 * crossing - (below.y - above.y - above.height));
      for (const di of drawn)
        if (poolIndexOf(di.bpmnElement) >= i)
          for (const thing of [di.bounds, di.label?.bounds, ...(di.waypoint ?? [])]) if (thing) thing.y += down;
    }
  }

  // Names that sit where arrows attach move: a gateway's to its top left, an event's below it, or above it when a message
  // comes from below. An event with a note looks for a clear place.
  function moveNames() {
    for (const step of steps.values()) {
      const { box, nameBox, kind, poolIndex } = step;
      if (!nameBox || step.host) continue;
      const middle = box.x + box.width / 2;
      const others = messages
        .filter((m) => m.from === step || m.to === step)
        .map((m) => (m.from === step ? m.to : m.from));
      if (kind === 'gateway') {
        nameBox.x = middle - nameBox.width - 14;
        nameBox.y = box.y - nameBox.height + 6;
      } else if (kind === 'event' && withNote.has(step.element)) {
        placeByNote(step, others);
      } else if (others.some((other) => other.poolIndex > poolIndex)) {
        nameBox.y = box.y - nameBox.height - 6;
        nameBox.x = others.some((other) => other.poolIndex < poolIndex) ? middle + 14 : middle - nameBox.width / 2;
      } else if (nameBox.y < box.y + box.height) {
        nameBox.y = box.y + box.height + 6;
        nameBox.x = middle - nameBox.width / 2;
      }
    }
  }

  // Puts an event's name in the first clear one of six places, or in the first of them when none is clear.
  function placeByNote(step, others) {
    const { box, nameBox, poolIndex } = step;
    const { width, height } = nameBox;
    const middle = box.x + box.width / 2;
    const [above, below] = [box.y - height - 6, box.y + box.height + 6];
    const isCovered = (y) => notes.some((note) => hits({ x: middle - 12, y, width: 24, height: 24 }, note));
    const hasAbove = others.some((other) => other.poolIndex < poolIndex);
    const hasBelow = others.some((other) => other.poolIndex > poolIndex);
    // A message needs its side of the event, or the other one when a note covers that.
    const isCentreTaken =
      (hasAbove && hasBelow) || (hasAbove && isCovered(box.y - 24)) || (hasBelow && isCovered(box.y + box.height));
    const centred = middle - width / 2;
    const spots = [
      ...(hasBelow || isCentreTaken ? [] : [[centred, below]]),
      ...(hasAbove || isCentreTaken ? [] : [[centred, above]]),
      ...[middle + 14, middle - 14 - width].flatMap((x) => [above, below].map((y) => [x, y])),
    ];
    const inTheWay = [...steps.values()]
      .filter((s) => s !== step)
      .flatMap((s) => (s.nameBox ? [s.box, s.nameBox] : [s.box]));
    const isClear = ([x, y]) => {
      const spot = { x, y, width, height };
      return ![...notes, ...inTheWay].some((b) => hits(spot, b, 2)) && !noteLines.some((l) => isNear(l, spot, 2));
    };
    [nameBox.x, nameBox.y] = spots.find(isClear) ?? spots[0];
    step.isNameBeside = nameBox.x !== centred;
  }

  function route() {
    const router = new Avoid.Router(Avoid.RouterFlag.OrthogonalRouting);
    const parameters = {
      shapeBufferDistance: 12,
      idealNudgingDistance: 16,
      segmentPenalty: 40,
      crossingPenalty: 120,
      fixedSharedPathPenalty: 300,
      portDirectionPenalty: 100,
    };
    for (const [name, value] of Object.entries(parameters))
      router.setRoutingParameter(Avoid.RoutingParameter[name], value);

    for (const step of steps.values()) {
      step.shape = router.addShape(step.box);
      if (step.nameBox && !step.host) router.addShape(step.nameBox);
      addPins(step);
    }
    for (const note of notes) router.addShape(note);
    for (const arrow of arrows)
      arrow.connector = router.addConnector(
        { shape: arrow.from.shape, pin: arrow.isMessage ? MESSAGE_PIN : (arrow.outPin ?? OUT_PIN) },
        { shape: arrow.to.shape, pin: arrow.isMessage ? MESSAGE_PIN : (arrow.inPin ?? IN_PIN) },
      );
    router.processTransaction();
    const round = (n) => Math.round(n * 10) / 10;
    for (const arrow of arrows) {
      const points = arrow.connector.displayRoute().map(({ x, y }) => ({ x: round(x), y: round(y) }));
      arrow.parts = partsOf(points);
      arrow.di.waypoint = points.map((p) => create('dc:Point', p));
    }
    router.delete();
  }

  // Two pins on one spot, or fewer pins than arrows, and the router silently draws an arrow straight across.
  function addPins(step) {
    const { box, kind, host, nameBox, isNameBeside, shape } = step;
    const ins = arrows
      .filter((a) => !a.isMessage && a.to === step)
      .map((a) => ({ pin: IN_PIN, other: a.from, arrow: a }));
    const outs = arrows
      .filter((a) => !a.isMessage && a.from === step)
      .map((a) => ({ pin: OUT_PIN, other: a.to, arrow: a }));
    const both = messages
      .filter((a) => a.from === step || a.to === step)
      .map((a) => ({ pin: MESSAGE_PIN, other: a.from === step ? a.to : a.from }));
    if (host) return addPinsOn('Down', [...outs, ...both]);

    // A diamond with one arrow on one side and two or three on the other: each gets the tip that faces its way.
    const [few, many] = ins.length > 1 ? [outs, ins] : [ins, outs];
    const hasTips = kind === 'gateway' && few.length === 1 && (many.length === 2 || many.length === 3);
    if (hasTips && !notes.some((note) => hits(box, note, 24))) {
      const [main, back] = many === ins ? ['Left', 'Right'] : ['Right', 'Left'];
      addPinsOn(back, few);
      const cost = (tip, { other }) => {
        const down = other.box.y + other.box.height / 2 - box.y - box.height / 2;
        const isLevel = Math.abs(down) < 10;
        const isBehind = many === ins ? other.box.x > box.x : other.box.x < box.x;
        if (tip === main) return isBehind ? 3 : isLevel ? 0 : 1;
        const away = tip === 'Up' ? -down : down;
        // Of two that go the same way, the one further off takes the upper or lower tip.
        return (isLevel ? (isBehind ? 0 : 2) : away > 0 ? 0 : 4) - away / 10000;
      };
      const share = ([first, ...rest], tips) =>
        first
          ? tips
              .map((tip) => {
                const others = share(
                  rest,
                  tips.filter((t) => t !== tip),
                );
                return { cost: cost(tip, first) + others.cost, tips: [tip, ...others.tips] };
              })
              .reduce((best, next) => (next.cost < best.cost ? next : best))
          : { cost: 0, tips: [] };
      share(many, ['Up', main, 'Down']).tips.forEach((tip, i) => {
        const pin = MESSAGE_PIN + 1 + i;
        many[i].arrow[many === ins ? 'inPin' : 'outPin'] = pin;
        addPinsOn(tip, [{ pin }]);
      });
      return;
    }

    const isLeftFull = !addPinsOn('Left', ins);
    const isRightFull = !addPinsOn('Right', outs);
    const isAbove = ({ other }) => other.box.y + other.box.height < box.y;
    const isBelow = ({ other }) => other.box.y > box.y + box.height;
    const nameIs = kind === 'event' && nameBox && !isNameBeside && (nameBox.y > box.y ? 'Down' : 'Up');
    for (const [direction, faces] of Object.entries({ Up: isAbove, Down: isBelow })) {
      if (direction === nameIs) continue;
      const pins = [];
      if (ins.length) pins.push(...(isLeftFull ? ins : [ins.find(faces) ?? ins[0]]));
      if (outs.length) pins.push(...(isRightFull ? outs : [outs.find(faces) ?? outs[0]]));
      const facingFirst = (list) => [...list.filter(faces), ...list.filter((p) => !faces(p))];
      // A name beside the event leaves few places there, and only its own arrows have others on the left and right.
      addPinsOn(
        direction,
        isNameBeside ? [...facingFirst(both), ...facingFirst(pins)] : facingFirst([...both, ...pins]),
      );
    }

    // Puts the pins on one side: the first in its middle, the others next to it in turn, none where a note, an event
    // on the step or a name beside it is in the way. Returns false when they do not fit.
    function addPinsOn(direction, pins) {
      const upright = direction === 'Left' || direction === 'Right';
      const length = upright ? box.height : box.width;
      const across = { Left: 0, Up: 0, Right: box.width, Down: box.height }[direction];
      const out = direction === 'Left' || direction === 'Up' ? -24 : 0;
      const isFree = (off) => {
        const along = length / 2 + off - 12;
        const [x, y] = upright ? [across + out, along] : [along, across + out];
        const before = { x: box.x + x, y: box.y + y, width: 24, height: 24 };
        const onStep = [...steps.values()].filter((s) => s.host === step.element).map((s) => s.box);
        const inTheWay = [...notes, ...onStep, ...(isNameBeside ? [nameBox] : [])];
        return !inTheWay.some((b) => hits(before, b));
      };
      let spots = [];
      for (let gap = kind === 'task' ? 18 : 9; spots.length < pins.length && gap >= 4; gap--) {
        const turns = Array.from({ length: 2 * Math.floor((length / 2 - 4) / gap) + 1 }, (_, i) => i);
        spots = turns.map((i) => Math.ceil(i / 2) * gap * (i % 2 ? 1 : -1)).filter(isFree);
      }
      pins.slice(0, spots.length).forEach(({ pin: classId }, i) => {
        const off = spots[i];
        const along = length / 2 + off;
        const radius = length / 2;
        const pin = shape.addPin({
          classId,
          x: upright ? across : along,
          y: upright ? along : across,
          proportional: false,
          // A diamond's or circle's outline lies inside its box here.
          insideOffset: { task: 0, gateway: Math.abs(off), event: radius - Math.sqrt(radius ** 2 - off ** 2) }[kind],
          directions: Avoid.ConnDirFlag[`ConnDir${direction}`],
        });
        pin.setExclusive(true);
        // Arrows run from left to right where they can, and meet a diamond at its tips.
        const turn = upright || classId === MESSAGE_PIN ? 0 : { task: 40, gateway: 10, event: 60 }[kind];
        pin.setConnectionCost(turn + (kind === 'gateway' && off ? 200 : Math.abs(off) / 4));
      });
      return spots.length >= pins.length;
    }
  }

  // Puts the names of events on a step, and the arrows' labels, where nothing runs through them.
  function placeLabels() {
    const taken = [
      ...notes,
      ...[...steps.values()].flatMap((s) => (s.nameBox && !s.host ? [s.box, s.nameBox] : [s.box])),
    ];
    const borders = all('bpmn:Participant', 'bpmn:Lane').flatMap(({ bounds: { x, y, width, height } }) => [
      { x, y, width, height: 0 },
      { x, y: y + height, width, height: 0 },
      { x, y, width: 30, height },
      { x: x + width, y, width: 0, height },
    ]);
    const lines = [...arrows.flatMap((a) => a.parts), ...noteLines, ...borders];
    const place = (label, spots) => {
      const isFree = ([x, y]) => {
        const box = { x, y, width: label.width, height: label.height };
        return !taken.some((t) => hits(box, t)) && !lines.some((l) => hits(box, l, 2));
      };
      [label.x, label.y] = spots.find(isFree) ?? spots[0];
      taken.push(label);
    };

    for (const { host, nameBox, box } of steps.values())
      if (host && nameBox)
        place(
          nameBox,
          [20, 28, 36, 44].flatMap((down) => [
            [box.x - nameBox.width - 4, box.y + down],
            [box.x + box.width + 4, box.y + down],
          ]),
        );
    for (const { di, parts } of arrows) {
      const label = di.label?.bounds;
      if (!label) continue;
      const spots = [];
      for (const { from, to, width, height } of parts)
        for (let at = 6; at < width + height; at += 8) {
          const x = from.x + Math.sign(to.x - from.x) * at - (to.x < from.x ? label.width : 0);
          const y = from.y + Math.sign(to.y - from.y) * at - (to.y < from.y ? label.height : 0);
          if (width) spots.push([x, y - label.height - 3], [x, y + 3]);
          else spots.push([x + 5, y], [x - label.width - 5, y]);
        }
      place(label, spots);
    }
  }

  function judge() {
    const quoted = ({ element }) => `"${element.name ?? element.id.slice(2)}"`;
    const called = ({ from, to }) => `${quoted(from)} > ${quoted(to)}`;
    const messy = new Set();
    let score = 0;
    const found = (points, line) => {
      score += points;
      messy.add(line);
    };
    arrows.forEach((a, i) => {
      for (const b of arrows.slice(i + 1))
        for (const p of a.parts)
          for (const q of b.parts) {
            const x = Math.min(p.x + p.width, q.x + q.width) - Math.max(p.x, q.x);
            const y = Math.min(p.y + p.height, q.y + q.height) - Math.max(p.y, q.y);
            const isParallel = !p.width === !q.width;
            if (isParallel && Math.max(x, y) > 4 && Math.min(x, y) > -4)
              found(10, `${called(a)} runs on top of ${called(b)}`);
            if (!isParallel && x >= 0 && y >= 0) found(3, `${called(a)} crosses ${called(b)}`);
          }
      const isThrough = (box) => box && a.parts.some((p) => hits(p, box));
      for (const step of steps.values()) {
        if (step !== a.from && step !== a.to && isThrough(step.box))
          found(10, `${called(a)} runs through ${quoted(step)}`);
        if (isThrough(step.nameBox)) found(10, `${called(a)} runs through the name of ${quoted(step)}`);
      }
      for (const b of arrows)
        if (isThrough(b.di.label?.bounds)) found(10, `${called(a)} runs through the label of ${called(b)}`);
      const length = a.parts.reduce((sum, p) => sum + p.width + p.height, 0);
      const [start, end] = [a.parts[0].from, a.parts.at(-1).to];
      if (length > 3 * (Math.abs(start.x - end.x) + Math.abs(start.y - end.y)))
        messy.add(`${called(a)} goes a long way round`);
      score += 0.3 * (a.parts.length - 1) + length / 1500;
    });
    return { score, messy: [...messy] };
  }
}
