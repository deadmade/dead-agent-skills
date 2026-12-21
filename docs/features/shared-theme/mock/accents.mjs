// Accent candidates on the Paper base, round 2 (no pink). fill: buttons, key boxes, focus; on: text on the fill;
// line: rings, key boxes and the main arrow when the fill is too light for them (else the fill);
// text: links and accent text on the page; soft: a faint tint for a selected row. status: marks that move away
// from the accent's hue so the accent never reads as a status.
export const ACCENTS = {
  tangerine: {
    name: 'Tangerine',
    blurb: 'Warm orange, friendly and bright. "Changed" moves to blue.',
    light: { fill: '#c4500f', on: '#ffffff', text: '#b04508', soft: '#fbe9dc', status: { mod: '#2f5ca8' } },
    dark: { fill: '#f59a52', on: '#1c1b19', text: '#f6a868', soft: '#3a2a1e', status: { mod: '#8fb2ec' } },
  },
  marigold: {
    name: 'Marigold',
    blurb: 'Sunny golden yellow, cheerful. "Changed" moves to blue.',
    light: {
      fill: '#e8a817',
      on: '#1c1b19',
      text: '#8c5e00',
      line: '#8c5e00',
      soft: '#fbf0d2',
      status: { mod: '#2f5ca8' },
    },
    dark: { fill: '#f2bd45', on: '#1c1b19', text: '#f2c25a', soft: '#3a3020', status: { mod: '#8fb2ec' } },
  },
  teal: {
    name: 'Teal',
    blurb: 'Blue-green, fresh and calm. "Moved" becomes violet.',
    light: { fill: '#0f7a7a', on: '#ffffff', text: '#0b6e6e', soft: '#dcf0ee', status: { move: '#6a4fa8' } },
    dark: { fill: '#4cc4bd', on: '#1c1b19', text: '#62cdc6', soft: '#1e3433', status: { move: '#b59cf0' } },
  },
  violet: {
    name: 'Violet',
    blurb: 'Soft purple, distinct from every status colour.',
    light: { fill: '#6a48c9', on: '#ffffff', text: '#5f3fbd', soft: '#ebe5fa', status: {} },
    dark: { fill: '#ab95f5', on: '#1c1b19', text: '#b5a2f6', soft: '#2c2740', status: {} },
  },
  cobalt: {
    name: 'Cobalt',
    blurb: 'Clear strong blue, the classic choice.',
    light: { fill: '#2456c7', on: '#ffffff', text: '#2150b8', soft: '#e1e9fa', status: {} },
    dark: { fill: '#7aa5f7', on: '#1c1b19', text: '#8cb1f7', soft: '#22293a', status: {} },
  },
};
