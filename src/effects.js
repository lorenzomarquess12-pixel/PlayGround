import * as THREE from 'three';
import { makeBloodPoolTexture, makeMistTexture } from './textures.js';

const _obj = new THREE.Object3D();

export class Effects {
  constructor(scene) {
    this.scene = scene;
    this.poolTex = makeBloodPoolTexture();
    this.mistTex = makeMistTexture();

    // ---- Instanced blood droplets ----
    this.maxDrops = 460;
    this.drops = Array.from({ length: this.maxDrops }, () => ({
      pos: new THREE.Vector3(), vel: new THREE.Vector3(), life: 0, maxLife: 1, size: 0.02, active: false, grounded: false,
    }));
    this.dropCursor = 0;
    const dropGeo = new THREE.IcosahedronGeometry(1, 1);
    const dropMat = new THREE.MeshStandardMaterial({
      color: 0xffffff, roughness: 0.24, metalness: 0.05, emissive: 0x1c0000, emissiveIntensity: 0.32,
    });
    this.dropMesh = new THREE.InstancedMesh(dropGeo, dropMat, this.maxDrops);
    this.dropMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.dropMesh.frustumCulled = false;
    this._c = new THREE.Color();
    for (let i = 0; i < this.maxDrops; i++) {
      _obj.position.set(0, -20, 0);
      _obj.scale.setScalar(0.0001);
      _obj.updateMatrix();
      this.dropMesh.setMatrixAt(i, _obj.matrix);
      this.dropMesh.setColorAt(i, this._c.set(0x7a0a0c));
    }
    this.dropMesh.instanceColor.needsUpdate = true;
    scene.add(this.dropMesh);

    // ---- Blood mist puffs ----
    this.mists = [];
    for (let i = 0; i < 36; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.mistTex, color: 0x8a0d0e, transparent: true, opacity: 0, depthWrite: false, blending: THREE.NormalBlending,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      sprite.renderOrder = 3;
      scene.add(sprite);
      this.mists.push({ sprite, mat, vel: new THREE.Vector3(), life: 0, maxLife: 1, size: 0.2, active: false });
    }
    this.mistCursor = 0;

    // ---- Bullet tracers ----
    this.tracers = [];
    for (let i = 0; i < 18; i++) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
      const mat = new THREE.LineBasicMaterial({
        color: 0xffd18a, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending,
      });
      const line = new THREE.Line(geo, mat);
      line.frustumCulled = false;
      line.visible = false;
      scene.add(line);
      this.tracers.push({ line, mat, life: 0 });
    }
    this.tracerCursor = 0;

    // ---- Shell casings ----
    const casingGeo = new THREE.CylinderGeometry(0.007, 0.0085, 0.03, 6);
    const casingMat = new THREE.MeshStandardMaterial({ color: 0xc39a45, metalness: 0.95, roughness: 0.28 });
    this.casings = [];
    for (let i = 0; i < 26; i++) {
      const mesh = new THREE.Mesh(casingGeo, casingMat);
      mesh.visible = false;
      scene.add(mesh);
      this.casings.push({
        mesh, vel: new THREE.Vector3(), ang: new THREE.Vector3(), life: 0, active: false,
      });
    }
    this.casingCursor = 0;

