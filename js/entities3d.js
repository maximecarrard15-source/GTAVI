function makeBlobShadow(size) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(size, 14), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28 }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.08;
  return m;
}

function makeLabelTexture(txt, bg, fg) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, 128, 64);
  g.fillStyle = fg; g.font = 'bold 38px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(txt, 64, 34);
  return new THREE.CanvasTexture(c);
}

function makeCheckerTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 32;
  const g = c.getContext('2d');
  g.fillStyle = '#101014'; g.fillRect(0, 0, 128, 32);
  g.fillStyle = '#f2f2f2';
  for (let i = 0; i < 8; i++) if (i % 2 === 0) g.fillRect(i * 16, 0, 16, 16);
  for (let i = 0; i < 8; i++) if (i % 2 === 1) g.fillRect(i * 16, 16, 16, 16);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

const CAR_TYPES = {
  sport: { name: 'Cheetah GTS', len: 46, wid: 19, accel: 375, maxF: 700, maxR: -200, colors: [0xff3860, 0x22d3ee, 0xffd23c, 0xffffff], hp: 100 },
  sedan: { name: 'Regalia', len: 48, wid: 21, accel: 288, maxF: 560, maxR: -180, colors: [0x9aa4b0, 0x4a6fd4, 0xc47fe8, 0x59c98f, 0x302f38], hp: 120 },
  taxi: { name: 'Taxi Vice', len: 48, wid: 21, accel: 288, maxF: 560, maxR: -180, colors: [0xf7c948], hp: 120 },
  pickup: { name: 'Bobcat', len: 52, wid: 23, accel: 253, maxF: 500, maxR: -170, colors: [0x8a5a33, 0x556b2f, 0x708090], hp: 150 },
  police: { name: 'VCPD Cruiser', len: 50, wid: 22, accel: 375, maxF: 660, maxR: -200, colors: [0xf4f4f4], hp: 160 },
  moto: { name: 'Viper 900', len: 24, wid: 9, accel: 430, maxF: 780, maxR: -140, colors: [0xd42a2a, 0x22262b, 0x2f9fdb, 0xffd23c], hp: 60 },
  velo: { name: 'BMX Vice', len: 20, wid: 8, accel: 160, maxF: 280, maxR: -90, colors: [0x37d067, 0xff8a3c, 0x69d2e7, 0xf4f4f4], hp: 40 }
};

