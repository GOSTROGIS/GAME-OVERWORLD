// Catalog people in the walk (Dec 2026). The March's own actors replace
// the stand-in robed figures wherever a person has a model: the poseable
// candidate from HOLLOW-MARCH-PEOPLE, compressed for the web
// (tools/import_actors.py). Each actor is a skinned model on the
// studio rig (Root, Thigh/Shin/Foot.±1, Spine, Head, Arm/Forearm/Hand.±1),
// posed here by hand: a breathing idle at their station and a plain
// walking gait when they move. No clips ship with the candidates yet.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

// data/actors/index.json lists every person with a model. Loads only the
// ids asked for, in parallel. Missing or failed models are left out, so a
// person without one keeps the stand-in figure.
export async function loadActors(ids) {
  const out = new Map();
  if (!ids.length) return out;
  let index;
  try { index = await (await fetch('data/actors/index.json?v=1')).json(); } catch { return out; }
  const known = new Map((index.actors || []).map(a => [a.id, a]));
  await Promise.all([...new Set(ids)].filter(id => known.has(id)).map(id =>
    loader.loadAsync(`data/actors/${id}.glb?v=${known.get(id).v || 1}`).then(g => {
      g.scene.traverse(o => {
        if (o.isMesh) {
          o.castShadow = true; o.frustumCulled = false;
          // The painted albedo is lit by the grade like everything else.
          // Keep it matte so wet cloth does not read as plastic.
          if (o.material) { o.material.envMapIntensity = 0.35; o.material.roughness = Math.max(0.75, o.material.roughness ?? 1); }
        }
      });
      out.set(id, { scene: g.scene, meta: known.get(id) });
    }).catch(() => {})));
  return out;
}

const BONES = ['Root', 'Spine', 'Head', 'Thigh.-1', 'Shin.-1', 'Thigh.1', 'Shin.1',
  'Arm.-1', 'Forearm.-1', 'Arm.1', 'Forearm.1'];

// One posable instance of a loaded actor.
export function spawnActor(template) {
  const obj = cloneSkinned(template.scene);
  const bones = {};
  obj.traverse(o => { if (o.isBone && BONES.includes(o.name)) bones[o.name] = o; });
  const rest = {};
  for (const [k, b] of Object.entries(bones)) rest[k] = b.quaternion.clone();
  return { obj, bones, rest };
}

const qa = new THREE.Quaternion(), ax = new THREE.Vector3(1, 0, 0),
      ay = new THREE.Vector3(0, 1, 0), az = new THREE.Vector3(0, 0, 1);
function turn(inst, name, axis, angle) {
  const b = inst.bones[name];
  if (!b) return;
  b.quaternion.copy(inst.rest[name]).multiply(qa.setFromAxisAngle(axis, angle));
}

// Pose for this frame. walk runs from 0 at rest to 1 at a full stride,
// phase runs the stride, and t drives the idle breath and the glance about.
export function poseActor(inst, { walk, phase, t, seed }) {
  const s = Math.sin(phase), c = Math.cos(phase);
  const legs = 0.48 * walk, arms = 0.32 * walk;
  turn(inst, 'Thigh.-1', ax, s * legs);
  turn(inst, 'Thigh.1', ax, -s * legs);
  turn(inst, 'Shin.-1', ax, -Math.max(0, -c) * 0.7 * walk);
  turn(inst, 'Shin.1', ax, -Math.max(0, c) * 0.7 * walk);
  turn(inst, 'Arm.-1', ax, -s * arms);
  turn(inst, 'Arm.1', ax, s * arms);
  turn(inst, 'Forearm.-1', ax, -0.12 * walk);
  turn(inst, 'Forearm.1', ax, -0.12 * walk);
  const breath = Math.sin(t * 1.3 + seed) * 0.02 * (1 - walk);
  turn(inst, 'Spine', ax, breath + 0.05 * walk);
  // a slow look about while standing, eyes front while walking
  turn(inst, 'Head', ay, (1 - walk) * Math.sin(t * 0.23 + seed * 2.1) * 0.35);
  turn(inst, 'Root', az, Math.sin(phase) * 0.03 * walk);
}
