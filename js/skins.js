// Faction area skins: every settlement/faction area has its own visual
// identity — ground tint, building palette, tree colour, accent. Territory
// weights fall off smoothly with distance from each settlement centre, so
// neighbouring areas merge and blend at the edges instead of hard-cutting.
// The same weights stitch regions together when new parts of the
// province/country are added: place the centre, give it a skin, blend.
import * as THREE from 'three';

// keyed by in-world settlement name; fallback is a hashed skin
export const SKINS = {
  'Ember Gate':      { ground: 0x6e4526, roof: [0x9a5a34, 0xaa683c, 0x864c2c], tree: 0x2c3a26, accent: 0xe07b39, motif: 'ember ash, slag roofs' },
  'Hearthmere':      { ground: 0x5c6636, roof: [0xb08a4e, 0xa07a42, 0xc09a5a], tree: 0x27452e, accent: 0xd9a441, motif: 'hearth amber, timber' },
  'Rootshade':       { ground: 0x24543a, roof: [0x4e6e42, 0x40603a, 0x5c7e4e], tree: 0x1c3d26, accent: 0x7fb069, motif: 'moss, root-dark green' },
  'Gloamharbor':     { ground: 0x2e5250, roof: [0x4e7a7e, 0x406a6e, 0x5c8a8e], tree: 0x22382e, accent: 0x4fb3a9, motif: 'gloam teal, wet slate' },
  'Lowtide Warrens': { ground: 0x55604a, roof: [0x8a8266, 0x7a7258, 0x98906e], tree: 0x2e4028, accent: 0xc2b280, motif: 'mudflat khaki' },
  'North Jetty':     { ground: 0x4a5a5e, roof: [0x707a7c, 0x606a6c, 0x7e888a], tree: 0x26383a, accent: 0x9fd8e8, motif: 'jetty stone, sea glass' },
  'Washhouse Row':   { ground: 0x3e5468, roof: [0xa8c4dc, 0x94b4d0, 0xbcd4e8], tree: 0x24382e, accent: 0xdfe9f2, motif: 'slate blue, soap white' },
  'Inlet Foot':      { ground: 0x52683e, roof: [0xa8946a, 0x98845c, 0xb8a478], tree: 0x2a4530, accent: 0xb8c97a, motif: 'inlet reed, weathered wood' },
  'Cove of Bells':   { ground: 0x2e5c4a, roof: [0x5e8a6a, 0x4e7a5c, 0x6e9a78], tree: 0x1f4030, accent: 0xe8d28a, motif: 'bell bronze, cove green' },
  'Causeway End':    { ground: 0x5e6a4a, roof: [0xb0a87e, 0xa0986e, 0xc0b88e], tree: 0x36482c, accent: 0xe8d88a, motif: 'causeway grass, ferry light' },
  'Cannery Row':     { ground: 0x4e5e58, roof: [0x8a9a94, 0x7a8a84, 0x9aaaa2], tree: 0x2c4034, accent: 0xd8c9a3, motif: 'cannery tin, river grey' },
  'Rushlight Fen':   { ground: 0x5c6242, roof: [0xa39a6e, 0x938a5e, 0xb3aa7e], tree: 0x35482a, accent: 0xf2d16b, motif: 'rushlight gold, fen reed' },
  'Trollgate Steps': { ground: 0x4a5a3a, roof: [0x7a8a4a, 0x5a6a3a, 0x9aa86a], tree: 0x3a5a2e, accent: 0xb8d46a, motif: 'canal steps' },
  'Bluff Ward': { ground: 0x5a6248, roof: [0x8a7a5a, 0x6a5f45, 0xa89878], tree: 0x2e4a34, accent: 0xd4c08a, motif: 'bluff ward' },
  'Clausefall': { ground: 0x5a5638, roof: [0x8a7a4a, 0x6a5c36, 0xa89464], tree: 0x2e4a2e, accent: 0xe0c878, motif: 'fallen clause' },
  'Signature Rows': { ground: 0x62584a, roof: [0x96866a, 0x74644e, 0xb4a284], tree: 0x3a4a34, accent: 0xd8c8a8, motif: 'signature rows' },
  'Veil Landing': { ground: 0x2e4038, roof: [0x4a5a52, 0x36443c, 0x5e7266], tree: 0x14281e, accent: 0x9fd8c8, motif: 'veil landing' },
  'Darkwater Crossing': { ground: 0x24382e, roof: [0x3c4c42, 0x2a382f, 0x4e6054], tree: 0x10241a, accent: 0x7fb8a8, motif: 'darkwater' },
  'Linen Fields': { ground: 0x8a8a72, roof: [0xd8d4c2, 0xb8b49c, 0xece8d8], tree: 0x3a5238, accent: 0xf2ecd8, motif: 'linen fields' },
  'Canyon Gate': { ground: 0x4a5248, roof: [0x6a7264, 0x4c544a, 0x828a7c], tree: 0x1e3a28, accent: 0xc8d8b8, motif: 'canyon gate' },
  "Widow's Landing": { ground: 0x4c4438, roof: [0x7a6a52, 0x5a4c38, 0x96866a], tree: 0x24382a, accent: 0xd8c8a0, motif: 'widow landing' },
  'Milehouse Row': { ground: 0x544a3c, roof: [0x86745a, 0x64543f, 0xa48e6e], tree: 0x2a4030, accent: 0xe2d2ac, motif: 'milehouse' },
  "Surveyor's Bench": { ground: 0x7a6a4e, roof: [0xa8946e, 0x867452, 0xc4b088], tree: 0x3c4c30, accent: 0xe8d8a8, motif: 'survey bench' },
  'Chainage End': { ground: 0x6e6046, roof: [0x9c8862, 0x7a684a, 0xb8a27c], tree: 0x34442c, accent: 0xdec898, motif: 'chainage' },
  'Pelt Landing': { ground: 0x5a5c42, roof: [0x8a7a5c, 0x6a5c44, 0xa89474], tree: 0x2c4230, accent: 0xd8c090, motif: 'pelt landing' },
  'Antler Grove': { ground: 0x52583e, roof: [0x7e7054, 0x60543e, 0x9c8a68], tree: 0x283e2c, accent: 0xccb484, motif: 'antler grove' },
  'Kiln Rows': { ground: 0x4e4038, roof: [0x8a5a44, 0x684434, 0xa8745c], tree: 0x2e3c2c, accent: 0xe08a50, motif: 'kiln rows' },
  'Rivet Hospice': { ground: 0x54463c, roof: [0x96705a, 0x745444, 0xb48c72], tree: 0x324230, accent: 0xe8a468, motif: 'rivet hospice' },
  'Chain Yards': { ground: 0x4c4a44, roof: [0x7a6e5e, 0x5c5246, 0x948876], tree: 0x2c3e30, accent: 0xd88a4a, motif: 'chain yards' },
  'Smelter Steps': { ground: 0x52463e, roof: [0x8a6a52, 0x685040, 0xa4866a], tree: 0x30402e, accent: 0xe09a58, motif: 'smelter steps' },
  'Dunmire Ferry':   { ground: 0x424e42, roof: [0x6a7264, 0x5a6254, 0x7a8272], tree: 0x22342a, accent: 0xa8b8a0, motif: 'dun mire, ferry grey' },
  'Oyster Parish': { ground: 0x5a5a42, roof: [0x8a8462, 0x6a6448, 0xa8a282], tree: 0x2e4a3a, accent: 0xd4cfa0, motif: 'oyster shell' },
  'Shoalwater Steps': { ground: 0x4a5a52, roof: [0x6a7a72, 0x4e5e56, 0x8a9a92], tree: 0x24443a, accent: 0xa0d4c8, motif: 'shoal steps' },
  'Sluice Chapel':   { ground: 0x3f5058, roof: [0x647882, 0x546872, 0x748892], tree: 0x24383c, accent: 0x7fc4d8, motif: 'lock water, chapel stone' },
  'Anchor Field':    { ground: 0x524a3e, roof: [0x7d7264, 0x6d6254, 0x8d8272], tree: 0x2e3a2a, accent: 0xc46a4a, motif: 'rust, chain iron' },
  'Cinderward':      { ground: 0x4e3a30, roof: [0x6e4c3c, 0x5e4032, 0x7e5844], tree: 0x2c3424, accent: 0xe86a33, motif: 'cinder, foundry brick' },
  'Smothered Kiln':  { ground: 0x3c3634, roof: [0x554c48, 0x463e3a, 0x645a54], tree: 0x262e26, accent: 0xb84a2e, motif: 'cold ash, kiln black' },
  'Pale Measure':    { ground: 0x8a8474, roof: [0xb8b2a0, 0xa8a290, 0xc8c2b0], tree: 0x4a5a44, accent: 0xf0e6c8, motif: 'pale stone, measured white' },
  'Mirror-Salt Court': { ground: 0xa8a294, roof: [0xcac4b2, 0xbab4a2, 0xd8d2c0], tree: 0x5a6450, accent: 0xffffff, motif: 'salt mirror white' },
  'White Meridian':  { ground: 0x9a8f7a, roof: [0xc0b49a, 0xb0a48a, 0xd0c4aa], tree: 0x55604a, accent: 0xf5e9c9, motif: 'noon glare, meridian sand' },
  'Cairnmarket':     { ground: 0x5e5546, roof: [0x8a7c64, 0x7a6c54, 0x9a8c72], tree: 0x33422c, accent: 0xd8b36a, motif: 'cairn stone, penny gold' },
  'Rime Lantern Coast': { ground: 0x4e5e62, roof: [0x7a8a8e, 0x6a7a7e, 0x8a9a9e], tree: 0x2a3e3a, accent: 0xbfe8f2, motif: 'rime ice, lantern glow' },
  'Ebb Strand':      { ground: 0x5a6052, roof: [0x8e9482, 0x7e8472, 0x9ea492], tree: 0x30402e, accent: 0xd8e2c8, motif: 'ebb sand, strand grass' },
  'Hollow Abbey':    { ground: 0x4a5244, roof: [0x767e6c, 0x666e5c, 0x868e7c], tree: 0x2a3c2c, accent: 0xc9b458, motif: 'abbey stone, clause gold' },
  'Innermost Village': { ground: 0x2e3a34, roof: [0x46524a, 0x38443c, 0x546258], tree: 0x1a2c22, accent: 0x8a6fc9, motif: 'living dark, violet' },
  'Last Bed Hospice (procession)': { ground: 0x5e5a4e, roof: [0x9a9482, 0x8a8472, 0xaaa492], tree: 0x3a4634, accent: 0xf2ead2, motif: 'last bed linen, saint white' },
};