class Car {
  constructor(type, x, z, angle) {
    const t = CAR_TYPES[type] || CAR_TYPES.sedan;
    this.type = type; this.t = t;
    this.pos = new THREE.Vector3(x, 0, z);
    this.angle = angle; this.vx = 0; this.vz = 0;
    this.hp = t.hp; this.dead = false; this.burning = 0; this.exploded = false;
    this.isPolice = type === 'police';
    this.driver = null;
    this.node = null; this.dir = 0; this.cruise = 240 + Math.random() * 80;
    this.shootCd = 0;
    this.group = new THREE.Group();

    const color = t.colors[Math.floor(Math.random() * t.colors.length)];
    this.bodyMat = new THREE.MeshPhongMaterial({ color, shininess: 110, specular: 0x777777 });
    const cabinMat = new THREE.MeshPhongMaterial({ color: 0x101b30, shininess: 140, specular: 0x99bbff });
    const glassMat = new THREE.MeshPhongMaterial({ color: 0x22364e, transparent: true, opacity: 0.5, shininess: 180, specular: 0x99ccff });
    const darkMat = new THREE.MeshLambertMaterial({ color: 0x1a1d22 });
    const chromeMat = new THREE.MeshPhongMaterial({ color: 0xd8dde3, shininess: 150, specular: 0xffffff });
    const box = (w2, h2, d2, mat, px, py, pz) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w2, h2, d2), mat);
      m.position.set(px, py, pz); m.castShadow = true; this.group.add(m); return m;
    };

    const bike = type === 'moto' || type === 'velo';
    if (bike) {
      box(t.len * 0.5, 2.6, 2.4, darkMat, 0, 9.5, 0);
      if (type === 'moto') {
        box(t.len * 0.3, 5.5, 4.4, this.bodyMat, t.len * 0.14, 12.8, 0);
        box(5, 5.5, 3.6, darkMat, -t.len * 0.04, 9, 0);
        const exB = box(10, 1.7, 1.7, chromeMat, -t.len * 0.08, 7.2, 2.2);
        box(1.8, 2.6, 2.6, new THREE.MeshBasicMaterial({ color: 0xfff2b0 }), t.len / 2 - 0.6, 10.5, 0);
      } else {
        box(t.len * 0.42, 1.7, 1.7, this.bodyMat, 0, 13.2, 0);
        box(2.4, 2.4, 2.4, chromeMat, -t.len * 0.14, 10.4, 0);
      }
      box(t.len * 0.28, 2.6, 3.2, darkMat, -t.len * 0.22, 12.6, 0);
      box(1.9, 6.5, 1.9, darkMat, t.len * 0.32, 11.5, 0);
      box(1.2, 1.2, t.wid + 3, chromeMat, t.len * 0.32, 15.2, 0);
      box(1.2, 1.2, t.wid + 3, darkMat, -t.len * 0.28, 14.6, 0);
      for (const fwx of [t.len / 2 - 3, -t.len / 2 + 3]) {
        box(7, 1.2, 3.4, this.bodyMat, fwx, 10.4, 0);
      }
      const tailB = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2, 2), new THREE.MeshBasicMaterial({ color: 0xff3526 }));
      tailB.position.set(-t.len / 2 - 0.4, 11, 0); this.group.add(tailB);
      const rider = new THREE.Group();
      const rShirt = new THREE.MeshLambertMaterial({ color: [0xe75480, 0x30c5c0, 0xf2a541, 0x7e57c2, 0x2d6b4f][Math.floor(Math.random() * 5)] });
      const rSkin = new THREE.MeshLambertMaterial({ color: [0xe8b48a, 0xc98a5e, 0x8a5a3a][Math.floor(Math.random() * 3)] });
      const rPants = new THREE.MeshLambertMaterial({ color: [0x22304a, 0x3a3f47, 0x59422e][Math.floor(Math.random() * 3)] });
      const rTorso = new THREE.Mesh(new THREE.BoxGeometry(6.6, 9, 4.4), rShirt);
      rTorso.position.set(-t.len * 0.02, 19, 0); rTorso.rotation.x = 0.22; rider.add(rTorso);
      const rHead = new THREE.Mesh(new THREE.SphereGeometry(2.9, 10, 8), rSkin);
      rHead.position.set(t.len * 0.03, 24.6, 0); rider.add(rHead);
      const helmet = new THREE.Mesh(new THREE.SphereGeometry(3.2, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), darkMat);
      helmet.position.set(t.len * 0.03, 25, 0); rider.add(helmet);
      const rArmGeo = new THREE.BoxGeometry(2.2, 8, 2.2);
      rArmGeo.translate(0, -4, 0);
      for (const az of [-3.2, 3.2]) {
        const arm = new THREE.Mesh(rArmGeo, rShirt);
        arm.position.set(t.len * 0.1, 22.5, az); arm.rotation.x = 1.0; rider.add(arm);
      }
      const rLegGeo = new THREE.BoxGeometry(2.6, 8, 3);
      rLegGeo.translate(0, -4, 0);
      for (const az of [-2.4, 2.4]) {
        const leg = new THREE.Mesh(rLegGeo, rPants);
        leg.position.set(-t.len * 0.05, 15.5, az); leg.rotation.x = 0.55; rider.add(leg);
      }
      this.rider = rider;
      this.group.add(rider);
    } else if (type === 'sport') {
      box(t.len, 8.5, t.wid, this.bodyMat, 0, 7.6, 0);
      const hood = box(t.len * 0.46, 3.2, t.wid * 0.97, this.bodyMat, t.len * 0.26, 12, 0); hood.rotation.z = 0.06;
      const cab = box(t.len * 0.38, 7, t.wid * 0.84, this.bodyMat, -t.len * 0.15, 15.5, 0); cab.rotation.z = -0.12;
      box(t.len * 0.32, 5, t.wid * 0.76, glassMat, -t.len * 0.14, 16.5, 0);
      box(6, 2.2, t.wid * 0.42, darkMat, t.len * 0.12, 14, 0);
      for (const sz of [-t.wid / 2 - 0.3, t.wid / 2 + 0.3]) box(t.len * 0.55, 1.6, 1.3, darkMat, -t.len * 0.05, 5.6, sz);
      for (const sz of [-4.5, 4.5]) box(2.4, 4.5, 2.4, this.bodyMat, -t.len / 2 + 2.5, 15.5, sz);
      box(4.5, 1.8, t.wid * 0.95, this.bodyMat, -t.len / 2 + 2, 18, 0);
      for (const ez of [-t.wid * 0.2, t.wid * 0.2]) box(3.5, 2, 2, chromeMat, -t.len / 2 - 1.4, 5, ez);
    } else if (type === 'pickup') {
      box(t.len * 0.5, 10, t.wid, this.bodyMat, t.len * 0.23, 8.6, 0);
      box(t.len * 0.3, 8.5, t.wid * 0.94, this.bodyMat, t.len * 0.12, 16.5, 0);
      box(t.len * 0.26, 5.5, t.wid * 0.82, glassMat, t.len * 0.12, 18, 0);
      box(t.len * 0.46, 2.2, t.wid * 0.9, darkMat, -t.len * 0.26, 8, 0);
      box(t.len * 0.46, 7.5, 2.2, this.bodyMat, -t.len * 0.26, 12.4, -t.wid / 2 + 1.1);
      box(t.len * 0.46, 7.5, 2.2, this.bodyMat, -t.len * 0.26, 12.4, t.wid / 2 - 1.1);
      box(2.2, 7.5, t.wid * 0.9, this.bodyMat, -t.len / 2 + 1.1, 12.4, 0);
      for (const sz of [-t.wid / 2 + 2, t.wid / 2 - 2]) {
        const roll = box(2.2, 14, 2.2, darkMat, t.len * 0.02, 22, sz); roll.rotation.x = 0;
      }
      box(t.len * 0.05, 9, t.wid * 0.5, darkMat, t.len * 0.5 + 1, 8, 0);
      for (const hz of [-t.wid * 0.28, t.wid * 0.28]) box(2.5, 2.4, 2.4, chromeMat, -t.len / 2 - 1.4, 5.2, hz);
    } else {
      box(t.len, 10, t.wid, this.bodyMat, 0, 9, 0);
      box(t.len * 0.26, 8.2, t.wid * 0.92, this.bodyMat, -t.len * 0.36, 8.8, 0);
      box(t.len * 0.18, 8.6, t.wid * 0.9, this.bodyMat, t.len * 0.4, 9.4, 0);
      box(t.len * 0.44, 8.5, t.wid * 0.84, this.bodyMat, -t.len * 0.04, 18, 0);
      box(t.len * 0.46, 5.5, t.wid * 0.86, glassMat, -t.len * 0.04, 19, 0);
      for (const sz of [-t.wid / 2 - 0.2, t.wid / 2 + 0.2]) box(t.len * 0.82, 1.5, 1.1, chromeMat, 0, 7.6, sz);
      box(t.len * 0.9, 0.8, 1, darkMat, 0, 13.2, t.wid / 2 + 0.15);
      box(t.len * 0.9, 0.8, 1, darkMat, 0, 13.2, -t.wid / 2 - 0.15);
    }

    if (!bike) {
      const mirrorGeo = new THREE.BoxGeometry(1.6, 1.6, 3.4);
      const mirY = type === 'sport' ? 15 : (type === 'pickup' ? 18 : 19.5);
      for (const mz of [-t.wid / 2 - 1.6, t.wid / 2 + 1.6]) {
        const mir = new THREE.Mesh(mirrorGeo, cabinMat);
        mir.position.set(type === 'pickup' ? t.len * 0.22 : t.len * 0.13, mirY, mz); this.group.add(mir);
      }
      const plate = new THREE.Mesh(new THREE.BoxGeometry(1, 3.5, 7), new THREE.MeshPhongMaterial({ color: 0xe9e9e0, shininess: 40 }));
      plate.position.set(-t.len / 2 - 0.3, 6, 0); this.group.add(plate);
      const bumpMat = new THREE.MeshLambertMaterial({ color: 0x1a1d22 });
      for (const bx of [t.len / 2 - 1, -t.len / 2 + 1]) {
        const bump = new THREE.Mesh(new THREE.BoxGeometry(4, 5, t.wid + 1), bumpMat);
        bump.position.set(bx, 5.5, 0); this.group.add(bump);
      }
      const tailMat = new THREE.MeshBasicMaterial({ color: 0xff3526 });
      const tlY = type === 'sport' ? 9.5 : 10;
      for (const hz of [-t.wid / 2 + 4, t.wid / 2 - 4]) {
        const tl = new THREE.Mesh(new THREE.BoxGeometry(1.5, 3, 4), tailMat);
        tl.position.set(-t.len / 2 - 0.4, tlY, hz); this.group.add(tl);
      }
    }

    const sideDecal = (txt, bg, fg, px, py, w2, h2) => {
      const tex = makeLabelTexture(txt, bg, fg);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w2, h2), new THREE.MeshBasicMaterial({ map: tex }));
      m.position.set(px, py, t.wid / 2 + 0.35); this.group.add(m);
      const m2 = new THREE.Mesh(new THREE.PlaneGeometry(w2, h2), new THREE.MeshBasicMaterial({ map: tex }));
      m2.position.set(px, py, -t.wid / 2 - 0.35); m2.rotation.y = Math.PI; this.group.add(m2);
    };
    if (type === 'taxi') {
      const signBase = box(9, 1.5, 4.5, darkMat, 0, 23.4, 0);
      const signTex = makeLabelTexture('TAXI', '#111', '#ffe066');
      const sign = new THREE.Mesh(new THREE.BoxGeometry(9, 4.5, 4.5), new THREE.MeshBasicMaterial({ map: signTex }));
      sign.position.set(0, 26.4, 0); this.group.add(sign);
      const checker = makeCheckerTexture(); checker.repeat.set(3, 1);
      for (const sz of [-t.wid / 2 - 0.45, t.wid / 2 + 0.45]) {
        const band = new THREE.Mesh(new THREE.BoxGeometry(t.len * 0.72, 3.2, 0.6), new THREE.MeshBasicMaterial({ map: checker }));
        band.position.set(t.len * 0.02, 9, sz); this.group.add(band);
      }
    }
    if (this.isPolice) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(t.len * 0.34, 10.4, t.wid + 0.3), new THREE.MeshPhongMaterial({ color: 0x14213d, shininess: 80 }));
      stripe.position.set(0, 9, 0); this.group.add(stripe);
      sideDecal('POLICE', '#14213d', '#ffffff', 0, 12.5, 20, 5);
      const hoodTxt = new THREE.Mesh(new THREE.BoxGeometry(1, 2.5, 12), new THREE.MeshBasicMaterial({ color: 0x14213d }));
      hoodTxt.position.set(t.len / 2 - 6, 14.5, 0); this.group.add(hoodTxt);
      for (const pz of [-6, 0, 6]) box(1.6, 8, 1.6, chromeMat, t.len / 2 + 2.4, 7, pz);
      box(1.6, 1.6, 13.6, chromeMat, t.len / 2 + 2.4, 10.5, 0);
      box(10, 2.4, 9, darkMat, 0, 22.6, 0);
      this.bar1 = new THREE.Mesh(new THREE.BoxGeometry(4, 3.5, 3.5), new THREE.MeshBasicMaterial({ color: 0xff2222 }));
      this.bar1.position.set(0, 25, -4); this.group.add(this.bar1);
      this.bar2 = new THREE.Mesh(new THREE.BoxGeometry(4, 3.5, 3.5), new THREE.MeshBasicMaterial({ color: 0x2244ff }));
      this.bar2.position.set(0, 25, 4); this.group.add(this.bar2);
    }

    if (!bike) {
      for (const hz of [-t.wid / 2 - 0.35, t.wid / 2 + 0.35]) for (const hx of [t.len * 0.16, -t.len * 0.14]) {
        box(3.4, 1.3, 0.9, chromeMat, hx, 11.5, hz);
      }
      box(1.2, 4, t.wid * 0.52, new THREE.MeshPhongMaterial({ color: 0x1c2126, shininess: 70 }), t.len / 2 + 0.3, 8.6, 0);
    }
    if (!bike && type !== 'pickup') {
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 10, 4), new THREE.MeshLambertMaterial({ color: 0x17191d }));
      ant.position.set(-t.len / 2 + 6, 27, -t.wid / 4); this.group.add(ant);
      const antBall = new THREE.Mesh(new THREE.SphereGeometry(0.7, 6, 5), new THREE.MeshLambertMaterial({ color: 0xd0d3da }));
      antBall.position.set(-t.len / 2 + 6, 32.2, -t.wid / 4); this.group.add(antBall);
    }
    if (!bike) {
      const exh = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.2, 4, 8), chromeMat);
      exh.rotation.z = Math.PI / 2;
      exh.position.set(-t.len / 2 - 1.4, 6.2, type === 'sport' ? t.wid / 4 : -t.wid / 4);
      this.group.add(exh);
      const exhCap = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, 0.8, 8), new THREE.MeshPhongMaterial({ color: 0x0d0f12, shininess: 40 }));
      exhCap.rotation.z = Math.PI / 2; exhCap.position.set(-t.len / 2 - 3.4, 6.2, exh.position.z);
      this.group.add(exhCap);
    }

    const wr = bike ? 4.8 : (type === 'pickup' ? 5.3 : (type === 'sport' ? 4.1 : 4.6));
    const wwd = bike ? 1.9 : (type === 'pickup' ? 4.2 : 3.4);
    const wheelGeo = new THREE.CylinderGeometry(wr, wr, wwd, 14);
    const wheelMat = new THREE.MeshPhongMaterial({ color: 0x15171b, shininess: 55 });
    const rimGeo = new THREE.CylinderGeometry(wr * (bike ? 0.32 : 0.5), wr * (bike ? 0.32 : 0.5), wwd + 0.15, 12);
    const rimMat = new THREE.MeshPhongMaterial({ color: type === 'sport' ? 0xe8eef4 : 0xc9ced6, shininess: 140, specular: 0xffffff });
    this.wheels = [];
    const wpos = bike ? [[t.len / 2 - 3, 0], [-t.len / 2 + 3, 0]] : [[t.len / 2 - 9, -t.wid / 2], [t.len / 2 - 9, t.wid / 2], [-t.len / 2 + 9, -t.wid / 2], [-t.len / 2 + 9, t.wid / 2]];
    for (const [wx, wz] of wpos) {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.add(new THREE.Mesh(rimGeo, rimMat));
      w.rotation.z = Math.PI / 2;
      w.position.set(wx, wr, wz);
      const pivot = new THREE.Group(); pivot.add(w); pivot.position.set(wx, wr, wz); w.position.set(0, 0, 0);
      this.wheels.push(pivot);
      this.group.add(pivot);
    }
    const hlMat = new THREE.MeshBasicMaterial({ color: 0xfff2b0 });
    if (!bike) {
      for (const hz of [-t.wid / 2 + 4, t.wid / 2 - 4]) {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(1.5, 3, 4), hlMat);
        hl.position.set(t.len / 2 + 0.4, 9, hz); this.group.add(hl);
      }
    }
    this.beamMat = new THREE.MeshBasicMaterial({ color: 0xfff2b0, transparent: true, opacity: 0.16, depthWrite: false });
    this.beams = new THREE.Group();
    for (const hz of [-t.wid / 4, t.wid / 4]) {
      const beam = new THREE.Mesh(new THREE.ConeGeometry(9, 90, 8), this.beamMat);
      beam.rotation.z = Math.PI / 2; beam.rotation.x = Math.PI / 2;
      beam.position.set(t.len / 2 + 46, 8, hz);
      this.beams.add(beam);
    }
    this.beams.visible = false;
    this.group.add(this.beams);
    this.shadow = makeBlobShadow(t.len * 0.42);
    this.group.add(this.shadow);
    this.group.rotation.y = -this.angle;
  }

  forwardSpd() {
    const fx = Math.cos(this.angle), fz = Math.sin(this.angle);
    return this.vx * fx + this.vz * fz;
  }

  controlPlayer(dt, input) {
    const fx = Math.cos(this.angle), fz = Math.sin(this.angle);
    let fwd = this.vx * fx + this.vz * fz;
    let lat = this.vx * -fz + this.vz * fx;
    const hand = input.isDown('Space');
    if (input.isDown('KeyW', 'ArrowUp')) fwd += this.t.accel * dt;
    if (input.isDown('KeyS', 'ArrowDown')) fwd -= (fwd > 30 ? 700 : this.t.accel * 0.6) * dt;
    fwd = Math.max(this.t.maxR, Math.min(this.t.maxF, fwd));
    if (!input.isDown('KeyW', 'ArrowUp', 'KeyS', 'ArrowDown')) fwd *= Math.pow(0.992, dt * 60);
    if (hand) fwd *= Math.pow(0.965, dt * 60);
    const dirIn = input.isDown('KeyD', 'ArrowRight') ? 1 : (input.isDown('KeyA', 'ArrowLeft') ? -1 : 0);
    const wet = (window.Game && Game.weather) ? Game.weather.wet : 0;
    const grip = (hand ? 0.985 : 0.86) - wet * 0.22;
    lat *= Math.pow(grip, dt * 60);
    lat += dirIn * wet * fwd * 0.0016;
    const sf = Math.min(1, Math.abs(fwd) / 160);
    this.angle += dirIn * (hand ? 3.3 : 2.5) * dt * sf * Math.sign(fwd || 1) * (1 - wet * 0.28);
    const nfx = Math.cos(this.angle), nfz = Math.sin(this.angle);
    this.vx = nfx * fwd - nfz * lat;
    this.vz = nfz * fwd + nfx * lat;

    for (const w of this.wheels) w.children[0].rotation.x += fwd * dt * 0.25;
    this.wheels[0].rotation.y = dirIn * 0.45;
    if (this.wheels.length === 4) this.wheels[1].rotation.y = dirIn * 0.45;
  }

  updateAI(dt) {
    const dirs = [[1, 0], [0, 1], [-1, 0], [0, -1]];
    if (!this.node) return;
    const [di, dj] = dirs[this.dir];
    let tx, tz;
    if (di !== 0) { tx = WORLD.Xs[this.node[0]]; tz = WORLD.Ys[this.node[1]] + (di > 0 ? WORLD.LANE : -WORLD.LANE); }
    else { tx = WORLD.Xs[this.node[0]] + (dj > 0 ? -WORLD.LANE : WORLD.LANE); tz = WORLD.Ys[this.node[1]]; }
    const arrived = Math.abs(di !== 0 ? (this.pos.x - WORLD.Xs[this.node[0]]) : (this.pos.z - WORLD.Ys[this.node[1]])) < 22;
    if (arrived) {
      const opts = [];
      for (let d = 0; d < 4; d++) {
        if ((d + 2) % 4 === this.dir) continue;
        const [di2, dj2] = dirs[d];
        const ni = this.node[0] + di2, nj = this.node[1] + dj2;
        if (ni >= 0 && ni < WORLD.Xs.length && nj >= 0 && nj < WORLD.Ys.length) opts.push(d);
      }
      if (opts.length === 0) opts.push((this.dir + 2) % 4);
      let d = opts[Math.floor(Math.random() * opts.length)];
      if (opts.includes(this.dir) && Math.random() < 0.55) d = this.dir;
      this.dir = d;
      const [di3, dj3] = dirs[d];
      this.node = [this.node[0] + di3, this.node[1] + dj3];
      return;
    }
    const want = Math.atan2(tz - this.pos.z, tx - this.pos.x);
    let diff = want - this.angle;
    while (diff > Math.PI) diff -= 2 * Math.PI;
    while (diff < -Math.PI) diff += 2 * Math.PI;
    this.angle += Math.max(-2.4 * dt, Math.min(2.4 * dt, diff * 3 * dt));

    let front = false;
    for (const o of Game.cars) {
      if (o === this) continue;
      const dx = o.pos.x - this.pos.x, dz = o.pos.z - this.pos.z;
      const fx = Math.cos(this.angle), fz = Math.sin(this.angle);
      if (dx * fx + dz * fz > 0 && dx * fx + dz * fz < 150 && Math.abs(dx * -fz + dz * fx) < 24) { front = true; break; }
    }
    if (!front && Game.player.car !== this) {
      const p = Game.player.pos;
      const dx = p.x - this.pos.x, dz = p.z - this.pos.z;
      const fx = Math.cos(this.angle), fz = Math.sin(this.angle);
      if (dx * fx + dz * fz > 0 && dx * fx + dz * fz < 130 && Math.abs(dx * -fz + dz * fx) < 22) front = true;
    }
    const target = front ? 0 : (Math.abs(diff) > 0.5 ? this.cruise * 0.4 : this.cruise);
    const f = this.forwardSpd();
    const acc = target > f ? 380 : -520;
    const nf = Math.max(0, Math.min(this.cruise, f + acc * dt));
    this.vx = Math.cos(this.angle) * nf; this.vz = Math.sin(this.angle) * nf;
    for (const w of this.wheels) w.children[0].rotation.x += nf * dt * 0.25;
  }

  physics(dt) {
    const spd = Math.hypot(this.vx, this.vz);
    this.pos.x += this.vx * dt; this.pos.z += this.vz * dt;
    if (City.clampToLand(this.pos, 24) || City.collide(this.pos, 22)) {
      if (spd > 200) this.damage((spd - 160) / 9, false);
      if (spd > 60) { Sound.crash(spd / 800); Game.sparks(this.pos, 6); }
      this.vx *= -0.35; this.vz *= -0.35;
    }
    this.group.position.copy(this.pos);
    this.group.rotation.y = -this.angle;
    const tilt = Math.max(-0.12, Math.min(0.12, (this.vx * -Math.sin(this.angle) + this.vz * Math.cos(this.angle)) * 0.0004));
    this.group.rotation.z = -tilt;
    if (this.rider) this.rider.visible = this.driver === 'ai';
  }

  damage(d, byPlayer) {
    if (this.dead) return;
    this.hp -= d;
    if (this.hp < 40 && !this.burnSmoke) { /* start smoking */ }
    if (this.hp <= 0) this.dead = true;
    if (byPlayer && this.isPolice) Police.crime(1.2);
    Game.dirtyCars = true;
  }

  setNight(on) { this.beams.visible = on && !this.dead; }
}