    // ---- Blood pools / decals ----
    this.poolGeo = new THREE.PlaneGeometry(2, 2);
    this.poolGeo.rotateX(-Math.PI / 2);
    this.pools = [];
    this.poolCursor = 0;
    this.maxPools = 64;
  }

  resetTransient() {
    for (const p of this.pools) {
      this.scene.remove(p.mesh);
      p.mat.dispose();
    }
    this.pools.length = 0;
    this.poolCursor = 0;
    for (let i = 0; i < this.maxDrops; i++) {
      this.drops[i].active = false;
      _obj.position.set(0, -20, 0);
      _obj.scale.setScalar(0.0001);
      _obj.updateMatrix();
      this.dropMesh.setMatrixAt(i, _obj.matrix);
    }
    this.dropMesh.instanceMatrix.needsUpdate = true;
    for (const m of this.mists) {
      m.active = false;
      m.sprite.visible = false;
    }
    for (const t of this.tracers) {
      t.line.visible = false;
      t.life = 0;
    }
    for (const c of this.casings) {
      c.active = false;
      c.mesh.visible = false;
    }
  }

  spawnBlood(origin, count = 12, dir = new THREE.Vector3(0, 0, -1), power = 1) {
    for (let n = 0; n < count; n++) {
      const i = this.dropCursor;
      this.dropCursor = (this.dropCursor + 1) % this.maxDrops;
      const d = this.drops[i];
      d.active = true;
      d.grounded = false;
      d.pos.copy(origin);
      d.pos.x += (Math.random() - 0.5) * 0.12;
      d.pos.y += (Math.random() - 0.5) * 0.12;
      d.pos.z += (Math.random() - 0.5) * 0.12;
      const spread = 1.6 + Math.random() * 2.4;
      d.vel.set(
        dir.x * (0.8 + Math.random() * 2.6) * power + (Math.random() - 0.5) * spread,
        dir.y * (0.5 + Math.random() * 1.6) * power + 0.8 + Math.random() * 2.4 * power,
        dir.z * (0.8 + Math.random() * 2.6) * power + (Math.random() - 0.5) * spread
      );
      d.size = (0.009 + Math.random() * 0.024) * (0.8 + Math.min(power, 2.2) * 0.22);
      d.maxLife = 0.9 + Math.random() * 1.2;
      d.life = d.maxLife;
      const palette = [0x470507, 0x5c0709, 0x740b0c, 0x330304, 0x510607];
      this.dropMesh.setColorAt(i, this._c.set(palette[Math.floor(Math.random() * palette.length)]));
    }
    this.dropMesh.instanceColor.needsUpdate = true;

    // A couple of fine red mist puffs
    const puffs = Math.min(4, Math.max(1, Math.round(count / 6)));
    for (let n = 0; n < puffs; n++) this.spawnMist(origin, dir, 0.55 + power * 0.35);
  }

  spawnMist(origin, dir, strength = 1) {
    const i = this.mistCursor;
    this.mistCursor = (this.mistCursor + 1) % this.mists.length;
    const m = this.mists[i];
    m.active = true;
    m.life = 0.32 + Math.random() * 0.35;
    m.maxLife = m.life;
    m.size = (0.12 + Math.random() * 0.12) * strength;
    m.sprite.position.copy(origin);
    m.sprite.position.x += (Math.random() - 0.5) * 0.15;
    m.sprite.position.y += (Math.random() - 0.5) * 0.15;
    m.sprite.position.z += (Math.random() - 0.5) * 0.15;
    m.vel.set(
      dir.x * (0.5 + Math.random() * 1.2) + (Math.random() - 0.5) * 0.7,
      0.2 + Math.random() * 0.8,
      dir.z * (0.5 + Math.random() * 1.2) + (Math.random() - 0.5) * 0.7
    );
    m.sprite.scale.setScalar(m.size);
    m.mat.opacity = 0.5;
    m.sprite.visible = true;
  }

  spawnPool(pos, radius = 0.8, instant = false) {
    let p;
    if (this.pools.length < this.maxPools) {
      const mat = new THREE.MeshBasicMaterial({
        map: this.poolTex, transparent: true, opacity: 0.92, depthWrite: false, side: THREE.DoubleSide,
        polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
      });
      const mesh = new THREE.Mesh(this.poolGeo, mat);
      mesh.renderOrder = 2;
      this.scene.add(mesh);
      p = { mesh, mat, grow: 0, radius, targetLife: 0 };
      this.pools.push(p);
    } else {
      p = this.pools[this.poolCursor];
      this.poolCursor = (this.poolCursor + 1) % this.maxPools;
      p.grow = 0;
      p.radius = radius;
    }
    p.mesh.position.set(pos.x, 0.026 + Math.random() * 0.006, pos.z);
    p.mesh.rotation.y = Math.random() * Math.PI * 2;
    p.mesh.scale.setScalar(Math.max(0.01, radius * (instant ? 1 : 0.15)));
    p.mesh.visible = true;
    p.mat.opacity = 0.92;
    if (instant) p.grow = 1;
    return p;
  }

  spawnTracer(start, end) {
    const t = this.tracers[this.tracerCursor];
    this.tracerCursor = (this.tracerCursor + 1) % this.tracers.length;
    const arr = t.line.geometry.attributes.position.array;
    arr[0] = start.x; arr[1] = start.y; arr[2] = start.z;
    arr[3] = end.x; arr[4] = end.y; arr[5] = end.z;
    t.line.geometry.attributes.position.needsUpdate = true;
    t.life = 0.065;
    t.line.visible = true;
    t.mat.opacity = 0.58;
  }

  spawnCasing(pos, vel) {
    const c = this.casings[this.casingCursor];
    this.casingCursor = (this.casingCursor + 1) % this.casings.length;
    c.active = true;
    c.life = 2.4;
    c.mesh.visible = true;
    c.mesh.position.copy(pos);
    c.vel.copy(vel);
    c.ang.set((Math.random() - 0.5) * 28, (Math.random() - 0.5) * 28, (Math.random() - 0.5) * 28);
    c.mesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
  }

  update(dt) {
    // Blood droplets
    for (let i = 0; i < this.maxDrops; i++) {
      const d = this.drops[i];
      if (!d.active) continue;
      d.life -= dt;
      if (d.life <= 0) {
        d.active = false;
        _obj.position.set(0, -20, 0);
        _obj.scale.setScalar(0.0001);
        _obj.updateMatrix();
        this.dropMesh.setMatrixAt(i, _obj.matrix);
        continue;
      }
      if (!d.grounded) {
        d.vel.y -= 9.8 * dt;
        d.pos.addScaledVector(d.vel, dt);
        if (d.pos.y <= 0.025) {
          d.pos.y = 0.025;
          d.grounded = true;
          d.vel.set(0, 0, 0);
        }
      } else {
        d.life -= dt * 1.4;
      }
      const fade = Math.min(1, d.life / 0.25);
      _obj.position.copy(d.pos);
      if (d.grounded) {
        _obj.scale.set(d.size * 1.9 * fade, d.size * 0.22, d.size * 1.5 * fade);
      } else {
        _obj.scale.setScalar(d.size * fade);
        // Stretch along vertical travel for a wet streak look
        _obj.scale.y = d.size * (1.1 + Math.min(1.8, Math.abs(d.vel.y) * 0.16)) * fade;
      }
      _obj.updateMatrix();
      this.dropMesh.setMatrixAt(i, _obj.matrix);
    }
    this.dropMesh.instanceMatrix.needsUpdate = true;

    // Mist
    for (const m of this.mists) {
      if (!m.active) continue;
      m.life -= dt;
      if (m.life <= 0) {
        m.active = false;
        m.sprite.visible = false;
        continue;
      }
      m.vel.multiplyScalar(1 - Math.min(1, dt * 3.2));
      m.vel.y += dt * 0.25;
      m.sprite.position.addScaledVector(m.vel, dt);
      const t = 1 - m.life / m.maxLife;
      m.sprite.scale.setScalar(m.size * (1 + t * 2.2));
      m.mat.opacity = 0.5 * (1 - t) * (1 - t);
    }

    // Tracers
    for (const t of this.tracers) {
      if (!t.line.visible) continue;
      t.life -= dt;
      if (t.life <= 0) {
        t.line.visible = false;
      } else {
        t.mat.opacity = Math.max(0, t.life / 0.065) * 0.58;
      }
    }

    // Casings
    for (const c of this.casings) {
      if (!c.active) continue;
      c.life -= dt;
      if (c.life <= 0) {
        c.active = false;
        c.mesh.visible = false;
        continue;
      }
      c.vel.y -= 9.8 * dt;
      c.mesh.position.addScaledVector(c.vel, dt);
      if (c.mesh.position.y < 0.025) {
        c.mesh.position.y = 0.025;
        c.vel.y *= -0.32;
        c.vel.x *= 0.55;
        c.vel.z *= 0.55;
        c.ang.multiplyScalar(0.5);
      }
      c.mesh.rotation.x += c.ang.x * dt;
      c.mesh.rotation.y += c.ang.y * dt;
      c.mesh.rotation.z += c.ang.z * dt;
    }

    // Pools growing
    for (const p of this.pools) {
      if (p.grow < 1) {
        p.grow = Math.min(1, p.grow + dt * 2.4);
        const e = 1 - Math.pow(1 - p.grow, 3);
        p.mesh.scale.setScalar(Math.max(0.01, p.radius * (0.15 + 0.85 * e)));
      }
    }
  }
}
