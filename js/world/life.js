// The town alive: people at their trade doors, smoke and steam,
// banners in the wind, birds over the river, ash in the air.
// NPC bodies are simple instanced figures in trade colours —
// peoples/forms work replaces them with named souls at the same
// SpawnPoints; the simulation (idle, wander home ground, return)
// is the contract they will inherit. Everything here is a
// handful of instanced meshes and two Points clouds, updated on
// the CPU for a few dozen bodies: phone-cheap by design.

import * as THREE from 'three';
import { hash2 } from './surfaces.js?v=34';
import { clothMaterial, glowMaterial, softDiscTexture, softPointsMaterial } from './materials.js?v=31';
import { softCylinder, lantern, robe, cowl } from './shapes.js?v=1';
import { spawnActor, poseActor } from './actors.js?v=1';

// Smoke plume contract, pinned by tests: stacked soft sprites
// rising a full roof-height and more, large and near-opaque at
// mid-life. The first pass audited as faint specks.
// Sized as a COLUMN, not a blanket: 9-30 m near-black sprites
// at ~25 m covered the whole upper frame and audited as solid
// black sky (the plume was the black). 2.2-7.5 m sprites stack
// into a legible column against the pale sky, sky visible
// either side of it.
export const SMOKE = { per: 40, size0: 2.2, size1: 7.5,
                       alpha: 0.85, rise: 20, base: 5 };
// Dark grey-green against the locked pale sky (0xb2cc98):
// contrast > 4:1, pinned in test-life — dark enough to read
// as smoke, never so black it becomes the sky.
export const SMOKE_COLOR = 0x1d2620;

// Cloak colours by trade: mourning black and penny gold carry
// Cairnmarket; each trade keeps a muted working colour.
const CLOAK = {
  inn: 0x6e4a2c, tavern: 0x5e3a34, eatery: 0x77603c, bakery: 0x8a7350,
  market: 0x7a6234, smith: 0x4c3a30, wainwright: 0x5c4a34,
  healer: 0xb8b4a4, apothecary: 0x4e5e4a, stable: 0x5a4630,
  mill: 0x6a6250, warehouse: 0x54504a, temple: 0x3c3a44,
  mourner: 0x242228, scribe: 0x3e4a5a, guildhall: 0x4a3c28,
  bathhouse: 0x5e6e72, theatre: 0x3a2c44, civic: 0x4c4438,
  historic: 0x5c5244, recreation: 0x4e5c3e, other: 0x5c4c3a,
};
const SKIN_TONES = [0xc9a37e, 0xa87c58, 0x8a6248, 0xd8b490, 0x74523c];

function rng(seed) {
  let s = seed >>> 0;
  return () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
}

