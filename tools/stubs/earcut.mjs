// Earcut stand-in for node tests: fan triangulation, correct for
// the convex sample footprints the tests use.
export default function earcut(flat) {
  const n = flat.length / 2, tris = [];
  for (let i = 1; i + 1 < n; i++) tris.push(0, i, i + 1);
  return tris;
}
