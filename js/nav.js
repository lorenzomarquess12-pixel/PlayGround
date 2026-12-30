// Navegação, colisão e consultas de raio contra o cenário (AABBs) + campo de fluxo dos inimigos.
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, lambda, dt) => lerp(a, b, 1 - Math.exp(-lambda * dt));
export const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const pick = arr => arr[(Math.random() * arr.length) | 0];

export function angleDelta(from, to) {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}
export function turnToward(from, to, maxStep) {
  return from + clamp(angleDelta(from, to), -maxStep, maxStep);
}

// Interseção raio × AABB (slabs). Retorna t (ou Infinity). hit = {axis, sign} opcional.
export function rayAABB(ox, oy, oz, dx, dy, dz, c, hit) {
  let tmin = 0, tmax = Infinity, axis = -1, sgn = 0;
  if (Math.abs(dx) < 1e-9) { if (ox < c.minX || ox > c.maxX) return Infinity; }
  else {
    const inv = 1 / dx; let t1 = (c.minX - ox) * inv, t2 = (c.maxX - ox) * inv, s = -1;
    if (t1 > t2) { const tt = t1; t1 = t2; t2 = tt; s = 1; }
    if (t1 > tmin) { tmin = t1; axis = 0; sgn = s; }
    if (t2 < tmax) tmax = t2;
    if (tmin > tmax) return Infinity;
  }
  if (Math.abs(dy) < 1e-9) { if (oy < c.minY || oy > c.maxY) return Infinity; }
  else {
    const inv = 1 / dy; let t1 = (c.minY - oy) * inv, t2 = (c.maxY - oy) * inv, s = -1;
    if (t1 > t2) { const tt = t1; t1 = t2; t2 = tt; s = 1; }
    if (t1 > tmin) { tmin = t1; axis = 1; sgn = s; }
    if (t2 < tmax) tmax = t2;
    if (tmin > tmax) return Infinity;
  }
  if (Math.abs(dz) < 1e-9) { if (oz < c.minZ || oz > c.maxZ) return Infinity; }
  else {
    const inv = 1 / dz; let t1 = (c.minZ - oz) * inv, t2 = (c.maxZ - oz) * inv, s = -1;
    if (t1 > t2) { const tt = t1; t1 = t2; t2 = tt; s = 1; }
    if (t1 > tmin) { tmin = t1; axis = 2; sgn = s; }
    if (t2 < tmax) tmax = t2;
    if (tmin > tmax) return Infinity;
  }
  if (tmin < 0) return Infinity;
  if (hit) { hit.axis = axis; hit.sign = sgn; }
  return tmin;
}

export function raySphere(ox, oy, oz, dx, dy, dz, cx, cy, cz, r) {
  const ax = ox - cx, ay = oy - cy, az = oz - cz;
  const b = ax * dx + ay * dy + az * dz;
  const c = ax * ax + ay * ay + az * az - r * r;
  if (c > 0 && b > 0) return -1;
  const disc = b * b - c;
  if (disc < 0) return -1;
  const t = -b - Math.sqrt(disc);
  return t < 0 ? 0 : t;
}

// Resolve o empurrão de um círculo (x,z,r) contra um AABB. Retorna [x,z].
function pushCircleOut(x, z, r, c) {
  const nx = clamp(x, c.minX, c.maxX), nz = clamp(z, c.minZ, c.maxZ);
  let dx = x - nx, dz = z - nz;
  const d2 = dx * dx + dz * dz;
  if (d2 >= r * r) return null;
  if (d2 > 1e-8) {
    const d = Math.sqrt(d2);
    return [x + dx / d * (r - d), z + dz / d * (r - d)];
  }
  // centro dentro do AABB: sai pela face mais próxima
  const dl = x - c.minX, dr = c.maxX - x, dn = z - c.minZ, df = c.maxZ - z;
  const m = Math.min(dl, dr, dn, df);
  if (m === dl) return [c.minX - r, z];
  if (m === dr) return [c.maxX + r, z];
  if (m === dn) return [x, c.minZ - r];
  return [x, c.maxZ + r];
}