// Pure NPC simulation: idle at the door, wander the home ground,
// come back. Deterministic per seed so tests can pin behaviour.
export class NpcSim {
  constructor(spawns, { cap = 44, centre = [0, 0], radius = 800 } = {}) {
    const rand = rng(20261215);
    const doors = spawns
      .filter(s => (s.kind === 'trade' || s.kind === 'civic')
        && Math.hypot(s.p[0] - centre[0], s.p[1] - centre[1]) <= radius)
      .sort((a, b) => Math.hypot(a.p[0] - centre[0], a.p[1] - centre[1])
                    - Math.hypot(b.p[0] - centre[0], b.p[1] - centre[1]));
    this.npcs = [];
    for (const s of doors) {
      if (this.npcs.length >= cap) break;
      // One figure per door, doors thinned so the street is
      // peopled, not queued.
      if (this.npcs.some(n => Math.hypot(n.home[0] - s.p[0], n.home[1] - s.p[1]) < 16))
        continue;
      const a = rand() * Math.PI * 2, d = 2 + rand() * 4;
      this.npcs.push({
        trade: s.trade || 'other',
        home: [s.p[0], s.p[1]],
        x: s.p[0] + Math.cos(a) * d, y: s.p[1] + Math.sin(a) * d,
        tx: 0, ty: 0, state: 'idle', timer: rand() * 6,
        heading: rand() * Math.PI * 2, speed: 0,
        phase: rand() * Math.PI * 2,
        cloak: CLOAK[s.trade] ?? CLOAK.other,
        skin: SKIN_TONES[Math.floor(rand() * SKIN_TONES.length)],
        lantern: rand() < 0.3,
        scale: 0.92 + rand() * 0.16,
      });
    }
    this.rand = rand;
  }
  update(dt) {
    for (const n of this.npcs) {
      n.timer -= dt;
      if (n.state === 'idle') {
        n.speed = 0;
        if (n.timer <= 0) {
          const a = this.rand() * Math.PI * 2;
          // a worker keeps to their station: a step or two, then back
          const d = n.post ? 0.3 + this.rand() * 1.6 : 4 + this.rand() * 13;
          n.tx = n.home[0] + Math.cos(a) * d;
          n.ty = n.home[1] + Math.sin(a) * d;
          n.state = 'walk';
        }
      } else {
        const dx = n.tx - n.x, dy = n.ty - n.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 0.6 || n.timer < -22) {
          n.state = 'idle';
          n.timer = n.post ? 7 + this.rand() * 14 : 2.5 + this.rand() * 7;
          n.speed = 0;
          if (n.post) n.heading = Math.atan2(n.face[0] - n.x, n.face[1] - n.y);
        } else {
          n.speed = 1.15;
          n.heading = Math.atan2(dx, dy);
          n.x += dx / dist * n.speed * dt;
          n.y += dy / dist * n.speed * dt;
          n.phase += dt * 6.4;
        }
      }
    }
  }
}