class Ped {
  constructor(x, z) {
    this.pos = new THREE.Vector3(x, 0, z);
    const skin = [0xe8b48a, 0xc98a5e, 0x8a5a3a, 0xf0c8a0, 0x6e452c][Math.floor(Math.random() * 5)];
    const shirt = [0xe75480, 0x30c5c0, 0xf2a541, 0xffffff, 0x7e57c2, 0xff7043, 0x2d6b4f, 0xd44a3a][Math.floor(Math.random() * 8)];
    const pants = [0x22304a, 0x3a3f47, 0x59422e, 0x6b2230, 0x2d4d3f, 0xd0d3da][Math.floor(Math.random() * 6)];
    const hairC = [0x2a1e16, 0x120d0a, 0x6b4a2a, 0xb8a878, 0x8a8f96, 0x4a2f6b][Math.floor(Math.random() * 6)];
    this.group = new THREE.Group();
    const pantsMat = new THREE.MeshLambertMaterial({ color: pants });
    const shirtMat = new THREE.MeshLambertMaterial({ color: shirt });
    const pelvis = new THREE.Mesh(new THREE.BoxGeometry(6.6, 4.5, 4.6), pantsMat);
    pelvis.position.y = 8.2; this.group.add(pelvis);
    const torso = new THREE.Mesh(new THREE.BoxGeometry(8, 10.5, 5), shirtMat);
    torso.position.y = 15.5; this.group.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(3.3, 10, 8), new THREE.MeshLambertMaterial({ color: skin }));
    head.position.y = 23.2; this.group.add(head);
    this.head = head;
    if (Math.random() < 0.75) {
      const hair = new THREE.Mesh(new THREE.SphereGeometry(3.4, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: hairC }));
      hair.position.y = 23.2; this.group.add(hair);
      if (Math.random() < 0.3) {
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, 1.5, 10), new THREE.MeshLambertMaterial({ color: shirt }));
        cap.position.y = 25.4; this.group.add(cap);
      }
    }
    this.arms = [];
    const armGeo = new THREE.BoxGeometry(2.6, 9, 2.6);
    armGeo.translate(0, -3.8, 0);
    for (const ax of [-5.3, 5.3]) {
      const arm = new THREE.Mesh(armGeo, shirtMat);
      arm.position.set(ax, 20, 0); this.arms.push(arm); this.group.add(arm);
    }
    this.legs = [];
    const legGeo = new THREE.BoxGeometry(3, 8.5, 3.4);
    legGeo.translate(0, -4.2, 0);
    for (const lx of [-2, 2]) {
      const leg = new THREE.Mesh(legGeo, pantsMat);
      leg.position.set(lx, 8.4, 0); this.legs.push(leg); this.group.add(leg);
    }
    this.group.add(makeBlobShadow(6));
    this.target = City.randomSidewalkPoint();
    this.angle = Math.random() * Math.PI * 2;
    this.panic = 0; this.dead = false; this.deadT = 0; this.walkT = Math.random() * 10;
    this.speed = 60 + Math.random() * 40;
  }

  scare(fromX, fromZ) {
    if (this.dead) return;
    this.panic = Math.max(this.panic, 6);
    if (this.fugitive) return;
    const dx = this.pos.x - fromX, dz = this.pos.z - fromZ;
    if (Math.hypot(dx, dz) < 160) this.target = { x: this.pos.x + dx * 3, z: this.pos.z + dz * 3 };
  }

  fleeNode() {
    const pp = Game.playerPos();
    let bi = 0, bj = 0, bd = Infinity;
    for (let i = 0; i < WORLD.Xs.length; i++) { const d = Math.abs(WORLD.Xs[i] - this.pos.x); if (d < bd) { bd = d; bi = i; } }
    bd = Infinity;
    for (let j = 0; j < WORLD.Ys.length; j++) { const d = Math.abs(WORLD.Ys[j] - this.pos.z); if (d < bd) { bd = d; bj = j; } }
    const cand = [];
    if (bi > 0) cand.push([bi - 1, bj]);
    if (bi < WORLD.Xs.length - 1) cand.push([bi + 1, bj]);
    if (bj > 0) cand.push([bi, bj - 1]);
    if (bj < WORLD.Ys.length - 1) cand.push([bi, bj + 1]);
    let best = cand[0], bs = -1;
    for (const c of cand) {
      const s = Math.hypot(WORLD.Xs[c[0]] - pp.x, WORLD.Ys[c[1]] - pp.z) + Math.random() * 350;
      if (s > bs) { bs = s; best = c; }
    }
    return { x: WORLD.Xs[best[0]], z: WORLD.Ys[best[1]] };
  }

  update(dt) {
    if (this.dead) { this.deadT += dt; this.group.rotation.z = Math.min(Math.PI / 2, this.deadT * 6); return; }
    if (this.fugitive) {
      this.fleeT = (this.fleeT || 0) - dt;
      if (!this.target || this.fleeT <= 0 || Math.hypot(this.target.x - this.pos.x, this.target.z - this.pos.z) < 24) {
        this.target = this.fleeNode(); this.fleeT = 6;
      }
    } else {
      const dist = Math.hypot(this.target.x - this.pos.x, this.target.z - this.pos.z);
      if (dist < 14) {
        this.target = this.panic > 0 ? { x: this.pos.x + (Math.random() - 0.5) * 400, z: this.pos.z + (Math.random() - 0.5) * 400 } : City.randomSidewalkPoint();
      }
    }
    const spd = this.fugitive ? this.speed * (this.panic > 0 ? 1.35 : 1) : (this.panic > 0 ? this.speed * 2.4 : this.speed);
    if (this.panic > 0) this.panic -= dt;
    const dir = Math.atan2(this.target.z - this.pos.z, this.target.x - this.pos.x);
    this.angle = dir;
    this.pos.x += Math.cos(dir) * spd * dt;
    this.pos.z += Math.sin(dir) * spd * dt;
    City.clampToLand(this.pos, 6);
    City.collide(this.pos, 6);
    this.walkT += dt * spd * 0.12;
    this.group.position.copy(this.pos);
    this.group.rotation.y = -this.angle;
    const sw = Math.sin(this.walkT);
    this.legs[0].rotation.x = -sw * 0.75;
    this.legs[1].rotation.x = sw * 0.75;
    this.arms[0].rotation.x = sw * 0.5;
    this.arms[1].rotation.x = -sw * 0.5;
    this.head.position.y = 23.2 + Math.abs(sw) * 0.6 + Math.sin(this.walkT * 2) * 0.25;
  }

  die(byPlayer) {
    if (this.dead) return;
    this.dead = true;
    if (byPlayer) Police.crime(2.2);
    if (byPlayer && Game.stats) Game.stats.kills++;
  }
}

