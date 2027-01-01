/* СТЁРТЫЙ — Акт I: js/scenes/yard.js
 * Clean Rebuild v3:
 *  - Towering 5-story Soviet panelka (SovietPanelKit plinth + 5 stories + roof cornice + balconies + AC)
 *  - Real PO-2 concrete fence (compressed 512px PBR textures) along street perimeter
 *  - Readable wet 2-lane night street with curbs, dashed markings, amber lamps & distant silhouettes
 *  - Fixed notice board (twin side posts, ZERO post cutting text)
 *  - Fixed bus stop sign (single crisp ОСТАНОВКА)
 *  - Lyuda kiosk with cy_babushka_skin0.glb auto-loader + moody non-cartoon fallback + P.T. shift
 *  - Lightweight bare dark late-November trees along yard perimeter
 *  - Occasional slow distant headlight sweep behind the PO-2 fence
 */
(function(global) {
  'use strict';

  function makeKioskWindowTex(lit) {
    var cv = document.createElement('canvas'); cv.width = 1024; cv.height = 640;
    var cx = cv.getContext('2d');
    if (lit) {
      var bg = cx.createLinearGradient(0, 0, 0, 640);
      bg.addColorStop(0.0, '#6e4920'); bg.addColorStop(0.32, '#c88c42');
      bg.addColorStop(0.75, '#8a5926'); bg.addColorStop(1.0, '#2a1d12');
      cx.fillStyle = bg; cx.fillRect(0, 0, 1024, 640);
      var glow = cx.createRadialGradient(512, 95, 18, 512, 130, 420);
      glow.addColorStop(0, 'rgba(255,232,175,0.92)'); glow.addColorStop(1, 'rgba(255,175,85,0)');
      cx.fillStyle = glow; cx.fillRect(0, 0, 1024, 420);
      // Soft frosted-glass headscarf & shawl silhouette (NO cartoon circle head!)
      cx.save();
      cx.fillStyle = 'rgba(28,22,18,0.68)';
      cx.beginPath();
      cx.moveTo(410, 500);
      cx.bezierCurveTo(418, 360, 448, 305, 495, 290);
      cx.bezierCurveTo(498, 225, 518, 198, 550, 198);
      cx.bezierCurveTo(582, 198, 608, 232, 604, 294);
      cx.bezierCurveTo(646, 316, 672, 376, 682, 500);
      cx.closePath(); cx.fill();
      cx.restore();
      // Frosted shelf counter + bottles
      cx.fillStyle = '#3a2d20'; cx.fillRect(0, 445, 1024, 195);
      cx.fillStyle = '#5c4630'; cx.fillRect(0, 445, 1024, 18);
      for (var bi = 0; bi < 8; bi++) {
        var bx = 75 + bi * 112;
        if (bi === 4 || bi === 5) continue;
        cx.fillStyle = (bi % 2 === 0) ? '#263a28' : '#4a2e1d';
        cx.fillRect(bx, 355 + (bi % 3) * 14, 34, 92 - (bi % 3) * 14);
        cx.fillRect(bx + 10, 328 + (bi % 3) * 14, 14, 28);
      }
      cx.fillStyle = '#ece5d4'; cx.fillRect(190, 405, 92, 120);
      cx.fillStyle = '#1d1b18'; cx.font = 'bold 20px monospace'; cx.fillText('23:41', 202, 442);
      cx.font = '12px monospace'; cx.fillText('ПИВО/ВОД', 198, 466); cx.fillText('ЧЕК №14', 202, 488);
    } else {
      cx.fillStyle = '#0c1014'; cx.fillRect(0, 0, 1024, 640);
      cx.fillStyle = '#181e22'; cx.fillRect(0, 445, 1024, 195);
      cx.fillStyle = 'rgba(220,210,190,0.42)'; cx.fillRect(190, 415, 90, 110);
      cx.fillStyle = '#161614'; cx.font = 'bold 18px monospace'; cx.fillText('23:41', 204, 452);
    }
    cx.strokeStyle = '#1c2022'; cx.lineWidth = 24; cx.strokeRect(0, 0, 1024, 640);
    // Frosted window reflection streaks
    cx.fillStyle = 'rgba(255,255,255,0.06)';
    cx.beginPath(); cx.moveTo(80, 0); cx.lineTo(240, 0); cx.lineTo(60, 640); cx.lineTo(0, 640); cx.fill();
    var t = new THREE.CanvasTexture(cv);
    t.encoding = THREE.sRGBEncoding;
    t.needsUpdate = true;
    return t;
  }

  function makeWinEmissiveTex(baseHex, midHex, curtainSide) {
    var cv = document.createElement('canvas'); cv.width = 128; cv.height = 128;
    var cx = cv.getContext('2d');
    var g = cx.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0.0, '#111518'); g.addColorStop(0.28, midHex);
    g.addColorStop(0.75, baseHex); g.addColorStop(1.0, '#1e201f');
    cx.fillStyle = g; cx.fillRect(0, 0, 128, 128);
    cx.fillStyle = 'rgba(10, 12, 14, 0.42)';
    if (curtainSide === 0 || curtainSide === 2) cx.fillRect(0, 0, 28, 128);
    if (curtainSide === 1 || curtainSide === 2) cx.fillRect(98, 0, 30, 128);
    cx.fillStyle = 'rgba(8, 10, 12, 0.72)';
    cx.fillRect(58, 0, 6, 128); cx.fillRect(60, 42, 68, 5);
    var t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.encoding = THREE.sRGBEncoding;
    return t;
  }

  function makeGostSignTex(kind) {
    var cv = document.createElement('canvas');
    cv.width = 512; cv.height = (kind === 'plate') ? 192 : 512;
    var cx = cv.getContext('2d');
    if (kind === 'bus') {
      cx.fillStyle = '#1f5396'; cx.fillRect(0, 0, 512, 512);
      cx.strokeStyle = '#eef2ee'; cx.lineWidth = 22; cx.strokeRect(24, 24, 464, 464);
      cx.fillStyle = '#eef2ee'; cx.fillRect(88, 128, 336, 260);
      cx.fillStyle = '#1d2226'; cx.fillRect(118, 168, 276, 132);
      cx.fillRect(138, 318, 56, 36); cx.fillRect(318, 318, 56, 36);
      cx.beginPath(); cx.arc(176, 378, 28, 0, Math.PI * 2); cx.fill();
      cx.beginPath(); cx.arc(336, 378, 28, 0, Math.PI * 2); cx.fill();
    } else if (kind === 'noentry') {
      cx.fillStyle = '#eef0ec'; cx.fillRect(0, 0, 512, 512);
      cx.fillStyle = '#b42b24'; cx.beginPath(); cx.arc(256, 256, 224, 0, Math.PI * 2); cx.fill();
      cx.fillStyle = '#eef2ee'; cx.fillRect(96, 214, 320, 84);
    } else {
      cx.fillStyle = '#24486b'; cx.fillRect(0, 0, 512, 192);
      cx.strokeStyle = '#e8ece8'; cx.lineWidth = 10; cx.strokeRect(10, 10, 492, 172);
      cx.fillStyle = '#eef2ee'; cx.font = 'bold 46px "Courier New", monospace';
      cx.textAlign = 'center'; cx.fillText('УЛ. ГАГАРИНА', 256, 86);
      cx.font = 'bold 40px "Courier New", monospace';
      cx.fillText('ДОМ 14 · ПОДЪЕЗД 4', 256, 148);
    }
    var t = new THREE.CanvasTexture(cv);
    t.encoding = THREE.sRGBEncoding;
    return t;
  }

  // Iconic Soviet PO-2 diamond-relief concrete fence segment (2.5m wide x 2.2m tall)
  function buildPO2FenceSegment(po2Mat, capMat) {
    var seg = new THREE.Group();
    // Base plinth
    var base = new THREE.Mesh(new THREE.BoxGeometry(2.52, 0.24, 0.22), capMat);
    base.position.y = 0.12;
    // Main slab
    var slab = new THREE.Mesh(new THREE.BoxGeometry(2.44, 1.92, 0.12), po2Mat);
    slab.position.y = 1.18;
    // Raised PO-2 concrete ribs (diamond pattern frame)
    var topBeam = new THREE.Mesh(new THREE.BoxGeometry(2.54, 0.14, 0.20), capMat);
    topBeam.position.y = 2.18;
    var postL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.28, 0.22), capMat);
    postL.position.set(-1.25, 1.14, 0);
    // Subtle diamond relief bars on both faces
    var barMat = new THREE.MeshStandardMaterial({ color: 0x62696c, roughness: 0.94, metalness: 0.02 });
    [0.068, -0.068].forEach(function(fz) {
      [-0.6, 0.0, 0.6].forEach(function(dx) {
        var r1 = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.05, 0.025), barMat);
        r1.position.set(dx, 1.18, fz); r1.rotation.z = Math.PI / 4;
        var r2 = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.05, 0.025), barMat);
        r2.position.set(dx, 1.18, fz); r2.rotation.z = -Math.PI / 4;
        seg.add(r1, r2);
      });
    });
    seg.add(base, slab, topBeam, postL);
    return seg;
  }

  // Lightweight dark bare late-November tree (low-poly, zero bloated GLBs!)
  function buildBareTree(barkMat, seed) {
    var g = new THREE.Group();
    var h = 5.2 + (seed % 3) * 0.75;
    var trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.20, h, 7), barkMat);
    trunk.position.y = h * 0.5;
    g.add(trunk);
    var twigMat = new THREE.MeshStandardMaterial({ color: 0x1e2620, roughness: 0.96, metalness: 0.0 });
    var count = 7;
    for (var i = 0; i < count; i++) {
      var bh = 1.55 + ((seed + i) % 3) * 0.45;
      var br = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.06, bh, 5), barkMat);
      var ang = (i / count) * Math.PI * 2 + seed * 0.85;
      var by = h * 0.48 + (i % 4) * 0.46;
      var dx = Math.cos(ang) * 0.52, dz = Math.sin(ang) * 0.52;
      br.position.set(dx, by + bh * 0.28, dz);
      br.rotation.z = Math.cos(ang) * -0.72;
      br.rotation.x = Math.sin(ang) * 0.72;
      g.add(br);
      // Secondary fork twig
      var sb = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.026, bh * 0.58, 4), barkMat);
      sb.position.set(dx * 1.65, by + bh * 0.62, dz * 1.65);
      sb.rotation.z = Math.cos(ang + 0.55) * -0.95;
      sb.rotation.x = Math.sin(ang + 0.55) * 0.95;
      g.add(sb);
      // Subtle dark muted late-November foliage / twig silhouette cluster
      var cl = new THREE.Mesh(new THREE.IcosahedronGeometry(0.62 + (i % 2) * 0.22, 0), twigMat);
      cl.scale.set(1.25, 0.72, 1.15);
      cl.position.set(dx * 2.05, by + bh * 0.72, dz * 2.05);
      g.add(cl);
    }
    // Crown canopy cap
    var topCl = new THREE.Mesh(new THREE.IcosahedronGeometry(0.95, 0), twigMat);
    topCl.scale.set(1.3, 0.78, 1.2);
    topCl.position.set(0, h + 0.25, 0);
    g.add(topCl);
    return g;
  }

  function build(ctx) {
    var scene = ctx.scene;
    var bundle = ctx.bundle;
    var streetGroup = new THREE.Group();
    streetGroup.name = 'YARD_GROUP';
    scene.add(streetGroup);

    // Real stripped 1K-JPG PBR maps + compressed PO-2 fence maps
    var asphaltPBR = ctx.loadPBR('assets/textures/asphalt033', { rx: 10, ry: 14, hasAO: true });
    var facadePBR  = ctx.loadPBR('assets/textures/concrete002', { rx: 3, ry: 4, hasAO: false });
    var walkPBR    = ctx.loadPBR('assets/textures/concrete026', { rx: 2, ry: 12, hasAO: false });
    var porchPBR   = ctx.loadPBR('assets/textures/concrete029', { rx: 2, ry: 2, hasAO: true });

    var tl = new THREE.TextureLoader();
    var po2Col = tl.load('assets/textures/po2_fence/color.jpg'); po2Col.encoding = THREE.sRGBEncoding;
    po2Col.wrapS = po2Col.wrapT = THREE.RepeatWrapping; po2Col.repeat.set(1, 1);
    var po2Nrm = tl.load('assets/textures/po2_fence/normal.jpg');
    po2Nrm.wrapS = po2Nrm.wrapT = THREE.RepeatWrapping;
    var po2CapCol = tl.load('assets/textures/po2_fence/cap_color.jpg'); po2CapCol.encoding = THREE.sRGBEncoding;

    var po2Mat = new THREE.MeshStandardMaterial({
      color: 0x80878a, map: po2Col, normalMap: po2Nrm, normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 0.92, metalness: 0.02
    });
    var po2CapMat = new THREE.MeshStandardMaterial({
      color: 0x6c7274, map: po2CapCol, roughness: 0.94, metalness: 0.02
    });

    // Courtyard wet matte asphalt (darker, wet contrast)
    var roadGeo = new THREE.PlaneGeometry(24, 40);
    roadGeo.setAttribute('uv2', new THREE.BufferAttribute(roadGeo.attributes.uv.array, 2));
    var roadMat = new THREE.MeshStandardMaterial({
      color: 0x5c6468,
      map: asphaltPBR.map,
      normalMap: asphaltPBR.normalMap,
      normalScale: new THREE.Vector2(1.05, 1.05),
      roughnessMap: asphaltPBR.roughnessMap,
      aoMap: asphaltPBR.aoMap,
      aoMapIntensity: 0.65,
      roughness: 0.66,
      metalness: 0.08
    });
    var roadMesh = new THREE.Mesh(roadGeo, roadMat);
    roadMesh.rotation.x = -Math.PI / 2;
    roadMesh.position.set(0, 0.0, -18.5);
    streetGroup.add(roadMesh);

    // Readable wet 2-lane night street beyond the PO-2 fence (z = -31.5 .. -41.5, x = -60 .. +60)
    var outerRoad = new THREE.Mesh(
      new THREE.PlaneGeometry(120, 10.5),
      new THREE.MeshStandardMaterial({ color: 0x454d52, map: asphaltPBR.map, roughness: 0.56, metalness: 0.14 })
    );
    outerRoad.rotation.x = -Math.PI / 2;
    outerRoad.position.set(0, 0.01, -35.8);
    streetGroup.add(outerRoad);
    // Dashed center lane markings
    var dashMat = new THREE.MeshBasicMaterial({ color: 0xbcb8a8, transparent: true, opacity: 0.65 });
    for (var dx = -36; dx <= 36; dx += 4.2) {
      var dash = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.14), dashMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(dx, 0.018, -35.8);
      streetGroup.add(dash);
    }
    // Concrete curb along outer street edge
    var curbMat = new THREE.MeshStandardMaterial({ color: 0x626a6e, roughness: 0.90 });
    var curbNear = new THREE.Mesh(new THREE.BoxGeometry(120, 0.16, 0.28), curbMat);
    curbNear.position.set(0, 0.08, -30.5);
    var curbFar = new THREE.Mesh(new THREE.BoxGeometry(120, 0.16, 0.28), curbMat);
    curbFar.position.set(0, 0.08, -41.1);
    streetGroup.add(curbNear, curbFar);

    // Textured distant Soviet apartment blocks across the street fading into blue-steel fog
    function makeDistFacadeTex(seed) {
      var cv = document.createElement('canvas'); cv.width = 256; cv.height = 256;
      var cx = cv.getContext('2d');
      cx.fillStyle = '#202930'; cx.fillRect(0, 0, 256, 256);
      // Concrete panel seams
      cx.strokeStyle = '#141a20'; cx.lineWidth = 2;
      for (var px = 0; px <= 256; px += 32) { cx.beginPath(); cx.moveTo(px, 0); cx.lineTo(px, 256); cx.stroke(); }
      for (var py = 0; py <= 256; py += 32) { cx.beginPath(); cx.moveTo(0, py); cx.lineTo(256, py); cx.stroke(); }
      // Window grid (dark + sparse warm amber / cold blue lit apartments)
      for (var r = 0; r < 8; r++) {
        for (var c = 0; c < 8; c++) {
          var h = (r * 31 + c * 17 + seed * 13) % 29;
          if (h < 3) cx.fillStyle = '#b98d52';
          else if (h === 3) cx.fillStyle = '#5a7f8c';
          else cx.fillStyle = '#0e1419';
          cx.fillRect(c * 32 + 7, r * 32 + 7, 18, 18);
          cx.strokeStyle = '#2e3840'; cx.lineWidth = 1;
          cx.strokeRect(c * 32 + 7, r * 32 + 7, 18, 18);
        }
      }
      var tx = new THREE.CanvasTexture(cv); tx.encoding = THREE.sRGBEncoding;
      tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
      return tx;
    }
    [[-22, 16, -48, 12, 18, 8], [-4, 19, -52, 15, 22, 9], [16, 15, -49, 13, 17, 8], [32, 17, -51, 11, 19, 8]].forEach(function(b, bi) {
      var fTex = makeDistFacadeTex(bi + 1);
      var distMat = new THREE.MeshStandardMaterial({
        map: fTex, emissiveMap: fTex, emissive: new THREE.Color(0x554c3c), emissiveIntensity: 0.42,
        roughness: 0.96, metalness: 0.0
      });
      var blk = new THREE.Mesh(new THREE.BoxGeometry(b[3], b[4], b[5]), distMat);
      blk.position.set(b[0], b[4] * 0.5, b[2]);
      streetGroup.add(blk);
    });

    // Organic dark rain puddles
    var puddleMat = new THREE.MeshStandardMaterial({
      color: 0x0d151c, roughness: 0.14, metalness: 0.22, transparent: true, opacity: 0.42,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1
    });
    [[-1.1, -3.6, 2.2, 1.3, 0.2], [1.4, -8.4, 2.6, 1.4, -0.35], [-1.3, -15.2, 2.4, 1.2, 0.4], [0.8, -23.0, 2.8, 1.6, -0.15]].forEach(function(pd) {
      var pm = new THREE.Mesh(new THREE.CircleGeometry(1, 20), puddleMat);
      pm.rotation.x = -Math.PI / 2; pm.rotation.z = pd[4];
      pm.scale.set(pd[2], pd[3], 1); pm.position.set(pd[0], 0.008, pd[1]);
      streetGroup.add(pm);
    });

    // Sidewalks
    var walkMat = new THREE.MeshStandardMaterial({
      color: 0x747c78, map: walkPBR.map, normalMap: walkPBR.normalMap,
      normalScale: new THREE.Vector2(0.75, 0.75), roughnessMap: walkPBR.roughnessMap, roughness: 0.86, metalness: 0.0
    });
    var walkL = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.12, 32), walkMat); walkL.position.set(-7.6, 0.06, -15.5);
    var walkR = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.12, 32), walkMat); walkR.position.set(7.6, 0.06, -15.5);
    streetGroup.add(walkL, walkR);

    // Iconic PO-2 concrete fence along street perimeter (z = -29.8) leaving a readable view over the top into the lit street!
    for (var fx = -8.75; fx <= 8.75; fx += 2.5) {
      var seg = buildPO2FenceSegment(po2Mat, po2CapMat);
      // Slight low height near center so the wet lit road & headlights clearly show behind it
      seg.scale.y = (Math.abs(fx) < 3.0) ? 0.62 : 0.86;
      seg.position.set(fx, 0.0, -29.8);
      streetGroup.add(seg);
    }

    // Porch concrete slab & plinth
    var porchGeo = new THREE.BoxGeometry(4.2, 0.09, 2.1);
    porchGeo.setAttribute('uv2', new THREE.BufferAttribute(porchGeo.attributes.uv.array, 2));
    var porchMat = new THREE.MeshStandardMaterial({
      color: 0x7f888c, map: porchPBR.map, normalMap: porchPBR.normalMap,
      roughnessMap: porchPBR.roughnessMap, aoMap: porchPBR.aoMap, aoMapIntensity: 0.5, roughness: 0.80, metalness: 0.02
    });
    var porchSlab = new THREE.Mesh(porchGeo, porchMat);
    porchSlab.position.set(0.0, 0.045, -1.05);
    streetGroup.add(porchSlab);

    // Entrance canopy + Fresnel light cone
    var canopy = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.16, 1.9), new THREE.MeshStandardMaterial({ color: 0x192124, roughness: 0.86, metalness: 0.12 }));
    canopy.position.set(0.0, 2.95, -0.95);
    var porchBulb = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 0.18), new THREE.MeshBasicMaterial({ color: 0xffc67c }));
    porchBulb.position.set(0.0, 2.83, -0.95);
    var porchHalo = ctx.makeHaloMesh(0xffa94c, 1.8, 0.28);
    porchHalo.position.set(0.0, 2.75, -0.98); porchHalo.rotation.y = Math.PI;
    var porchCone = ctx.makeLightCone(0xffb466, 0.22, 1.75, 2.8, 0.09);
    porchCone.position.set(0.0, 1.42, -0.95);
    streetGroup.add(canopy, porchBulb, porchHalo, porchCone);

    // --- TOWERING 5-STORY SOVIET PANELKA (SovietPanelKit plinth + 5 stories x 2.7m + roof cornice) ---
    var kitWin = ctx.decodePackedModel(bundle.kit.win, { tint: 0x6f848a });
    var kitWinD = ctx.decodePackedModel(bundle.kit.win_d, { tint: 0x62757b });
    var kitPlinth = ctx.decodePackedModel(bundle.kit.plinth, { tint: 0x888f92 });
    var kitAC = ctx.decodePackedModel(bundle.kit.ac, { tint: 0x6e7d80 });

    var litGlassWarmMat = new THREE.MeshStandardMaterial({
      color: 0x26221c, roughness: 0.28, metalness: 0.08, side: THREE.DoubleSide,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      emissive: 0xffd28a, emissiveMap: makeWinEmissiveTex('#e8b86a', '#a87840', 2), emissiveIntensity: 1.15
    });
    var litGlassWarmSoftMat = new THREE.MeshStandardMaterial({
      color: 0x221f1a, roughness: 0.30, metalness: 0.08, side: THREE.DoubleSide,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      emissive: 0xe6b872, emissiveMap: makeWinEmissiveTex('#c2904a', '#74522a', 0), emissiveIntensity: 0.90
    });
    var litGlassCoolMat = new THREE.MeshStandardMaterial({
      color: 0x1a2226, roughness: 0.26, metalness: 0.10, side: THREE.DoubleSide,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      emissive: 0x9ac4d4, emissiveMap: makeWinEmissiveTex('#7fa6b5', '#446270', 1), emissiveIntensity: 0.95
    });

    var _winIdx = 0;
    function addKitClone(proto, x, y, z, rotY, isWin) {
      var c = proto.clone();
      c.position.set(x, y, z);
      if (rotY) c.rotation.y = rotY;
      if (isWin) {
        var wi = _winIdx++;
        var gm = null;
        if (wi === 5 || wi === 17 || wi === 31 || wi === 49 || wi === 67 || wi === 84) gm = litGlassWarmMat;
        else if (wi === 23 || wi === 58 || wi === 77) gm = litGlassCoolMat;
        else if (wi === 37 || wi === 71) gm = litGlassWarmSoftMat;
        if (gm) {
          c.traverse(function(ch) {
            if (ch.isMesh && ch.userData.matName === 'M_Glass') {
              ch.material = gm; ch.position.z = 0.132; ch.renderOrder = 2;
            }
          });
        }
      }
      streetGroup.add(c);
    }

    // 5 full stories along both flanking wings (y = 0.6, 3.3, 6.0, 8.7, 11.4 -> total height ~14.5m!)
    var floorsY = [0.6, 3.3, 6.0, 8.7, 11.4];
    for (var bz = -28.8; bz <= 0.0; bz += 3.2) {
      addKitClone(kitPlinth, -8.35, 0.0, bz, Math.PI / 2, false);
      addKitClone(kitPlinth, 8.35, 0.0, bz, -Math.PI / 2, false);
      for (var fi = 0; fi < floorsY.length; fi++) {
        var fy = floorsY[fi];
        addKitClone(((Math.abs(Math.round(bz)) + fi) % 2 === 0) ? kitWin : kitWinD, -8.35, fy, bz, Math.PI / 2, true);
        addKitClone(((Math.abs(Math.round(bz)) + fi) % 2 === 1) ? kitWin : kitWinD, 8.35, fy, bz, -Math.PI / 2, true);
      }
      if (bz === -19.2 || bz === -9.6) addKitClone(kitAC, -8.28, 2.4, bz + 1.1, Math.PI / 2, false);
      if (bz === -16.0 || bz === -6.4) addKitClone(kitAC, 8.28, 5.2, bz + 1.6, -Math.PI / 2, false);
    }
    // Front entrance block towering 5 stories above the doorway
    for (var fxi = -6.4; fxi <= 6.4; fxi += 3.2) {
      for (var ffi = 1; ffi < floorsY.length; ffi++) {
        addKitClone(((Math.abs(Math.round(fxi)) + ffi) % 2 === 0) ? kitWinD : kitWin, fxi, floorsY[ffi], -0.05, Math.PI, ffi >= 2);
      }
    }

    // Tall corner seals & front entrance facade walls (14.8m tall)
    var facadeMat = new THREE.MeshStandardMaterial({
      color: 0x8b959a, map: facadePBR.map, normalMap: facadePBR.normalMap,
      normalScale: new THREE.Vector2(0.82, 0.82), roughnessMap: facadePBR.roughnessMap, roughness: 0.90, metalness: 0.0
    });
    [[8.95, 7.4, -0.15], [-8.95, 7.4, -0.15], [8.95, 7.4, -29.2], [-8.95, 7.4, -29.2]].forEach(function(pos) {
      var cs = new THREE.Mesh(new THREE.BoxGeometry(2.4, 15.0, 2.4), facadeMat);
      cs.position.set(pos[0], pos[1], pos[2]); streetGroup.add(cs);
    });
    var entSealL = new THREE.Mesh(new THREE.BoxGeometry(8.6, 15.0, 0.36), facadeMat); entSealL.position.set(-5.48, 7.4, 0.24);
    var entSealR = new THREE.Mesh(new THREE.BoxGeometry(8.6, 15.0, 0.36), facadeMat); entSealR.position.set(5.48, 7.4, 0.24);
    var entSealTop = new THREE.Mesh(new THREE.BoxGeometry(2.60, 11.8, 0.36), facadeMat); entSealTop.position.set(0.0, 8.6, 0.32);
    streetGroup.add(entSealL, entSealR, entSealTop);

    // Lightweight bare dark trees along yard perimeter & outer street
    var barkMat = new THREE.MeshStandardMaterial({ color: 0x24201c, roughness: 0.95, metalness: 0.0 });
    [[-6.2, -13.5, 0], [6.4, -21.0, 1], [-11.5, -32.2, 2], [10.8, -32.5, 3], [0.5, -42.5, 4]].forEach(function(tr) {
      var tree = buildBareTree(barkMat, tr[2]);
      tree.position.set(tr[0], 0.0, tr[1]);
      streetGroup.add(tree);
    });

    // Curb streetlamps (inside yard + illuminating the outer wet street!)
    var poleMat = new THREE.MeshStandardMaterial({ color: 0x1a2125, roughness: 0.72, metalness: 0.38 });
    var bulbHeadMat = new THREE.MeshBasicMaterial({ color: 0xffc67d });
    [[-2.45, -14.8, 1], [2.45, -7.8, -1], [-5.2, -31.2, 0], [5.8, -31.2, 0]].forEach(function(pt) {
      var dir = pt[2];
      var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 4.95, 8), poleMat);
      pole.position.set(pt[0], 2.475, pt[1]);
      streetGroup.add(pole);
      var lx = pt[0] + dir * 0.80;
      if (dir !== 0) {
        var arm = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.06, 0.07), poleMat);
        arm.position.set(pt[0] + dir * 0.43, 4.92, pt[1]);
        streetGroup.add(arm);
      }
      var head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 0.16), bulbHeadMat);
      head.position.set(lx, 4.86, pt[1]);
      var halo = ctx.makeHaloMesh(0xff9f44, 1.9, 0.32);
      halo.position.set(lx, 4.76, pt[1]); halo.rotation.y = Math.PI;
      var cone = ctx.makeLightCone(0xff9f44, 0.20, 2.2, 4.7, 0.065);
      cone.position.set(lx, 2.35, pt[1]);
      streetGroup.add(head, halo, cone);
    });
    // Amber road pool lights so the street behind the PO-2 fence reads clearly in the mist
    var roadLampL = new THREE.PointLight(0xff9c48, 2.2, 18, 1.6); roadLampL.position.set(-5.2, 4.5, -34.5);
    var roadLampR = new THREE.PointLight(0xff9c48, 2.0, 18, 1.6); roadLampR.position.set(5.8, 4.5, -34.5);
    streetGroup.add(roadLampL, roadLampR);

    // Lyuda's Kiosk 23:41 + cy_babushka_skin0.glb auto-loader + P.T. dark shift
    var kioskTexLit = makeKioskWindowTex(true);
    var kioskTexDark = makeKioskWindowTex(false);
    // Clear kiosk interior alcove backing + transparent glass so real animated 3D babushka is clearly visible!
    var kioskInterior = new THREE.Mesh(
      new THREE.BoxGeometry(1.45, 2.15, 1.72),
      new THREE.MeshStandardMaterial({ color: 0x3b2f24, roughness: 0.92, side: THREE.BackSide })
    );
    kioskInterior.position.set(5.12, 1.12, -14.2);
    var kioskCounter = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 1.02, 1.56),
      new THREE.MeshStandardMaterial({ color: 0x564334, roughness: 0.78 })
    );
    kioskCounter.position.set(4.78, 0.51, -14.2);
    var kioskWinMat = new THREE.MeshStandardMaterial({
      color: 0xffd29a, transparent: true, opacity: 0.16, roughness: 0.18, metalness: 0.1, depthWrite: false
    });
    var kioskWinMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.88), kioskWinMat);
    kioskWinMesh.position.set(4.38, 1.48, -14.2);
    kioskWinMesh.rotation.y = -Math.PI / 2;
    var kioskLight = new THREE.PointLight(0xffad52, 3.0, 12.0, 1.5);
    kioskLight.position.set(4.55, 2.02, -14.2);
    var kioskCone = ctx.makeLightCone(0xffa850, 0.25, 1.55, 2.2, 0.09);
    kioskCone.position.set(3.82, 0.82, -14.2);
    streetGroup.add(kioskInterior, kioskCounter, kioskWinMesh, kioskLight, kioskCone);

    // REAL 53-bone animated babushka (cy_babushka_skin0.glb) as Люда inside the kiosk!
    var lyudaModel = null, lyudaMixer = null, cashRegModel = null;
    ctx.loadGLBUrl('assets/models/cy_babushka_skin0.glb', {
      pixelated: true, forceStatic: true
    }).then(function(obj) {
      if (!obj) return;
      lyudaModel = obj;
      lyudaModel.position.set(4.15, 0.0, -14.05);
      lyudaModel.rotation.y = -Math.PI / 2;
      lyudaModel.scale.setScalar(0.94);
      lyudaModel.traverse(function(n) { if (n.isMesh) n.frustumCulled = false; });
      streetGroup.add(lyudaModel);
      var clips = (obj.userData && obj.userData.animations) || [];
      if (clips.length && THREE.AnimationMixer) {
        lyudaMixer = new THREE.AnimationMixer(obj);
        var idle = clips.find(function(c) { return c.name === 'Idle_Loop'; }) || clips.find(function(c) { return c.name === 'Idle_Talking_Loop'; }) || clips[0];
        if (idle) { lyudaMixer.clipAction(idle).play(); lyudaMixer.update(0.25); }
      }
    });
    // Real cash_register.glb right on Lyuda's kiosk counter tray next to her!
    ctx.loadGLBUrl('assets/models/cash_register.glb', { pixelated: true }).then(function(cr) {
      if (!cr) return;
      cashRegModel = cr;
      cashRegModel.position.set(4.58, 1.02, -14.72);
      cashRegModel.rotation.y = -Math.PI / 2;
      cashRegModel.scale.setScalar(0.95);
      streetGroup.add(cashRegModel);
    });

    // --- FIXED COURTYARD BULLETIN BOARD (twin side posts, ZERO post cutting text!) ---
    var yardBoardCv = document.createElement('canvas'); yardBoardCv.width = 256; yardBoardCv.height = 160;
    var ybx = yardBoardCv.getContext('2d');
    ybx.fillStyle = '#2d3b37'; ybx.fillRect(0, 0, 256, 160);
    ybx.strokeStyle = '#6c7c76'; ybx.lineWidth = 4; ybx.strokeRect(4, 4, 248, 152);
    ybx.fillStyle = '#e5dfd2'; ybx.fillRect(16, 18, 102, 58); ybx.fillRect(132, 16, 108, 62); ybx.fillRect(42, 92, 172, 50);
    ybx.fillStyle = '#1b1a17'; ybx.font = 'bold 10px monospace';
    ybx.fillText('ОТДАМ ПИАНИНО', 24, 38); ybx.fillText('5 ЭТ. БЕЗ ЛИФТА', 22, 54);
    ybx.fillText('ВОДУ ОТКЛЮЧИЛИ', 140, 36); ybx.fillText('ДО ВТОРНИКА', 144, 52);
    ybx.fillStyle = '#8f241c'; ybx.font = 'bold 13px monospace';
    ybx.fillText('НЕ ЗВОНИТЬ В КВ. 14', 52, 122);
    var yardBoardTex = new THREE.CanvasTexture(yardBoardCv); yardBoardTex.encoding = THREE.sRGBEncoding;

    var yardBoardShiftCv = document.createElement('canvas'); yardBoardShiftCv.width = 256; yardBoardShiftCv.height = 160;
    var ysx = yardBoardShiftCv.getContext('2d');
    ysx.drawImage(yardBoardCv, 0, 0);
    ysx.strokeStyle = '#c42b22'; ysx.lineWidth = 6;
    ysx.beginPath(); ysx.moveTo(42, 118); ysx.lineTo(212, 114); ysx.moveTo(46, 126); ysx.lineTo(208, 122); ysx.stroke();
    ysx.fillStyle = '#c42b22'; ysx.font = 'bold 12px monospace'; ysx.fillText('УЖЕ ПОЗДНО', 84, 139);
    var yardBoardShiftTex = new THREE.CanvasTexture(yardBoardShiftCv); yardBoardShiftTex.encoding = THREE.sRGBEncoding;

    var boardGrp = new THREE.Group();
    var bpMat = new THREE.MeshStandardMaterial({ color: 0x3b3d3c, roughness: 0.9 });
    var bPostL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 2.05, 0.07), bpMat); bPostL.position.set(-0.62, 1.025, -0.02);
    var bPostR = new THREE.Mesh(new THREE.BoxGeometry(0.07, 2.05, 0.07), bpMat); bPostR.position.set(0.62, 1.025, -0.02);
    var bBacking = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.78, 0.05), bpMat); bBacking.position.set(0, 1.62, 0.0);
    var yardBoardFace = new THREE.Mesh(new THREE.PlaneGeometry(1.14, 0.70), new THREE.MeshStandardMaterial({ map: yardBoardTex, roughness: 0.85 }));
    yardBoardFace.position.set(0, 1.62, 0.03);
    boardGrp.add(bPostL, bPostR, bBacking, yardBoardFace);
    boardGrp.position.set(-3.35, 0.0, -8.6);
    boardGrp.rotation.y = Math.PI * 0.72;
    streetGroup.add(boardGrp);

    // Distant Bus #47 headlights sweeping behind the PO-2 fence on the wet road!
    var busBeamGrp = new THREE.Group();
    var busBeamMat = new THREE.MeshBasicMaterial({ color: 0xffd596, transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending });
    var busHeadL = new THREE.Mesh(new THREE.CircleGeometry(0.42, 14), busBeamMat); busHeadL.position.set(-0.85, 1.15, 0);
    var busHeadR = new THREE.Mesh(new THREE.CircleGeometry(0.42, 14), busBeamMat); busHeadR.position.set(0.85, 1.15, 0);
    busBeamGrp.add(busHeadL, busHeadR); busBeamGrp.position.set(-28, 0, -34.2);
    streetGroup.add(busBeamGrp);

    // Subtle swaying wet overhead wire
    var cablePts = [];
    for (var ci = 0; ci <= 12; ci++) {
      var ct = ci / 12;
      cablePts.push(new THREE.Vector3(-8.2 + ct * 16.4, 5.15 - Math.sin(ct * Math.PI) * 0.55, -10.5));
    }
    var swayCable = new THREE.Line(new THREE.BufferGeometry().setFromPoints(cablePts), new THREE.LineBasicMaterial({ color: 0x1e262b, transparent: true, opacity: 0.78 }));
    streetGroup.add(swayCable);

    // 3rd-floor window silhouette (vanishes when player stares)
    var silMat = new THREE.MeshBasicMaterial({ color: 0x090c0e, transparent: true, opacity: 0.75 });
    var winSilhouette = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 1.15), silMat);
    winSilhouette.position.set(8.12, 6.6, -16.0);
    winSilhouette.rotation.y = -Math.PI / 2;
    streetGroup.add(winSilhouette);

    // 3 front-facing GOST signs (single clean ОСТАНОВКА banner — no duplicate!)
    var postMat = new THREE.MeshStandardMaterial({ color: 0x454e52, roughness: 0.85, metalness: 0.35 });
    var bsGrp = new THREE.Group();
    var bsPost = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 2.6, 8), postMat); bsPost.position.y = 1.3;
    var bsPlate = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 0.04), new THREE.MeshStandardMaterial({ map: makeGostSignTex('bus'), roughness: 0.62 }));
    bsPlate.position.set(0, 2.38, 0);
    bsGrp.add(bsPost, bsPlate);
    bsGrp.position.set(-3.75, 0.0, -25.4); bsGrp.rotation.y = Math.PI;
    bsGrp.userData.propKey = 'sign_busstop';
    bsGrp.position.set(-3.1, 0.0, -32.2); streetGroup.add(bsGrp); ctx.placedProps.push(bsGrp);

    var neGrp = new THREE.Group();
    var nePost = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 2.4, 8), postMat); nePost.position.y = 1.2;
    var neDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.04, 24), new THREE.MeshStandardMaterial({ map: makeGostSignTex('noentry'), roughness: 0.62 }));
    neDisc.rotation.x = Math.PI / 2; neDisc.rotation.y = Math.PI; neDisc.position.set(0, 2.18, 0);
    neGrp.add(nePost, neDisc);
    neGrp.position.set(-1.35, 0.0, -20.8); neGrp.rotation.y = Math.PI;
    neGrp.userData.propKey = 'sign_noentry';
    streetGroup.add(neGrp); ctx.placedProps.push(neGrp);

    var gpPlate = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.44, 0.04), new THREE.MeshStandardMaterial({ map: makeGostSignTex('plate'), roughness: 0.58 }));
    gpPlate.position.set(-2.28, 2.26, -0.22); gpPlate.rotation.y = Math.PI;
    gpPlate.userData.propKey = 'sign_gagarina'; gpPlate.userData.isSupport = true;
    streetGroup.add(gpPlate); ctx.placedProps.push(gpPlate);

    // Single clean ОСТАНОВКА banner mounted cleanly above bus stop shelter roof
    var ostCv = document.createElement('canvas'); ostCv.width = 1024; ostCv.height = 192;
    var ox = ostCv.getContext('2d');
    ox.fillStyle = '#dde2e0'; ox.fillRect(0, 0, 1024, 192);
    ox.strokeStyle = '#24486b'; ox.lineWidth = 10; ox.strokeRect(10, 10, 1004, 172);
    ox.fillStyle = '#1b2a44'; ox.font = 'bold 116px "Courier New", monospace';
    ox.textAlign = 'center'; ox.textBaseline = 'middle';
    ox.fillText('ОСТАНОВКА', 512, 100);
    var ostTex = new THREE.CanvasTexture(ostCv); ostTex.encoding = THREE.sRGBEncoding;
    var ostSign = new THREE.Mesh(new THREE.PlaneGeometry(3.12, 0.56), new THREE.MeshStandardMaterial({ map: ostTex, roughness: 0.72 }));
    ostSign.position.set(-4.15, 2.76, -26.8); ostSign.rotation.y = Math.PI / 2;
    streetGroup.add(ostSign);

    // Slanted rain
    var rainCount = 420;
    var rainPos = new Float32Array(rainCount * 6);
    for (var i = 0; i < rainCount; i++) {
      var rx0 = (Math.random() - 0.5) * 14.0, ry0 = Math.random() * 7.2, rz0 = -Math.random() * 29.0;
      rainPos[i*6] = rx0; rainPos[i*6+1] = ry0; rainPos[i*6+2] = rz0;
      rainPos[i*6+3] = rx0 - 0.14; rainPos[i*6+4] = ry0 - 0.46; rainPos[i*6+5] = rz0;
    }
    var rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    var rainLines = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0x89a9ba, transparent: true, opacity: 0.24 }));
    streetGroup.add(rainLines);

    // Staged GLB props (SovietPanelKit roof cornice + PSX yard GLBs)
    var propJobs = [
      function() {
        ctx.loadGLBUrl('assets/models/SM_Roof_Cornice.glb', { tint: 0x6c7578 }).then(function(corn) {
          if (!corn) return;
          for (var cz = -28.8; cz <= 0.0; cz += 3.2) {
            var cL = corn.clone(); cL.position.set(-8.35, 14.1, cz); cL.rotation.y = Math.PI / 2;
            var cR = corn.clone(); cR.position.set(8.35, 14.1, cz); cR.rotation.y = -Math.PI / 2;
            streetGroup.add(cL, cR);
          }
        });
        ctx.placeGLBUrl(streetGroup, 'assets/models/yard_busstop.glb', 'yard_busstop', -5.8, 0.0, -32.2, Math.PI, 1.05, { pixelated: true, tint: 0xaabac2 });
        ctx.placeGLBUrl(streetGroup, 'assets/models/yard_garage.glb', 'yard_garage', -5.45, 0.0, -21.8, Math.PI / 2, 1.0, { pixelated: true, tint: 0x96a0a4 });
        ctx.placeGLBUrl(streetGroup, 'assets/models/yard_garage.glb', 'yard_garage', -5.45, 0.0, -18.0, Math.PI / 2, 1.0, { pixelated: true, tint: 0x8b959a });
      },
      function() {
        ctx.placeGLBUrl(streetGroup, 'assets/models/yard_kiosk.glb', 'yard_kiosk', 5.65, 0.0, -14.2, -Math.PI / 2, 1.0, { pixelated: true, tint: 0xa4aeb2 });
        ctx.placeGLBUrl(streetGroup, 'assets/models/yard_gas_arch.glb', 'yard_gas_arch', 0.0, 0.0, -11.4, 0, 1.24, { pixelated: true, tint: 0xb8a268 });
        ctx.placeGLBUrl(streetGroup, 'assets/models/yard_gas_straight.glb', 'yard_gas_straight', -8.05, 0.0, -9.2, Math.PI / 2, 1.0, { pixelated: true, tint: 0xb09c64 });
        ctx.placeGLBUrl(streetGroup, 'assets/models/yard_gas_straight.glb', 'yard_gas_straight', 8.05, 0.0, -22.2, Math.PI / 2, 1.0, { pixelated: true, tint: 0xb09c64 });
      },
      function() {
        ctx.placeGLBUrl(streetGroup, 'assets/models/waste_container.glb', 'waste_container', -6.35, 0.0, -5.8, Math.PI / 2, 1.0, { pixelated: true, tint: 0x889894 });
        ctx.placeGLBUrl(streetGroup, 'assets/models/bench_concrete.glb', 'bench_concrete', -2.45, 0.0, -1.65, 0, 1.0, { pixelated: true, tint: 0xaab4b2 });
        ctx.placeGLBUrl(streetGroup, 'assets/models/bench_concrete.glb', 'bench_concrete', 2.65, 0.0, -2.55, -Math.PI / 2, 1.0, { pixelated: true, tint: 0xa8b2b0 });
        ctx.placeGLBUrl(streetGroup, 'assets/models/tire_planters.glb', 'tire_planters', 3.45, 0.0, -6.4, 0.35, 1.0, { pixelated: true, tint: 0xa2aca6 });
        ctx.placeGLBUrl(streetGroup, 'assets/models/tire_planters.glb', 'tire_planters', -4.25, 0.0, -10.8, -0.5, 1.0, { pixelated: true, tint: 0x9ea8a2 });
        ctx.placeGLBUrl(streetGroup, 'assets/models/jersey_barrier.glb', 'jersey_barrier', -3.2, 0.0, -28.6, 0, 1.0, { pixelated: true, tint: 0xb0b6b8 });
        ctx.placeGLBUrl(streetGroup, 'assets/models/jersey_barrier.glb', 'jersey_barrier', 0.0, 0.0, -28.6, 0, 1.0, { pixelated: true, tint: 0xaab0b2 });
        ctx.placeGLBUrl(streetGroup, 'assets/models/jersey_barrier.glb', 'jersey_barrier', 3.2, 0.0, -28.6, 0, 1.0, { pixelated: true, tint: 0xb2b8ba });
      },
      function() {
        ctx.placeGLBUrl(streetGroup, 'assets/models/yard_carpet.glb', 'yard_carpet', 4.95, 0.0, -7.6, Math.PI / 2, 0.92, { pixelated: true, tint: 0x8e9a96 });
        ctx.placeGLBUrl(streetGroup, 'assets/models/yard_pullup.glb', 'yard_pullup', 5.25, 0.0, -3.9, Math.PI / 2, 0.95, { pixelated: true, tint: 0x909ea0 });
        [[-3.95, -24.0], [3.95, -9.8]].forEach(function(lp) {
          ctx.placeGLBUrl(streetGroup, 'assets/models/yard_lamp.glb', 'yard_lamp', lp[0], 0.0, lp[1], lp[0] < 0 ? -Math.PI / 2 : Math.PI / 2, 0.72, { pixelated: true, tint: 0x98a0a4 });
        });
        // Real balconies across upper stories!
        [3.35, 6.05, 8.75].forEach(function(by) {
          ctx.placeGLBUrl(streetGroup, 'assets/models/yard_balcony.glb', 'yard_balcony', -7.80, by, -7.2, Math.PI / 2, 1.0, { pixelated: true, tint: 0x8c969a, ground: false });
          ctx.placeGLBUrl(streetGroup, 'assets/models/yard_balcony.glb', 'yard_balcony', 7.80, by, -22.8, -Math.PI / 2, 1.0, { pixelated: true, tint: 0x8c969a, ground: false });
        });
      }
    ];

    function applyPTShift() {
      kioskWinMat.map = kioskTexDark;
      kioskWinMat.emissiveMap = kioskTexDark;
      kioskWinMat.emissiveIntensity = 0.05;
      kioskWinMat.needsUpdate = true;
      kioskLight.intensity = 0.10;
      kioskCone.visible = false;
      if (lyudaModel) lyudaModel.visible = false;
      if (cashRegModel) cashRegModel.visible = false;
      yardBoardFace.material.map = yardBoardShiftTex;
      yardBoardFace.material.needsUpdate = true;
    }

    function resetVisuals() {
      kioskWinMat.map = kioskTexLit;
      kioskWinMat.emissiveMap = kioskTexLit;
      kioskWinMat.emissiveIntensity = 0.68;
      kioskWinMat.needsUpdate = true;
      kioskLight.intensity = 2.4;
      kioskCone.visible = true;
      if (lyudaModel) lyudaModel.visible = true;
      if (cashRegModel) cashRegModel.visible = true;
      yardBoardFace.material.map = yardBoardTex;
      yardBoardFace.material.needsUpdate = true;
      winSilhouette.visible = true;
    }

    function update(t, dt, state, player) {
      var arr = rainGeo.attributes.position.array;
      for (var ri = 0; ri < rainCount; ri++) {
        var i6 = ri * 6;
        arr[i6 + 1] -= dt * 9.5;
        arr[i6 + 4] -= dt * 9.5;
        if (arr[i6 + 1] < 0) {
          var ny = 7.2;
          arr[i6 + 1] = ny;
          arr[i6 + 4] = ny - 0.46;
        }
      }
      rainGeo.attributes.position.needsUpdate = true;
      swayCable.rotation.x = Math.sin(t * 0.9) * 0.015;

      // Occasional slow distant headlight sweep behind the PO-2 fence
      var cycle = t % 24.0;
      if (cycle > 12.0 && cycle < 21.0) {
        var p = (cycle - 12.0) / 9.0;
        busBeamGrp.position.x = -26.0 + p * 52.0;
        busBeamMat.opacity = Math.sin(p * Math.PI) * 0.62;
      } else {
        busBeamMat.opacity = 0.0;
      }

      if (player.z < -8.0 && Math.sin(player.yaw) < -0.45 && winSilhouette.visible) {
        winSilhouette.visible = false;
      }
    }

    return {
      group: streetGroup,
      propJobs: propJobs,
      applyPTShift: applyPTShift,
      resetVisuals: resetVisuals,
      update: update
    };
  }

  global.STERTY_YARD = { build: build };
})(window);