function hashSkin(name) {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const hue = (h % 360) / 360;
  const c = (l, s = 0.32) => new THREE.Color().setHSL(hue, s, l).getHex();
  return { ground: c(0.30), roof: [c(0.42), c(0.36), c(0.48)], tree: c(0.20, 0.4),
           accent: c(0.62, 0.65), motif: 'hashed skin' };
}

const ALIASES = { 'Britannia Beach': 'Ember Gate', 'Squamish': 'Hearthmere', 'Brackendale': 'Rootshade' };
export function skinFor(settlement) {
  const name = settlement.inworld || ALIASES[settlement.name] || settlement.name;
  return SKINS[name] || hashSkin(name);
}

// Territory field: smooth inverse-distance weights over settlement centres.
// power 2.2 gives distinct cores with wide seamless blend bands between.
export function territoryField(settlements) {
  const centres = settlements.map(s => ({ x: s.x, y: s.y, skin: skinFor(s),
    ground: new THREE.Color(skinFor(s).ground),
    tree: new THREE.Color(skinFor(s).tree),
    accent: new THREE.Color(skinFor(s).accent) }));
  const weights = (x, y) => {
    let total = 0; const ws = centres.map(c => {
      const d2 = (x - c.x) ** 2 + (y - c.y) ** 2;
      const w = 1 / Math.pow(d2 + 90000, 1.1); // +300 m softening at centre
      total += w; return w;
    });
    return ws.map(w => w / total);
  };
  const blend = (x, y, pick, out) => {
    const ws = weights(x, y); out.setRGB(0, 0, 0);
    centres.forEach((c, i) => { const col = pick(c); out.r += col.r * ws[i]; out.g += col.g * ws[i]; out.b += col.b * ws[i]; });
    return out;
  };
  return {
    centres,
    groundAt: (x, y, out) => blend(x, y, c => c.ground, out),
    treeAt: (x, y, out) => blend(x, y, c => c.tree, out),
    // dominant skin at a point (building palette, labels)
    dominantAt: (x, y) => {
      const ws = weights(x, y);
      return centres[ws.indexOf(Math.max(...ws))].skin;
    },
  };
}

// Procedural ground/roof texture: fine noise + faint strata, multiplied
// over vertex colours so skins read as material, not flat paint.
export function noiseTexture() {
  const S = 256, cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(S, S);
  let seed = 987654321;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const coarse = Array.from({ length: 32 * 32 }, () => rnd());
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const cx = Math.floor(x / 8), cy = Math.floor(y / 8);
    const fx = (x % 8) / 8, fy = (y % 8) / 8;
    const a = coarse[cy * 32 + cx], b = coarse[cy * 32 + (cx + 1) % 32];
    const c = coarse[((cy + 1) % 32) * 32 + cx], d = coarse[((cy + 1) % 32) * 32 + (cx + 1) % 32];
    const smooth = a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
    const v = 168 + smooth * 66 + rnd() * 22 + Math.sin((x + y * 2) * 0.11) * 4;
    const i = (y * S + x) * 4;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = Math.min(255, v);
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(90, 90);
  return tex;
}
