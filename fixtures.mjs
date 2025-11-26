export function* rounds(players) {
  const ring = Array.from(players);
  if (ring.length < 2 || new Set(ring).size !== ring.length ||
      ring.some(p => typeof p !== "string" || !p.trim())) {
    throw new TypeError("Expected at least two distinct names");
  }
  if (ring.length % 2) ring.push(null);
  for (let i = 1; i < ring.length; i++) {
    const games = [];
    let bye = null;
    for (let j = 0; j < ring.length / 2; j++) {
      const a = ring[j], b = ring[ring.length - 1 - j];
      if (a === null || b === null) bye = a ?? b;
      else games.push([a, b]);
    }
    yield { games, bye };
    ring.splice(1, 0, ring.pop());
  }
}