export class Nav {
  constructor(colliders, bounds = { minX: -20.2, maxX: 20.2, minZ: -44.4, maxZ: 52.2 }, cell = 0.7) {
    this.colliders = colliders;
    this.bounds = bounds;
    this.cell = cell;
    this.cols = Math.ceil((bounds.maxX - bounds.minX) / cell);
    this.rows = Math.ceil((bounds.maxZ - bounds.minZ) / cell);
    this.walk = new Uint8Array(this.cols * this.rows);
    this.dist = new Int32Array(this.cols * this.rows);
    this.queue = new Int32Array(this.cols * this.rows);
    this.blocking = colliders.filter(c => c.minY < 1.55 && c.maxY > 0.42);
    this.solid = colliders; // para tiros (inclui teto/paredes)
    this.buildGrid();
  }
  buildGrid() {
    const { cols, rows, cell, bounds, blocking } = this;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const wx = bounds.minX + (c + 0.5) * cell, wz = bounds.minZ + (r + 0.5) * cell;
        let ok = 1;
        for (let i = 0; i < blocking.length; i++) {
          const b = blocking[i];
          if (wx > b.minX - 0.45 && wx < b.maxX + 0.45 && wz > b.minZ - 0.45 && wz < b.maxZ + 0.45) { ok = 0; break; }
        }
        this.walk[r * cols + c] = ok;
      }
    }
  }
  cellOf(x, z) {
    const c = clamp(Math.floor((x - this.bounds.minX) / this.cell), 0, this.cols - 1);
    const r = clamp(Math.floor((z - this.bounds.minZ) / this.cell), 0, this.rows - 1);
    return [c, r];
  }
  cellPos(c, r) {
    return [this.bounds.minX + (c + 0.5) * this.cell, this.bounds.minZ + (r + 0.5) * this.cell];
  }
  idx(c, r) { return r * this.cols + c; }
  isWalkable(c, r) { return c >= 0 && r >= 0 && c < this.cols && r < this.rows && this.walk[r * this.cols + c] === 1; }
  nearestWalkable(c, r, maxR = 8) {
    if (this.isWalkable(c, r)) return [c, r];
    for (let rad = 1; rad <= maxR; rad++) {
      for (let dr = -rad; dr <= rad; dr++) for (let dc = -rad; dc <= rad; dc++) {
        if (Math.max(Math.abs(dr), Math.abs(dc)) !== rad) continue;
        if (this.isWalkable(c + dc, r + dr)) return [c + dc, r + dr];
      }
    }
    return null;
  }
  findWalkableNear(x, z) {
    const [c, r] = this.cellOf(x, z);
    const n = this.nearestWalkable(c, r, 10);
    return n ? this.cellPos(n[0], n[1]) : null;
  }
  walkableAt(x, z) {
    const [c, r] = this.cellOf(x, z);
    return this.isWalkable(c, r);
  }
  // BFS a partir da posição do jogador (campo de distância para todos os inimigos).
  computeField(px, pz) {
    const { cols, rows, walk, dist, queue } = this;
    let [sc, sr] = this.cellOf(px, pz);
    if (!this.isWalkable(sc, sr)) { const n = this.nearestWalkable(sc, sr, 8); if (!n) return; [sc, sr] = n; }
    dist.fill(-1);
    let head = 0, tail = 0;
    const s = sr * cols + sc; dist[s] = 0; queue[tail++] = s;
    const N8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
    while (head < tail) {
      const cur = queue[head++]; const cr = (cur / cols) | 0, cc = cur - cr * cols; const nd = dist[cur] + 1;
      for (let k = 0; k < 8; k++) {
        const dc = N8[k][0], dr = N8[k][1]; const nc = cc + dc, nr = cr + dr;
        if (nc < 0 || nr < 0 || nc >= cols || nr >= rows) continue;
        const ni = nr * cols + nc;
        if (!walk[ni] || dist[ni] !== -1) continue;
        if (dc && dr) { const a = this.isWalkable(cc + dc, cr), b = this.isWalkable(cc, cr + dr); if (!a || !b) continue; }
        dist[ni] = nd; queue[tail++] = ni;
      }
    }
  }
  // Próximo ponto do caminho para o jogador (ou null se já está em cima / sem rota).
  nextStep(x, z) {
    let [c, r] = this.cellOf(x, z);
    if (!this.isWalkable(c, r)) { const n = this.nearestWalkable(c, r, 6); if (!n) return null; [c, r] = n; }
    const d = this.dist[this.idx(c, r)];
    if (d < 0) return null;
    if (d <= 1) return null;
    let best = d, bc = -1, br = 0;
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      if (!dc && !dr) continue;
      const nc = c + dc, nr = r + dr;
      if (!this.isWalkable(nc, nr)) continue;
      if (dc && dr && (!this.isWalkable(c + dc, r) || !this.isWalkable(c, r + dr))) continue;
      const nd = this.dist[this.idx(nc, nr)];
      if (nd >= 0 && nd < best) { best = nd; bc = nc; br = nr; }
    }
    if (bc < 0) return null;
    return this.cellPos(bc, br);
  }
  pathDistance(x, z) {
    const [c, r] = this.cellOf(x, z);
    return this.isWalkable(c, r) ? this.dist[this.idx(c, r)] : -1;
  }
  collide(x, z, r) {
    const { blocking, bounds } = this;
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < blocking.length; i++) {
        const c = blocking[i];
        if (x + r < c.minX || x - r > c.maxX || z + r < c.minZ || z - r > c.maxZ) continue;
        const res = pushCircleOut(x, z, r, c);
        if (res) { x = res[0]; z = res[1]; }
      }
    }
    x = clamp(x, bounds.minX + 0.5, bounds.maxX - 0.5);
    z = clamp(z, bounds.minZ + 0.5, bounds.maxZ - 0.5);
    return [x, z];
  }
  // Linha de visão livre entre dois pontos (considera caixas sólidas).
  hasLOS(ax, ay, az, bx, by, bz) {
    const dx = bx - ax, dy = by - ay, dz = bz - az;
    const dist = Math.hypot(dx, dy, dz);
    if (dist < 0.01) return true;
    const ix = dx / dist, iy = dy / dist, iz = dz / dist;
    let best = dist - 0.05;
    for (let i = 0; i < this.solid.length; i++) {
      const t = rayAABB(ax, ay, az, ix, iy, iz, this.solid[i]);
      if (t < best) return false;
    }
    return true;
  }
  // Raio contra o mundo: caixas + piso + teto interno. Retorna {t,x,y,z,nx,ny,nz,hit,kind}
  rayWorld(ox, oy, oz, dx, dy, dz, maxDist = 140) {
    let best = maxDist, nx = 0, ny = 1, nz = 0, hit = false, kind = 'none';
    const h = { axis: 0, sign: 0 };
    for (let i = 0; i < this.solid.length; i++) {
      const t = rayAABB(ox, oy, oz, dx, dy, dz, this.solid[i], h);
      if (t > 0.02 && t < best) {
        best = t; hit = true; kind = 'wall';
        nx = h.axis === 0 ? h.sign : 0; ny = h.axis === 1 ? h.sign : 0; nz = h.axis === 2 ? h.sign : 0;
      }
    }
    // piso (interior y≈0.02, pátio y≈-0.01)
    if (dy < -1e-6) {
      const floorY = (oz < 16.4) ? 0.03 : -0.01;
      const t = (floorY - oy) / dy;
      if (t > 0.02 && t < best) { best = t; hit = true; kind = 'floor'; nx = 0; ny = 1; nz = 0; }
    }
    // teto interno
    if (dy > 1e-6 && oz < 16.4 && oz > -44.6) {
      const t = (6.32 - oy) / dy;
      if (t > 0.02 && t < best) { best = t; hit = true; kind = 'ceiling'; nx = 0; ny = -1; nz = 0; }
    }
    return { t: best, x: ox + dx * best, y: oy + dy * best, z: oz + dz * best, nx, ny, nz, hit, kind };
  }
}