class FootCop {
  constructor(x, z) {
    this.pos = new THREE.Vector3(x, 0, z);
    this.group = new THREE.Group();
    const navy = new THREE.MeshLambertMaterial({ color: 0x22355e });
    const navyDark = new THREE.MeshLambertMaterial({ color: 0x1a2740 });
    const pelvis = new THREE.Mesh(new THREE.BoxGeometry(6.6, 4.5, 4.6), navyDark);
    pelvis.position.y = 8.2; this.group.add(pelvis);
    const torso = new THREE.Mesh(new THREE.BoxGeometry(8, 10.5, 5), navy);
    torso.position.y = 15.5; this.group.add(torso);
    const badge = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.4, 0.8), new THREE.MeshLambertMaterial({ color: 0xffd23c }));
    badge.position.set(-2, 17.5, 2.7); this.group.add(badge);
    const head = new THREE.Mesh(new THREE.SphereGeometry(3.3, 10, 8), new THREE.MeshLambertMaterial({ color: 0xe8b48a }));
    head.position.y = 23.2; this.head = head; this.group.add(head);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(3.7, 3.9, 1.8, 10), navy);
    cap.position.y = 25.6; this.group.add(cap);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.8, 2.6), navyDark);
    visor.position.set(0, 24.8, 3.6); this.group.add(visor);
    this.arms = [];
    const armGeo = new THREE.BoxGeometry(2.6, 9, 2.6);
    armGeo.translate(0, -3.8, 0);
    for (const ax of [-5.3, 5.3]) {
      const arm = new THREE.Mesh(armGeo, navy);
      arm.position.set(ax, 20, 0); this.arms.push(arm); this.group.add(arm);
    }
    const gun = new THREE.Mesh(new THREE.BoxGeometry(6.5, 3, 2), new THREE.MeshLambertMaterial({ color: 0x222222 }));
    gun.position.set(5.3, 14.5, 3.5); this.gun = gun; this.group.add(gun);
    this.legs = [];
    const legGeo = new THREE.BoxGeometry(3, 8.5, 3.4);
    legGeo.translate(0, -4.2, 0);
    for (const lx of [-2, 2]) {
      const leg = new THREE.Mesh(legGeo, navyDark);
      leg.position.set(lx, 8.4, 0); this.legs.push(leg); this.group.add(leg);
    }
    this.group.add(makeBlobShadow(6));
    this.angle = Math.random() * Math.PI * 2;
    this.hp = 30; this.dead = false; this.deadT = 0;
    this.shootCd = 1 + Math.random();
    this.walkT = Math.random() * 10;
    this.group.position.copy(this.pos);
  }

  update(dt) {
    if (this.dead) {
      this.deadT += dt;
      this.group.rotation.z = Math.min(Math.PI / 2, this.deadT * 7);
      return;
    }
    const p = Game.playerPos();
    const d = Math.hypot(p.x - this.pos.x, p.z - this.pos.z);
    let spd = 0;
    if (!Game.player.interior) {
      if (d > 60) spd = 165;
      else if (d > 26) spd = 70;
    }
    if (spd > 0) {
      const dir = Math.atan2(p.z - this.pos.z, p.x - this.pos.x);
      this.angle = dir;
      this.pos.x += Math.cos(dir) * spd * dt;
      this.pos.z += Math.sin(dir) * spd * dt;
      City.collide(this.pos, 6);
      this.walkT += dt * spd * 0.12;
    }
    this.group.position.copy(this.pos);
    this.group.rotation.y = -this.angle;
    const sw = Math.sin(this.walkT);
    this.legs[0].rotation.x = -sw * 0.75;
    this.legs[1].rotation.x = sw * 0.75;
    this.arms[0].rotation.x = sw * 0.5;
    this.arms[1].rotation.x = -sw * 0.5;
    this.shootCd -= dt;
  }

  die(byPlayer) {
    if (this.dead) return;
    this.dead = true;
    if (byPlayer) Police.crime(1.5);
    if (byPlayer && Game.stats) Game.stats.kills++;
  }
}

class Player {
  constructor() {
    this.pos = new THREE.Vector3(150, 0, 260);
    this.angle = 0; this.health = 100; this.armor = 0; this.money = 500;
    this.car = null; this.speed = 0;
    this.weapons = {
      pistol: { name: 'Pistolet', dmg: 14, rate: 0.34, ammo: Infinity, spd: 1100 },
      smg: { name: 'SMG', dmg: 8, rate: 0.09, ammo: 0, spd: 1100 },
      shotgun: { name: 'Fusil à pompe', dmg: 9, rate: 0.95, ammo: 0, spd: 1100, pellets: 5 },
      sniper: { name: 'Sniper', dmg: 55, rate: 1.3, ammo: 0, spd: 1100 },
      minigun: { name: 'Mitrailleuse', dmg: 6, rate: 0.06, ammo: 0, spd: 1100 },
      rpg: { name: 'Lance-roquettes', dmg: 130, rate: 1.8, ammo: 2, spd: 460 },
      grenade: { name: 'Grenades', dmg: 120, rate: 1.0, ammo: 3, spd: 430 }
    };
    this.weapon = 'pistol';
    this.shootCd = 0;
    this.group = new THREE.Group();
    const torso = new THREE.Mesh(new THREE.BoxGeometry(9, 11, 5.5), new THREE.MeshPhongMaterial({ color: 0x2ec4b6, shininess: 30 }));
    torso.position.y = 15.5; torso.castShadow = true; this.group.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(3.8, 10, 8), new THREE.MeshLambertMaterial({ color: 0xe8b48a }));
    head.position.y = 24; this.group.add(head);
    const hair = new THREE.Mesh(new THREE.SphereGeometry(3.9, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x2a1e16 }));
    hair.position.y = 24; this.group.add(hair);
    this.legs = [];
    for (const lx of [-2.4, 2.4]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(3.6, 10, 4), new THREE.MeshLambertMaterial({ color: 0x35507a }));
      leg.position.set(lx, 5, 0); this.group.add(leg); this.legs.push(leg);
    }
    const armGeo = new THREE.BoxGeometry(3, 9, 3);
    armGeo.translate(0, -3.5, 0);
    const arm = new THREE.Mesh(armGeo, new THREE.MeshLambertMaterial({ color: 0xe8b48a }));
    arm.position.set(-5.2, 19, 0); this.group.add(arm); this.arms = [arm];
    const rArm = new THREE.Mesh(armGeo, new THREE.MeshLambertMaterial({ color: 0xe8b48a }));
    rArm.position.set(5.2, 19, 0); this.group.add(rArm); this.arms.push(rArm);
    const gun = new THREE.Mesh(new THREE.BoxGeometry(7, 3, 2), new THREE.MeshLambertMaterial({ color: 0x222222 }));
    gun.position.set(5.2, 17, 4.6); this.gun = gun; this.group.add(gun);
    this.gunVisible(true);
    this.group.add(makeBlobShadow(7));
  }

  gunVisible(on) { this.gun.visible = true; }

  get weaponDef() { return this.weapons[this.weapon]; }

  damage(d) {
    const a = Math.min(this.armor, d * 0.7);
    this.armor -= a; this.health -= (d - a);
    Game.dirtyHUD = true;
  }
}

