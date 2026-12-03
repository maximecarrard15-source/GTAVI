const Police = {
  list: [], foots: [], wanted: 0, heat: 0, sight: 0, blinkT: 0, bustT: 0,
  STARS: [0, 2, 5, 10, 16, 24],

  reset() {
    for (const c of this.list) Game.removeCar(c);
    this.list = [];
    for (const f of this.foots) Game.group.remove(f.group);
    this.foots = [];
    this.wanted = 0; this.heat = 0; this.sight = 0; this.bustT = 0;
    Game.dirtyHUD = true;
  },

  crime(n) {
    this.heat += n * 1.5;
    let lv = 0;
    for (let i = 0; i < this.STARS.length; i++) if (this.heat >= this.STARS[i]) lv = i;
    if (lv > this.wanted) { this.wanted = lv; Game.dirtyHUD = true; Game.toast('⚠ Les VCPD te cherchent !'); }
    if (Game.stats) Game.stats.maxStars = Math.max(Game.stats.maxStars || 0, this.wanted);
  },

  clear() { this.wanted = 0; this.heat = 0; this.bustT = 0; Game.dirtyHUD = true; },

  addStar() {
    if (this.wanted >= this.STARS.length - 1) {
      this.heat = this.STARS[this.STARS.length - 1] + 1;
    } else {
      this.heat = this.STARS[this.wanted + 1] + 0.5;
      this.wanted++;
    }
    this.sight = 0;
    Game.dirtyHUD = true;
    if (Game.stats) Game.stats.maxStars = Math.max(Game.stats.maxStars || 0, this.wanted);
    Game.toast('⭐ Niveau de recherche augmenté !');
  },

  randomRoadSpot(maxDist) {
    for (let i = 0; i < 24; i++) {
      const x = WORLD.Xs[Math.floor(Math.random() * WORLD.Xs.length)];
      const z = 100 + Math.random() * (WORLD.H - 200);
      const d = Math.hypot(x - Game.playerPos().x, z - Game.playerPos().z);
      if (d > 320 && d < maxDist) return { x, z };
    }
    return null;
  },

  update(dt, night) {
    const p = Game.playerPos();
    let close = false, nearest = 1e9;
    for (const c of this.list) if (!c.dead) {
      const d = c.pos.distanceTo(p);
      if (d < 620) close = true;
      nearest = Math.min(nearest, d);
    }
    if (close) this.sight = 0; else this.sight += dt;
    if (this.sight > 11 && this.wanted > 0) {
      this.wanted--; this.heat = Math.max(0, this.heat - 5); this.sight = 0;
      Game.dirtyHUD = true;
      if (this.wanted === 0) Game.toast('▷ Tu as semé la police.');
    }
    if (this.wanted === 0 && this.heat > 0) this.heat = Math.max(0, this.heat - dt * 0.25);
    if (this.wanted >= 1 && this.wanted < 5 && close) this.heat += dt * 0.25;

    if (this.wanted === 0) {
      const patrols = this.list.filter(c => c.driver === 'patrol' && !c.dead).length;
      if (patrols < 2) {
        const spot = this.randomRoadSpot(1000);
        if (spot) {
          const cop = new Car('police', spot.x, spot.z, Math.floor(Math.random() * 4) % 2 === 0 ? 0 : Math.PI);
          cop.driver = 'patrol';
          const xi = WORLD.Xs.indexOf(WORLD.Xs.reduce((a, b) => Math.abs(b - spot.x) < Math.abs(a - spot.x) ? b : a));
          cop.node = [xi, Math.max(0, Math.min(WORLD.Ys.length - 1, Math.floor(spot.z / 450)))];
          cop.dir = Math.random() < 0.5 ? 1 : 3;
          Game.addCar(cop); this.list.push(cop);
        }
      }
    }
    if (this.wanted >= 4 && Net.mode !== 'client' && !Game.player.deadState) {
      this.barCd = (this.barCd || 0) - dt;
      const aliveBar = (this.barricade || []).filter(c => !c.dead && this.list.includes(c));
      if (aliveBar.length === 0 && this.barCd <= 0) this.spawnBarricade();
    } else this.barricade = null;
    const want = Game.player.deadState ? 0 : Math.min(5, this.wanted);
    const alive = this.list.filter(c => !c.dead).length;
    if (alive < want * 2 + (want >= 4 ? 2 : 0)) {
      const spot = this.randomRoadSpot(1100);
      if (spot) {
        const cop = new Car('police', spot.x, spot.z, Math.floor(Math.random() * 4) % 2 === 0 ? 0 : Math.PI);
        cop.driver = 'cop';
        Game.addCar(cop); this.list.push(cop);
      }
    }
    const wantFoot = Game.player.deadState ? 0 : (this.wanted >= 2 ? this.wanted - 1 : 0);
    const aliveFoot = this.foots.filter(f => !f.dead).length;
    if (aliveFoot < wantFoot) {
      const spot = this.randomRoadSpot(900);
      if (spot) {
        const fc = new FootCop(spot.x, spot.z);
        Game.group.add(fc.group);
        this.foots.push(fc);
      }
    }
    for (const f of this.foots) f.update(dt);
    for (let i = this.foots.length - 1; i >= 0; i--) {
      const f = this.foots[i];
      if (!f.dead && this.wanted >= 2 && f.shootCd <= 0 && f.pos.distanceTo(p) < 280) {
        f.shootCd = Math.max(1.1, 1.9 - this.wanted * 0.15);
        Game.copShoot(f, p);
      }
      if (f.dead && f.deadT > 6) { Game.group.remove(f.group); this.foots.splice(i, 1); continue; }
      if (this.wanted === 0 && f.pos.distanceTo(p) > 600) { Game.group.remove(f.group); this.foots.splice(i, 1); continue; }
    }
    for (let i = this.list.length - 1; i >= 0; i--) {
      const c = this.list[i];
      if (c.dead) { this.list.splice(i, 1); continue; }
      if (this.wanted === 0 && c.driver === 'cop' && c.pos.distanceTo(p) > 600) {
        Game.removeCar(c);
        continue;
      }
      if (this.wanted >= 1 && c.driver === 'patrol') c.driver = 'cop';
      if (c.driver === 'cop') {
        this.driveCop(c, dt, p);
        c.shootCd -= dt;
        const d = Math.hypot(c.pos.x - p.x, c.pos.z - p.z, Game.player.jz || 0);
        if (this.wanted >= 2 && d < 220 && c.shootCd <= 0 && Math.abs(c.forwardSpd()) < 320) {
          c.shootCd = 1.6;
          Game.copShoot(c, p);
        }
      }
      this.blinkT += dt;
      const b = Math.floor(this.blinkT * 4) % 2 === 0;
      if (c.bar1) { c.bar1.material.color.setHex(b ? 0xff2222 : 0x330000); c.bar2.material.color.setHex(b ? 0x000033 : 0x2244ff); }
    }
    const anyCop = this.list.some(c => !c.dead && c.driver === 'cop');
    if (anyCop && this.wanted > 0) { Sound.startSiren(); Sound.setSirenVolume(Math.max(0, 1 - nearest / 700)); }
    else Sound.stopSiren();

    if (!Game.player.car && !Game.player.deadState && this.wanted >= 1) {
      let onFootThreat = false;
      const jz = Game.player.jz || 0;
      for (const c of this.list) if (!c.dead && Math.hypot(c.pos.x - p.x, c.pos.z - p.z, jz) < 42 && Math.abs(c.forwardSpd()) < 60) onFootThreat = true;
      for (const f of this.foots) if (!f.dead && Math.hypot(f.pos.x - p.x, f.pos.z - p.z, jz) < 34) onFootThreat = true;
      if (onFootThreat) {
        this.bustT += dt;
        if (this.bustT > 1.6) Game.busted();
      } else this.bustT = Math.max(0, this.bustT - dt);
    }
  },

  spawnBarricade() {
    const p = Game.playerPos();
    let dx, dz;
    const pc = Game.player.car;
    if (pc && Math.hypot(pc.vx, pc.vz) > 60) { dx = pc.vx; dz = pc.vz; }
    else { dx = Math.cos(Input.look.yaw); dz = Math.sin(Input.look.yaw); }
    const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
    const bx = p.x + dx * 520, bz = p.z + dz * 520;
    let bestX = null, bdX = 260;
    for (const x of WORLD.Xs) if (Math.abs(x - bx) < bdX) { bdX = Math.abs(x - bx); bestX = x; }
    let bestZ = null, bdZ = 260;
    for (const z of WORLD.Ys) if (Math.abs(z - bz) < bdZ) { bdZ = Math.abs(z - bz); bestZ = z; }
    if (bestX === null && bestZ === null) return;
    const onX = bestX !== null && (bestZ === null || bdX <= bdZ);
    const cars = [];
    const mk = (x, z, angle) => {
      const cop = new Car('police', x, z, angle);
      cop.driver = 'cop';
      Game.addCar(cop); this.list.push(cop); cars.push(cop);
    };
    let cx, cz;
    if (onX) {
      cz = Math.max(60, Math.min(WORLD.H - 60, bz));
      cx = bestX;
      mk(bestX - 22, cz, 0);
      mk(bestX + 22, cz, Math.PI);
    } else {
      cx = Math.max(60, Math.min(WORLD.CITY_X_MAX - 60, bx));
      cz = bestZ;
      mk(cx, bestZ - 22, Math.PI / 2);
      mk(cx, bestZ + 22, -Math.PI / 2);
    }
    for (const s of [-26, 26]) {
      const fc = new FootCop(cx - dx * 80 + dz * s, cz - dz * 80 - dx * s);
      Game.group.add(fc.group);
      this.foots.push(fc);
    }
    this.barricade = cars;
    this.barCd = 24;
    Game.toast('\ud83d\udea7 Barricade VCPD devant toi !', true);
  },

  driveCop(c, dt, target) {
    const dx = target.x - c.pos.x, dz = target.z - c.pos.z;
    const dist = Math.hypot(dx, dz);
    const want = Math.atan2(dz, dx);
    let diff = want - c.angle;
    while (diff > Math.PI) diff -= 2 * Math.PI;
    while (diff < -Math.PI) diff += 2 * Math.PI;
    c.angle += Math.max(-2.6 * dt, Math.min(2.6 * dt, diff * 2.5 * dt));
    let targetSpd = c.t.maxF * 0.85;
    if (dist < 70) targetSpd = 120;
    if (dist < 30) targetSpd = 0;
    if (Math.abs(diff) > 1.2) targetSpd = 150;
    const f = c.forwardSpd();
    const acc = targetSpd > f ? 460 : -560;
    const nf = Math.max(-200, Math.min(c.t.maxF, f + acc * dt));
    c.vx = Math.cos(c.angle) * nf; c.vz = Math.sin(c.angle) * nf;
    for (const w of c.wheels) w.children[0].rotation.x += nf * dt * 0.25;
  }
};
