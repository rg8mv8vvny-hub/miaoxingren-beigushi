/* pets3d.js — 可爱萌宠 3D 毛绒立牌舞台（2026-12-19 重写：豆包可爱插画 + 按每只宠物头/脖子/身体锚点贴身佩戴）
   素材：assets/pets3d、assets/outfits3d 的透明 PNG（macOS Vision 抠图），压成 WebP data URI 内嵌在 pets3d_tex.js。
   做法：three.js 真实透视 + 粉彩打光 + 软影 + 粉色转台；贴片中心微鼓（绒面立体感）；
   每只宠物标了头/眼线/头顶/脖子/身体锚点（a 表），装扮按锚点定位：帽子扣头顶、围脖绕脖子、披风/翅膀/九尾在身后、
   挂件垂在胸前——不再是固定坐标硬贴，换任何一只宠物都跟着它的身形走。
   用法：XJ.pet3d.mount(el, { pet:'cat', outfit:'of_tu'|'', onTap(petId){} })
         -> { setPet, setOutfit, tap, resize, dispose, debug } */
(function () {
  window.XJ = window.XJ || {};
  const THREE = window.THREE;
  if (!THREE) {
    window.XJ.pet3d = { ok: false, reason: 'three-missing', mount: function () { return null; }, list: function () { return []; }, has: function () { return false; } };
    return;
  }

  /* =========================================================
     一、16 只宠物（tex 对应 assets/pets3d/*.png，720×720 透明底）
     a: 锚点（按插画 720 图的 0~1 归一化坐标）
        cx 头中心 u，hw 头宽，crown 头顶 v，eye 眼线 v，neck 脖子/下巴 v，nw 脖子宽，
        bcx 身体中心 u，bw 身体宽，bottom 脚底 v
     ========================================================= */
  const PET3D = {
    cat:        { name: '诗喵',     kind: 'cat',    tex: 'pets3d/cat_idle.png',   s: 1.00, x: 0.00, y: 0.00, a: { cx: 0.45, hw: 0.66, crown: 0.21, eye: 0.44, neck: 0.63, nw: 0.42, bcx: 0.46, bw: 0.52, bottom: 0.93 } },
    hamster:    { name: '仓鼠团子', kind: 'animal', tex: 'pets3d/hamster.png',    s: 1.00, x: 0.00, y: 0.00, a: { cx: 0.50, hw: 0.70, crown: 0.12, eye: 0.385, neck: 0.55, nw: 0.52, bcx: 0.50, bw: 0.68, bottom: 0.91 } },
    rabbit:     { name: '雪球兔兔', kind: 'animal', tex: 'pets3d/rabbit.png',     s: 1.04, x: 0.00, y: 0.00, a: { cx: 0.42, hw: 0.52, crown: 0.25, eye: 0.52, neck: 0.66, nw: 0.34, bcx: 0.45, bw: 0.54, bottom: 0.96 } },
    chick:      { name: '蛋黄小鸡', kind: 'animal', tex: 'pets3d/chick.png',      s: 1.00, x: 0.00, y: 0.00, a: { cx: 0.50, hw: 0.60, crown: 0.21, eye: 0.42, neck: 0.56, nw: 0.50, bcx: 0.50, bw: 0.58, bottom: 0.87 } },
    puppy:      { name: '奶糖小狗', kind: 'animal', tex: 'pets3d/puppy.png',      s: 1.04, x: 0.00, y: 0.00, a: { cx: 0.46, hw: 0.62, crown: 0.14, eye: 0.39, neck: 0.57, nw: 0.42, bcx: 0.48, bw: 0.50, bottom: 0.92 } },
    fox:        { name: '橘子狐狸', kind: 'animal', tex: 'pets3d/fox.png',        s: 1.04, x: 0.00, y: 0.00, a: { cx: 0.40, hw: 0.50, crown: 0.26, eye: 0.45, neck: 0.61, nw: 0.30, bcx: 0.43, bw: 0.38, bottom: 0.88 } },
    panda:      { name: '糯米熊猫', kind: 'animal', tex: 'pets3d/panda.png',      s: 1.00, x: 0.00, y: 0.00, a: { cx: 0.47, hw: 0.64, crown: 0.21, eye: 0.37, neck: 0.53, nw: 0.40, bcx: 0.46, bw: 0.48, bottom: 0.94 } },
    ciwei:      { name: '刺猬果果', kind: 'animal', tex: 'pets3d/ciwei.png',      s: 1.06, x: 0.00, y: 0.02, a: { cx: 0.30, hw: 0.42, crown: 0.36, eye: 0.50, neck: 0.58, nw: 0.30, bcx: 0.46, bw: 0.60, bottom: 0.86 } },
    feifei:     { name: '朏朏',     kind: 'shj',    tex: 'pets3d/feifei.png',     s: 0.98, x: 0.00, y: 0.00, a: { cx: 0.38, hw: 0.56, crown: 0.24, eye: 0.40, neck: 0.58, nw: 0.36, bcx: 0.42, bw: 0.50, bottom: 0.92 } },
    jiuwei:     { name: '九尾小狐', kind: 'shj',    tex: 'pets3d/jiuwei.png',     s: 1.02, x: 0.00, y: 0.00, a: { cx: 0.46, hw: 0.36, crown: 0.38, eye: 0.50, neck: 0.63, nw: 0.22, bcx: 0.47, bw: 0.30, bottom: 0.86 } },
    qie:        { name: '企鹅团团', kind: 'animal', tex: 'pets3d/qie.png',        s: 1.00, x: 0.00, y: 0.00, a: { cx: 0.42, hw: 0.54, crown: 0.13, eye: 0.36, neck: 0.50, nw: 0.46, bcx: 0.42, bw: 0.54, bottom: 0.93 } },
    lushu:      { name: '鹿蜀',     kind: 'shj',    tex: 'pets3d/lushu.png',      s: 1.00, x: 0.00, y: 0.00, a: { cx: 0.30, hw: 0.40, crown: 0.14, eye: 0.43, neck: 0.60, nw: 0.32, bcx: 0.50, bw: 0.58, bottom: 0.95 } },
    chenghuang: { name: '乘黄',     kind: 'shj',    tex: 'pets3d/chenghuang.png', s: 1.00, x: 0.00, y: 0.00, a: { cx: 0.37, hw: 0.50, crown: 0.20, eye: 0.41, neck: 0.52, nw: 0.32, bcx: 0.38, bw: 0.44, bottom: 0.87 } },
    wenyao:     { name: '文鳐鱼',   kind: 'shj',    tex: 'pets3d/wenyao.png',     s: 1.06, x: 0.00, y: 0.06, a: { cx: 0.60, hw: 0.34, crown: 0.26, eye: 0.45, neck: 0.55, nw: 0.34, bcx: 0.55, bw: 0.56, bottom: 0.80 } },
    jingwei:    { name: '精卫',     kind: 'shj',    tex: 'pets3d/jingwei.png',    s: 1.02, x: 0.00, y: 0.02, a: { cx: 0.30, hw: 0.40, crown: 0.22, eye: 0.41, neck: 0.55, nw: 0.32, bcx: 0.40, bw: 0.44, bottom: 0.93 } },
    xiaolu:     { name: '小鹿斑斑', kind: 'animal', tex: 'pets3d/xiaolu.png',     s: 1.00, x: 0.00, y: 0.00, a: { cx: 0.36, hw: 0.46, crown: 0.24, eye: 0.42, neck: 0.56, nw: 0.30, bcx: 0.42, bw: 0.48, bottom: 0.96 } }
  };

  const OUTFIT_NAME = {
    of_tu: '兔耳发箍', of_hu: '虎头帽', of_xiong: '熊猫围巾', of_dan: '蛋壳帽', of_jiuwei: '九尾狐装',
    of_lushu: '鹿蜀鹿角', of_feng: '凤凰披风', of_long: '应龙翅膀', of_wenyao: '文鳐挂件', of_feifei: '朏朏围脖'
  };

  /* 专属装扮：每件装扮只给固定的一只宠物穿（2026-12-19 用户指令「装备只针对固定宠物，不要全部套用」）
     有装扮的样子 = 豆包照着「这只宠物 + 这件装扮」单独画的合体插画（assets/pets3d_worn/<装扮>.png），
     穿的时候整只换成「有装扮的那张」，自然贴合、不再把配件硬往宠物身上贴。 */
  const OUTFIT_OWNER = {
    of_tu: 'cat', of_hu: 'fox', of_xiong: 'panda', of_dan: 'chick', of_jiuwei: 'feifei',
    of_lushu: 'lushu', of_feng: 'chenghuang', of_long: 'hamster', of_wenyao: 'puppy', of_feifei: 'rabbit'
  };
  // 已经画好「有装扮的宠物」合体插画的装扮；没有的（如 of_long 应龙翅膀）退回身后的分层贴合——
  // 翅膀挂在身后，不贴身体轮廓，也很自然（仓鼠的应龙翅膀就是分层挂的）
  const WORN3D = {
    of_tu: true, of_hu: true, of_xiong: true, of_dan: true, of_jiuwei: true,
    of_lushu: true, of_feng: true, of_long: false, of_wenyao: true, of_feifei: true
  };

  /* =========================================================
     二、装扮贴合：按宠物锚点 A 计算每个部件的位置与大小
     每个部件：{ tex, S(世界尺寸), x, y, z, rz }
       z > 0 在宠物前面（头饰/围脖/挂件），z < 0 在身后（九尾/披风/翅膀）
     ========================================================= */
  function layoutOutfit(id, A) {
    const hx = A.crownX, hy = A.crownY, hw = A.headW, hh = Math.max(0.2, A.neckY - A.crownY); // 头高
    const eye = A.eyeY;
    const out = [];
    // 把画里 (ua, va) 这一点放到宠物世界的 (tx, ty)
    function add(tex, S, ua, va, tx, ty, z, rz) {
      out.push({ tex: tex, S: S, x: tx - (ua - 0.5) * S, y: ty + (va - 0.5) * S, z: z, rz: rz || 0 });
    }
    if (id === 'of_tu') {
      // 兔耳发箍：发箍拱顶内沿 (0.50, 0.445) 坐在头顶；耳朵总宽约 0.9 个头宽
      add('outfits3d/of_tu.png', 0.92 * hw / 0.79, 0.50, 0.445, hx, hy + 0.02 * hw, 0.16);
    } else if (id === 'of_hu') {
      // 虎头帽：白毛帽檐下沿 (0.50, 0.655) 落在眉毛上方，不遮眼睛
      const brimY = eye + (hy - eye) * 0.34;
      add('outfits3d/of_hu.png', 1.06 * hw / 0.82, 0.50, 0.655, hx, brimY, 0.20);
    } else if (id === 'of_dan') {
      // 蛋壳帽：帽檐 (0.50, 0.81) 扣在额头上方
      const rimY = eye + (hy - eye) * 0.46;
      add('outfits3d/of_dan.png', 0.94 * hw / 0.72, 0.50, 0.81, hx, rimY, 0.18);
    } else if (id === 'of_lushu') {
      // 鹿蜀鹿角：红发箍内拱 (0.50, 0.52) 坐头顶
      add('outfits3d/of_lushu.png', 1.00 * hw / 0.80, 0.50, 0.52, hx, hy + 0.01 * hw, 0.16);
    } else if (id === 'of_xiong') {
      // 熊猫围巾：熊猫兜帽当帽子扣在头顶上方（下巴线 0.50 压在额头上，露出宠物自己的眼睛）
      const chinY = eye + (hy - eye) * 0.42;
      add('outfits3d/of_xiong_hood.png', 0.90 * hw / 0.73, 0.50, 0.50, hx, chinY, 0.15);
      // 围巾绕在脖子上（围巾中心压在脖子线略下）
      add('outfits3d/of_xiong_scarf.png', 1.02 * hw / 0.86, 0.47, 0.70, A.neckX, A.neckY + 0.04 * hw, 0.24);
    } else if (id === 'of_jiuwei') {
      // 九尾狐装：整扇尾巴在身后展开，底边落在脚底
      const S = 1.85 * hw / 0.92;
      const yc = A.bottomY + (0.97 - 0.5) * S;
      out.push({ tex: 'outfits3d/of_jiuwei.png', S: S, x: A.bodyX - 0.02 * hw, y: yc, z: -0.40, rz: 0 });
    } else if (id === 'of_feng') {
      // 凤凰披风：披在肩后，领口 (0.50, 0.145) 挂在脖子后，下摆垂到转台边
      const S = 2.0 * A.bodyW / 0.87;
      add('outfits3d/of_feng.png', S, 0.50, 0.145, A.bodyX, A.neckY + 0.16 * hw, -0.34);
    } else if (id === 'of_long') {
      // 应龙翅膀：从肩后展开，翼心 (0.47, 0.52) 在肩胛
      const S = 1.9 * A.bodyW / 0.82;
      add('outfits3d/of_long.png', S, 0.47, 0.52, A.bodyX, A.neckY + 0.22 * hw, -0.36);
    } else if (id === 'of_wenyao') {
      // 文鳐挂件：挂环 (0.62, 0.12) 扣在项圈正中，小鱼垂在胸口
      const S = 0.42 * hw / 0.81;
      add('outfits3d/of_wenyao.png', S, 0.62, 0.12, A.neckX + 0.06 * hw, A.neckY + 0.02 * hw, 0.34);
    } else if (id === 'of_feifei') {
      // 朏朏围脖：毛绒尾巴环 (0.30, 0.43) 绕在脖子上，大尾巴垂在身侧
      const S = 1.15 * hw / 0.88;
      add('outfits3d/of_feifei.png', S, 0.30, 0.43, A.neckX - 0.04 * hw, A.neckY + 0.06 * hw, 0.26);
    }
    return out;
  }

  /* =========================================================
     三、几何（绒面微鼓贴片）与贴图（优先内嵌 data URI，file:// 也能进 WebGL）
     ========================================================= */
  function makePuffGeo(seg, bulge) {
    const g = new THREE.PlaneGeometry(1, 1, seg, seg);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) * 2, y = pos.getY(i) * 2;
      const d2 = Math.min(1, x * x * 0.9 + y * y * 0.9);
      pos.setZ(i, bulge * Math.cos(d2 * Math.PI * 0.5));
    }
    pos.needsUpdate = true;
    g.computeVertexNormals();
    return g;
  }
  const GEO_PET = makePuffGeo(26, 0.26);
  const GEO_OUT = makePuffGeo(16, 0.07);

  const texLoader = new THREE.TextureLoader();
  const texCache = {}, texFailed = {};
  function loadTex(rel, cb) {
    if (texCache[rel]) { cb(texCache[rel]); return; }
    if (texFailed[rel]) { cb(null); return; }
    const embedded = window.XJ_P3D_TEX && window.XJ_P3D_TEX[rel];
    texLoader.load(embedded || ('assets/' + rel), function (t) {
      t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = false;
      texCache[rel] = t; cb(t);
    }, undefined, function () { texFailed[rel] = true; cb(null); });
  }

  function hasWebGL() {
    try {
      const c = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl')));
    } catch (e) { return false; }
  }
  const OK = hasWebGL();

  function blobShadowTex() {
    const c = document.createElement('canvas'); c.width = 128; c.height = 128;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0, 'rgba(120,60,90,0.55)');
    g.addColorStop(0.55, 'rgba(120,60,90,0.22)');
    g.addColorStop(1, 'rgba(120,60,90,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }
  let SHADOW_TEX = null;

  /* =========================================================
     四、舞台
     ========================================================= */
  function mount(container, opts) {
    opts = opts || {};
    if (!container) return null;
    if (!OK) {
      container.innerHTML = '<div class="p3d-fallback"><span class="p3d-fb-ic">🧸</span><span>这台设备的浏览器暂时开不了 3D，先用平面萌宠陪你喵～</span></div>';
      return null;
    }
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch (e) {
      container.innerHTML = '<div class="p3d-fallback"><span class="p3d-fb-ic">🧸</span><span>3D 渲染没开起来，先用平面萌宠陪你喵～</span></div>';
      return null;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    const canvas = renderer.domElement;
    canvas.className = 'p3d-canvas';
    container.appendChild(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);

    scene.add(new THREE.HemisphereLight(0xffffff, 0xffd6e4, 0.36));
    scene.add(new THREE.AmbientLight(0xffffff, 0.14));
    const key = new THREE.DirectionalLight(0xfff8f0, 0.56); key.position.set(2.6, 5.6, 5.2); scene.add(key);
    const fill = new THREE.DirectionalLight(0xffe2f0, 0.15); fill.position.set(-4, 2.4, 2.6); scene.add(fill);
    const rim = new THREE.DirectionalLight(0xd6ecff, 0.18); rim.position.set(-1.2, 3.4, -4.6); scene.add(rim);

    // 粉色转台 + 软影
    const matPed = new THREE.MeshStandardMaterial({ color: 0xffe3ef, roughness: 0.55, metalness: 0 });
    const ped = new THREE.Group(); scene.add(ped);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.14, 1.19, 0.12, 56), matPed);
    disc.position.y = -0.06; ped.add(disc);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.155, 0.045, 10, 56), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45 }));
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.004; ped.add(ring);
    if (!SHADOW_TEX) SHADOW_TEX = blobShadowTex();
    const blob = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 0.52), new THREE.MeshBasicMaterial({ map: SHADOW_TEX, transparent: true, depthWrite: false, opacity: 0.42 }));
    blob.rotation.x = -Math.PI / 2; blob.position.y = 0.012; ped.add(blob);

    const rig = new THREE.Group();
    scene.add(rig);

    let petId = PET3D[opts.pet] ? opts.pet : 'cat';
    let outfitId = OUTFIT_NAME[opts.outfit] ? opts.outfit : '';
    let petMesh = null;
    let outMeshes = [];

    function disposeMesh(m) {
      if (!m) return;
      if (m.parent) m.parent.remove(m);
      if (m.geometry && m.geometry !== GEO_PET && m.geometry !== GEO_OUT) m.geometry.dispose();
      if (m.material) m.material.dispose();
    }
    function clearOutfit() {
      for (let i = 0; i < outMeshes.length; i++) disposeMesh(outMeshes[i]);
      outMeshes = [];
    }

    // 宠物世界锚点
    function petAnchors(cfg) {
      const P = 2.5 * (cfg.s || 1);
      const ox = cfg.x || 0, oy = 1.30 + (cfg.y || 0);
      const X = function (u) { return ox + (u - 0.5) * P; };
      const Y = function (v) { return oy + (0.5 - v) * P; };
      const a = cfg.a;
      return {
        X: X, Y: Y,
        crownX: X(a.cx), crownY: Y(a.crown), eyeY: Y(a.eye),
        headW: a.hw * P,
        neckX: X(a.cx), neckY: Y(a.neck), neckW: a.nw * P,
        bodyX: X(a.bcx), bodyW: a.bw * P,
        bottomY: Y(a.bottom)
      };
    }

    function wornKey() { return (outfitId && OUTFIT_OWNER[outfitId] === petId && WORN3D[outfitId]) ? outfitId : ''; }

    function buildPet() {
      disposeMesh(petMesh); petMesh = null;
      const cfg = PET3D[petId] || PET3D.cat;
      const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, alphaTest: 0.04, roughness: 0.88, metalness: 0, depthWrite: false });
      const mesh = new THREE.Mesh(GEO_PET, mat);
      const P = 2.5 * (cfg.s || 1);
      mesh.scale.set(P, P, 1);
      mesh.position.set(cfg.x || 0, 1.30 + (cfg.y || 0), 0);
      mesh.renderOrder = 2;
      rig.add(mesh);
      petMesh = mesh;
      const wk = wornKey();
      const tex = wk ? ('pets3d_worn/' + wk + '.png') : cfg.tex;
      loadTex(tex, function (t) { if (t) { mat.map = t; mat.needsUpdate = true; } });
    }

    function buildOutfit() {
      clearOutfit();
      if (!outfitId) return;
      if (OUTFIT_OWNER[outfitId] !== petId) return;   // 专属装扮：别的宠物穿不了
      if (wornKey()) return;                           // 合体插画已经画在宠物贴图里，不用再分层贴
      const cfg = PET3D[petId] || PET3D.cat;
      const parts = layoutOutfit(outfitId, petAnchors(cfg));
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, alphaTest: 0.04, roughness: 0.88, metalness: 0, depthWrite: false });
        const mesh = new THREE.Mesh(GEO_OUT, mat);
        mesh.scale.set(p.S, p.S, 1);
        mesh.position.set(p.x, p.y, p.z);
        if (p.rz) mesh.rotation.z = p.rz;
        mesh.renderOrder = p.z < 0 ? 1 : 3;
        rig.add(mesh);
        outMeshes.push(mesh);
        (function (m, tex) {
          loadTex(tex, function (t) { if (t) { m.material.map = t; m.material.needsUpdate = true; } });
        })(mesh, p.tex);
      }
    }

    function setPet(id) {
      petId = PET3D[id] ? id : 'cat';
      if (outfitId && OUTFIT_OWNER[outfitId] !== petId) outfitId = '';
      buildPet();
      buildOutfit();
    }
    function setOutfit(id) {
      outfitId = OUTFIT_NAME[id] ? id : '';
      buildOutfit();
    }
    buildPet();
    buildOutfit();

    function resize() {
      const w = Math.max(120, container.clientWidth || 320);
      const h = Math.max(120, container.clientHeight || 260);
      renderer.setSize(w, h, false);
      canvas.style.width = '100%'; canvas.style.height = '100%';
      const aspect = w / h;
      camera.aspect = aspect;
      const d = 6.95 * Math.max(1, 1.06 / aspect);
      camera.position.set(0, 1.76, d);
      camera.lookAt(0, 1.44, 0);
      camera.updateProjectionMatrix();
    }
    resize();
    window.addEventListener('resize', resize);
    let ro = null;
    if (window.ResizeObserver) { ro = new ResizeObserver(resize); ro.observe(container); }

    let yaw = 0, pitch = 0, vel = 0, dragging = false, px = 0, py = 0, downX = 0, downY = 0, downT = 0, moved = false;
    let raf = 0, disposed = false, frames = 0, t0 = performance.now(), lastT = t0, curT = 0, hopStart = 0;
    function nowMs() { return performance.now(); }
    function onDown(e) {
      dragging = true; moved = false; px = e.clientX; py = e.clientY; downX = px; downY = py; downT = nowMs(); vel = 0;
      try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
      canvas.classList.add('grabbing');
    }
    function onMove(e) {
      if (!dragging) return;
      const dx = e.clientX - px, dy = e.clientY - py; px = e.clientX; py = e.clientY;
      if (Math.abs(e.clientX - downX) + Math.abs(e.clientY - downY) > 6) moved = true;
      const ny = yaw + dx * 0.010;
      const clamped = Math.max(-0.58, Math.min(0.58, ny));
      vel = clamped - yaw;
      yaw = clamped;
      pitch = Math.max(-0.16, Math.min(0.22, pitch + dy * 0.004));
    }
    function onUp(e) {
      if (!dragging) return;
      dragging = false; canvas.classList.remove('grabbing');
      if (!moved && nowMs() - downT < 480) {
        hopStart = nowMs();
        if (opts.onTap) opts.onTap(petId);
      }
    }
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
    canvas.addEventListener('pointerleave', function (e) { if (dragging && e.buttons === 0) onUp(e); });

    function frame() {
      if (disposed) return;
      raf = requestAnimationFrame(frame);
      const now = nowMs();
      curT = (now - t0) / 1000;
      const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
      frames++;
      if (!dragging) {
        const nyaw = Math.max(-0.58, Math.min(0.58, yaw + vel));
        vel = (nyaw - yaw) * 0.88;
        yaw = nyaw;
        if (Math.abs(vel) < 0.0005) vel = 0;
      }
      const sway = Math.sin(curT * 0.7) * 0.055;
      rig.rotation.y = yaw + (dragging ? 0 : sway);
      rig.rotation.x = pitch;
      let hopY = 0, squash = 1;
      if (hopStart) {
        const hp = (now - hopStart) / 560;
        if (hp >= 1) hopStart = 0;
        else { hopY = Math.sin(hp * Math.PI) * 0.30; squash = 1 + Math.sin(hp * Math.PI) * 0.05; }
      }
      rig.position.y = Math.sin(curT * 2.1) * 0.026 + hopY;
      rig.scale.set(1 - (squash - 1) * 0.35, squash + Math.sin(curT * 2.1) * 0.010, 1);
      rig.rotation.z = Math.sin(curT * 1.15) * 0.018;
      blob.scale.setScalar(1 - hopY * 0.55);
      blob.material.opacity = 0.42 - hopY * 0.45;
      renderer.render(scene, camera);
    }
    raf = requestAnimationFrame(frame);

    const ctrl = {
      setPet: setPet,
      setOutfit: setOutfit,
      tap: function () { hopStart = nowMs(); if (opts.onTap) opts.onTap(petId); },
      resize: resize,
      dispose: function () {
        if (disposed) return;
        disposed = true; cancelAnimationFrame(raf);
        window.removeEventListener('resize', resize);
        if (ro) { try { ro.disconnect(); } catch (e) {} }
        canvas.removeEventListener('pointerdown', onDown);
        canvas.removeEventListener('pointermove', onMove);
        canvas.removeEventListener('pointerup', onUp);
        canvas.removeEventListener('pointercancel', onUp);
        disposeMesh(petMesh); petMesh = null;
        clearOutfit();
        disc.geometry.dispose(); ring.geometry.dispose(); blob.geometry.dispose();
        disc.material.dispose(); ring.material.dispose(); blob.material.dispose();
        matPed.dispose();
        renderer.dispose();
        if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
      },
      debug: function () {
        return {
          ok: true, pet: petId, outfit: outfitId,
          yaw: Math.round(yaw * 100) / 100, pitch: Math.round(pitch * 100) / 100,
          frames: frames, t: Math.round(curT * 100) / 100, w: canvas.width, h: canvas.height,
          petLoaded: !!(petMesh && petMesh.material && petMesh.material.map),
          dressed: !!wornKey(),
          parts: outMeshes.length,
          outfitLoaded: wornKey() ? !!(petMesh && petMesh.material && petMesh.material.map) : (outMeshes.length > 0 && outMeshes.every(function (m) { return !!(m.material && m.material.map); }))
        };
      }
    };
    return ctrl;
  }

  window.XJ.pet3d = {
    ok: OK,
    owner: OUTFIT_OWNER,
    mount: mount,
    list: function () { return Object.keys(PET3D).map(function (k) { return { id: k, name: PET3D[k].name, kind: PET3D[k].kind }; }); },
    has: function (id) { return !!PET3D[id]; }
  };
})();
