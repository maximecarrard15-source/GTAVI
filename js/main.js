const Game = {
  scene: null, camera: null, renderer: null, canvas: null, group: null,
  player: null, cars: [], peds: [], bullets: [], particles: [], pickups: [],
  state: 'menu', dayT: 260, camYaw: 0, camPos: new THREE.Vector3(),
  dirtyHUD: true, dirtyCars: true, deadT: 0, prevF: false, prevV: false,
  bannerEl: null, sprayMarker: null, hospitalMarker: null, lastFrame: 0,
  keys: {}, hemi: null, sun: null, windowMats: null, camMode: 0, fxOn: true, composer: null,
  stats: { kills: 0, distance: 0, playtime: 0, shots: 0, hits: 0, maxStars: 0 },
  weather: null, projectiles: [], trafficTarget: 22,

  playerPos() { return this.player.car ? this.player.car.pos : this.player.pos; },

  init() {
    this.canvas = document.getElementById('game');
    Input.init(this.canvas);
    this.weather = { mode: 'auto', cur: 'clear', wet: 0, fogF: 0, t: 100, flash: 0, thunderT: 8, rain: null };
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.22;
    this.scene = new THREE.Scene();
    this.scene.background = City.skyDay.clone();
    this.scene.fog = new THREE.Fog(City.skyDay.clone().getHex(), 600, 4300);
    this.camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 1.2, 13000);
    this.camera.position.set(150, 60, 400);
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.hemi = new THREE.HemisphereLight(0xcfe8ff, 0x4a5a3a, 0.95);
    this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xfff4d6, 0.8);
    this.sun.position.set(600, 1200, 300);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.camera.near = 100;
    this.sun.shadow.camera.far = 3400;
    this.sun.shadow.camera.left = -700; this.sun.shadow.camera.right = 700;
    this.sun.shadow.camera.top = 700; this.sun.shadow.camera.bottom = -700;
    this.sun.shadow.bias = -0.0004;
    this.scene.add(this.sun);
    this.scene.add(this.sun.target);

    City.build(this.scene);
    this.windowMats = City.windowMats;

    try {
      this.composer = new THREE.EffectComposer(this.renderer);
      this.composer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
      this.composer.setSize(window.innerWidth, window.innerHeight);
      this.composer.addPass(new THREE.RenderPass(this.scene, this.camera));
      this.bloom = new THREE.UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.5, 0.65, 0.78);
      this.composer.addPass(this.bloom);
      this.fxaa = new THREE.ShaderPass(THREE.FXAAShader);
      const pr = this.composer.getPixelRatio ? this.composer.getPixelRatio() : this.renderer.getPixelRatio();
      this.fxaa.material.uniforms['resolution'].value.set(1 / (window.innerWidth * pr), 1 / (window.innerHeight * pr));
      this.composer.addPass(this.fxaa);
    } catch (e) { this.composer = null; }

    this.player = new Player();
    this.group.add(this.player.group);

    for (let i = 0; i < 26; i++) this.spawnTraffic();
    for (let i = 0; i < 12; i++) this.spawnParked();
    for (let i = 0; i < 70; i++) {
      const pt = City.randomSidewalkPoint();
      if (Math.hypot(pt.x - this.player.pos.x, pt.z - this.player.pos.z) < 250) continue;
      const ped = new Ped(pt.x, pt.z);
      this.peds.push(ped); this.group.add(ped.group);
    }

    for (let i = 0; i < 14; i++) this.spawnPickup(true);

    this.planes = [];
    for (let i = 0; i < 3; i++) {
      const plane = new Plane(i);
      this.planes.push(plane);
      this.group.add(plane.group);
    }
    for (let i = 0; i < 3; i++) {
      const plane = new Plane(i, true);
      this.planes.push(plane);
      this.group.add(plane.group);
    }
    this.copLeader = this.planes[3];
    this.planes[4].vOffset = [-85, -55];
    this.planes[5].vOffset = [-85, 55];

    this.boats = [];
    const boatSpots = [[WORLD.WATER_X + 170, 1450, -Math.PI / 2], [WORLD.WATER_X + 190, 2900, -Math.PI / 2], [WORLD.WATER_X + 170, 4250, -Math.PI / 2], [6300, 5050, Math.PI], [6250, 780, -Math.PI / 2]];
    for (const bs of boatSpots) {
      const b = new Boat(bs[0], bs[1], bs[2]);
      this.boats.push(b);
      this.group.add(b.group);
    }

    this.helis = [];
    const civHeli = new Heli(5860, 5320, false);
    const copHeli = new Heli(WORLD.AIRPORT2.x0 + 330, WORLD.AIRPORT2.z1 - 150, true);
    this.helis.push(civHeli, copHeli);
    this.group.add(civHeli.group); this.group.add(copHeli.group);

    this.flares = [];
    const fc = document.createElement('canvas'); fc.width = 64; fc.height = 64;
    const fg = fc.getContext('2d');
    const fgr = fg.createRadialGradient(32, 32, 2, 32, 32, 32);
    fgr.addColorStop(0, 'rgba(255,220,140,1)'); fgr.addColorStop(0.4, 'rgba(255,170,60,0.55)'); fgr.addColorStop(1, 'rgba(255,140,40,0)');
    fg.fillStyle = fgr; fg.fillRect(0, 0, 64, 64);
    this.flareTex = new THREE.CanvasTexture(fc);

    const mk = (color) => new THREE.Mesh(
      new THREE.CylinderGeometry(18, 18, 50, 12),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.45, depthWrite: false })
    );
    this.sprayMarker = mk(0x39c0ff); this.sprayMarker.position.set(City.spray.x, 25, City.spray.z); this.scene.add(this.sprayMarker);
    this.hospitalMarker = mk(0xffffff); this.hospitalMarker.position.set(City.hospital.x, 25, City.hospital.z); this.scene.add(this.hospitalMarker);
    this.shopMarker = mk(0x37d067); this.shopMarker.position.set(City.shop.x, 25, City.shop.z); this.scene.add(this.shopMarker);
    this.interiorLight = new THREE.PointLight(0xffc58a, 0, 900, 2);
    this.interiorLight.position.set(0, 45, 0);
    this.scene.add(this.interiorLight);
    for (const it of City.interiors) {
      const dm = new THREE.Mesh(
        new THREE.CylinderGeometry(9, 11, 46, 12),
        new THREE.MeshBasicMaterial({ color: 0xffa726, transparent: true, opacity: 0.55, depthWrite: false })
      );
      dm.position.set(it.door.x, 23, it.door.z);
      this.scene.add(dm);
      const frame = new THREE.Mesh(
        new THREE.BoxGeometry(34, 30, 4),
        new THREE.MeshBasicMaterial({ color: 0xffd54f })
      );
      frame.position.set(it.door.x, 15, it.door.z);
      this.scene.add(frame);
      it.doorMesh = dm;
      it.doorFrame = frame;
      it._hinted = false;
    }
    Missions.buildMeshes(this.scene);

    this.bannerEl = document.getElementById('missionBanner');
    this.initHUD();
    this.initMinimap();
    this.bindMenus();
    this.bindChat();

    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      if (this.composer) {
        this.composer.setSize(window.innerWidth, window.innerHeight);
        const pr = this.composer.getPixelRatio ? this.composer.getPixelRatio() : this.renderer.getPixelRatio();
        if (this.fxaa) this.fxaa.material.uniforms['resolution'].value.set(1 / (window.innerWidth * pr), 1 / (window.innerHeight * pr));
      }
    });

    requestAnimationFrame(t => this.loop(t));
  },

  bindMenus() {
    const show = (id, on) => document.getElementById(id).classList.toggle('hidden', !on);
    this._show = show;
    document.getElementById('btnPlay').onclick = () => { Sound.ensure(); Sound.resume(); Net.mode = 'offline'; this.launch(); };
    document.getElementById('btnNet').onclick = () => { show('menu', false); show('mnet', true); };
    document.getElementById('btnNetBack').onclick = () => { show('mnet', false); show('menu', true); };
    document.getElementById('btnHost').onclick = () => { Sound.ensure(); Sound.resume(); Net.hostGame(); };
    document.getElementById('btnJoin').onclick = () => { Sound.ensure(); Sound.resume(); Net.joinGame(document.getElementById('joinCode').value.trim().toUpperCase()); };
    document.getElementById('btnHelp').onclick = () => { show('menu', false); show('help', true); };
    document.getElementById('btnBack').onclick = () => { show('help', false); show('menu', true); };
    document.getElementById('btnResume').onclick = () => { show('pause', false); this.state = 'playing'; };
    document.getElementById('btnFx').onclick = () => {
      this.fxOn = !this.fxOn;
      document.getElementById('btnFx').textContent = 'EFFETS VISUELS : ' + (this.fxOn ? 'ACTIVÉS' : 'DÉSACTIVÉS');
    };
    document.getElementById('btnMenuBack').onclick = () => { show('pause', false); show('menu', true); this.state = 'menu'; Net.chatShow(false); this.saveGame(); };
    document.getElementById('btnStats').onclick = () => { show('pause', false); this.openStats(); };
    document.getElementById('btnStatsBack').onclick = () => { show('statsScr', false); show('pause', true); };
    document.getElementById('btnWipe').onclick = () => { this.wipeSave(); this.openStats(); };
    document.getElementById('btnShopClose').onclick = () => this.closeShop();
    const prices = { health: 100, armor: 150, smg: 400, shotgun: 450, sniper: 500, rpg: 900, grenade: 350, minigun: 1200 };
    document.querySelectorAll('#shopMenu .shopItem').forEach(el => {
      el.onclick = () => {
        const k = el.dataset.buy;
        if (this.player.money < prices[k]) { this.toast('Pas assez d\'argent !', true); return; }
        this.player.money -= prices[k];
        if (k === 'health') { this.player.health = Math.min(100, this.player.health + 50); this.toast('+50 Santé'); }
        else if (k === 'armor') { this.player.armor = Math.min(100, this.player.armor + 50); this.toast('+50 Armure'); }
        else {
          const amt = { smg: 90, shotgun: 20, sniper: 8, rpg: 3, grenade: 5, minigun: 250 }[k];
          this.player.weapons[k].ammo += amt;
          this.player.weapon = k;
          this.toast('+' + amt + ' — ' + this.player.weapons[k].name);
        }
        Sound.cash();
        this.dirtyHUD = true;
      };
    });

    const cycle = (el, values, apply) => {
      let idx = 0;
      el.onclick = () => {
        idx = (idx + 1) % values.length;
        el.textContent = values[idx].label;
        apply(values[idx]);
        Sound.ding();
      };
    };
    cycle(document.getElementById('optSens'), [
      { label: '×0.5', v: 0.5 }, { label: '×0.75', v: 0.75 }, { label: '×1.0', v: 1 },
      { label: '×1.5', v: 1.5 }, { label: '×2.0', v: 2 }
    ], (o) => { Input.sens = o.v; });
    cycle(document.getElementById('optInvY'), [
      { label: 'NON', v: false }, { label: 'OUI', v: true }
    ], (o) => { Input.invertY = o.v; });
    cycle(document.getElementById('optQual'), [
      { label: 'HAUTE', v: 2 }, { label: 'MOYENNE', v: 1.25 }, { label: 'BASSE', v: 1 }
    ], (o) => this.setQuality(o.v));
    cycle(document.getElementById('optTraffic'), [
      { label: 'FAIBLE', v: 10 }, { label: 'NORMAL', v: 22 }, { label: 'DENSE', v: 34 }
    ], (o) => { this.trafficTarget = o.v; });
    cycle(document.getElementById('optWeather'), [
      { label: 'AUTO', v: 'auto' }, { label: 'CLAIR', v: 'clear' },
      { label: 'PLUIE', v: 'rain' }, { label: 'ORAGE', v: 'storm' }, { label: 'BRUME', v: 'fog' }
    ], (o) => this.setWeatherMode(o.v));
  },

  setQuality(v) {
    this.fxOn = v > 1;
    if (this.btnFxEl === undefined) this.btnFxEl = document.getElementById('btnFx');
    this.btnFxEl.textContent = 'EFFETS VISUELS : ' + (this.fxOn ? 'ACTIVÉS' : 'DÉSACTIVÉS');
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, v));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    if (this.composer) {
      this.composer.setPixelRatio(Math.min(window.devicePixelRatio, v === 2 ? 1.5 : v));
      this.composer.setSize(window.innerWidth, window.innerHeight);
      const pr = this.composer.getPixelRatio ? this.composer.getPixelRatio() : this.renderer.getPixelRatio();
      if (this.fxaa) this.fxaa.material.uniforms['resolution'].value.set(1 / (window.innerWidth * pr), 1 / (window.innerHeight * pr));
    }
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
  },

  setWeatherMode(m) {
    if (!this.weather) this.weather = { mode: 'auto', cur: 'clear', wet: 0, fogF: 0, t: 120, flash: 0, thunderT: 8, rain: null };
    this.weather.mode = m;
    if (m !== 'auto') { this.weather.cur = m; this.weather.t = 1e9; }
    else this.weather.t = 5;
    const names = { auto: 'AUTO', clear: '☀ Clair', rain: '🌧 Pluie', storm: '⛈ Orage', fog: '🌫 Brume' };
    this.toast('Météo : ' + names[m]);
  },

  saveGame() {
    if (Net.mode !== 'offline' || this.state === 'menu') return;
    try {
      const weapons = {};
      for (const k in this.player.weapons) {
        const a = this.player.weapons[k].ammo;
        weapons[k] = a === Infinity ? -1 : a;
      }
      localStorage.setItem('gtavi_save_v1', JSON.stringify({
        money: this.player.money, health: this.player.health, armor: this.player.armor,
        weapon: this.player.weapon, weapons,
        x: +this.player.pos.x.toFixed(1), z: +this.player.pos.z.toFixed(1), jz: +(this.player.jz || 0).toFixed(1),
        wanted: Police.wanted, heat: +Police.heat.toFixed(2),
        stats: this.stats, dayT: +this.dayT.toFixed(2)
      }));
    } catch (e) { }
  },

  loadGame() {
    if (Net.mode !== 'offline') return;
    try {
      const d = JSON.parse(localStorage.getItem('gtavi_save_v1'));
      if (!d) return;
      this.player.money = d.money != null ? d.money : this.player.money;
      this.player.health = d.health != null ? d.health : 100;
      this.player.armor = d.armor || 0;
      if (d.weapons) for (const k in d.weapons) if (this.player.weapons[k]) this.player.weapons[k].ammo = d.weapons[k] < 0 ? Infinity : d.weapons[k];
      if (d.weapon && this.player.weapons[d.weapon] && (this.player.weapons[d.weapon].ammo === Infinity || this.player.weapons[d.weapon].ammo > 0)) this.player.weapon = d.weapon;
      if (typeof d.x === 'number' && typeof d.z === 'number') { this.player.pos.set(d.x, 0, d.z); City.collide(this.player.pos, 8); }
      this.player.jz = d.jz || 0;
      if (d.wanted > 0) { Police.wanted = Math.min(5, d.wanted); Police.heat = d.heat || Police.STARS[Police.wanted]; this.dirtyHUD = true; }
      if (d.stats) this.stats = Object.assign(this.stats, d.stats);
      if (d.dayT) this.dayT = d.dayT;
      this.toast('\ud83d\udcbe Partie charg\u00e9e \u2014 bon retour \u00e0 Leonida !');
    } catch (e) { }
  },

  wipeSave() {
    try { localStorage.removeItem('gtavi_save_v1'); } catch (e) { }
    this.stats = { kills: 0, distance: 0, playtime: 0, shots: 0, hits: 0, maxStars: 0 };
    this.toast('Sauvegarde effac\u00e9e \u2014 nouvelle partie \u00e0 la prochaine session.');
  },

  launch() {
    if (this._launched) { this._show('menu', false); this._show('mnet', false); this.state = 'playing'; return; }
    this._launched = true;
    this._show('menu', false);
    this._show('mnet', false);
    this.state = 'playing';
    this.loadGame();
    if (!this._autosave) {
      this._autosave = setInterval(() => this.saveGame(), 6000);
      window.addEventListener('beforeunload', () => this.saveGame());
      document.addEventListener('visibilitychange', () => { if (document.hidden) this.saveGame(); });
    }
    Net.chatShow(true);
    if (Net.mode !== 'offline') Net.system('Tu es ' + Net.myName + (Net.mode === 'host' ? ' (hôte)' : '') + '. Appuie sur T pour chatter.');
    this.banner('BIENVENUE À LEONIDA');
    this.toast('V pour changer de vue, F pour entrer dans les bâtiments (colonnes orange), T pour le tchat (/time set day)');
    setTimeout(() => this.bannerEl.classList.remove('show'), 3500);
  },

  bindChat() {
    const inp = document.getElementById('chatInput');
    inp.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') { Net.sendChat(); }
      else if (e.key === 'Escape') { Net.closeChat(); }
    });
  },

  initHUD() {
    this.el = {
      money: document.getElementById('money'), wanted: document.getElementById('wanted').children,
      health: document.getElementById('healthBar'), armor: document.getElementById('armorBar'),
      weapon: document.getElementById('weapon'), speedo: document.getElementById('speedo'),
      clock: document.getElementById('clock'), toast: document.getElementById('toast'),
      objective: document.getElementById('objective'), wasted: document.getElementById('wasted'),
      nav: document.getElementById('nav'), navArrow: document.getElementById('navArrow'), navDist: document.getElementById('navDist'),
      wastedTxt: document.querySelector('.wastedTxt'), missionDone: document.getElementById('missionDone')
    };
  },

  initMinimap() {
    const off = document.createElement('canvas'); off.width = 176; off.height = 176;
    const g = off.getContext('2d');
    const sc = 176 / (WORLD.W + 150);
    g.fillStyle = '#22301f'; g.fillRect(0, 0, 176, 176);
    g.fillStyle = '#4c4630'; g.fillRect(WORLD.SAND_X * sc, 0, 176, 176);
    g.fillStyle = '#1a49a0'; g.fillRect(WORLD.WATER_X * sc, 0, 176, 176);
    for (const [ap, pol] of [[WORLD.AIRPORT, false], [WORLD.AIRPORT2, true]]) {
      g.fillStyle = pol ? '#2e3a52' : '#3d434a';
      g.fillRect(ap.x0 * sc, ap.z0 * sc, (ap.x1 - ap.x0) * sc, (ap.z1 - ap.z0) * sc);
      g.fillStyle = '#2b3f66';
      g.fillRect(WORLD.SAND_X * sc, (ap.bridgeZ - 40) * sc, (ap.x0 - WORLD.SAND_X + 40) * sc, 80 * sc);
      g.strokeStyle = '#e8e8e8'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(ap.rwA.x * sc, ap.rwA.z * sc); g.lineTo(ap.rwB.x * sc, ap.rwB.z * sc); g.stroke();
    }
    g.strokeStyle = '#565b64'; g.lineWidth = 3;
    for (const x of WORLD.Xs) { g.beginPath(); g.moveTo(x * sc, 0); g.lineTo(x * sc, WORLD.H * sc); g.stroke(); }
    for (const z of WORLD.Ys) { g.beginPath(); g.moveTo(0, z * sc); g.lineTo(WORLD.CITY_X_MAX * sc, z * sc); g.stroke(); }
    this.minimapBase = off;
    this.mm = document.getElementById('minimap').getContext('2d');
  },

  spawnTraffic() {
    for (let t = 0; t < 40; t++) {
      const xi = Math.floor(Math.random() * WORLD.Xs.length);
      const zi = Math.floor(Math.random() * WORLD.Ys.length);
      const moves = [];
      if (xi + 1 < WORLD.Xs.length) moves.push([1, 0]);
      if (zi + 1 < WORLD.Ys.length) moves.push([0, 1]);
      if (xi - 1 >= 0) moves.push([-1, 0]);
      if (zi - 1 >= 0) moves.push([0, -1]);
      const [di, dj] = moves[Math.floor(Math.random() * moves.length)];
      const segT = Math.random();
      const nx = WORLD.Xs[xi + di], nz = WORLD.Ys[zi + dj];
      let x, z, angle;
      if (di !== 0) {
        x = WORLD.Xs[xi] + (nx - WORLD.Xs[xi]) * segT;
        z = WORLD.Ys[zi] + (di > 0 ? WORLD.LANE : -WORLD.LANE);
        angle = di > 0 ? 0 : Math.PI;
      } else {
        x = WORLD.Xs[xi] + (dj > 0 ? -WORLD.LANE : WORLD.LANE);
        z = WORLD.Ys[zi] + (nz - WORLD.Ys[zi]) * segT;
        angle = dj > 0 ? Math.PI / 2 : -Math.PI / 2;
      }
      const d = Math.hypot(x - this.playerPos().x, z - this.playerPos().z);
      if (d < 350 || d > 1700) continue;
      const types = ['sedan', 'sedan', 'sport', 'taxi', 'pickup', 'moto'];
      const car = new Car(types[Math.floor(Math.random() * types.length)], x, z, angle);
      car.driver = 'ai';
      car.dir = di !== 0 ? (di > 0 ? 0 : 2) : (dj > 0 ? 1 : 3);
      car.node = [xi + di, zi + dj];
      this.addCar(car);
      return;
    }
  },

  spawnParked() {
    for (let t = 0; t < 30; t++) {
      const onX = Math.random() < 0.5;
      const road = onX ? WORLD.Xs[Math.floor(Math.random() * WORLD.Xs.length)] : WORLD.Ys[Math.floor(Math.random() * WORLD.Ys.length)];
      const along = 300 + Math.random() * ((onX ? WORLD.H : WORLD.CITY_X_MAX) - 600);
      const side = Math.random() < 0.5 ? 1 : -1;
      const off = side * (WORLD.ROAD / 2 - 14);
      const x = onX ? road + off : along;
      const z = onX ? along : road + off;
      if (Math.hypot(x - this.playerPos().x, z - this.playerPos().z) < 300) continue;
      let clash = false;
      for (const c of this.cars) if (Math.hypot(c.pos.x - x, c.pos.z - z) < 90) { clash = true; break; }
      if (clash) continue;
      const types = ['sedan', 'sedan', 'pickup', 'taxi', 'sport', 'moto', 'velo'];
      const car = new Car(types[Math.floor(Math.random() * types.length)], x, z, onX ? (side > 0 ? 0 : Math.PI) : (side > 0 ? Math.PI / 2 : -Math.PI / 2));
      car.driver = null;
      this.addCar(car);
      return;
    }
  },

  spawnPickup(free) {
    const pt = City.randomSidewalkPoint();
    const kinds = ['health', 'armor', 'cash', 'smg', 'cash', 'smg', 'rpg', 'grenade'];
    const kind = kinds[Math.floor(Math.random() * kinds.length)];
    const colors = { health: 0x37d067, armor: 0x3fa9f5, cash: 0x7be08a, smg: 0xffa726, rpg: 0xff5533, grenade: 0x55aa55 };
    const box = new THREE.Mesh(new THREE.BoxGeometry(10, 10, 10), new THREE.MeshPhongMaterial({ color: colors[kind], shininess: 80 }));
    box.position.set(pt.x, 7, pt.z);
    this.group.add(box);
    this.pickups.push({ kind, mesh: box, pos: new THREE.Vector3(pt.x, 0, pt.z), ttl: free ? Infinity : 60 });
  },

  addCar(c) { this.cars.push(c); this.group.add(c.group); },
  removeCar(c) {
    const i = this.cars.indexOf(c);
    if (i >= 0) this.cars.splice(i, 1);
    const j = Police.list.indexOf(c);
    if (j >= 0) Police.list.splice(j, 1);
    this.group.remove(c.group);
  },

  banner(t) { this.bannerEl.textContent = t; this.bannerEl.classList.add('show'); },
  toast(msg, bad) {
    const t = this.el ? this.el.toast : null;
    if (!t) return;
    t.textContent = msg;
    t.style.background = bad ? 'rgba(160,20,20,.75)' : 'rgba(0,0,0,.6)';
    t.classList.add('show');
    clearTimeout(this._toastT);
    this._toastT = setTimeout(() => t.classList.remove('show'), 2400);
  },
  setObjective(t) { if (this.el) this.el.objective.textContent = ''; document.getElementById('objective').textContent = t; },

  updateNav() {
    const nav = this.el && this.el.nav;
    if (!nav) return;
    let tgt = null;
    if (Missions.state === 'running' && Missions.marker && Missions.marker.visible) tgt = Missions.marker.position;
    else if (Missions.state === 'idle' && Missions.startMarker && Missions.startMarker.visible) tgt = Missions.startMarker.position;
    if (!tgt || this.state !== 'playing' || this.player.deadState) { nav.classList.remove('on'); return; }
    const p = this.playerPos();
    const dx = tgt.x - p.x, dz = tgt.z - p.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 70) { nav.classList.remove('on'); return; }
    nav.classList.add('on');
    const dir = new THREE.Vector3();
    this.camera.getWorldDirection(dir);
    let rel = Math.atan2(dz, dx) - Math.atan2(dir.z, dir.x);
    while (rel > Math.PI) rel -= 2 * Math.PI;
    while (rel < -Math.PI) rel += 2 * Math.PI;
    this.el.navArrow.style.transform = 'rotate(' + rel.toFixed(3) + 'rad)';
    this.el.navDist.textContent = Math.round(dist / 13) + ' m';
  },

  sparks(pos, n, color) {
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(1.1, 4, 4), new THREE.MeshBasicMaterial({ color: color || 0xffd23c, transparent: true }));
      m.position.copy(pos); m.position.y = 8 + Math.random() * 8;
      this.group.add(m);
      this.particles.push({ m, vx: (Math.random() - 0.5) * 160, vy: 60 + Math.random() * 160, vz: (Math.random() - 0.5) * 160, life: 0.5 });
    }
  },

  explosion(pos, fxOnly) {
    Sound.explosion();
    const m = new THREE.Mesh(new THREE.SphereGeometry(8, 12, 10), new THREE.MeshBasicMaterial({ color: 0xff8830, transparent: true, opacity: 0.9 }));
    m.position.copy(pos); m.position.y = 12;
    this.group.add(m);
    this.particles.push({ m, ex: true, life: 0.8 });
    this.sparks(pos, 14, 0xff6630);
    const R = 110;
    if (fxOnly) return;
    for (const pd of this.peds) if (!pd.dead && pd.pos.distanceTo(pos) < R) pd.die(false);
    const pp = this.playerPos();
    if (!this.player.deadState && pp.distanceTo(pos) < R) {
      const c2 = this.player.car;
      const dmg = 95 * (1 - pp.distanceTo(pos) / R);
      if (c2) c2.damage(dmg, false); else this.player.damage(dmg);
    }
    Police.crime(this.player.car ? 0.5 : 2.5);
  },

  shoot(fromPos, dir, byCop, dmg, weapon, y) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1.1, 4, 4), new THREE.MeshBasicMaterial({ color: byCop ? 0xff5050 : 0xfff060 }));
    m.position.copy(fromPos); if (y !== undefined) m.position.y = y;
    const len = Math.hypot(dir.x, dir.y || 0, dir.z) || 1;
    const ux = dir.x / len, uy = (dir.y || 0) / len, uz = dir.z / len;
    m.scale.set(0.55, 0.55, 6);
    m.lookAt(m.position.x + ux, m.position.y + uy, m.position.z + uz);
    this.group.add(m);
    this.bullets.push({ m, dx: ux, dy: uy, dz: uz, life: 1.1, byCop, dmg: dmg || 14 });
    if (byCop) Sound.shot(); else if (weapon === 'smg' || weapon === 'minigun') Sound.smg(); else Sound.shot();
  },

  copShoot(cop, target) {
    const dy = ((this.player.jz || 0) + 12) - 14;
    const d = new THREE.Vector3(target.x - cop.pos.x, dy, target.z - cop.pos.z).normalize();
    const spread = (Math.random() - 0.5) * 0.35;
    const cos = Math.cos(spread), sin = Math.sin(spread);
    const dx = d.x * cos - d.z * sin, dz = d.x * sin + d.z * cos;
    const vy = d.y + (Math.random() - 0.5) * 0.08;
    this.shoot(cop.pos, new THREE.Vector3(dx, vy, dz), true, 3.5 + Police.wanted * 0.9, null);
  },

  bulletUpdate(dt) {
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      const step = 1150 * dt;
      const ny = b.m.position.y + (b.dy || 0) * step;
      const nx = b.m.position.x + b.dx * step, nz = b.m.position.z + b.dz * step;
      let hit = nx < 0 || nz < 0 || nx > WORLD.W || nz > WORLD.H || ny > 1500;
      if (!hit && ny <= 0) {
        this.sparks(new THREE.Vector3(nx, 1, nz), 3);
        hit = true;
      }
      const probe = { x: nx, z: nz };
      if (!hit && ny < 120) {
        for (const c of Colliders.query(nx, nz)) {
          if (c.hw !== undefined && Math.abs(nx - c.x) < c.hw && Math.abs(nz - c.z) < c.hd) { hit = true; this.sparks(new THREE.Vector3(nx, ny, nz), 3); break; }
        }
      }
      if (!hit && !b.byCop) {
        for (const c of this.cars) {
          if (c === this.player.car) continue;
          if (Math.hypot(c.pos.x - nx, c.pos.z - nz) < 26 && Math.abs(ny - 10) < 18) { c.damage(b.dmg * 0.8, true); this.sparks(new THREE.Vector3(nx, ny, nz), 3); this.stats.hits++; hit = true; break; }
        }
        if (!hit) for (const pd of this.peds) if (!pd.dead && Math.hypot(pd.pos.x - nx, pd.pos.z - nz) < 7 && Math.abs(ny - 14) < 18) { pd.die(true); pd.scare(nx, nz); this.sparks(new THREE.Vector3(nx, ny, nz), 4, 0xc33); this.stats.hits++; hit = true; Police.crime(1.2); break; }
        if (!hit) for (const f of (Police.foots || [])) if (!f.dead && Math.hypot(f.pos.x - nx, f.pos.z - nz) < 8 && Math.abs(ny - 14) < 20) { f.die(true); this.sparks(new THREE.Vector3(nx, ny, nz), 4, 0xc33); this.stats.hits++; hit = true; break; }
        if (!hit) for (const [pid, rp] of Net.remotes) {
          if (rp.inCar) continue;
          if (Math.hypot(rp.pos.x - nx, rp.pos.z - nz) < 10 && Math.abs(ny - ((rp.jz || 0) + 14)) < 45) {
            this.sparks(new THREE.Vector3(nx, ny, nz), 4, 0xc33);
            Net.playerHit(pid, b.dmg);
            Police.crime(1);
            hit = true; break;
          }
        }
        if (!hit && !this.player.car && !this.player.deadState && Net.mode === 'host') {
          const pp = this.playerPos();
          if (Math.hypot(pp.x - nx, pp.z - nz) < 10 && Math.abs(ny - ((this.player.jz || 0) + 14)) < 45) { this.player.damage(b.dmg); this.dirtyHUD = true; hit = true; }
        }
        if (!hit && Net.mode !== 'client') {
          for (const apl of this.planes) {
            if (!apl.police || apl.dead) continue;
            if (Math.hypot(apl.pos.x - nx, apl.pos.z - nz) < 36 && Math.abs(apl.y + 26 - ny) < 42) {
              const wasAlive = !apl.dead;
              apl.hitBy(b.dmg);
              if (wasAlive && apl.dead) this.stats.kills++;
              this.sparks(new THREE.Vector3(nx, ny, nz), 4, 0xc33);
              this.stats.hits++;
              hit = true; break;
            }
          }
          if (!hit) for (const hl of (this.helis || [])) {
            if (hl.dead || hl === this.player.heli) continue;
            if (Math.hypot(hl.pos.x - nx, hl.pos.z - nz) < 30 && ny > hl.y && ny < hl.y + 34) {
              const wasAlive = !hl.dead;
              hl.hitBy(b.dmg);
              if (wasAlive && hl.dead) this.stats.kills++;
              this.sparks(new THREE.Vector3(nx, ny, nz), 4, 0xc33);
              this.stats.hits++;
              hit = true; break;
            }
          }
        }
        if (!hit && Missions.targetPed && Missions.state === 'running' && !Missions.targetPed.dead && Missions.targetPed.pos.distanceTo(new THREE.Vector3(nx, 0, nz)) < 12 && Math.abs(ny - 14) < 20) {
          Missions.targetPed.die(false);
          this.sparks(new THREE.Vector3(nx, ny, nz), 4, 0xc33);
          Game.toast('Fugitif neutralisé !');
          hit = true;
        }
      }
      if (!hit && b.byCop) {
        if (!this.player.car && !this.player.deadState && Math.hypot(this.player.pos.x - nx, this.player.pos.z - nz) < 8 && Math.abs(ny - ((this.player.jz || 0) + 12)) < 45) {
          this.player.damage(b.dmg); hit = true;
        } else if (this.player.car && Math.hypot(this.player.car.pos.x - nx, this.player.car.pos.z - nz) < 26 && Math.abs(ny - 12) < 34) {
          this.player.car.damage(b.dmg * 0.6); hit = true;
        }
      }
      b.m.position.x = nx; b.m.position.y = Math.max(0, ny); b.m.position.z = nz;
      b.life -= dt;
      if (hit || b.life <= 0) { this.group.remove(b.m); this.bullets.splice(i, 1); }
    }
  },

  particlesUpdate(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.ex) {
        p.m.scale.multiplyScalar(1 + dt * 6);
        p.m.material.opacity = Math.max(0, p.life) * 1.1;
      } else {
        p.vy -= 500 * dt;
        p.m.position.x += p.vx * dt; p.m.position.y += p.vy * dt; p.m.position.z += p.vz * dt;
        if (p.m.position.y < 1) { p.m.position.y = 1; p.vy *= -0.4; }
        p.m.material.opacity = Math.min(1, p.life * 2);
      }
      if (p.life <= 0) { this.group.remove(p.m); this.particles.splice(i, 1); }
    }
  },

  nearestDoor() {
    let best = null, bd = 34;
    const p = this.playerPos();
    for (const it of City.interiors) {
      const d = Math.hypot(p.x - it.door.x, p.z - it.door.z);
      if (d < bd) { bd = d; best = it; }
    }
    return best;
  },

  enterInterior(it) {
    this.player.returnPos = this.player.pos.clone();
    this.player.pos.set(it.enter.x, 0, it.enter.y === undefined ? it.enter.z : it.enter.y);
    this.player.interior = it;
    this.player.moveDir = null;
    it.light = it.light || null;
    if (this.interiorLight) { this.interiorLight.position.set(it.room.x, 45, it.room.z); this.interiorLight.intensity = 1.7; }
    Sound.ding();
    this.toast('🏠 ' + it.name + ' — F près du marqueur rose pour sortir');
  },

  exitInterior() {
    const it = this.player.interior;
    this.player.pos.copy(this.player.returnPos || new THREE.Vector3(it.door.x, 0, it.door.z));
    this.player.interior = null;
    if (this.interiorLight) this.interiorLight.intensity = 0;
    City.collide(this.player.pos, 8);
    Sound.ding();
  },

  tryEnterExit() {
    const f = Input.isDown('KeyF', 'Enter');
    if (f && !this.prevF) {
      if (this.player.heli) { this.dismountHeli(); this.prevF = f; return; }
      if (this.player.boat) { this.exitBoat(); this.prevF = f; return; }
      if (this.player.car) {
        if (Net.mode === 'client') { Net.clientEnterExit('exit'); this.prevF = f; return; }
      } else {
        if (this.player.plane) { this.dismountPlane(); this.prevF = f; return; }
        if (this.player.interior) {
          const it = this.player.interior;
          const p = this.player.pos;
          if (Math.hypot(p.x - it.exit.x, p.z - it.exit.z) < 40) { this.exitInterior(); this.prevF = f; return; }
        } else {
          const plane = this.nearestPlane();
          if (plane) { this.mountPlane(plane); this.prevF = f; return; }
          const heli = this.nearestHeli();
          if (heli) { this.mountHeli(heli); this.prevF = f; return; }
          const boat = this.nearestBoat();
          if (boat) { this.boardBoat(boat); this.prevF = f; return; }
          const door = this.nearestDoor();
          if (door) { this.enterInterior(door); this.prevF = f; return; }
        }
      }
      if (Net.mode === 'client') { Net.clientEnterExit(this.player.car ? 'exit' : 'enter'); this.prevF = f; return; }
      if (this.player.car) {
        const car = this.player.car;
        if (Math.abs(car.forwardSpd()) > 260) { this.toast('Trop rapide pour sortir !'); }
        else {
          car.driver = null; car.vx *= 0.2; car.vz *= 0.2;
          const side = new THREE.Vector3(Math.cos(car.angle), 0, Math.sin(car.angle));
          side.applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2);
          this.player.pos.copy(car.pos).add(side.multiplyScalar(34));
          City.collide(this.player.pos, 10);
          this.player.car = null;
          Sound.stopEngine();
        }
      } else {
        let best = null, bd = 90;
        for (const c of this.cars) {
          const d = c.pos.distanceTo(this.player.pos);
          if (d < bd && !c.dead) { bd = d; best = c; }
        }
        if (best) {
          if (best.driver === 'ai') { Police.crime(0.8); this.toast('Véhicule volé !'); }
          if (best.isPolice) Police.crime(1.4);
          if ((best.type === 'moto' || best.type === 'velo') && best.driver === 'ai') this.ejectRider(best);
          best.driver = 'player';
          this.player.car = best;
          Sound.startEngine();
        }
      }
    }
    this.prevF = f;
  },

  ejectRider(car) {
    const side = new THREE.Vector3(-Math.sin(car.angle), 0, Math.cos(car.angle));
    const pp = car.pos.clone().add(side.multiplyScalar(15));
    City.clampToLand(pp, 6);
    City.collide(pp, 6);
    const pd = new Ped(pp.x, pp.z);
    pd.panic = 9;
    pd.scare(this.player.pos.x, this.player.pos.z);
    pd.group.visible = true;
    this.peds.push(pd);
    this.group.add(pd.group);
  },

  toastOnce(key, msg) {
    this._onceT = this._onceT || {};
    if (this._onceT[key]) return;
    this._onceT[key] = true;
    this.toast(msg, true);
    setTimeout(() => { if (this._onceT) this._onceT[key] = false; }, 5000);
  },

  muzzlePos() {
    const from = this.player.car ? this.player.car.pos.clone() : this.player.pos.clone();
    from.y = (this.player.jz || 0) + 16;
    if (this.player.car) {
      const ray = this.aimRay();
      const side = new THREE.Vector3(-Math.sin(this.player.car.angle), 0, Math.cos(this.player.car.angle));
      from.add(side.multiplyScalar(side.dot(ray) >= 0 ? 13 : -13));
      from.add(new THREE.Vector3(ray.x, 0, ray.z).normalize().multiplyScalar(14));
    }
    return from;
  },

  playerShoot() {
    if (this.player.deadState || Net.chatOpen || this.shopOpen) return;
    if (this.player.plane) {
      if (!Input.mouse.down) return;
      this.planeGun();
      return;
    }
    const w = this.player.weaponDef;
    const cd = this.player.shootCd;
    this.player.shootCd -= 1 / 60;
    if (!Input.mouse.down || cd > 0) return;
    if (w.ammo <= 0) {
      if (this.player.weapon === 'rpg' || this.player.weapon === 'grenade') this.toastOnce('dry-' + this.player.weapon, w.name + ' à vide — retour au pistolet');
      this.player.weapon = 'pistol';
      return;
    }
    const ray = this.aimRay();
    const from = this.muzzlePos();
    if (this.player.weapon === 'rpg' || this.player.weapon === 'grenade') {
      if (Net.mode === 'client') { this.toastOnce('heavy', 'Armes lourdes réservées à l\'hôte en multijoueur !'); return; }
      this.player.shootCd = w.rate;
      if (w.ammo !== Infinity) { w.ammo--; this.dirtyHUD = true; }
      this.stats.shots++;
      if (this.player.weapon === 'rpg') this.fireRocket(from, ray);
      else this.throwGrenade(from, ray);
      return;
    }
    this.player.shootCd = w.rate;
    if (w.ammo !== Infinity) { w.ammo--; this.dirtyHUD = true; }
    if (Net.mode === 'client') {
      Net.sendShot(from, ray, w.dmg);
      return;
    }
    const pellets = w.pellets || 1;
    for (let pi = 0; pi < pellets; pi++) {
      let pr = ray.clone();
      if (pi > 0) {
        const sp = (Math.random() - 0.5) * 0.32;
        const c2 = Math.cos(sp), s2 = Math.sin(sp);
        pr = new THREE.Vector3(ray.x * c2 - ray.z * s2, ray.y + (Math.random() - 0.5) * 0.22, ray.x * s2 + ray.z * c2).normalize();
      }
      this.shoot(from.clone().add(pr.clone().multiplyScalar(16)), pr, false, w.dmg, this.player.weapon);
    }
    Police.crime(0.15);
    this.stats.shots += pellets;
    for (const pd of this.peds) pd.scare(this.playerPos().x, this.playerPos().z);
  },

  findLockTarget(from, dir) {
    let best = null, bestA = 0.14;
    const cand = [];
    for (const c of this.cars) if (!c.dead && c !== this.player.car) cand.push({ o: c, p: new THREE.Vector3(c.pos.x, 10, c.pos.z) });
    for (const h of this.helis || []) if (!h.dead && h !== this.player.heli) cand.push({ o: h, p: new THREE.Vector3(h.pos.x, h.y + 16, h.pos.z) });
    for (const pl of this.planes || []) if (!pl.dead && pl.phase !== 'wait') cand.push({ o: pl, p: new THREE.Vector3(pl.pos.x, pl.y + 26, pl.pos.z) });
    for (const c of cand) {
      const d = c.p.sub(from);
      const dist = d.length();
      if (dist > 1100 || dist < 60) continue;
      const a = d.normalize().angleTo(dir);
      if (a < bestA) { bestA = a; best = c.o; }
    }
    return best;
  },

  rpgAimAssist(dt) {
    if (this.player.weapon !== 'rpg' || Net.mode === 'client') return;
    const t = this.findLockTarget(this.muzzlePos(), this.aimRay());
    if (t) {
      this._lockT = (this._lockT || 0) + dt;
      this._beepT = (this._beepT || 0) - dt;
      if (this._beepT <= 0) {
        const k = Math.min(1, this._lockT);
        this._beepT = Math.max(0.09, 0.5 - k * 0.4);
        Sound.tone(650 + 500 * k, 650 + 500 * k, 0.05, 0.11, 'square');
      }
    } else this._lockT = 0;
  },

  fireRocket(from, dir) {
    const m = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 12, 8), new THREE.MeshLambertMaterial({ color: 0x3a3f46 }));
    body.rotation.x = Math.PI / 2;
    m.add(body);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(1.6, 4.5, 8), new THREE.MeshLambertMaterial({ color: 0xd42a2a }));
    tip.rotation.x = Math.PI / 2;
    tip.position.z = 7.6;
    m.add(tip);
    m.position.copy(from);
    this.group.add(m);
    const target = this.findLockTarget(from, dir);
    if (target && target.flareCd !== undefined) target.flareCd = Math.min(target.flareCd, 0.35 + Math.random() * 0.3);
    this.projectiles.push({ kind: 'rocket', m, dir: dir.clone().normalize(), spd: 460, target, lockT: 0, life: 5, smoke: 0 });
    Sound.tone(300, 900, 0.3, 0.28, 'sawtooth');
    if (target) this.toast('🚀 Verrouillé !');
  },

  throwGrenade(from, dir) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(2.4, 8, 6), new THREE.MeshLambertMaterial({ color: 0x2f4f2f }));
    m.position.copy(from);
    this.group.add(m);
    this.projectiles.push({ kind: 'grenade', m, vel: new THREE.Vector3(dir.x * 430, dir.y * 430 + 260, dir.z * 430), life: 2.2 });
    Sound.burst(0.08, 500, 0.2);
  },

  updateProjectiles(dt) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      if (p.kind === 'rocket') this.rocketStep(p, dt, i);
      else this.grenadeStep(p, dt, i);
    }
  },

  rocketStep(p, dt, i) {
    const pos = p.m.position;
    if (p.target && p.target.dead) p.target = null;
    if (p.target && p.target.flareCd !== undefined) {
      const tdist = Math.hypot(p.target.pos.x - pos.x, p.target.pos.z - pos.z, (p.target.y || 0) + 16 - pos.y);
      if (tdist < 900) {
        p.target.flareCd -= dt;
        if (p.target.flareCd <= 0) {
          p.target.flareCd = 4 + Math.random() * 3;
          this.spawnFlare(p.target);
        }
      }
    }
    p.lockT += dt;
    let tgt = null;
    if (p.decoy && p.decoy.life > 0 && p.decoy.m.position.y > 1) tgt = p.decoy.m.position.clone();
    else {
      p.decoy = null;
      if (p.lockT > 0.45) for (const f of this.flares) if (f.m.position.distanceTo(pos) < 420) { p.decoy = f; break; }
      if (!p.decoy && p.target) {
        const isAir = p.target.rotor !== undefined || p.target.ap !== undefined;
        tgt = new THREE.Vector3(p.target.pos.x, isAir ? (p.target.y || 0) + 18 : 10, p.target.pos.z);
      }
    }
    if (tgt) {
      const want = tgt.sub(pos).normalize();
      const dot = Math.max(-1, Math.min(1, p.dir.dot(want)));
      const ang = Math.acos(dot);
      if (ang > 0.0001) p.dir.lerp(want, Math.min(1, (2.6 * dt) / ang)).normalize();
    }
    pos.add(p.dir.clone().multiplyScalar(p.spd * dt));
    p.m.lookAt(pos.clone().add(p.dir));
    p.smoke -= dt;
    if (p.smoke <= 0) { p.smoke = 0.045; this.sparks(pos.clone(), 1, 0x8a8f96); }
    const nx = pos.x, ny = pos.y, nz = pos.z;
    let boom = ny <= 0 || p.life <= 0;
    if (!boom && ny < 120) for (const c of Colliders.query(nx, nz)) {
      if (c.hw !== undefined && Math.abs(nx - c.x) < c.hw && Math.abs(nz - c.z) < c.hd) { boom = true; break; }
    }
    if (!boom) for (const c of this.cars) {
      if (c === this.player.car || c.dead) continue;
      if (Math.hypot(c.pos.x - nx, c.pos.z - nz) < 26 && Math.abs(ny - 10) < 22) { c.damage(90, true); boom = true; break; }
    }
    if (!boom) for (const hl of this.helis || []) {
      if (hl.dead || hl === this.player.heli) continue;
      if (Math.hypot(hl.pos.x - nx, hl.pos.z - nz) < 30 && ny > hl.y && ny < hl.y + 34) { hl.hitBy(120); this.stats.kills += hl.dead ? 1 : 0; boom = true; break; }
    }
    if (!boom) for (const apl of this.planes) {
      if (apl.dead) continue;
      if (Math.hypot(apl.pos.x - nx, apl.pos.z - nz) < 36 && Math.abs(apl.y + 26 - ny) < 42) { apl.hitBy(120); this.stats.kills += apl.dead ? 1 : 0; boom = true; break; }
    }
    if (!boom) for (const pd of this.peds) {
      if (pd.dead) continue;
      if (Math.hypot(pd.pos.x - nx, pd.pos.z - nz) < 10 && Math.abs(ny - 14) < 18) { pd.die(true); boom = true; break; }
    }
    if (boom) {
      this.explosion(pos.clone());
      this.group.remove(p.m);
      this.projectiles.splice(i, 1);
    }
  },

  grenadeStep(p, dt, i) {
    const m = p.m;
    p.vel.y -= 720 * dt;
    m.position.x += p.vel.x * dt; m.position.y += p.vel.y * dt; m.position.z += p.vel.z * dt;
    m.rotation.x += dt * 9; m.rotation.z += dt * 7;
    if (m.position.y <= 1.5 && p.vel.y < 0) {
      m.position.y = 1.5;
      p.vel.y *= -0.42; p.vel.x *= 0.62; p.vel.z *= 0.62;
      if (Math.abs(p.vel.y) > 40) Sound.burst(0.05, 900, 0.12);
    }
    const px = m.position.x, pz = m.position.z;
    if (m.position.y < 120) for (const c of Colliders.query(px, pz)) {
      if (c.hw !== undefined && Math.abs(px - c.x) < c.hw && Math.abs(pz - c.z) < c.hd) {
        p.vel.x *= -0.5; p.vel.z *= -0.5;
        m.position.x -= p.vel.x * dt * 3; m.position.z -= p.vel.z * dt * 3;
        break;
      }
    }
    if (p.life <= 0) {
      this.explosion(m.position.clone());
      this.group.remove(m);
      this.projectiles.splice(i, 1);
    }
  },

  planeGun() {
    const pl = this.player.plane;
    const dir = this.aimRay();
    const sp = (Math.random() - 0.5) * 0.05;
    const cs = Math.cos(sp), sn = Math.sin(sp);
    const dir2 = new THREE.Vector3(dir.x * cs - dir.z * sn, dir.y, dir.x * sn + dir.z * cs).normalize();
    const from = pl.pos.clone();
    from.y = pl.y + 26;
    from.add(dir2.clone().multiplyScalar(42));
    this.shoot(from, dir2, false, 7, 'minigun');
    this.stats.shots++;
  },

  aimRay() {
    if (Input.locked || this.camMode === 1) {
      const d = new THREE.Vector3();
      this.camera.getWorldDirection(d);
      return d.lengthSq() < 0.001 ? new THREE.Vector3(1, 0, 0) : d.normalize();
    }
    const ndc = new THREE.Vector2(
      (this.mouseX() / window.innerWidth) * 2 - 1,
      -(this.mouseY() / window.innerHeight) * 2 + 1
    );
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(ndc, this.camera);
    const o = raycaster.ray.origin, d = raycaster.ray.direction;
    const t = Math.max(60, this.playerPos().distanceTo(o));
    const pt = o.clone().add(d.clone().multiplyScalar(t));
    const gun = this.playerPos().clone();
    gun.y = (this.player.jz || 0) + 16;
    const dir = pt.sub(gun);
    return dir.lengthSq() < 1 ? new THREE.Vector3(1, 0, 0) : dir.normalize();
  },
  mouseX() { return Input.mouse.x; },
  mouseY() { return Input.mouse.y; },

  pickupsUpdate(dt) {
    const p = this.playerPos();
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i];
      pk.mesh.rotation.y += dt * 2;
      pk.mesh.position.y = 7 + Math.sin(this.dayT * 3 + i) * 2;
      pk.ttl -= dt;
      if (p.distanceTo(pk.pos) < 26) {
        if (pk.kind === 'health') { this.player.health = Math.min(100, this.player.health + 50); this.toast('+50 Santé'); }
        if (pk.kind === 'armor') { this.player.armor = Math.min(100, this.player.armor + 50); this.toast('+50 Armure'); }
        if (pk.kind === 'cash') { const v = 100 + Math.floor(Math.random() * 250); this.player.money += v; this.toast('+$' + v); Sound.cash(); }
        if (pk.kind === 'smg') { this.player.weapons.smg.ammo += 90; this.player.weapon = 'smg'; this.toast('SMG +90 balles'); }
        if (pk.kind === 'rpg') { this.player.weapons.rpg.ammo += 2; this.player.weapon = 'rpg'; this.toast('🚀 Roquettes +2'); }
        if (pk.kind === 'grenade') { this.player.weapons.grenade.ammo += 3; this.player.weapon = 'grenade'; this.toast('💣 Grenades +3'); }
        Sound.ding(); this.dirtyHUD = true;
        this.group.remove(pk.mesh); this.pickups.splice(i, 1);
        setTimeout(() => { if (this.state !== 'menu') this.spawnPickup(); }, 25000);
      } else if (pk.ttl <= 0) { this.group.remove(pk.mesh); this.pickups.splice(i, 1); }
    }
  },

  closeShop() {
    this.shopOpen = false;
    this._show('shop', false);
  },

  shopLogic(dt) {
    if (Net.mode === 'client' || this.player.interior || this.player.deadState) return;
    const p = this.playerPos();
    const near = !this.player.car && Math.hypot(p.x - City.shop.x, p.z - City.shop.z) < 40;
    if (near && !this._shopHint) { this.toast('🏪 Ammu-Vice — E pour acheter'); this._shopHint = true; }
    if (!near) this._shopHint = false;
    const e = Input.isDown('KeyE');
    if (e && !this.prevE && near && !this.shopOpen) { this.shopOpen = true; this._show('shop', true); Input.releaseLock(); Sound.ding(); }
    else if (e && !this.prevE && this.shopOpen) this.closeShop();
    this.prevE = e;
  },

  eventsUpdate(dt) {
    if (Net.mode === 'client' || Police.wanted > 0 || this.player.deadState) return;
    if (this.eventT === undefined) this.eventT = 35;
    this.eventT -= dt;
    if (this.eventT > 0) return;
    this.eventT = 50 + Math.random() * 60;
    if (Math.random() < 0.55) this.spawnRobbery();
    else this.spawnAccident();
  },

  spawnRobbery() {
    const p = this.playerPos();
    const ang = Math.random() * Math.PI * 2;
    const dist = 350 + Math.random() * 300;
    const pt = new THREE.Vector3(p.x + Math.cos(ang) * dist, 0, p.z + Math.sin(ang) * dist);
    City.clampToLand(pt, 30);
    City.collide(pt, 8);
    const pd = new Ped(pt.x, pt.z);
    pd.robber = { reward: 150 + Math.floor(Math.random() * 350), t: 70 };
    pd.scare(p.x, p.z);
    pd.panic = 70;
    this.peds.push(pd);
    this.group.add(pd.group);
    this._robber = pd;
    this.toast('\ud83d\udea8 Braquage en cours ! Rattrape le braqueur (blip rouge)');
  },

  spawnAccident() {
    const p = this.playerPos();
    const ang = Math.random() * Math.PI * 2;
    const dist = 300 + Math.random() * 250;
    let x = p.x + Math.cos(ang) * dist, z = p.z + Math.sin(ang) * dist;
    let bestX = null, bdX = 200;
    for (const rx of WORLD.Xs) if (Math.abs(rx - x) < bdX) { bdX = Math.abs(rx - x); bestX = rx; }
    let bestZ = null, bdZ = 200;
    for (const rz of WORLD.Ys) if (Math.abs(rz - z) < bdZ) { bdZ = Math.abs(rz - z); bestZ = rz; }
    if (bestX === null && bestZ === null) return;
    if (bestX !== null && (bestZ === null || bdX <= bdZ)) { x = bestX + (Math.random() < 0.5 ? WORLD.LANE : -WORLD.LANE); }
    else { z = bestZ + (Math.random() < 0.5 ? WORLD.LANE : -WORLD.LANE); }
    const a = new Car(Math.random() < 0.5 ? 'sedan' : 'pickup', x, z, Math.random() * Math.PI * 2);
    const b = new Car('taxi', x + 34, z + 12, Math.random() * Math.PI * 2);
    a.driver = null; b.driver = null;
    a.hp = 25; b.hp = 25;
    this.addCar(a); this.addCar(b);
    this.sparks(new THREE.Vector3(x, 10, z), 8);
    this.toast('💥 Accident sur la route !');
  },

  sprayCheck() {
    const car = this.player.car;
    if (!car) return;
    if (car.pos.distanceTo(new THREE.Vector3(City.spray.x, 0, City.spray.z)) < 34) {
      if (Math.hypot(car.vx, car.vz) > 90) return;
      if (Police.wanted === 0 && car.hp >= car.t.hp) return;
      if (this.player.money < 300) { this.toast('Pay\'n\'Spray : il te faut $300 !', true); return; }
      this.player.money -= 300;
      car.hp = car.t.hp; car.dead = false; car.burning = 0;
      if (car.t.colors && car.bodyMat) car.bodyMat.color.setHex(car.t.colors[Math.floor(Math.random() * car.t.colors.length)]);
      Police.clear();
      this.dirtyHUD = true;
      this.toast('🔑 Caisse repeinte — wanted effacé !');
      Sound.ding();
    }
  },

  deadStateLoop(dt) {
    if (!this.player.deadState) return;
    this.deadT -= dt;
    this.player.fallT = Math.min(1, (this.player.fallT || 0) + dt * 4.5);
    const a = this.player.fallT, ease = a * a * (3 - 2 * a);
    this.player.group.rotation.z = ease * Math.PI / 2;
    this.player.group.position.y = ease * 2.4;
    if (this.deadT <= 0) {
      this.player.deadState = false;
      this.el.wasted.classList.add('hidden');
      document.getElementById('pause').classList.add('hidden');
      this.player.group.rotation.z = 0;
      this.player.group.position.y = 0;
      this.player.health = 100; this.player.armor = 0;
      if (this.player.car) { this.player.car.driver = null; this.player.car = null; Sound.stopEngine(); }
      this.player.pos.set(City.hospital.x + 120, 0, City.hospital.z + 40);
      Police.reset();
      this.player.money = Math.max(0, this.player.money - 200);
      this.dirtyHUD = true;
      this.state = 'playing';
      this.toast('Tu te réveilles à l\'hôpital (-$200)');
    }
  },

  wasted() {
    this.player.deadState = true; this.deadT = 2.8;
    Input.releaseLock();
    this.el.wastedTxt.textContent = 'WASTED';
    this.el.wasted.classList.remove('hidden');
    Sound.stopEngine(); Sound.failed();
    if (this.player.car) { this.player.car.driver = null; this.player.car = null; }
    if (this.player.group) { this.player.group.rotation.z = 0; this.player.fallT = 0; }
  },

  busted() {
    Input.releaseLock();
    this.el.wastedTxt.textContent = 'BUSTED';
    this.el.wasted.classList.remove('hidden');
    Sound.stopEngine(); Sound.failed();
    this.player.money = Math.max(0, this.player.money - 150);
    Police.reset();
    if (this.player.car) { this.player.car.driver = null; this.player.car = null; }
    this.player.pos.set(City.hospital.x + 120, 0, City.hospital.z + 40);
    this.player.health = 100;
    setTimeout(() => this.el.wasted.classList.add('hidden'), 2600);
    this.dirtyHUD = true;
    this.toast('BUSTED — arrestation (-$150)');
  },

  nightFactor() {
    const cyc = (this.dayT % 300) / 300;
    return Math.min(1, Math.max(0, (cyc < 0.5 ? 0 : (cyc - 0.5) * 4)));
  },

  weatherUpdate(dt) {
    const w = this.weather;
    if (!w) return;
    if (w.mode === 'auto') {
      w.t -= dt;
      if (w.t <= 0) {
        const r = Math.random();
        const next = r < 0.45 ? 'clear' : r < 0.7 ? 'rain' : r < 0.85 ? 'storm' : 'fog';
        if (next !== w.cur) {
          const names = { clear: '\u2600 Le ciel se d\u00e9gage', rain: '\ud83c\udf27 La pluie s\u0027abat sur Leonida', storm: '\u26c8 Orage au-dessus de la ville !', fog: '\ud83c\udf2b Une brume \u00e9paisse tombe' };
          this.toast(names[next]);
        }
        w.cur = next;
        w.t = 90 + Math.random() * 120;
      }
    }
    const tgt = { clear: [0, 0], rain: [0.8, 0.18], storm: [1, 0.28], fog: [0.05, 0.85] }[w.cur] || [0, 0];
    w.wet += (tgt[0] - w.wet) * Math.min(1, dt * 0.2);
    w.fogF += (tgt[1] - w.fogF) * Math.min(1, dt * 0.2);
    if (w.flash > 0) w.flash -= dt;
    if (w.cur === 'storm') {
      w.thunderT -= dt;
      if (w.thunderT <= 0) {
        w.thunderT = 5 + Math.random() * 9;
        w.flash = 0.32;
        setTimeout(() => Sound.burst(1.4, 130, 0.7, 'lowpass'), 300 + Math.random() * 800);
      }
    }
    if (w.wet > 0.04) {
      if (!w.rain) this.buildRain();
      w.rain.visible = true;
      w.rain.material.opacity = 0.5 * w.wet;
      const pos = w.rain.geometry.attributes.position;
      const fall = (720 + 260 * w.wet) * dt, wind = 130 * dt;
      const cx = this.camera.position.x, cz = this.camera.position.z;
      for (let i = 0; i < pos.count; i++) {
        let y = pos.getY(i) - fall;
        let x = pos.getX(i) + wind, z = pos.getZ(i);
        if (y < 0) { y = 750 + Math.random() * 200; x = cx + (Math.random() - 0.5) * 2600; z = cz + (Math.random() - 0.5) * 2600; }
        else if (Math.abs(x - cx) > 1400) x = cx + (Math.random() - 0.5) * 2600;
        else if (Math.abs(z - cz) > 1400) z = cz + (Math.random() - 0.5) * 2600;
        pos.setXYZ(i, x, y, z);
      }
      pos.needsUpdate = true;
    } else if (w.rain) w.rain.visible = false;
  },

  buildRain() {
    const n = 900;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = this.camera.position.x + (Math.random() - 0.5) * 2600;
      pos[i * 3 + 1] = Math.random() * 900;
      pos[i * 3 + 2] = this.camera.position.z + (Math.random() - 0.5) * 2600;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0x9fb6d8, size: 2.8, transparent: true, opacity: 0.5, depthWrite: false }));
    pts.frustumCulled = false;
    this.scene.add(pts);
    this.weather.rain = pts;
  },

  dayNight() {
    const nf = this.nightFactor();
    const pp = this.playerPos();
    if (this.sun && this.sun.castShadow) {
      this.sun.position.set(pp.x + 600, 1200, pp.z + 300);
      this.sun.target.position.set(pp.x, 0, pp.z);
      this.sun.target.updateMatrixWorld();
    }
    const night = nf > 0.5;
    this.scene.background.copy(City.skyDay).lerp(City.skyNight, nf);
    if (City.skyU) {
      City.skyU.top.value.setHex(0x3a92dd).lerp(City.skyNight, nf);
      City.skyU.bot.value.setHex(0xd4ecfa).lerp(new THREE.Color(0x101a3a), nf);
      this.scene.fog.color.copy(City.skyU.bot.value);
    } else {
      this.scene.fog.color.copy(this.scene.background);
    }
    if (City.starMat) City.starMat.opacity = nf;
    if (City.sunSprite) City.sunSprite.material.opacity = Math.max(0, 1 - nf * 1.5) * 0.9;
    const w = this.weather || { wet: 0, fogF: 0, flash: 0 };
    if (w.wet > 0.01) {
      const gray = new THREE.Color(0x5f6b78);
      this.scene.background.lerp(gray, Math.min(1, w.wet * 0.55));
      this.scene.fog.color.lerp(gray, Math.min(1, w.wet * 0.55));
      this.sun.intensity *= 1 - w.wet * 0.55;
      this.hemi.intensity *= 1 - w.wet * 0.2;
    }
    if (w.flash > 0) {
      this.scene.background.lerp(new THREE.Color(0xdfe8ff), Math.min(1, w.flash * 2.2));
      this.hemi.intensity += w.flash * 6;
    }
    this.scene.fog.near = Math.max(40, 600 - 540 * w.fogF);
    this.scene.fog.far = Math.max(300, 4300 - 3400 * w.fogF);
    if (City.lampGlow) City.lampGlow.material.opacity = Math.min(1, nf * 1.5) * 0.85;
    if (City.headMat) City.headMat.visible = night;
    for (const b of City.beacons) b.visible = Math.sin(this.dayT * 3.5 + b.position.x) > 0;
    this.hemi.intensity = 0.95 - nf * 0.75;
    this.hemi.color.setHex(night ? 0x4a5f8a : 0xcfe8ff);
    this.hemi.groundColor.setHex(night ? 0x1a2233 : 0x4a5a3a);
    this.sun.intensity = 0.8 - nf * 0.72;
    this.sun.color.setHex(night ? 0xaab8e8 : 0xfff4d6);
    if (this.windowMats) for (const m of this.windowMats) { m.emissive.setHex(night ? 0x9a5f1e : 0x000000).multiplyScalar(Math.min(1, nf * 2)); m.emissiveIntensity = Math.min(1.3, nf * 2.6); }
    for (const c of this.cars) c.setNight(night);
    const h = Math.floor(((this.dayT % 300) / 300) * 24);
    const mn = Math.floor((((this.dayT % 300) / 300) * 24 % 1) * 60);
    if (this.el && this.dirtyHUD) this.el.clock.textContent = String(h).padStart(2, '0') + ':' + String(mn).padStart(2, '0') + (night ? ' 🌙' : ' ☀');
  },

  carCollisions() {
    for (let i = 0; i < this.cars.length; i++) for (let j = i + 1; j < this.cars.length; j++) {
      const a = this.cars[i], b = this.cars[j];
      if (a.dead || b.dead) continue;
      const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z;
      const d = Math.hypot(dx, dz), min = 40;
      if (d < min && d > 0.01) {
        const nx = dx / d, nz = dz / d;
        const push = (min - d) / 2;
        a.pos.x -= nx * push; a.pos.z -= nz * push;
        b.pos.x += nx * push; b.pos.z += nz * push;
        const rel = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
        if (rel > 0) {
          a.vx -= nx * rel * 0.6; a.vz -= nz * rel * 0.6;
          b.vx += nx * rel * 0.6; b.vz += nz * rel * 0.6;
          const imp = Math.abs(rel);
          const playerInvolved = a.driver === 'player' || b.driver === 'player';
          if (imp > 140 && playerInvolved) {
            a.damage(imp / 14, b.driver === 'player');
            b.damage(imp / 14, a.driver === 'player');
            Sound.crash(imp / 900);
            this.sparks(a.pos.clone().lerp(b.pos, 0.5), 5);
            const other = a.driver === 'player' ? b : a;
            if (other.isPolice) Police.crime(0.5);
          } else if (imp > 200) {
            Sound.crash(imp / 1200);
          }
        }
      }
    }
    if (!this.player.car && !this.player.deadState) {
      for (const c of this.cars) {
        if (c.dead) continue;
        const spd = Math.hypot(c.vx, c.vz);
        if (spd > 210 && c.pos.distanceTo(this.player.pos) < 14) {
          const fx = Math.cos(c.angle), fz = Math.sin(c.angle);
          const ddx = this.player.pos.x - c.pos.x, ddz = this.player.pos.z - c.pos.z;
          const dot = (ddx * fx + ddz * fz) / (Math.hypot(ddx, ddz) || 1);
          if (dot > 0.55) {
            this.player.damage(spd * 0.14);
            this.sparks(this.player.pos, 4, 0xc33);
            if (this.player.health <= 0) this.wasted();
          }
        }
      }
    }
    for (const c of this.cars) {
      if (c.dead || (!c.driver && Math.hypot(c.vx, c.vz) < 5)) continue;
      const spd = Math.hypot(c.vx, c.vz);
      if (spd < 120) continue;
      for (const pd of this.peds) {
        if (pd.dead) continue;
        if (c.pos.distanceTo(pd.pos) < 16) {
          pd.die(c.driver === 'player' || c.driver === 'cop');
          if (c.driver === 'player') { Police.crime(1.3); this.toast('Oups...', true); }
          pd.pos.x += c.vx * 0.25; pd.pos.z += c.vz * 0.25;
        }
      }
    }
  },

  updateCars(dt) {
    if (Net.mode === 'client') {
      if (this.player.car) {
        if (this.player.car.hp <= 0) {
          this.removeCar(this.player.car);
          this.player.car = null;
          Sound.stopEngine();
        } else {
          this.player.car.controlPlayer(dt, Input);
          this.player.car.physics(dt);
        }
      }
      return;
    }
    for (let i = this.cars.length - 1; i >= 0; i--) {
      const c = this.cars[i];
      if (c.dead && !c.exploded) { c.exploded = true; this.explosion(c.pos.clone()); }
      if (c.dead) {
        c.burning += dt;
        c.bodyMat.color.setHex(0x1c1c1c);
        if (Math.random() < dt * 12) this.sparks(c.pos, 1, 0xff6630);
        if (c === this.player.car) { this.player.car = null; Sound.stopEngine(); }
        if (c.burning > 1.5) this.removeCar(c);
        continue;
      }
      if (c === this.player.car) { c.controlPlayer(dt, Input); c.physics(dt); }
      else if (c.driver && c.driver !== 'ai' && c.driver !== 'cop') { }
      else { c.updateAI(dt); c.physics(dt); }
      const d = c.pos.distanceTo(this.playerPos());
      if (c.driver === 'ai' && d > 1900) this.removeCar(c);
    }
    if (this.cars.filter(c => c.driver === 'ai' && !c.dead).length < (this.trafficTarget || 22)) this.spawnTraffic();
  },

  updatePeds(dt) {
    if (this._robber) {
      const rb = this._robber;
      if (rb.dead) {
        this.player.money += rb.robber.reward;
        this.toast('+$' + rb.robber.reward + ' — braqueur neutralisé');
        Sound.cash();
        this.dirtyHUD = true;
        this._robber = null;
      } else if (rb.pos.distanceTo(this.playerPos()) < 26) {
        this.player.money += rb.robber.reward;
        this.toast('+$' + rb.robber.reward + ' — braqueur attrapé !');
        Sound.cash();
        this.dirtyHUD = true;
        rb.robber = null;
        this._robber = null;
      } else {
        rb.robber.t -= dt;
        if (rb.robber.t <= 0 || rb.pos.distanceTo(this.playerPos()) > 1800) this._robber = null;
      }
    }
    for (let i = this.peds.length - 1; i >= 0; i--) {
      const pd = this.peds[i];
      pd.update(dt);
      if (pd.dead && pd.deadT > 14) { this.group.remove(pd.group); this.peds.splice(i, 1); }
    }
    for (const pd of this.peds) if (!pd.dead) {
      const d = this.playerPos().distanceTo(pd.pos);
      if (d < 900) { pd.group.visible = true; } else pd.group.visible = false;
    }
    if (this.peds.filter(p => !p.dead).length < 34) {
      const pt = City.randomSidewalkPoint();
      if (Math.hypot(pt.x - this.playerPos().x, pt.z - this.playerPos().z) > 220) {
        const pd = new Ped(pt.x, pt.z);
        this.peds.push(pd); this.group.add(pd.group);
      }
    }
  },

  updateCamera(dt) {
    const p = this.playerPos();
    const yaw = Input.look.yaw, pit = Input.look.pitch;
    this.camYaw = yaw;
    const fx = Math.cos(yaw), fz = Math.sin(yaw);
    if (this.camMode === 1) {
      const hy = (this.player.interior ? 19 : (this.player.car ? 20.5 : 21)) + (this.player.jz || 0);
      const c = this.player.car;
      const hx = c ? c.pos.x + fx * c.t.len * 0.12 : p.x;
      const hz = c ? c.pos.z + fz * c.t.len * 0.12 : p.z;
      this.camera.position.set(hx, hy, hz);
      this.camera.lookAt(hx + fx * 200, hy + Math.sin(pit) * 200, hz + fz * 200);
      return;
    }
    const inside = !!this.player.interior;
    const f = this.player.car ? Math.hypot(this.player.car.vx, this.player.car.vz) : 0;
    const dist = (inside ? 26 : 30) + f * 0.03;
    const base = inside ? 6 : 14;
    const jz = this.player.jz || 0;
    const ey = base + Math.sin(-pit) * dist * 0.55 + jz * 0.85;
    this.camera.position.set(p.x - fx * dist, Math.max(3, ey), p.z - fz * dist);
    this.camera.lookAt(p.x, (inside ? 4 : 12) + Math.sin(pit) * 60 + jz, p.z);
  },

  interiorLogic(dt) {
    for (const it of City.interiors) {
      if (it.exitMesh) it.exitMesh.rotation.y += dt * 1.5;
      if (it.cash.mesh) {
        it.cash.mesh.rotation.y += dt * 1.5;
        it.cash.mesh.position.y = 10 + Math.sin(this.dayT * 3) * 1.5;
      }
      if (it.doorMesh) it.doorMesh.material.opacity = 0.4 + Math.abs(Math.sin(this.dayT * 2)) * 0.35;
      if (it.wpn && it.wpn.mesh) {
        it.wpn.mesh.rotation.y += dt * 1.5;
        it.wpn.mesh.position.y = 8 + Math.sin(this.dayT * 3 + 2) * 1.5;
      }
      it.cash.cd -= dt;
    }
    if (Net.chatOpen) return;
    const p = this.playerPos();
    if (this.player.interior) {
      const it = this.player.interior;
      const nearExit = Math.hypot(p.x - it.exit.x, p.z - it.exit.z) < 40;
      if (nearExit && !it._exitHint) { this.toast('F — Sortir'); it._exitHint = true; }
      if (!nearExit) it._exitHint = false;
      if (it.cash.cd <= 0 && Math.hypot(p.x - it.cash.x, p.z - it.cash.z) < 24) {
        const v = 80 + Math.floor(Math.random() * 140);
        this.player.money += v;
        it.cash.cd = 45;
        Sound.cash();
        this.toast('+ $' + v);
        this.dirtyHUD = true;
      }
      if (it.wpn) {
        it.wpn.cd -= dt;
        if (it.wpn.cd <= 0 && Math.hypot(p.x - it.wpn.x, p.z - it.wpn.z) < 24) {
          const wk = this.player.weapons[it.wpn.kind];
          if (wk) {
            const amt = it.wpn.kind === 'sniper' ? 8 : it.wpn.kind === 'shotgun' ? 20 : it.wpn.kind === 'minigun' ? 250 : 90;
            wk.ammo += amt;
            this.player.weapon = it.wpn.kind;
            it.wpn.cd = 60;
            Sound.ding();
            this.toast('\ud83d\udd2b ' + wk.name + ' +' + amt + ' munitions');
            this.dirtyHUD = true;
          }
        }
      }
    } else {
      const door = this.nearestDoor();
      if (door && !door._hinted) { this.toast('F — Entrer au ' + door.name); door._hinted = true; }
      if (!door) for (const it of City.interiors) it._hinted = false;
    }
  },

  openStats() {
    const s = this.stats;
    const acc = s.shots > 0 ? Math.round((s.hits / s.shots) * 100) : 0;
    const h = Math.floor(s.playtime / 3600), m = Math.floor((s.playtime % 3600) / 60);
    document.getElementById('statBody').innerHTML =
      '<tr><td>Temps de jeu</td><td>' + h + ' h ' + String(m).padStart(2, '0') + '</td></tr>' +
      '<tr><td>Distance parcourue</td><td>' + (s.distance / 130).toFixed(1) + ' km</td></tr>' +
      '<tr><td>Ennemis neutralis\u00e9s</td><td>' + s.kills + '</td></tr>' +
      '<tr><td>Tirs</td><td>' + s.shots + '</td></tr>' +
      '<tr><td>Pr\u00e9cision</td><td>' + acc + '%</td></tr>' +
      '<tr><td>Record d\u2019\u00e9toiles</td><td>' + '\u2b50'.repeat(s.maxStars || 0) + ' (' + (s.maxStars || 0) + '/5)</td></tr>' +
      '<tr><td>Argent</td><td>$' + this.player.money + '</td></tr>';
    this._show('statsScr', true);
  },

  updateHUD() {
    if (!this.dirtyHUD) return;
    this.dirtyHUD = false;
    this.el.money.textContent = '$' + this.player.money;
    for (let i = 0; i < 5; i++) this.el.wanted[i].className = i < Police.wanted ? 'on' : '';
    this.el.health.style.width = Math.max(0, this.player.health) + '%';
    this.el.armor.style.width = this.player.armor + '%';
    const w = this.player.weaponDef;
    this.el.weapon.textContent = w.name + ' ' + (w.ammo === Infinity ? '∞' : w.ammo);
    if (this.player.car) {
      const kmh = Math.round(Math.hypot(this.player.car.vx, this.player.car.vz) * 0.32);
      this.el.speedo.textContent = kmh + ' km/h — ' + this.player.car.t.name;
    } else this.el.speedo.textContent = 'À pied';
  },

  drawMinimap() {
    const g = this.mm, sc = 176 / (WORLD.W + 150);
    g.clearRect(0, 0, 176, 176);
    g.drawImage(this.minimapBase, 0, 0);
    const px = this.playerPos().x, pz = this.playerPos().z;
    const blip = (x, z, color, r) => {
      g.fillStyle = color;
      g.beginPath(); g.arc(x * sc, z * sc, r || 3.4, 0, 7); g.fill();
    };
    const pr = 4.6 + Math.sin(performance.now() / 260) * 1.4;
    const missionBlip = (x, z, col) => {
      g.strokeStyle = '#ffffff'; g.lineWidth = 1.6;
      g.beginPath(); g.arc(x * sc, z * sc, pr + 2.6, 0, 7); g.stroke();
      blip(x, z, col, pr);
    };
    if (Missions.state === 'idle') missionBlip(Missions.startMarker.position.x, Missions.startMarker.position.z, '#ffd23c');
    else if (Missions.marker.visible) missionBlip(Missions.marker.position.x, Missions.marker.position.z, '#ffd23c');
    for (const it2 of City.interiors) blip(it2.door.x, it2.door.z, '#ffa726', 3);
    for (const c of this.cars) if (c.isPolice && !c.dead) blip(c.pos.x, c.pos.z, Math.floor(this.dayT * 2) % 2 ? '#ff4444' : '#4467ff');
    for (const f of (Police.foots || [])) if (!f.dead) blip(f.pos.x, f.pos.z, '#ff4444', 2.6);
    if (this._robber && !this._robber.dead) blip(this._robber.pos.x, this._robber.pos.z, '#ff2a2a', 4.4);
    for (const [, rp] of Net.remotes) blip(rp.pos.x, rp.pos.z, '#ff9de2');
    for (const pl of this.planes || []) blip(pl.pos.x, pl.pos.z, pl.police ? (Math.floor(performance.now() / 300) % 2 ? '#ff4040' : '#4d7dff') : '#e8e8e8', 3);
    blip(City.spray.x, City.spray.z, '#39c0ff');
    blip(City.hospital.x, City.hospital.z, '#ffffff');
    blip(City.shop.x, City.shop.z, '#37d067');
    for (const b of this.boats || []) blip(b.pos.x, b.pos.z, '#37d6d0', 2.6);
    for (const h of this.helis || []) if (!h.dead) blip(h.pos.x, h.pos.z, h.police ? '#ff4444' : '#ffa726', 3);
    for (const pk of this.pickups) blip(pk.pos.x, pk.pos.z, '#7be08a', 2.4);
    blip(px, pz, '#ffffff', 4.4);
    g.strokeStyle = '#ffffff'; g.lineWidth = 2;
    g.beginPath();
    g.moveTo(px * sc, pz * sc);
    g.lineTo(px * sc + Math.cos(this.camYaw) * 8, pz * sc + Math.sin(this.camYaw) * 8);
    g.stroke();
  },

  loop(now) {
    requestAnimationFrame(t => this.loop(t));
    const dt = Math.min(0.05, (now - this.lastFrame) / 1000 || 0.016);
    this.lastFrame = now;
    this.dayT += dt;
    if (this.state === 'playing' && !this.player.deadState) {
      this.stats.playtime += dt;
      const pp2 = this.playerPos();
      if (this._lastPos) this.stats.distance += Math.hypot(pp2.x - this._lastPos.x, pp2.z - this._lastPos.z);
      this._lastPos = pp2.clone();
    }
    this.dayNight();
    City.update(this.dayT);

    if (this.state === 'playing' && !this.player.deadState) {
      if (Input.isDown('Escape', 'KeyP')) { this.state = 'paused'; document.getElementById('pause').classList.remove('hidden'); if (Net.chatOpen) Net.closeChat(); Input.releaseLock(); Sound.setEngine(0, false); }
      Net.handleKeys();
      const v = Input.isDown('KeyV');
      if (v && !this.prevV) { this.camMode = 1 - this.camMode; Input.requestLock(); this.toast(this.camMode ? '👁 Vue : première personne — souris pour regarder' : '🎥 Vue : troisième personne — look libre'); }
      this.prevV = v;
      const wk = { Digit1: 'pistol', Digit2: 'smg', Digit3: 'shotgun', Digit4: 'sniper', Digit5: 'minigun', Digit6: 'rpg', Digit7: 'grenade' };
      for (const k in wk) {
        if (Input.isDown(k)) {
          const w2 = this.player.weapons[wk[k]];
          if (!w2) continue;
          if (w2.ammo === Infinity || w2.ammo > 0) {
            if (this.player.weapon !== wk[k]) {
              this.player.weapon = wk[k];
              this.toast(w2.name + ' (' + (w2.ammo === Infinity ? '∞' : w2.ammo) + ')');
              this.dirtyHUD = true;
            }
          } else if (wk[k] === 'rpg' || wk[k] === 'grenade') {
            this.toastOnce('ammo-' + wk[k], w2.name + ' : plus de munitions ! Achète-en à l\'Ammu-Vice (marqueur vert, touche E) ou trouve un pickup 🚀/💣');
          }
        }
      }
      this.tryEnterExit();
      const client = Net.mode === 'client';
      Missions.update(dt);
      Missions.animate(dt);
      if (!client) {
        Police.update(dt, this.nightFactor() > 0.5);
        this.updatePeds(dt);
        this.bulletUpdate(dt);
        this.pickupsUpdate(dt);
        this.sprayCheck();
        this.carCollisions();
        this.eventsUpdate(dt);
      }
      this.updateCars(dt);
      this.particlesUpdate(dt);
      this.playerShoot();
      if (Net.mode === 'host') Net.hostTick(dt);
      if (client) Net.clientStep(dt);
      if (this.player.car) Sound.setEngine(Math.min(1, Math.abs(this.player.car.forwardSpd()) / this.player.car.t.maxF), true);
      else Sound.setEngine(0, false);
      if (Input.isDown('KeyH')) Sound.horn();
      if (this.player.boat) {
        const b2 = this.player.boat;
        this.player.pos.set(b2.pos.x, 0, b2.pos.z);
        this.player.angle = b2.angle;
        this.player.jz = 0; this.player.jv = 0;
        if (this.player.health <= 0) this.wasted();
      } else if (this.player.heli) {
        const h2 = this.player.heli;
        this.player.pos.set(h2.pos.x, 0, h2.pos.z);
        this.player.angle = h2.angle;
        this.player.jz = h2.y; this.player.jv = 0;
        if (this.player.health <= 0) this.wasted();
      } else if (!this.player.car) {
        this.updatePlayerWalk(dt);
        this.interiorLogic(dt);
        this.shopLogic(dt);
        if (this.player.health <= 0) this.wasted();
      } else {
        this.player.pos.copy(this.player.car.pos);
        this.player.angle = this.player.car.angle;
        this.player.group.position.copy(this.player.pos);
        this.player.group.visible = false;
        if (this.player.car.dead) this.player.damage(80);
      }
      if (this.player.car && this.player.health <= 0) this.wasted();
      this.weatherUpdate(dt);
      this.updateProjectiles(dt);
      this.updatePlanes(dt);
      this.updateBoats(dt);
      this.updateHelis(dt);
      this.updateFlares(dt);
      this.updateCamera(dt);
      this.updateHUD();
      this.dirtyHUD = true;
      this.drawMinimap();
      this.updateNav();
      if (this.player.group) {
        this.player.group.rotation.y = -this.player.angle;
        this.player.group.visible = !this.player.car && !this.player.boat && !this.player.heli && this.camMode !== 1;
      }
      this.updateCrosshair();
      this.rpgAimAssist(dt);
    } else if (this.state === 'playing' && this.player.deadState) {
      this.deadStateLoop(dt);
      this.particlesUpdate(dt);
      this.updateCamera(dt);
    }
    if (this.composer && this.fxOn) this.composer.render();
    else this.renderer.render(this.scene, this.camera);
  },

  updateCrosshair() {
    const on = Input.locked || this.camMode === 1;
    const el = document.getElementById('cross');
    if (el && el.style.display !== (on ? 'block' : 'none')) el.style.display = on ? 'block' : 'none';
  },

  nearestHeli() {
    let best = null, bd = 85;
    for (const h of this.helis || []) {
      if (h.dead || h.y > 4 || h.driver) continue;
      const d = Math.hypot(h.pos.x - this.player.pos.x, h.pos.z - this.player.pos.z);
      if (d < bd) { bd = d; best = h; }
    }
    return best;
  },

  mountHeli(h) {
    this.player.heli = h;
    h.driver = 'player';
    h.on = true;
    this.player.jz = h.y;
    this.player.jv = 0;
    this.toast('Hélico ! Espace : monter — Maj : descendre — W/S : avancer — A/D : tourner — F : descendre.');
  },

  dismountHeli() {
    const h = this.player.heli;
    if (!h) return;
    h.driver = null;
    this.player.heli = null;
    this.player.jz = Math.max(0, h.y);
    this.player.jv = 0;
    if (h.y > 60) {
      this.player.parachute = true;
      this.player.jv = -20;
      this.toast('🪂 Parachute déployé !');
    } else {
      this.toast(h.y > 10 ? 'Tu sautes de l\'hélico !' : 'Descendu de l\'hélico.');
    }
  },

  nearestBoat() {
    let best = null, bd = 120;
    for (const b of this.boats || []) {
      if (b.driver) continue;
      const d = Math.hypot(b.pos.x - this.player.pos.x, b.pos.z - this.player.pos.z);
      if (d < bd) { bd = d; best = b; }
    }
    return best;
  },

  boardBoat(b) {
    this.player.boat = b;
    b.driver = 'player';
    Sound.startEngine();
    this.toast('Bateau ! W/S : gaz — A/D : tourner — F : accoster et descendre.');
  },

  exitBoat() {
    const b = this.player.boat;
    if (!b) return;
    b.driver = null;
    this.player.boat = null;
    Sound.stopEngine();
    const side = new THREE.Vector3(Math.cos(b.angle), 0, Math.sin(b.angle)).applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2);
    this.player.pos.copy(b.pos).add(side.multiplyScalar(22));
    City.clampToSwim(this.player.pos, 8);
    this.toast('Tu accostes.');
  },

  updateBoats(dt) {
    for (const b of this.boats || []) b.update(dt);
  },

  updateHelis(dt) {
    for (const h of this.helis || []) h.update(dt);
  },

  spawnFlare(pl) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(2, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffd070, transparent: true }));
    m.position.set(pl.pos.x, pl.y + 18, pl.pos.z);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.flareTex, color: 0xffb040, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
    glow.scale.set(30, 30, 1);
    m.add(glow);
    this.group.add(m);
    this.flares.push({ m, vx: -Math.cos(pl.angle) * 70 + (Math.random() - 0.5) * 50, vz: -Math.sin(pl.angle) * 70 + (Math.random() - 0.5) * 50, vy: -10, life: 4.5 });
    Sound.shot();
  },

  updateFlares(dt) {
    for (let i = (this.flares || []).length - 1; i >= 0; i--) {
      const f = this.flares[i];
      f.life -= dt;
      f.vy -= 55 * dt;
      f.m.position.x += f.vx * dt; f.m.position.y += f.vy * dt; f.m.position.z += f.vz * dt;
      f.m.material.opacity = Math.max(0, Math.min(1, f.life)) * (0.7 + Math.random() * 0.3);
      const gl = f.m.children[0];
      if (gl) gl.material.opacity = f.m.material.opacity;
      if (f.life <= 0 || f.m.position.y <= 1) { this.group.remove(f.m); this.flares.splice(i, 1); }
    }
  },

  updatePlanes(dt) {
    if (!this.planes) return;
    const r = Input.isDown('KeyR');
    if (Net.mode === 'client' && r && !this.prevR && this.player.plane && !this._pilotWarnT) {
      this._pilotWarnT = true;
      this.toast('Seul l\'hôte peut piloter les avions — embarque et profite du vol !');
      setTimeout(() => { this._pilotWarnT = false; }, 4000);
    }
    if (r && !this.prevR && Net.mode !== 'client' && this.player.plane && this.state === 'playing' && !this.player.deadState) {
      const pl = this.player.plane;
      if (this.player.pilot === pl) {
        pl.resumeAI();
        this.player.pilot = null;
        this.toast("Pilote automatique réengagé — l'avion repart tout seul.");
      } else {
        pl.manual = true;
        this.player.pilot = pl;
        this.toast('Tu pilotes ! W/S : gaz — A/D : tourner — Espace : monter — Maj : descendre — Flèches : marcher sur la carlingue — R : rendre le contrôle.');
      }
    }
    this.prevR = r;
    for (const pl of this.planes) pl.update(dt);
  },

  nearestPlane() {
    let best = null, bd = 60;
    for (const pl of this.planes || []) {
      if (pl.y > 4) continue;
      const d = Math.hypot(pl.pos.x - this.player.pos.x, pl.pos.z - this.player.pos.z);
      if (d < bd) { bd = d; best = pl; }
    }
    return best;
  },

  mountPlane(pl) {
    const w = pl.worldOf(0, -16);
    this.player.pos.set(w.x, 0, w.z);
    this.player.plane = pl;
    this.player.jz = pl.y + 21.3;
    this.player.jv = 0;
    this.player.pilot = null;
    this.toast("À bord ! Espace : sauter — R : prendre le contrôle — sinon l'avion continue tout seul.");
  },

  dismountPlane() {
    const pl = this.player.plane;
    if (!pl) return;
    const loc = pl.localOf(this.player.pos);
    const surf = pl.topAt(loc.x, loc.z);
    this.player.plane = null;
    if (this.player.pilot === pl) {
      pl.resumeAI();
      this.player.pilot = null;
    }
    this.player.jv = 60;
    if (surf === null) this.player.jz = Math.max(0, pl.y);
    if (pl.y > 60) {
      this.player.parachute = true;
      this.player.jv = -20;
      this.toast('\ud83e\udea2 Parachute d\u00e9ploy\u00e9 ! Dirige-toi pendant la descente.');
    } else {
      this.toast(pl.y > 10 ? "Saut de l'avion !" : "Descendu de l'avion.");
    }
  },

  updatePlayerWalk(dt) {
    this.player.angle = Input.look.yaw;
    const jump = Input.isDown('Space');
    if (jump && !this.prevSpace) {
      if (this.player.plane && !this.player.pilot) this.dismountPlane();
      else if (!this.player.boat && !this.player.heli && (this.player.jz || 0) <= 0) this.player.jv = 250;
    }
    this.prevSpace = jump;
    if (this.player.plane) {
      const pl = this.player.plane;
      if (pl.y === undefined || !this.planes.includes(pl)) {
        this.player.plane = null;
        this.player.pilot = null;
      } else {
        this.player.pos.x += pl.pos.x - pl.prevX;
        this.player.pos.z += pl.pos.z - pl.prevZ;
        const loc = pl.clampWalk(pl.localOf(this.player.pos));
        const w = pl.worldOf(loc.x, loc.z);
        this.player.pos.x = w.x;
        this.player.pos.z = w.z;
        const surf = pl.topAt(loc.x, loc.z);
        if (surf === null) {
          this.player.plane = null;
          this.player.pilot = null;
          this.player.jv = 0;
        } else {
          const target = pl.y + surf * Math.cos(pl.pitch || 0) + loc.x * Math.sin(pl.pitch || 0);
          this.player.jz += (target - this.player.jz) * Math.min(1, dt * 14);
          this.player.jv = 0;
        }
      }
    }
    this.player.jz = Math.max(0, (this.player.jz || 0) + (this.player.jv || 0) * dt);
    if (this.player.parachute) {
      this.player.jv = Math.max(-75, (this.player.jv || 0) - 720 * dt);
      if (this.player.jz <= 0) { this.player.parachute = false; this.player.jv = 0; this.toast('🪂 Atterrissage en douceur !'); }
    } else {
      this.player.jv = this.player.jz > 0 ? (this.player.jv || 0) - 720 * dt : 0;
    }
    if (!this.paraMesh) {
      const pg = new THREE.Group();
      const canopy = new THREE.Mesh(
        new THREE.SphereGeometry(11, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2),
        new THREE.MeshPhongMaterial({ color: 0xff5533, side: THREE.DoubleSide, shininess: 30 })
      );
      pg.add(canopy);
      const half = new THREE.Mesh(
        new THREE.SphereGeometry(11.1, 12, 6, Math.PI, Math.PI / 2, 0, Math.PI / 2),
        new THREE.MeshPhongMaterial({ color: 0xf2f4f6, side: THREE.DoubleSide, shininess: 30 })
      );
      pg.add(half);
      const cordMat = new THREE.MeshLambertMaterial({ color: 0x22262b });
      for (const sx of [-8, 8]) {
        const cord = new THREE.Mesh(new THREE.BoxGeometry(0.4, 17, 0.4), cordMat);
        cord.position.set(sx, -8.5, 0);
        pg.add(cord);
      }
      pg.position.y = 31;
      pg.visible = false;
      this.player.group.add(pg);
      this.paraMesh = pg;
    }
    this.paraMesh.visible = !!this.player.parachute;
    if (this.player.parachute) this.paraMesh.rotation.y += dt * 0.6;
    const pilot = (this.player.plane && this.player.pilot) || this.player.heli || this.player.boat;
    const piloting = !!(this.player.plane && this.player.pilot);
    const move = piloting ? Input.axis('ArrowDown', 'ArrowUp') : (Input.axis('KeyS', 'KeyW') || Input.axis('ArrowDown', 'ArrowUp'));
    const strafe = piloting ? Input.axis('ArrowLeft', 'ArrowRight') : (Input.axis('KeyA', 'KeyD') || Input.axis('ArrowLeft', 'ArrowRight'));
    const sprint = !pilot && (Input.isDown('ShiftLeft') || Input.isDown('ShiftRight'));
    const inWater = this.player.pos.x > WORLD.WATER_X && !this.player.boat && (this.player.jz || 0) < 2;
    const spd = inWater ? 90 : (this.player.parachute ? 110 : (sprint ? 280 : 150));
    if (move !== 0 || strafe !== 0) {
      const fx = Math.cos(Input.look.yaw), fz = Math.sin(Input.look.yaw);
      const rx = -Math.sin(Input.look.yaw), rz = Math.cos(Input.look.yaw);
      let dx = fx * move + rx * strafe;
      let dz = fz * move + rz * strafe;
      const len = Math.hypot(dx, dz) || 1;
      dx /= len; dz /= len;
      this.player.pos.x += dx * spd * dt;
      this.player.pos.z += dz * spd * dt;
      this.player.angle = Math.atan2(dz, dx);
      this.player.moveDir = this.player.angle;
      this.player.walkT = (this.player.walkT || 0) + dt * (sprint ? 16 : 10);
      this.player.legs[0].position.z = Math.sin(this.player.walkT) * 2.4;
      this.player.legs[1].position.z = -Math.sin(this.player.walkT) * 2.4;
      const sw = Math.sin(this.player.walkT);
      this.player.arms[0].rotation.x = -sw * 0.6;
      this.player.arms[1].rotation.x = sw * 0.25;
    } else {
      this.player.moveDir = null;
      this.player.legs[0].position.z = 0;
      this.player.legs[1].position.z = 0;
      this.player.arms[0].rotation.x = 0;
      this.player.arms[1].rotation.x = 0;
    }
    if (this.player.plane) {
      this.player.group.position.set(this.player.pos.x, this.player.jz || 0, this.player.pos.z);
      return;
    }
    if (!this.player.interior) City.clampToSwim(this.player.pos, 8);
    City.collide(this.player.pos, 8);
    this.player.group.position.set(this.player.pos.x, (this.player.jz || 0) - (inWater ? 1.4 : 0), this.player.pos.z);
  }
};

window.addEventListener('load', () => {
  if (typeof THREE === 'undefined') {
    console.error('three.js introuvable');
    return;
  }
  Game.init();
});