class Plane {
  constructor(i, police) {
    this.police = !!police;
    const ap = this.police ? WORLD.AIRPORT2 : WORLD.AIRPORT;
    this.ap = ap;
    this.livery = this.police ? 0x1c3f8f : [0xe0533f, 0x2f9fdb, 0xf2b134][i % 3];
    this.pos = new THREE.Vector3(ap.rwA.x, 0, ap.rwA.z);
    this.angle = Math.atan2(ap.rwB.z - ap.rwA.z, ap.rwB.x - ap.rwA.x);
    this.speed = 0;
    this.y = 0;
    this.pitch = 0;
    this.prevX = this.pos.x;
    this.prevZ = this.pos.z;
    this.phase = 'wait';
    this.phaseT = this.police ? 3 + i * 2.5 : 4 + i * 7;
    this.turnT = 0;
    this.manual = false;
    this.bank = 0;
    this.shootT = 0;
    this.hp = this.police ? 55 : 100;
    this.dead = false;
    this.group = new THREE.Group();
    this.group.rotation.order = 'YXZ';
    const body = new THREE.MeshPhongMaterial({ color: 0xffffff, map: makeFuselageTexture(0xf2f4f6, this.livery, this.police), shininess: 110, specular: 0xbbccdd });
    const acc = new THREE.MeshPhongMaterial({ color: this.livery, shininess: 90 });
    const dark = new THREE.MeshPhongMaterial({ color: 0x22262b, shininess: 60 });
    const glass = new THREE.MeshPhongMaterial({ color: 0x20303e, shininess: 160, specular: 0x99ccee });
    const fus = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 84, 12), body);
    fus.rotation.z = Math.PI / 2;
    fus.position.y = 26;
    this.group.add(fus);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(6, 12, 9), body);
    nose.position.set(42, 26, 0);
    this.group.add(nose);
    const stripeL = new THREE.Mesh(new THREE.BoxGeometry(74, 3.4, 0.7), acc);
    stripeL.position.set(0, 29, 6.9);
    this.group.add(stripeL);
    const stripeR = stripeL.clone();
    stripeR.position.z = -6.9;
    this.group.add(stripeR);
    const cockpit = new THREE.Mesh(new THREE.BoxGeometry(10, 6, 9.5), glass);
    cockpit.position.set(35, 33.2, 0);
    this.group.add(cockpit);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(27, 2.6, 112), body);
    wing.position.set(2, 20, 0);
    this.group.add(wing);
    const wingStripe = new THREE.Mesh(new THREE.BoxGeometry(27, 1, 6), acc);
    wingStripe.position.set(2, 21.9, 0);
    this.group.add(wingStripe);
    for (const wz of [-55.4, 55.4]) {
      const wl = new THREE.Mesh(new THREE.BoxGeometry(8, 10, 2), acc);
      wl.position.set(2, 25, wz);
      wl.rotation.y = wz > 0 ? 0.18 : -0.18;
      this.group.add(wl);
    }
    for (const ez of [-28, 28]) {
      const pyl = new THREE.Mesh(new THREE.BoxGeometry(9, 5, 3), body);
      pyl.position.set(8, 17.5, ez);
      this.group.add(pyl);
    }
    const tailcone = new THREE.Mesh(new THREE.ConeGeometry(5.6, 12, 10), body);
    tailcone.rotation.z = Math.PI / 2;
    tailcone.position.set(-47.5, 26, 0);
    this.group.add(tailcone);
    for (const ez of [-28, 28]) {
      const eng = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 15, 10), dark);
      eng.rotation.z = Math.PI / 2;
      eng.position.set(8, 15, ez);
      this.group.add(eng);
      const fan = new THREE.Mesh(new THREE.CircleGeometry(4.2, 10), new THREE.MeshLambertMaterial({ color: 0x0b0d10 }));
      fan.rotation.y = Math.PI / 2;
      fan.position.set(15.6, 15, ez);
      this.group.add(fan);
    }
    const fin = new THREE.Mesh(new THREE.BoxGeometry(15, 24, 2.6), acc);
    fin.position.set(-39, 41, 0);
    this.group.add(fin);
    const logoC = document.createElement('canvas'); logoC.width = 64; logoC.height = 64;
    const lg = logoC.getContext('2d');
    lg.fillStyle = this.police ? '#10265c' : '#ffffff';
    lg.fillRect(0, 0, 64, 64);
    lg.fillStyle = this.police ? '#ffd23f' : '#' + this.livery.toString(16).padStart(6, '0');
    lg.beginPath(); lg.arc(32, 32, 18, 0, 7); lg.fill();
    lg.fillStyle = this.police ? '#10265c' : '#ffffff';
    lg.beginPath(); lg.arc(32, 32, 9, 0, 7); lg.fill();
    const logo1 = new THREE.Mesh(new THREE.PlaneGeometry(13, 13), new THREE.MeshBasicMaterial({ map: texOf(logoC) }));
    logo1.position.set(-39.5, 44, 1.6);
    this.group.add(logo1);
    const logo2 = logo1.clone(); logo2.position.z = -1.6; logo2.rotation.y = Math.PI;
    this.group.add(logo2);
    const stab = new THREE.Mesh(new THREE.BoxGeometry(10, 2, 38), body);
    stab.position.set(-40, 30, 0);
    this.group.add(stab);
    this.gear = [];
    for (const gp of [[24, 0], [-8, -14], [-8, 14]]) {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 12, 6), dark);
      strut.position.set(gp[0], 8, gp[1]);
      this.group.add(strut);
      const wheel = new THREE.Mesh(new THREE.SphereGeometry(3, 8, 6), new THREE.MeshLambertMaterial({ color: 0x14161a }));
      wheel.scale.y = 0.55;
      wheel.position.set(gp[0], 2.5, gp[1]);
      this.group.add(wheel);
      this.gear.push(strut, wheel);
    }
    this.beacon = new THREE.Mesh(new THREE.SphereGeometry(1.6, 6, 5), new THREE.MeshBasicMaterial({ color: 0xff2222 }));
    this.beacon.position.set(0, 33.5, 0);
    this.group.add(this.beacon);
    this.group.traverse(o => { o.castShadow = false; });
    this.ghost = false;
    this.tPos = null; this.tY = 0; this.tAngle = 0;
    this.vOffset = null;
    this.flareCd = 3 + Math.random() * 4;
    this.spot = null; this.spotTarget = null;
    if (this.police) {
      this.spotTarget = new THREE.Object3D();
      this.group.add(this.spotTarget);
      this.spotTarget.position.set(140, -200, 0);
      this.spot = new THREE.SpotLight(0xfff3d0, 0, 1400, 0.32, 0.45, 1.2);
      this.spot.target = this.spotTarget;
      this.group.add(this.spot);
      this.spot.position.set(30, 0, 0);
    }
  }

  localOf(p) {
    const dx = p.x - this.pos.x, dz = p.z - this.pos.z;
    const c = Math.cos(this.angle), s = Math.sin(this.angle);
    return { x: dx * c + dz * s, z: -dx * s + dz * c };
  }

  worldOf(lx, lz) {
    const c = Math.cos(this.angle), s = Math.sin(this.angle);
    return { x: this.pos.x + lx * c - lz * s, z: this.pos.z + lx * s + lz * c };
  }

  topAt(lx, lz) {
    if (Math.abs(lz) < 6.5 && lx > -42 && lx < 46) return 32.5;
    if (Math.abs(lz) < 56 && lx > -16 && lx < 15) return 21.3;
    return null;
  }

  clampWalk(loc) {
    loc.z = Math.max(-55, Math.min(55, loc.z));
    if (Math.abs(loc.z) < 6.5) loc.x = Math.max(-41, Math.min(45, loc.x));
    else loc.x = Math.max(-15, Math.min(14, loc.x));
    return loc;
  }

  move(dt) {
    this.pos.x += Math.cos(this.angle) * this.speed * dt;
    this.pos.z += Math.sin(this.angle) * this.speed * dt;
  }

  hitBy(dmg) {
    if (this.ghost || this.dead) return;
    this.hp -= dmg;
    if (this.hp <= 0) {
      this.dead = true;
      this.phase = 'downed';
      Game.toast('\ud83d\ude80 Avion de la VCPD abattu !');
      Police.crime(2);
    }
  }

  resetAtBase() {
    const ap = this.ap;
    this.dead = false;
    this.hp = this.police ? 55 : 100;
    this.pos.set(ap.rwA.x, 0, ap.rwA.z);
    this.angle = Math.atan2(ap.rwB.z - ap.rwA.z, ap.rwB.x - ap.rwA.x);
    this.speed = 0; this.y = 0; this.pitch = 0; this.bank = 0;
    this.phase = 'wait'; this.phaseT = 18; this.turnT = 0;
    if (Game.player.pilot === this) Game.player.pilot = null;
  }

  update(dt) {
    const ap = this.ap;
    this.prevX = this.pos.x;
    this.prevZ = this.pos.z;
    let targetPitch = 0;
    if (this.ghost) {
      if (this.tPos) {
        this.pos.lerp(this.tPos, Math.min(1, dt * 6));
        this.y += (this.tY - this.y) * Math.min(1, dt * 6);
        let dG = this.tAngle - this.angle;
        while (dG > Math.PI) dG -= 2 * Math.PI;
        while (dG < -Math.PI) dG += 2 * Math.PI;
        this.angle += dG * Math.min(1, dt * 6);
      }
    } else if (this.manual) {
      targetPitch = this.manualUpdate(dt);
    } else if (this.phase === 'downed') {
      this.speed = Math.max(160, this.speed - 40 * dt);
      this.y -= (170 + this.speed * 0.35) * dt;
      this.move(dt);
      this.angle += dt * 1.1;
      targetPitch = -0.45;
      if (Math.random() < dt * 6) Game.sparks(new THREE.Vector3(this.pos.x, this.y + 26, this.pos.z), 3, 0x666677);
      if (this.y <= 0) {
        this.y = 0;
        Game.explosion(new THREE.Vector3(this.pos.x, 0, this.pos.z), true);
        if (Game.player.plane === this) { Game.player.plane = null; Game.player.pilot = null; Game.player.jz = 0; Game.player.jv = 0; Game.player.parachute = false; }
        this.resetAtBase();
      }
    } else if (this.phase === 'wait') {
      this.speed = 0;
      this.phaseT -= dt;
      if (this.phaseT <= 0 && (!this.police || Police.wanted >= 2)) this.phase = 'takeoff';
    } else if (this.phase === 'takeoff') {
      this.speed = Math.min(310, this.speed + 95 * dt);
      this.move(dt);
      if (this.speed >= 250) this.phase = 'climb';
    } else if (this.phase === 'climb') {
      this.speed = Math.min(450, this.speed + 65 * dt);
      this.y = Math.min(560, this.y + 160 * dt);
      this.move(dt);
      targetPitch = 0.3;
      if (this.y >= 560) this.phase = this.police ? 'pursuit' : 'out';
    } else if (this.phase === 'pursuit') {
      const pp = Game.playerPos();
      const leader = Game.copLeader && Game.copLeader !== this && Game.copLeader.phase === 'pursuit' ? Game.copLeader : null;
      let tx = pp.x, tz = pp.z, ty = Math.max(260, Math.min(700, (Game.player.jz || 0) + 120));
      let fireDist = 560;
      if (leader && this.vOffset) {
        const off = leader.worldOf(this.vOffset[0], this.vOffset[1]);
        tx = off.x; tz = off.z; ty = leader.y;
        fireDist = 400;
      }
      const pdx = tx - this.pos.x, pdz = tz - this.pos.z;
      const d = Math.hypot(pdx, pdz) || 1;
      const want = Math.atan2(pdz, pdx);
      let da = want - this.angle;
      while (da > Math.PI) da -= 2 * Math.PI;
      while (da < -Math.PI) da += 2 * Math.PI;
      this.angle += da * Math.min(1, dt * 1.4);
      this.speed = leader ? leader.speed : (d > 650 ? 470 : d < 260 ? 280 : 420);
      this.y += Math.max(-170, Math.min(170, ty - this.y)) * dt;
      this.move(dt);
      targetPitch = ty - this.y > 5 ? 0.12 : ty - this.y < -5 ? -0.1 : 0;
      const pDist = Math.hypot(pp.x - this.pos.x, pp.z - this.pos.z);
      this.shootT -= dt;
      if (pDist < fireDist && this.shootT <= 0 && !Game.player.deadState && Game.state === 'playing') {
        this.shootT = Math.max(0.5, 1.35 - Police.wanted * 0.12) + (leader ? 0.3 : 0);
        const py = Math.min(this.y, Math.max(18, (Game.player.jz || 0) + 20));
        const fdx = pp.x - this.pos.x, fdz = pp.z - this.pos.z;
        const fdy = ((Game.player.jz || 0) + 14) - py;
        const fd = Math.hypot(fdx, fdz) || 1;
        const fl = Math.hypot(fdx, fdy, fdz) || 1;
        const sp2 = (Math.random() - 0.5) * 0.3;
        const cs = Math.cos(sp2), sn = Math.sin(sp2);
        const ux = fdx / fd, uz = fdz / fd;
        const ndx = ux * cs - uz * sn, ndz = ux * sn + uz * cs;
        const ndy = fdy / fl + (Math.random() - 0.5) * 0.06;
        Game.shoot(new THREE.Vector3(this.pos.x + Math.cos(this.angle) * 34, py, this.pos.z + Math.sin(this.angle) * 34), new THREE.Vector3(ndx, ndy, ndz), true, 2.5 + Police.wanted, 'minigun', py);
      }
      this.flareCd -= dt;
      if (this.flareCd <= 0 && pDist < 800 && Game.spawnFlare) {
        this.flareCd = 5 + Math.random() * 4;
        Game.spawnFlare(this);
      }
      if (Police.wanted < 2) this.phase = 'back';
    } else if (this.phase === 'out') {
      this.speed = 450;
      const want = Math.atan2(700 - this.pos.z, 700 - this.pos.x);
      let da = want - this.angle;
      while (da > Math.PI) da -= 2 * Math.PI;
      while (da < -Math.PI) da += 2 * Math.PI;
      this.angle += da * Math.min(1, dt * 1.2);
      this.move(dt);
      targetPitch = 0.05;
      if (Math.hypot(700 - this.pos.x, 700 - this.pos.z) < 350) { this.phase = 'turn'; this.turnT = 0; }
    } else if (this.phase === 'turn') {
      this.speed = 400;
      this.angle += dt * 1.15;
      this.turnT += dt * 1.15;
      this.move(dt);
      if (this.turnT >= Math.PI) { this.angle = this.baseAngle + Math.PI; this.phase = 'back'; }
    } else if (this.phase === 'back') {
      this.speed = 430;
      const want = Math.atan2(ap.rwB.z - this.pos.z, ap.rwB.x - this.pos.x);
      let da = want - this.angle;
      while (da > Math.PI) da -= 2 * Math.PI;
      while (da < -Math.PI) da += 2 * Math.PI;
      this.angle += da * Math.min(1, dt * 1.5);
      this.move(dt);
      const dB = Math.hypot(ap.rwB.x - this.pos.x, ap.rwB.z - this.pos.z);
      if (dB < 900) this.phase = 'descend';
    } else if (this.phase === 'descend') {
      const dx = ap.rwB.x - this.pos.x, dz = ap.rwB.z - this.pos.z;
      const d = Math.hypot(dx, dz);
      const want = Math.atan2(dz, dx);
      let da = want - this.angle;
      while (da > Math.PI) da -= 2 * Math.PI;
      while (da < -Math.PI) da += 2 * Math.PI;
      this.angle += da * Math.min(1, dt * 2.2);
      this.speed = 330;
      this.y = Math.max(0, Math.min(560, (d - 100) * 1.05));
      this.move(dt);
      targetPitch = -0.12;
      if (d < 110) {
        this.y = 0;
        this.angle = this.baseAngle + Math.PI;
        this.phase = 'roll';
      }
    } else if (this.phase === 'roll') {
      this.speed = Math.max(0, this.speed - 130 * dt);
      this.move(dt);
      const c = Math.cos(this.angle), s = Math.sin(this.angle);
      const t = Math.max(0, Math.min(rwLenSafe(ap), (this.pos.x - ap.rwB.x) * c + (this.pos.z - ap.rwB.z) * s));
      this.pos.x = ap.rwB.x + c * t;
      this.pos.z = ap.rwB.z + s * t;
      if (this.speed <= 4) { this.speed = 0; this.phase = 'taxi'; }
    } else if (this.phase === 'taxi') {
      this.speed = 90;
      this.move(dt);
      const dA = Math.hypot(ap.rwA.x - this.pos.x, ap.rwA.z - this.pos.z);
      if (dA < 30) { this.pos.x = ap.rwA.x; this.pos.z = ap.rwA.z; this.speed = 0; this.phase = 'groundturn'; this.turnT = 0; }
    } else if (this.phase === 'groundturn') {
      this.angle += dt * 1.5;
      this.turnT += dt * 1.5;
      if (this.turnT >= Math.PI) { this.angle = this.baseAngle; this.phase = 'wait'; this.phaseT = 7; }
    }
    if (this.phase === 'climb' || this.phase === 'out' || this.phase === 'turn' || this.phase === 'back' || this.phase === 'descend' || this.phase === 'pursuit') {
      if (this.pos.x < 250 || this.pos.z < 250 || this.pos.x > WORLD.W - 200 || this.pos.z > WORLD.H - 100) {
        this.pos.x = Math.max(250, Math.min(WORLD.W - 200, this.pos.x));
        this.pos.z = Math.max(250, Math.min(WORLD.H - 100, this.pos.z));
      }
    }
    this.pitch += (targetPitch - this.pitch) * Math.min(1, dt * 3);
    if (!this.manual) this.bank += (0 - this.bank) * Math.min(1, dt * 3);
    this.group.position.set(this.pos.x, this.y, this.pos.z);
    this.group.rotation.y = -this.angle;
    this.group.rotation.z = this.pitch;
    this.group.rotation.x = this.bank;
    const onGround = this.y < 2;
    for (const g2 of this.gear) g2.visible = onGround;
    this.beacon.visible = Math.floor(performance.now() / 450) % 2 === 0;
    if (this.police) {
      this.beacon.material.color.setHex(Math.floor(performance.now() / 300) % 2 ? 0xff2222 : 0x2255ff);
      if (this.spot) this.spot.intensity = (!this.ghost && this.phase === 'pursuit' && Game.nightFactor && Game.nightFactor() > 0.45) ? 2.4 : 0;
    }
  }

  manualUpdate(dt) {
    const thrust = Input.axis('KeyS', 'KeyW');
    const turn = Input.axis('KeyA', 'KeyD');
    this.speed = Math.max(0, Math.min(520, this.speed + thrust * 110 * dt));
    if (thrust === 0 && this.y <= 0.01) this.speed = Math.max(0, this.speed - 80 * dt);
    this.angle += turn * (this.y <= 0.01 ? 1.0 : 1.6) * dt;
    this.bank += (turn * 0.45 - this.bank) * Math.min(1, dt * 4);
    let vy = 0;
    if (Input.isDown('Space')) vy = 210;
    else if (Input.isDown('ShiftLeft') || Input.isDown('ShiftRight')) vy = -210;
    this.y = Math.max(0, Math.min(1100, this.y + vy * dt));
    this.move(dt);
    this.pos.x = Math.max(120, Math.min(WORLD.W - 80, this.pos.x));
    this.pos.z = Math.max(120, Math.min(WORLD.H - 80, this.pos.z));
    if (this.y <= 0.01) this.y = 0;
    return this.y > 0 ? (vy > 0 ? 0.25 : vy < 0 ? -0.18 : 0.06) : 0;
  }

  resumeAI() {
    this.manual = false;
    this.bank = 0;
    if (this.y > 5) {
      this.phase = 'back';
    } else {
      this.phase = 'groundturn';
      this.turnT = 0;
    }
  }

  surfaceY(lx) {
    return this.y + 32.5 * Math.cos(this.pitch) + lx * Math.sin(this.pitch);
  }

  get baseAngle() {
    const ap = this.ap;
    return Math.atan2(ap.rwB.z - ap.rwA.z, ap.rwB.x - ap.rwA.x);
  }
}

