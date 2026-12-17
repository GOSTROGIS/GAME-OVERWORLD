// Minimal THREE stand-in for node tests: just enough surface for
// builders/materials geometry maths. Not a renderer; materials are
// plain records so tests can assert what got attached.
export const RepeatWrapping = 1000;
export const SRGBColorSpace = 'srgb';
export const NoColorSpace = '';
export const DoubleSide = 2;
export const AdditiveBlending = 2;

export class Color {
  constructor(hex = 0xffffff) { this.setHex(hex); }
  setHex(hex) {
    // linear-ish: tests only need ordering/hue, keep sRGB values
    this.r = ((hex >> 16) & 255) / 255;
    this.g = ((hex >> 8) & 255) / 255;
    this.b = (hex & 255) / 255;
    return this;
  }
  set(v) { return typeof v === 'number' ? this.setHex(v) : this.copy(v); }
  setRGB(r, g, b) { this.r = r; this.g = g; this.b = b; return this; }
  setHSL(h, s, l) { this.r = this.g = this.b = l; return this; }
  copy(c) { this.r = c.r; this.g = c.g; this.b = c.b; return this; }
  clone() { const c = new Color(); return c.copy(this); }
  lerp(c, t) {
    this.r += (c.r - this.r) * t; this.g += (c.g - this.g) * t;
    this.b += (c.b - this.b) * t; return this;
  }
  multiplyScalar(s) { this.r *= s; this.g *= s; this.b *= s; return this; }
  getHex() {
    return (Math.round(this.r * 255) << 16) | (Math.round(this.g * 255) << 8)
      | Math.round(this.b * 255);
  }
}
export class Vector2 {
  constructor(x = 0, y = 0) { this.x = x; this.y = y; }
  set(x, y) { this.x = x; this.y = y; return this; }
  setComponent(i, v) { if (i === 0) this.x = v; else this.y = v; return this; }
}
export class Vector3 {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
  copy(v) { return this.set(v.x, v.y, v.z); }
}
export class Vector4 {
  constructor(x = 0, y = 0, z = 0, w = 0) { this.x = x; this.y = y; this.z = z; this.w = w; }
  set(x, y, z, w) { this.x = x; this.y = y; this.z = z; this.w = w; return this; }
  setComponent(i, v) { this[['x', 'y', 'z', 'w'][i]] = v; return this; }
}
export class Euler { constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; } set(x, y, z) { this.x = x; this.y = y; this.z = z; } }
export class Quaternion { setFromEuler() { return this; } }
export class Matrix4 {
  compose(pos, quat, scale) {
    this.pos = pos ? [pos.x, pos.y, pos.z] : [0, 0, 0];
    this.scale = scale ? [scale.x, scale.y, scale.z] : [1, 1, 1];
    return this;
  }
  makeTranslation(x, y, z) { this.pos = [x, y, z]; return this; }
  multiply() { return this; }
  copy(m) { this.pos = m.pos; this.scale = m.scale; return this; }
}
export class Float32BufferAttribute {
  constructor(array, itemSize) {
    this.array = Float32Array.from(array); this.itemSize = itemSize;
    this.count = this.array.length / itemSize;
  }
  getX(i) { return this.array[i * this.itemSize]; }
  getY(i) { return this.array[i * this.itemSize + 1]; }
  getZ(i) { return this.array[i * this.itemSize + 2]; }
}
export class BufferAttribute extends Float32BufferAttribute {}
export class BufferGeometry {
  constructor() { this.attributes = {}; this.index = null; }
  setAttribute(name, attr) { this.attributes[name] = attr; return this; }
  getAttribute(name) { return this.attributes[name]; }
  setIndex(idx) { this.index = Array.isArray(idx) ? idx : idx.array; return this; }
  computeVertexNormals() {
    // Real indexed normals (area-weighted), matching THREE closely
    // enough for winding assertions in tests.
    const pos = this.attributes.position.array;
    const n = this.attributes.position.count;
    const nor = new Array(n * 3).fill(0);
    const idx = this.index ?? [...Array(n).keys()];
    for (let t = 0; t + 2 < idx.length; t += 3) {
      const [a, b, c] = [idx[t] * 3, idx[t + 1] * 3, idx[t + 2] * 3];
      const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
      const vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      for (const i of [a, b, c]) { nor[i] += nx; nor[i + 1] += ny; nor[i + 2] += nz; }
    }
    for (let i = 0; i < nor.length; i += 3) {
      const l = Math.hypot(nor[i], nor[i + 1], nor[i + 2]) || 1;
      nor[i] /= l; nor[i + 1] /= l; nor[i + 2] /= l;
    }
    this.attributes.normal = new Float32BufferAttribute(nor, 3);
    return this;
  }
  translate(x = 0, y = 0, z = 0) {
    const a = this.attributes.position?.array;
    if (a) for (let i = 0; i < a.length; i += 3) { a[i] += x; a[i + 1] += y; a[i + 2] += z; }
    return this;
  }
  rotateX() { return this; }
  rotateZ() { return this; }
  rotateY() { return this; }
  scale(x = 1, y = 1, z = 1) {
    const a = this.attributes.position?.array;
    if (a) for (let i = 0; i < a.length; i += 3) { a[i] *= x; a[i + 1] *= y; a[i + 2] *= z; }
    return this;
  }
}
function primitiveGeo() {
  const g = new BufferGeometry();
  // 8 verts with 0..1 uv, enough for uv-scaling code paths
  const uv = [];
  for (let i = 0; i < 8; i++) uv.push(i % 2, Math.floor(i / 2) / 3);
  g.setAttribute('position', new Float32BufferAttribute(new Array(24).fill(0), 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  return g;
}
export class CylinderGeometry extends BufferGeometry { constructor() { super(); Object.assign(this, primitiveGeo()); } }
export class ConeGeometry extends BufferGeometry { constructor() { super(); Object.assign(this, primitiveGeo()); } }
export class OctahedronGeometry extends BufferGeometry { constructor() { super(); Object.assign(this, primitiveGeo()); } }
export class SphereGeometry extends BufferGeometry { constructor() { super(); Object.assign(this, primitiveGeo()); } }
export class BoxGeometry extends BufferGeometry { constructor() { super(); Object.assign(this, primitiveGeo()); } }
export class IcosahedronGeometry extends BufferGeometry { constructor() { super(); Object.assign(this, primitiveGeo()); } }
export class TorusGeometry extends BufferGeometry { constructor() { super(); Object.assign(this, primitiveGeo()); } }
export class CircleGeometry extends BufferGeometry { constructor() { super(); Object.assign(this, primitiveGeo()); } }
export class PlaneGeometry extends BufferGeometry {
  constructor(w = 1, h = 1, sx = 1, sy = 1) {
    super();
    const pos = [], uv = [], idx = [];
    for (let r = 0; r <= sy; r++) for (let c = 0; c <= sx; c++) {
      pos.push(-w / 2 + w * c / sx, h / 2 - h * r / sy, 0);
      uv.push(c / sx, 1 - r / sy);
    }
    for (let r = 0; r < sy; r++) for (let c = 0; c < sx; c++) {
      const a = r * (sx + 1) + c, b = a + 1, d = a + sx + 1, e = d + 1;
      idx.push(a, d, b, b, d, e);
    }
    this.setAttribute('position', new Float32BufferAttribute(pos, 3));
    this.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    this.setIndex(idx);
  }
}

class Material {
  constructor(opts = {}) {
    Object.assign(this, opts);
    this.color = opts.color instanceof Color ? opts.color
      : new Color(opts.color ?? 0xffffff);
    this.normalScale = new Vector2(1, 1);
    this.needsUpdate = false;
  }
}
export class MeshStandardMaterial extends Material {}
export class MeshLambertMaterial extends Material {}
export class MeshBasicMaterial extends Material {}
export class LineBasicMaterial extends Material {}
export class PointsMaterial extends Material {}
export class SpriteMaterial extends Material {
  constructor(opts={}) { super(opts); this.map=opts.map??null; this.opacity=opts.opacity??1; this.rotation=0; }
}
export class ShaderMaterial extends Material {}
export class CanvasTexture { constructor(canvas) { this.canvas = canvas; } }

export class Object3D {
  constructor() {
    this.children = []; this.userData = {}; this.visible = true;
    this.position = new Vector3(); this.rotation = new Euler();
    this.scale = new Vector3(1, 1, 1);
  }
  add(...objs) { this.children.push(...objs); return this; }
}
export class Group extends Object3D {}
export class PointLight extends Object3D {
  constructor(color = 0xffffff, intensity = 1, distance = 0, decay = 2) {
    super();
    this.color = new Color(color);
    this.intensity = intensity; this.distance = distance; this.decay = decay;
  }
}
export class Sprite extends Object3D {
  constructor(material) { super(); this.material=material; this.isSprite=true; this.center=new Vector2(0.5,0.5); }
}
export class Points extends Object3D {
  constructor(geometry, material) { super(); this.geometry = geometry; this.material = material; }
}

export class Mesh extends Object3D {
  constructor(geometry, material) { super(); this.geometry = geometry; this.material = material; }
}
export class LineSegments extends Object3D {
  constructor(geometry, material) { super(); this.geometry = geometry; this.material = material; }
}
export class InstancedMesh extends Object3D {
  constructor(geometry, material, count) {
    super(); this.geometry = geometry; this.material = material; this.count = count;
    this.instanceColor = null;
    this.instanceMatrix = { needsUpdate: false };
  }
  setMatrixAt(i, m) { (this.matrices ??= [])[i] = m.pos; }
  setColorAt(i, c) { (this.instanceColor ??= { needsUpdate: false, colors: [] }).colors[i] = c; }
}
export class DataTexture {
  constructor(data, w, h) { this.image = { data, width: w, height: h }; }
}
export class TextureLoader {
  setCrossOrigin() {}
  load(url, onLoad, _p, onError) {
    // tests never reach here (no document in node); record if they do
    this.lastUrl = url;
    return { repeat: new Vector2(1, 1), offset: new Vector2() };
  }
}
