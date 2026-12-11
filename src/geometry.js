// Pure geometry for a top-fold card with parallel-fold pop-ups.
//
// The spine runs along the x axis at the origin. The base panel lies flat along +z.
// The lid panel is hinged at the spine and opens by angle θ (0 = closed, 90° = upright).
//
// Each pop-up layer is a parallel fold: a strip glued to the base at distance b from the spine
// and to the lid at distance a from the spine. Its front face (height a) stays parallel to the
// lid and its top face (depth b) stays parallel to the base, so the layer rises as the card opens.
// Closed, everything folds flat, which means it can be printed and die-cut from flat sheets.

export const CARD = {
  W: 1.4, // card width (x)
  H: 1.0, // panel depth (spine to edge)
  layers: [
    { name: 'popScene', w: 1.2, a: 0.62, b: 0.3 }, // backdrop scene
    { name: 'popIcon', w: 0.62, a: 0.42, b: 0.52 }, // main pop-out icon
  ],
};

export const deg = (d) => (d * Math.PI) / 180;

/** Unit vectors for an opening angle. u: along the base. v: along the lid. n: lid's inner normal. */
export function frame(theta) {
  const u = [0, 0, 1];
  const v = [0, Math.sin(theta), Math.cos(theta)];
  const n = [0, -Math.cos(theta), Math.sin(theta)];
  return { u, v, n };
}

const add = (...vs) => vs.reduce((acc, p) => acc.map((c, i) => c + p[i]), [0, 0, 0]);
const scale = (p, s) => p.map((c) => c * s);

/**
 * Returns the start (S) and end (E) edge of every surface for opening angle θ.
 * Each surface spans x ∈ [-w/2, w/2] between S and E.
 * `dir` is 'u' for surfaces parallel to the base and 'v' for those parallel to the lid.
 * A tiny offset per surface keeps coplanar faces from z-fighting when the card is closed.
 */
export function surfaces(theta) {
  const { u, v, n } = frame(theta);
  const eps = 0.0025;
  const out = [];

  out.push({ name: 'base', dir: 'u', w: CARD.W, S: [0, -eps, 0], E: add(scale(u, CARD.H), [0, -eps, 0]) });
  const lidOff = scale(n, -eps * 4);
  out.push({ name: 'lid', dir: 'v', w: CARD.W, S: lidOff, E: add(scale(v, CARD.H), lidOff) });

  CARD.layers.forEach((L, i) => {
    const off = eps * (i + 1);
    // front face: from b·u, running parallel to the lid for length a
    const fS = add(scale(u, L.b), scale(n, -off));
    const fE = add(fS, scale(v, L.a));
    // top face: from a·v (on the lid), running parallel to the base for length b
    const tS = add(scale(v, L.a), [0, off, 0]);
    const tE = add(tS, scale(u, L.b));
    out.push({ name: `${L.name}:front`, layer: L.name, dir: 'v', w: L.w, S: fS, E: fE });
    out.push({ name: `${L.name}:top`, layer: L.name, dir: 'u', w: L.w, S: tS, E: tE });
  });
  return out;
}

/** Height of the top fold of each layer above the base — useful for tests and labels. */
export function layerHeights(theta) {
  return CARD.layers.map((L) => L.a * Math.sin(theta));
}