function rwLenSafe(ap) {
  return Math.hypot(ap.rwB.x - ap.rwA.x, ap.rwB.z - ap.rwA.z);
}

class Boat {
  constructor(x, z, angle) {
    this.t = { name: 'Marlin', len: 40, wid: 15, accel: 250, maxF: 470, maxR: -150 };
    this.pos = new THREE.Vector3(x, 0, z);
    this.angle = angle; this.vx = 0; this.vz = 0;
    this.driver = null;
    this.group = new THREE.Group();
    const hullMat = new THREE.MeshPhongMaterial({ color: 0xf2f4f6, shininess: 90 });
    const redMat = new THREE.MeshPhongMaterial({ color: 0xc0392b, shininess: 70 });
    const deckMat = new THREE.MeshLambertMaterial({ color: 0xc9a86c });
    const glassMat = new THREE.MeshPhongMaterial({ color: 0x22364e, transparent: true, opacity: 0.5, shininess: 180 });
    const darkMat = new THREE.MeshLambertMaterial({ color: 0x1a1d22 });
    const box = (w2, h2, d2, mat, px, py, pz) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w2, h2, d2), mat);
      m.position.set(px, py, pz); m.castShadow = true; this.group.add(m); return m;
    };
    box(30, 8, 13, hullMat, -2, 6, 0);
    const bow = new THREE.Mesh(new THREE.ConeGeometry(6.5, 16, 4), hullMat);
    bow.rotation.z = -Math.PI / 2; bow.rotation.x = Math.PI / 4;
    bow.position.set(20, 6, 0);
    this.group.add(bow);
    box(29, 2.5, 13.4, redMat, -2, 2.6, 0);
    box(26, 1.4, 11, deckMat, -2, 10.4, 0);
    box(1.6, 7, 11, glassMat, 9, 14, 0);
    box(2, 2.2, 9, hullMat, 7, 14.5, 0);
    for (const sz of [-3.5, 3.5]) box(5, 2.6, 3.4, darkMat, -8, 12.4, sz);
    const motor = box(4, 9, 5, darkMat, -19, 8, 0);
    box(3, 1.6, 2, darkMat, 12, 8, -5.6);
    box(3, 1.6, 2, darkMat, 12, 8, 5.6);
    this.shadow = makeBlobShadow(16);
    this.group.add(this.shadow);
    this.group.rotation.y = -this.angle;
  }

  forwardSpd() {
    const fx = Math.cos(this.angle), fz = Math.sin(this.angle);
    return this.vx * fx + this.vz * fz;
  }

  controlPlayer(dt, input) {
    const fx = Math.cos(this.angle), fz = Math.sin(this.angle);
    let fwd = this.vx * fx + this.vz * fz;
    let lat = this.vx * -fz + this.vz * fx;
    if (input.isDown('KeyW', 'ArrowUp')) fwd += this.t.accel * dt;
    if (input.isDown('KeyS', 'ArrowDown')) fwd -= (fwd > 30 ? 500 : this.t.accel * 0.6) * dt;
    fwd = Math.max(this.t.maxR, Math.min(this.t.maxF, fwd));
    if (!input.isDown('KeyW', 'ArrowUp', 'KeyS', 'ArrowDown')) fwd *= Math.pow(0.99, dt * 60);
    const dirIn = input.isDown('KeyD', 'ArrowRight') ? 1 : (input.isDown('KeyA', 'ArrowLeft') ? -1 : 0);
    lat *= Math.pow(0.93, dt * 60);
    const sf = Math.min(1, Math.abs(fwd) / 150);
    this.angle += dirIn * 1.9 * dt * sf * Math.sign(fwd || 1);
    const nfx = Math.cos(this.angle), nfz = Math.sin(this.angle);
    this.vx = nfx * fwd - nfz * lat;
    this.vz = nfz * fwd + nfx * lat;
  }

  update(dt) {
    if (this.driver === 'player') this.controlPlayer(dt, Input);
    else { this.vx *= Math.pow(0.97, dt * 60); this.vz *= Math.pow(0.97, dt * 60); }
    const px = this.pos.x, pz = this.pos.z;
    this.pos.x += this.vx * dt; this.pos.z += this.vz * dt;
    if (this.pos.x < WORLD.WATER_X + 30) { this.pos.x = WORLD.WATER_X + 30; this.vx = Math.abs(this.vx) * 0.3; }
    if (this.pos.x > WORLD.W + 180) { this.pos.x = WORLD.W + 180; this.vx = -Math.abs(this.vx) * 0.3; }
    if (this.pos.z < 20) { this.pos.z = 20; this.vz = Math.abs(this.vz) * 0.3; }
    if (this.pos.z > WORLD.H + 180) { this.pos.z = WORLD.H + 180; this.vz = -Math.abs(this.vz) * 0.3; }
    for (const ap of [WORLD.AIRPORT, WORLD.AIRPORT2]) {
      if (this.pos.x > ap.x0 - 30 && this.pos.x < ap.x1 + 30 && this.pos.z > ap.z0 - 30 && this.pos.z < ap.z1 + 30) {
        this.pos.x = px; this.pos.z = pz;
        this.vx *= -0.35; this.vz *= -0.35;
      }
    }
    const bob = Math.sin(performance.now() / 620 + this.pos.x * 0.013) * 0.3;
    this.group.position.set(this.pos.x, 0.3 + bob, this.pos.z);
    this.group.rotation.y = -this.angle;
    this.group.rotation.z = bob * 0.35;
  }
}

