// Headless stand-ins for the three/addons modules actors.js uses. Tests
// never load a model, so the loader always fails and the town keeps its
// stand-in figures.
export class GLTFLoader {
  setMeshoptDecoder() { return this; }
  loadAsync() { return Promise.reject(new Error('no models in tests')); }
}
export const MeshoptDecoder = {};
export function clone(o) { return o; }
