// Unity-clone scene core: a scene graph of Entities, each holding
// Components, ticked by Systems. This is the contract every world
// system (terrain, buildings, forest, utilities, trades, layers,
// peoples) builds against, in the browser today and in a native
// shell later: no DOM, no renderer types in this file.
//
//   Scene
//    └─ Entity "Region:cairnmarket"        (Transform)
//        ├─ Entity "Chunk:0,0"             (Transform, Chunk)
//        │   ├─ Entity "Buildings"         (MeshRenderer-ish payload)
//        │   ├─ Entity "Forest"            (Instanced payload)
//        │   └─ Entity "Spawn:inn:12"      (SpawnPoint, Trade)
//        └─ Entity "Player"                (Transform, PlayerController)
//
// Components are plain objects with a `type` string; behaviour lives
// in Systems (functions of world + dt), data lives on components.
// Render payloads (THREE objects) ride on components as opaque values
// so this core stays portable and unit-testable in Node.

export class Transform {
  constructor(x = 0, y = 0, z = 0) {
    this.type = 'Transform';
    this.position = { x, y, z };       // metres; east +X, up +Y, south +Z
    this.rotationY = 0;                // radians, yaw only for world entities
    this.scale = 1;
  }
}

let nextId = 1;
export class Entity {
  constructor(name, parent = null) {
    this.id = nextId++;
    this.name = name;
    this.parent = null;
    this.children = [];
    this.components = new Map();
    this.active = true;
    this.add(new Transform());
    if (parent) parent.addChild(this);
  }
  addChild(child) {
    if (child.parent) child.parent.removeChild(child);
    child.parent = this;
    this.children.push(child);
    return child;
  }
  removeChild(child) {
    const i = this.children.indexOf(child);
    if (i >= 0) this.children.splice(i, 1);
    child.parent = null;
  }
  add(component) { this.components.set(component.type, component); return component; }
  get(type) { return this.components.get(type); }
  has(type) { return this.components.has(type); }
  remove(type) { this.components.delete(type); }
  get transform() { return this.components.get('Transform'); }
  // world position = sum of ancestor transforms (yaw/scale are
  // presentation-only for streamed world chunks; gameplay entities
  // hang directly off the region root)
  worldPosition() {
    let { x, y, z } = this.transform.position;
    for (let p = this.parent; p; p = p.parent) {
      const t = p.transform.position; x += t.x; y += t.y; z += t.z;
    }
    return { x, y, z };
  }
  *walk() {
    yield this;
    for (const c of this.children) yield* c.walk();
  }
  find(name) {
    for (const e of this.walk()) if (e.name === name) return e;
    return null;
  }
}

export class World {
  constructor() {
    this.root = new Entity('Scene');
    this.systems = [];       // {name, update(world, dt), fixedUpdate?}
    this.time = 0;
    this.fixedAccumulator = 0;
    this.fixedStep = 1 / 60;
  }
  addSystem(name, update, fixedUpdate = null) {
    this.systems.push({ name, update, fixedUpdate });
    return this;
  }
  // Entities carrying every named component type.
  query(...types) {
    const out = [];
    for (const e of this.root.walk())
      if (e.active && types.every(t => e.has(t))) out.push(e);
    return out;
  }
  tick(dt) {
    dt = Math.min(dt, 0.1); // tab-switch clamp: never teleport the player
    this.time += dt;
    this.fixedAccumulator += dt;
    let guard = 0;
    while (this.fixedAccumulator >= this.fixedStep && guard++ < 5) {
      for (const s of this.systems) s.fixedUpdate?.(this, this.fixedStep);
      this.fixedAccumulator -= this.fixedStep;
    }
    if (guard >= 5) this.fixedAccumulator = 0;
    for (const s of this.systems) s.update?.(this, dt);
  }
}

// Component factories (plain data; systems own behaviour).
export const Components = {
  chunk: (cx, cy, size) => ({ type: 'Chunk', cx, cy, size, state: 'unloaded' }),
  renderable: (object, lodRange) => ({ type: 'Renderable', object, lodRange }),
  collider: (polygon, height) => ({ type: 'Collider', polygon, height }),
  spawnPoint: (kind, trade, faction) =>
    ({ type: 'SpawnPoint', kind, trade, faction, occupiedBy: null }),
  trade: (trade) => ({ type: 'Trade', trade }),
  network: (kind) => ({ type: 'Network', kind }), // power/water/telecom/…
  place: (name) => ({ type: 'Place', name }),
};