class Heli {
  constructor(x, z, police) {
    this.police = !!police;
    this.t = { name: police ? 'VCPD Maverick' : 'Seasparrow', maxF: 330 };
    this.pos = new THREE.Vector3(x, 0, z);
    this.angle = 0; this.vx = 0; this.vz = 0;
    this.y = 0; this.vy = 0;
    this.home = { x, z };
    this.hp = this.police ? 80 : 100;
    this.dead = false; this.respawnT = 0;
    this.flareCd = 3 + Math.random() * 4;
    this.driver = null; this.on = false; this.rotSpd = 0;
    this.group = new THREE.Group();
    const bodyMat = new THREE.MeshPhongMaterial({ color: this.police ? 0x14213d : 0xf2f4f6, shininess: 100 });
    const glassMat = new THREE.MeshPhongMaterial({ color: 0x22364e, transparent: true, opacity: 0.55, shininess: 180, specular: 0x99ccff });
    const darkMat = new THREE.MeshLambertMaterial({ color: 0x1a1d22 });
    const box = (w2, h2, d2, mat, px, py, pz) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w2, h2, d2), mat);
      m.position.set(px, py, pz); m.castShadow = true; this.group.add(m); return m;
    };
    box(17, 12, 15, bodyMat, 2, 15, 0);
    box(6, 9, 13, glassMat, 10.5, 16, 0);
    box(26, 3, 3, bodyMat, -19, 17, 0);
    box(3, 9, 2.4, bodyMat, -30, 22, 0);
    box(10, 2, 2, bodyMat, -28, 17.5, 0);
    for (const sz of [-5, 5]) {
      box(1.4, 1.4, 13, darkMat, 2, 6.4, sz);
      box(9, 1.4, 1.4, darkMat, 6, 5, sz);
    }
    box(2, 4, 2, darkMat, 2, 22.5, 0);
    this.rotor = new THREE.Group();
    this.rotor.position.set(2, 24.5, 0);
    for (const ra of [0, Math.PI / 2]) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(38, 0.7, 3), darkMat);
      blade.rotation.y = ra;
      this.rotor.add(blade);
    }
    this.group.add(this.rotor);
    this.tailRotor = new THREE.Group();
    this.tailRotor.position.set(-30, 22, 1.6);
    for (const ra of [0, Math.PI / 2]) {
      const tb = new THREE.Mesh(new THREE.BoxGeometry(0.5, 10, 1.6), darkMat);
      tb.rotation.x = ra;
      this.tailRotor.add(tb);
    }
    this.group.add(this.tailRotor);
    if (this.police) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(17.2, 4, 15.2), new THREE.MeshPhongMaterial({ color: 0xe8edf2, shininess: 60 }));
      stripe.position.set(2, 12.5, 0); this.group.add(stripe);
      this.beacon = new THREE.Mesh(new THREE.SphereGeometry(1.4, 6, 5), new THREE.MeshBasicMaterial({ color: 0x2255ff }));
      this.beacon.position.set(2, 21.8, 0); this.group.add(this.beacon);
      this.spotTarget = new THREE.Object3D();
      this.group.add(this.spotTarget);
      this.spotTarget.position.set(60, -160, 0);
      this.spot = new THREE.SpotLight(0xfff3d0, 0, 1300, 0.4, 0.5, 1.1);
      this.spot.target = this.spotTarget;
      this.spot.position.set(8, 6, 0);
      this.group.add(this.spot);
    }
    this.shadow = makeBlobShadow(11);
    this.group.add(this.shadow);
    this.group.rotation.y = -this.angle;
  }

  controlPlayer(dt, input) {
    this.on = true;
    let vy = this.vy;
    if (input.isDown('Space')) vy += 150 * dt * 4;
    else if (input.isDown('ShiftLeft', 'ShiftRight')) vy -= 150 * dt * 4;
    else vy -= vy * Math.min(1, dt * 3);
    vy = Math.max(-170, Math.min(170, vy));
    this.vy = vy;
    const fx = Math.cos(this.angle), fz = Math.sin(this.angle);
    let fwd = this.vx * fx + this.vz * fz;
    if (input.isDown('KeyW', 'ArrowUp')) fwd += 190 * dt;
    if (input.isDown('KeyS', 'ArrowDown')) fwd -= 190 * dt;
    fwd *= Math.pow(0.985, dt * 60);
    fwd = Math.max(-140, Math.min(this.t.maxF, fwd));
    const dirIn = input.isDown('KeyD', 'ArrowRight') ? 1 : (input.isDown('KeyA', 'ArrowLeft') ? -1 : 0);
    this.angle += dirIn * 1.5 * dt;
    this.vx = Math.cos(this.angle) * fwd;
    this.vz = Math.sin(this.angle) * fwd;
    this.y += this.vy * dt;
    if (this.y <= 0) { this.y = 0; if (this.vy < 0) this.vy = 0; }
    this.y = Math.min(900, this.y);
    this.pos.x += this.vx * dt;
    this.pos.z += this.vz * dt;
    this.pos.x = Math.max(60, Math.min(WORLD.W + 300, this.pos.x));
    this.pos.z = Math.max(60, Math.min(WORLD.H + 300, this.pos.z));
  }

  aiUpdate(dt) {
    const pursue = Police.wanted >= 3;
    const pad = this.police ? { x: WORLD.AIRPORT2.x0 + 330, z: WORLD.AIRPORT2.z1 - 150 } : null;
    const target = pursue ? Game.playerPos() : pad;
    if (!target) return;
    const dx = target.x - this.pos.x, dz = target.z - this.pos.z;
    const d = Math.hypot(dx, dz);
    if (pursue) {
      this.on = true;
      const want = Math.atan2(dz, dx);
      let da = want - this.angle;
      while (da > Math.PI) da -= 2 * Math.PI;
      while (da < -Math.PI) da += 2 * Math.PI;
      this.angle += da * Math.min(1, dt * 2);
      const spd = d > 300 ? 240 : d < 140 ? 60 : 150;
      this.vx = Math.cos(this.angle) * spd;
      this.vz = Math.sin(this.angle) * spd;
      const ty = Math.max(200, Math.min(320, (Game.player.jz || 0) + 170));
      this.vy = Math.max(-120, Math.min(120, (ty - this.y) * 1.2));
      this.y = Math.max(0, this.y + this.vy * dt);
      this.pos.x += this.vx * dt; this.pos.z += this.vz * dt;
      if (Police.wanted >= 4 && Net.mode !== 'client' && Game.state === 'playing' && !Game.player.deadState) {
        this.shootCd = (this.shootCd || 0) - dt;
        const pd = Game.playerPos();
        const d3 = Math.hypot(pd.x - this.pos.x, pd.z - this.pos.z, (Game.player.jz || 0) - this.y);
        if (d3 < 850 && this.shootCd <= 0) {
          this.shootCd = Math.max(0.7, 1.5 - Police.wanted * 0.12);
          const from = new THREE.Vector3(this.pos.x, this.y + 13, this.pos.z);
          const dy2 = ((Game.player.jz || 0) + 12) - (this.y + 13);
          const dv = new THREE.Vector3(pd.x - this.pos.x, dy2, pd.z - this.pos.z).normalize();
          const sp = (Math.random() - 0.5) * 0.3;
          const cs = Math.cos(sp), sn = Math.sin(sp);
          Game.shoot(from, new THREE.Vector3(dv.x * cs - dv.z * sn, dv.y + (Math.random() - 0.5) * 0.06, dv.x * sn + dv.z * cs), true, 5 + Police.wanted, null);
        }
      }
    } else if (d > 40) {
      this.on = true;
      const want = Math.atan2(dz, dx);
      let da = want - this.angle;
      while (da > Math.PI) da -= 2 * Math.PI;
      while (da < -Math.PI) da += 2 * Math.PI;
      this.angle += da * Math.min(1, dt * 2);
      this.vx = Math.cos(this.angle) * 200;
      this.vz = Math.sin(this.angle) * 200;
      this.vy = Math.max(-120, Math.min(120, ((pursue ? 260 : 160) - this.y) * 1.2));
      this.y = Math.max(0, this.y + this.vy * dt);
      this.pos.x += this.vx * dt; this.pos.z += this.vz * dt;
    } else {
      this.vx = 0; this.vz = 0;
      this.vy = this.y > 0 ? -60 * dt : 0;
      this.y = Math.max(0, this.y - 40 * dt);
      if (this.y === 0) this.on = false;
    }
  }

  hitBy(dmg) {
    if (this.dead || this.ghost) return;
    this.hp -= dmg;
    if (this.hp > 0) return;
    this.dead = true;
    if (this.driver === 'player') Game.dismountHeli();
    this.driver = null; this.on = false;
    Game.toast(this.police ? '\ud83d\ude81 H\u00e9lico de la VCPD abattu !' : '\ud83d\ude81 H\u00e9lico d\u00e9truit !');
    Police.crime(this.police ? 2 : 1.5);
  }

  deadUpdate(dt) {
    if (this.respawnT > 0) {
      this.respawnT -= dt;
      if (this.respawnT <= 0) this.respawn();
      return;
    }
    this.rotSpd = Math.max(4, this.rotSpd - 20 * dt);
    this.rotor.rotation.y += this.rotSpd * dt * 4;
    this.tailRotor.rotation.x += this.rotSpd * dt * 6;
    this.angle += 2.4 * dt;
    this.vy = Math.max(-230, this.vy - 140 * dt);
    this.y = Math.max(0, this.y + this.vy * dt);
    this.pos.x += this.vx * dt; this.pos.z += this.vz * dt;
    this.vx *= Math.pow(0.97, dt * 60); this.vz *= Math.pow(0.97, dt * 60);
    if (Math.random() < dt * 8) Game.sparks(new THREE.Vector3(this.pos.x, this.y + 18, this.pos.z), 2, 0x555560);
    if (this.y <= 0) {
      this.y = 0;
      Game.explosion(new THREE.Vector3(this.pos.x, 0, this.pos.z), true);
      this.group.visible = false;
      this.respawnT = 18;
    }
  }

  respawn() {
    this.dead = false; this.hp = this.police ? 80 : 100;
    this.pos.set(this.home.x, 0, this.home.z);
    this.angle = 0; this.vx = 0; this.vz = 0; this.vy = 0; this.y = 0;
    this.on = false; this.group.visible = true;
  }

  update(dt) {
    if (this.dead) this.deadUpdate(dt);
    else if (this.driver === 'player') this.controlPlayer(dt, Input);
    else if (this.police && Game.state === 'playing' && Net.mode !== 'client_joining') this.aiUpdate(dt);
    else if (this.on) {
      this.vx *= Math.pow(0.98, dt * 60); this.vz *= Math.pow(0.98, dt * 60);
      this.pos.x += this.vx * dt; this.pos.z += this.vz * dt;
      if (this.y > 0) { this.y = Math.max(0, this.y - 70 * dt); this.vy = -70; } else { this.vy = 0; this.on = false; }
    }
    this.rotSpd += (((this.on || this.driver) ? 30 : 0) - this.rotSpd) * Math.min(1, dt * 1.5);
    this.rotor.rotation.y += this.rotSpd * dt;
    this.tailRotor.rotation.x += this.rotSpd * dt * 1.6;
    const tilt = Math.min(0.22, Math.abs(this.vx + this.vz) / 1600);
    this.group.position.set(this.pos.x, this.y, this.pos.z);
    this.group.rotation.y = -this.angle;
    this.group.rotation.z = tilt;
    if (this.police) {
      if (this.beacon) this.beacon.material.color.setHex(Math.floor(performance.now() / 300) % 2 ? 0xff2222 : 0x2255ff);
      if (this.spot) this.spot.intensity = (!this.driver && this.on && Game.nightFactor && Game.nightFactor() > 0.45) ? 2.8 : 0;
    }
    this.shadow.position.y = -this.y + 0.1;
  }
}