export function buildLife(ctx, spawns,
    { touch = false, centre = [0, 0], yaw = 0, heroSmoke = null, workers = [], people = [], actors = null } = {}) {
  const group = new THREE.Group();
  const sim = new NpcSim(spawns, { cap: touch ? 30 : 44, centre });
  // Opening view guarantee (spawn audit: 0 NPCs, 0 smoke, 1 banner
  // in the opening cone — selection centred on town origin, not
  // spawn). A street cluster ahead of spawn: people, banners,
  // chimney smoke, lantern posts, whatever the doors gave.
  const fwd = [Math.sin(yaw), Math.cos(yaw)];
  const rgt = [Math.cos(yaw), -Math.sin(yaw)];
  const ahead = (d, lat) => [centre[0] + fwd[0] * d + rgt[0] * lat,
                             centre[1] + fwd[1] * d + rgt[1] * lat];
  const openingTrades = ['inn', 'mourner', 'market', 'smith',
                         'healer', 'tavern', 'scribe'];
  [[11, -2.6], [15, 2.2], [20, -3.4], [24, 1.4], [29, -1.8],
   [34, 3.2], [18, 4.6]].forEach(([d, lat], i) => {
    const [x, y] = ahead(d, lat);
    sim.npcs.push({
      trade: openingTrades[i], home: [x, y], x, y, tx: 0, ty: 0,
      state: 'idle', timer: 2 + i * 1.7, heading: yaw + Math.PI,
      speed: 0, phase: i * 1.31,
      cloak: CLOAK[openingTrades[i]] ?? CLOAK.other,
      skin: SKIN_TONES[i % SKIN_TONES.length],
      lantern: i % 2 === 0, scale: 0.95 + (i % 3) * 0.06, opening: true,
    });
  });
  // The quarter's own people at their workplaces (catalog roles):
  // each stands at the front of the station they keep, facing it.
  workers.forEach((w, i) => {
    sim.npcs.push({
      trade: 'worker', id: w.id, home: [w.x, w.y], x: w.x, y: w.y, tx: 0, ty: 0,
      state: 'idle', timer: 3 + i, post: true, face: w.face,
      heading: Math.atan2(w.face[0] - w.x, w.face[1] - w.y), speed: 0, phase: i * 0.77,
      cloak: w.cloak ?? CLOAK.other, skin: SKIN_TONES[(i * 3) % SKIN_TONES.length],
      lantern: false, scale: 0.94 + (i % 4) * 0.04,
    });
  });
  // The region's catalog people (Dec 2026): where the March has its own
  // actors, they are the town. Workers keep their stations, the rest
  // take the street slots nearest the opening view first, and the
  // stand-in robed figures are dropped. A person whose model failed to
  // load keeps a robed figure so the slot is not empty.
  if (actors && actors.size) {
    const fixed = sim.npcs.filter(n => n.trade === 'worker');
    const street = sim.npcs.filter(n => n.trade !== 'worker')
      .sort((a, b) => (b.opening ? 1 : 0) - (a.opening ? 1 : 0));
    const roam = people.filter(p => !fixed.some(n => n.id === p.id));
    sim.npcs.length = 0;
    sim.npcs.push(...fixed);
    roam.forEach((p, i) => {
      const slot = street[i];
      if (!slot) return;
      slot.id = p.id; slot.trade = 'person'; slot.lantern = false;
      sim.npcs.push(slot);
    });
  }
  const npcs = sim.npcs;
  for (const n of npcs) {
    const tpl = n.id && actors?.get(n.id);
    if (!tpl) continue;
    n.actor = spawnActor(tpl);
    n.scale = 1;
    group.add(n.actor.obj);
  }
  const counts = { npcs: npcs.length, banners: 0, birds: 0, emitters: 0,
                   lanterns: 0 };

  // ---- instanced bodies: cloak, head, hood, arms, lantern ----
  const parts = {};
  if (npcs.length) {
    const cloakGeo = robe();
    const headGeo = new THREE.SphereGeometry(0.2, 20, 14);
    headGeo.translate(0, 1.62, 0);
    const hoodGeo = cowl();
    hoodGeo.translate(0, 0, 0.035);
    const armGeo = softCylinder(0.11, 0.085, 0.78, 12, 0.04);
    armGeo.translate(0, -0.34, 0);
    const lampGeo = lantern(0.1).glass;
    const clothMat = new THREE.MeshStandardMaterial({
      color: 0xffffff, roughness: 0.96, envMapIntensity: 0.3 });
    const skinMat = new THREE.MeshStandardMaterial({
      color: 0xffffff, roughness: 0.8, envMapIntensity: 0.3 });
    const mk = (geo, mat) => {
      const mesh = new THREE.InstancedMesh(geo, mat, npcs.length);
      mesh.frustumCulled = false;
      mesh.castShadow = true;
      group.add(mesh);
      return mesh;
    };
    parts.cloak = mk(cloakGeo, clothMat);
    parts.head = mk(headGeo, skinMat);
    parts.hood = mk(hoodGeo, clothMat);
    parts.armL = mk(armGeo, clothMat);
    parts.armR = mk(armGeo, clothMat);
    parts.lamp = mk(lampGeo, glowMaterial('rushlight'));
    npcs.forEach((n, i) => {
      const cloak = new THREE.Color(n.cloak)
        .multiplyScalar(0.85 + hash2(n.home[0], n.home[1], 161) * 0.35);
      parts.cloak.setColorAt(i, cloak);
      parts.hood.setColorAt(i, cloak.clone().multiplyScalar(1.18));
      parts.armL.setColorAt(i, cloak);
      parts.armR.setColorAt(i, cloak);
      parts.head.setColorAt(i, new THREE.Color(n.skin));
    });
    for (const mesh of Object.values(parts))
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }

  // ---- smoke / steam ----
  const emitters = spawns
    .filter(s => ['smith', 'mill', 'bakery', 'bathhouse', 'healer', 'inn']
      .includes(s.trade)
      && Math.hypot(s.p[0] - centre[0], s.p[1] - centre[1]) <= 800)
    .filter((s, i, a) => a.findIndex(q =>
      Math.hypot(q.p[0] - s.p[0], q.p[1] - s.p[1]) < 55) === i)
    .slice(0, touch ? 4 : 6)
    .map(s => ({
      x: s.p[0], y: s.p[1],
      steam: ['bathhouse', 'healer'].includes(s.trade),
      phase: hash2(s.p[0], s.p[1], 162) * 10,
    }));
  // Restraint pass: no forced hero plume or staged chimneys over
  // the opening street; smoke rises only from real working doors.
  void heroSmoke;
  counts.emitters = emitters.length;
  // Billboard sprite smoke. The Points/shader plume audited
  // absent on the device GPU (specks only, twice) — sprites
  // are metre-sized quads the GPU cannot shrink to points:
  // stacked soft discs rising, growing, dissolving. Hero
  // plume full density, chimney plumes lighter. Dark column
  // against the sickly sky; steam a pale wash.
  const smokeSprites = [];
  {
    const tex = softDiscTexture();
    emitters.forEach((em, ei) => {
      const per = em.hero ? SMOKE.per : 14;
      const col = em.steam ? 0x8a9a8c : SMOKE_COLOR;
      for (let i = 0; i < per; i++) {
        const mat = new THREE.SpriteMaterial({
          map: tex, color: col, transparent: true, opacity: 0,
          depthWrite: false, fog: false,
        });
        const sp = new THREE.Sprite(mat);
        sp.frustumCulled = false;
        sp.renderOrder = 7; // after fog banks (6): stays dark
        sp.userData.surface = em.hero ? 'smoke:hero' : 'smoke';
        group.add(sp);
        smokeSprites.push({ sp, em, i, per });
      }
    });
  }
  counts.smokeSprites = smokeSprites.length;

  // ---- no ash motes ----
  // Removed: ash spawned up to 26 m high in a box around the player
  // and read as floating specks in the sky over every roof.

  // ---- noxious mist hugging the ground ----
  // Soft analytic puffs (materials.js softPointsMaterial): no texture
  // to band into rings, faded in from 6 m so none sits on the lens.
  // Every puff follows its own patch of ground, so on a slope it
  // stays in the hollow instead of hanging at the player's height.
  const MIST = touch ? 46 : 80;
  const mistOff = new Float32Array(MIST * 3);   // x, lift, z around player
  const mistSeed = new Float32Array(MIST * 2);
  const mistPos = new Float32Array(MIST * 3);
  const mistCol = new Float32Array(MIST * 3);
  const mistSize = new Float32Array(MIST);
  const mistAlpha = new Float32Array(MIST);
  {
    const rand = rng(4242);
    const base = new THREE.Color(0x9db89b);
    for (let i = 0; i < MIST; i++) {
      mistOff.set([(rand() - 0.5) * 130, 0.4 + rand() * 1.8,
                   (rand() - 0.5) * 130], i * 3);
      mistSeed.set([rand() * 10, 0.5 + rand()], i * 2);
      mistCol.set([base.r, base.g, base.b], i * 3);
      mistSize[i] = 7 + rand() * 7;
      mistAlpha[i] = 0.10 + rand() * 0.08;
    }
  }
  const mistGeo = new THREE.BufferGeometry();
  mistGeo.setAttribute('position', new THREE.Float32BufferAttribute(mistPos, 3));
  mistGeo.setAttribute('aColor', new THREE.Float32BufferAttribute(mistCol, 3));
  mistGeo.setAttribute('aSize', new THREE.Float32BufferAttribute(mistSize, 1));
  mistGeo.setAttribute('aAlpha', new THREE.Float32BufferAttribute(mistAlpha, 1));
  const mistMat = softPointsMaterial({ nearFade: 6 });
  const mist = new THREE.Points(mistGeo, mistMat);
  mist.frustumCulled = false;
  mist.renderOrder = 4;
  mist.userData.surface = 'mist';
  group.add(mist);

  // ---- birds: dark wings circling over town and river ----
  const BIRDS = touch ? 10 : 16;
  counts.birds = BIRDS;
  const birdGeo = new THREE.BufferGeometry();
  birdGeo.setAttribute('position', new THREE.Float32BufferAttribute([
    0, 0, 0.55, -1.15, 0.18, -0.35, 0, 0, -0.15,
    0, 0, 0.55, 0, 0, -0.15, 1.15, 0.18, -0.35,
  ], 3));
  birdGeo.computeVertexNormals();
  const birds = new THREE.InstancedMesh(birdGeo,
    new THREE.MeshBasicMaterial({ color: 0x1e2226, side: THREE.DoubleSide }),
    BIRDS);
  birds.frustumCulled = false;
  group.add(birds);
  const flocks = [
    { cx: -120, cy: 160, r: 150, h: 62, speed: 0.055 },
    { cx: 260, cy: -240, r: 210, h: 84, speed: -0.042 },
  ];

  // ---- animated banners at civic/market doors ----
  const bannerDoors = spawns
    .filter(s => ['guildhall', 'market', 'temple', 'theatre', 'inn', 'civic']
      .includes(s.trade)
      && Math.hypot(s.p[0] - centre[0], s.p[1] - centre[1]) <= 700)
    .filter((s, i, a) => a.findIndex(q =>
      Math.hypot(q.p[0] - s.p[0], q.p[1] - s.p[1]) < 70) === i)
    .slice(0, touch ? 8 : 14);
  // Mourning banners flanking the opening street.
  for (const [d, lat] of [[14, -5.2], [14, 5.2], [30, -5.6], [30, 5.6]])
    bannerDoors.unshift({ trade: 'inn', p: ahead(d, lat) });
  const banners = [];
  {
    const poleGeo = new THREE.CylinderGeometry(0.06, 0.08, 4.6, 5);
    poleGeo.translate(0, 2.3, 0);
    const poles = new THREE.InstancedMesh(poleGeo,
      new THREE.MeshStandardMaterial({ color: 0x4a3826, roughness: 1 }),
      Math.max(1, bannerDoors.length));
    poles.frustumCulled = false;
    const m = new THREE.Matrix4();
    bannerDoors.forEach((s, i) => {
      const g = Math.max(ctx.heightAt(s.p[0], s.p[1]), ctx.waterLevel + 0.2);
      m.makeTranslation(s.p[0] + 3.2, g, -(s.p[1] + 1.5));
      poles.setMatrixAt(i, m);
      const geo = new THREE.PlaneGeometry(1.05, 1.9, 6, 5);
      const posAttr = geo.getAttribute('position');
      const cols = new Float32Array(posAttr.count * 3);
      const gold = new THREE.Color(0xd8b36a), veil = new THREE.Color(0x242228);
      for (let vi = 0; vi < posAttr.count; vi++) {
        const f = (posAttr.array[vi * 3 + 1] + 0.95) / 1.9; // 0 bottom
        const c = f > 0.55 ? gold : veil;
        cols.set([c.r, c.g, c.b], vi * 3);
      }
      geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
      const mesh = new THREE.Mesh(geo, clothMaterial());
      mesh.position.set(s.p[0] + 3.2, g + 3.55, -(s.p[1] + 1.5));
      mesh.rotation.y = hash2(s.p[0], s.p[1], 163) * Math.PI;
      mesh.frustumCulled = false;
      group.add(mesh);
      banners.push({ mesh, base: Float32Array.from(posAttr.array),
                     phase: hash2(s.p[0], s.p[1], 164) * 9 });
    });
    if (bannerDoors.length) group.add(poles);
    counts.banners = banners.length;
  }

  // Rushlight posts down the opening street, lit in daylight
  // gloom so the way reads inhabited, not abandoned-clean.
  {
    const spots = [];
    for (const d of [8, 18, 28, 40])
      for (const lat of [-4.4, 4.4]) spots.push(ahead(d, lat));
    const postGeo = softCylinder(0.1, 0.065, 3.1, 12, 0.03);
    postGeo.translate(0, 1.55, 0);
    const head = lantern(0.22);
    const lampGeo = head.glass.translate(0, 3.3, 0);
    const frameGeo = head.frame.translate(0, 3.3, 0);
    const posts = new THREE.InstancedMesh(postGeo,
      new THREE.MeshStandardMaterial({ color: 0x3a2c1e, roughness: 1 }),
      spots.length);
    const lamps = new THREE.InstancedMesh(lampGeo,
      glowMaterial('rushlight'), spots.length);
    const frames = new THREE.InstancedMesh(frameGeo,
      new THREE.MeshStandardMaterial({ color: 0x2e2620, roughness: 0.7, metalness: 0.5 }), spots.length);
    const m = new THREE.Matrix4();
    spots.forEach(([x, y], i) => {
      const g = Math.max(ctx.heightAt(x, y), ctx.waterLevel + 0.2);
      m.makeTranslation(x, g, -y);
      posts.setMatrixAt(i, m); lamps.setMatrixAt(i, m); frames.setMatrixAt(i, m);
    });
    posts.frustumCulled = lamps.frustumCulled = frames.frustumCulled = false;
    group.add(posts, lamps, frames);
    counts.lanterns = spots.length;
  }

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(),
        e = new THREE.Euler(), v = new THREE.Vector3(), s3 = new THREE.Vector3();
  const setPart = (mesh, i, x, y, z, ry, scale, rx = 0) => {
    e.set(rx, ry, 0, 'YXZ'); q.setFromEuler(e);
    v.set(x, y, z); s3.set(scale, scale, scale);
    m4.compose(v, q, s3);
    mesh.setMatrixAt(i, m4);
  };

  function update(dt, t, player) {
    sim.update(dt);
    npcs.forEach((n, i) => {
      const g = Math.max(ctx.heightAt(n.x, n.y), ctx.waterLevel - 0.4);
      const bob = n.speed > 0 ? Math.abs(Math.sin(n.phase)) * 0.07
        : Math.sin(t * 1.4 + n.phase) * 0.015;
      const ry = -n.heading;
      if (n.actor) {
        // the actor's own body: the robed parts fold away under it
        for (const k of ['cloak', 'head', 'hood', 'armL', 'armR', 'lamp']) setPart(parts[k], i, n.x, g - 50, -n.y, 0, 0.0001);
        n.walkMix = (n.walkMix ?? 0) + ((n.speed > 0 ? 1 : 0) - (n.walkMix ?? 0)) * Math.min(1, dt * 5);
        n.actor.obj.position.set(n.x, g + Math.abs(Math.sin(n.phase)) * 0.03 * n.walkMix, -n.y);
        n.actor.obj.rotation.y = Math.PI + ry;
        poseActor(n.actor, { walk: n.walkMix, phase: n.phase, t, seed: i * 1.7 });
        return;
      }
      setPart(parts.cloak, i, n.x, g + bob, -n.y, ry, n.scale);
      setPart(parts.head, i, n.x, g + bob, -n.y, ry, n.scale);
      setPart(parts.hood, i, n.x, g + bob, -n.y, ry, n.scale);
      const swing = n.speed > 0 ? Math.sin(n.phase) * 0.55 : Math.sin(t * 1.1 + n.phase) * 0.06;
      const sx = Math.cos(n.heading), sy = -Math.sin(n.heading);
      setPart(parts.armL, i, n.x - sx * 0.42 * n.scale, g + 1.42 * n.scale + bob,
              -(n.y - sy * 0.42 * n.scale), ry, n.scale, swing);
      setPart(parts.armR, i, n.x + sx * 0.42 * n.scale, g + 1.42 * n.scale + bob,
              -(n.y + sy * 0.42 * n.scale), ry, n.scale, -swing);
      const lampScale = n.lantern ? n.scale : 0.0001;
      setPart(parts.lamp, i,
        n.x + Math.sin(n.heading) * 0.45 + sx * 0.42,
        g + 0.95 * n.scale + bob,
        -(n.y + Math.cos(n.heading) * 0.45 + sy * 0.42), ry, lampScale);
    });
    for (const mesh of Object.values(parts)) mesh.instanceMatrix.needsUpdate = true;

    for (const { sp, em, i, per } of smokeSprites) {
      // Hero plume rises from the street brazier (builders),
      // not chimney height; drift small so the column stays
      // in the composed frame.
      const g = Math.max(ctx.heightAt(em.x, em.y), ctx.waterLevel)
        + (em.hero ? 1.4 : SMOKE.base);
      const rise = em.hero ? 26 : SMOKE.rise;
      const f = ((t * 0.055 + em.phase + i / per) % 1);
      const drift = f * f * (em.hero ? 5 : 13);
      sp.position.set(
        em.x + Math.sin(f * 9 + em.phase) * (0.5 + f * (em.hero ? 1.6 : 3.4)) + drift * 0.55,
        g + f * rise,
        -(em.y + Math.cos(f * 7 + em.phase) * (0.5 + f * (em.hero ? 1.6 : 3.4)) - drift * 0.3));
      const sizeScale = em.hero ? 1 : (em.steam ? 0.7 : 0.5);
      const size = (SMOKE.size0 + f * (SMOKE.size1 - SMOKE.size0)) * sizeScale;
      sp.scale.set(size, size * 0.92, 1);
      sp.material.opacity = (em.hero ? 0.92 : 0.7) * SMOKE.alpha
        * (em.hero
          ? 0.45 + 0.55 * Math.pow(Math.sin(Math.PI * Math.min(1, f * 1.08)), 0.5)
          : Math.pow(Math.sin(Math.PI * Math.min(1, f * 1.08)), 0.65));
      sp.material.rotation = em.phase + f * 1.7;
    }
    // mist: offsets drift around a point ahead of the player, each
    // puff seated on the ground under it
    const mcx = player.x + Math.sin(yaw) * 22, mcy = player.y + Math.cos(yaw) * 22;
    for (let i = 0; i < MIST; i++) {
      const j = i * 3;
      mistOff[j] += dt * mistSeed[i * 2 + 1] * 1.4;
      mistOff[j + 2] += dt * Math.sin(t * 0.22 + mistSeed[i * 2]) * 0.9;
      if (mistOff[j] > 65) mistOff[j] -= 130;
      if (mistOff[j + 2] > 65) mistOff[j + 2] -= 130;
      if (mistOff[j + 2] < -65) mistOff[j + 2] += 130;
      const wx = mcx + mistOff[j], wy = mcy - mistOff[j + 2];
      mistPos[j] = wx;
      mistPos[j + 1] = Math.max(ctx.heightAt(wx, wy), ctx.waterLevel) + mistOff[j + 1];
      mistPos[j + 2] = -wy;
    }
    mist.geometry.getAttribute('position').needsUpdate = true;

    for (let i = 0; i < BIRDS; i++) {
      const flock = flocks[i % flocks.length];
      const a = t * flock.speed + i * 0.83;
      const r = flock.r * (0.75 + (i % 5) * 0.13);
      const x = flock.cx + Math.cos(a) * r;
      const y = flock.cy + Math.sin(a) * r;
      const h = Math.max(ctx.heightAt(x, y), ctx.waterLevel) + flock.h
        + Math.sin(t * 0.5 + i) * 4;
      const heading = Math.atan2(-Math.sin(a) * Math.sign(flock.speed),
                                 Math.cos(a) * Math.sign(flock.speed));
      const flap = 0.55 + Math.abs(Math.sin(t * 6 + i * 1.7)) * 0.9;
      e.set(0, -heading, 0, 'YXZ'); q.setFromEuler(e);
      // Beyond 260 m a bird is only a speck in the sky: hide it.
      const near = Math.hypot(x - player.x, y - player.y) < 260 ? 1 : 0.0001;
      v.set(x, h, -y); s3.set(1.5 * near, flap * 1.5 * near, 1.5 * near);
      m4.compose(v, q, s3);
      birds.setMatrixAt(i, m4);
    }
    birds.instanceMatrix.needsUpdate = true;

    for (const b of banners) {
      const attr = b.mesh.geometry.getAttribute('position');
      for (let vi = 0; vi < attr.count; vi++) {
        const bx = b.base[vi * 3], by = b.base[vi * 3 + 1];
        const hang = (0.95 - by) / 1.9; // freer at the hem
        attr.array[vi * 3 + 2] =
          Math.sin(t * 2.6 + b.phase + bx * 4 + by * 2) * 0.16 * hang
          + Math.sin(t * 5.1 + b.phase) * 0.05 * hang;
      }
      attr.needsUpdate = true;
    }
  }

  // Prime the plume: sprites start opacity 0 at origin until
  // the first update tick — first frames audited smokeless.
  update(0, 3.7, { x: centre[0], y: centre[1] });
  return { group, update, sim, counts, pointMaterials: [mistMat] };
}
