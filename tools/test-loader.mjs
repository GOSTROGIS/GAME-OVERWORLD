// Node module hooks: resolve bare 'three'/'earcut' to the test
// stubs so builder/materials geometry maths runs headless.
// Registered from test-materials.mjs via module.register().
export async function resolve(specifier, context, next) {
  if (specifier === 'three')
    return { url: new URL('./stubs/three.mjs', import.meta.url).href, shortCircuit: true };
  // three's addons (GLTF loading, skeleton clone) are browser-only here
  if (specifier.startsWith('three/addons/'))
    return { url: new URL('./stubs/three-addons.mjs', import.meta.url).href, shortCircuit: true };
  if (specifier === 'earcut')
    return { url: new URL('./stubs/earcut.mjs', import.meta.url).href, shortCircuit: true };
  // strip cache-bust queries (./materials.js?v=1) for the filesystem
  if (specifier.includes('?v='))
    return next(specifier.split('?v=')[0], context);
  return next(specifier, context);
}
