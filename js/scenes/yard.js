/* СТЁРТЫЙ — Акт I: js/scenes/yard.js
 * Real stripped 1K-JPG ambientCG PBR maps:
 *  - asphalt025c -> yard/road base (#8f9aa0, repeat 10x14)
 *  - concrete002 -> panelka facades (#8b959a, POT 1024x1024)
 *  - concrete029 -> porch/plinth/stairs (#7f888c, matte 0.80)
 *  - concrete026 -> sidewalks/curbs (#747c78 muted tint)
 * Preserves all 9 v8 screenshot fixes, 3 front-facing GOST signs, Lyuda kiosk 23:41 + P.T. shift,
 * Bus #47 headlights, swaying wire, 3rd-floor silhouette, and Fresnel light cones (0 if in frag).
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
      cx.fillStyle = 'rgba(26,24,28,0.88)';
      cx.beginPath(); cx.arc(540, 255, 64, 0, Math.PI * 2); cx.fill();
      cx.beginPath(); cx.moveTo(415, 510); cx.quadraticCurveTo(435, 330, 540, 322);
      cx.quadraticCurveTo(645, 330, 665, 510); cx.closePath(); cx.fill();
      cx.fillStyle = '#3a2d20'; cx.fillRect(0, 445, 1024, 195);
      cx.fillStyle = '#5c4630'; cx.fillRect(0, 445, 1024, 18);
      for (var bi = 0; bi < 8; bi++) {
        var bx = 75 + bi * 112;
        if (bi === 4 || bi === 5) continue;
        cx.fillStyle = (bi % 2 === 0) ? '#263a28' : '#4a2e1d';
        cx.fillRect(bx, 355 + (bi % 3) * 14, 34, 92 - (bi % 3) * 14);
        cx.fillRect(bx + 10, 328 + (bi % 3) * 14, 14, 28);
      }
      cx.fillStyle = '#ece5d4'; cx.fillRect(190, 405, 88, 120);
      cx.fillStyle = '#1d1b18'; cx.font = 'bold 20px monospace'; cx.fillText('23:41', 202, 442);
      cx.font = '12px monospace'; cx.fillText('ПИВО/ВОД', 198, 466); cx.fillText('ЧЕК №14', 202, 488);
    } else {
      cx.fillStyle = '#0e1317'; cx.fillRect(0, 0, 1024, 640);
      cx.fillStyle = '#1a2126'; cx.fillRect(0, 445, 1024, 195);
      cx.fillStyle = 'rgba(220,210,190,0.45)'; cx.fillRect(190, 415, 88, 110);
      cx.fillStyle = '#161614'; cx.font = 'bold 18px monospace'; cx.fillText('23:41', 204, 452);
    }
    cx.strokeStyle = '#1c2022'; cx.lineWidth = 24; cx.strokeRect(0, 0, 1024, 640);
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

  function build(ctx) {
    var scene = ctx.scene;
    var bundle = ctx.bundle;
    var streetGroup = new THREE.Group();
    streetGroup.name = 'YARD_GROUP';
    scene.add(streetGroup);

    // Real stripped 1K-JPG PBR maps (ambientCG CC0)
    var asphaltPBR = ctx.loadPBR('assets/textures/asphalt025c', { rx: 10, ry: 14, hasAO: true });
    var facadePBR  = ctx.loadPBR('assets/textures/concrete002', { rx: 3, ry: 2, hasAO: false });
    var walkPBR    = ctx.loadPBR('assets/textures/concrete026', { rx: 2, ry: 12, hasAO: false });
    var porchPBR   = ctx.loadPBR('assets/textures/concrete029', { rx: 2, ry: 2, hasAO: true });

    // Road / courtyard wet matte asphalt (#8f9aa0, repeat 10x14)
    var roadGeo = new THREE.PlaneGeometry(20, 38);
    roadGeo.setAttribute('uv2', new THREE.BufferAttribute(roadGeo.attributes.uv.array, 2));
    var roadMat = new THREE.MeshStandardMaterial({
      color: 0x8f9aa0,
      map: asphaltPBR.map,
      normalMap: asphaltPBR.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: asphaltPBR.roughnessMap,
      aoMap: asphaltPBR.aoMap,
      aoMapIntensity: 0.55,
      roughness: 0.78,
      metalness: 0.04
    });
    var roadMesh = new THREE.Mesh(roadGeo, roadMat);
    roadMesh.rotation.x = -Math.PI / 2;
    roadMesh.position.set(0, 0.0, -17.5);
    streetGroup.add(roadMesh);

    // Subtle organic dark rain puddles (NO sharp circular yellow plastic blobs)
    var puddleMat = new THREE.MeshStandardMaterial({
      color: 0x10181f, roughness: 0.18, metalness: 0.14, transparent: true, opacity: 0.36,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1
    });
    [[-1.1, -3.6, 2.2, 1.3, 0.2], [1.4, -8.4, 2.6, 1.4, -0.35], [-1.3, -15.2, 2.4, 1.2, 0.4], [0.8, -23.0, 2.8, 1.6, -0.15]].forEach(function(pd) {
      var pm = new THREE.Mesh(new THREE.CircleGeometry(1, 20), puddleMat);
      pm.rotation.x = -Math.PI / 2; pm.rotation.z = pd[4];
      pm.scale.set(pd[2], pd[3], 1); pm.position.set(pd[0], 0.008, pd[1]);
      streetGroup.add(pm);
    });

    // Sidewalks & curbs near ground — Concrete026 muted #747c78 to suppress bright green moss
    var walkMat = new THREE.MeshStandardMaterial({
      color: 0x747c78,
      map: walkPBR.map,
      normalMap: walkPBR.normalMap,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughnessMap: walkPBR.roughnessMap,
      roughness: 0.86,
      metalness: 0.0
    });
    var walkL = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.12, 36), walkMat);
    walkL.position.set(-7.6, 0.06, -17.5);
    var walkR = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.12, 36), walkMat);
    walkR.position.set(7.6, 0.06, -17.5);
    streetGroup.add(walkL, walkR);

    // Porch concrete slab & plinth — Concrete029 (#7f888c, matte 0.80)
    var porchGeo = new THREE.BoxGeometry(4.2, 0.09, 2.1);
    porchGeo.setAttribute('uv2', new THREE.BufferAttribute(porchGeo.attributes.uv.array, 2));
    var porchMat = new THREE.MeshStandardMaterial({
      color: 0x7f888c,
      map: porchPBR.map,
      normalMap: porchPBR.normalMap,
      normalScale: new THREE.Vector2(0.7, 0.7),
      roughnessMap: porchPBR.roughnessMap,
      aoMap: porchPBR.aoMap,
      aoMapIntensity: 0.5,
      roughness: 0.80,
      metalness: 0.02
    });
    var porchSlab = new THREE.Mesh(porchGeo, porchMat);
    porchSlab.position.set(0.0, 0.045, -1.05);
    streetGroup.add(porchSlab);

    // Entrance canopy + Fresnel light cone (0 if in frag shader)
    var canopy = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.16, 1.9), new THREE.MeshStandardMaterial({ color: 0x192124, roughness: 0.86, metalness: 0.12 }));
    canopy.position.set(0.0, 2.95, -0.95);
    var porchBulb = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 0.18), new THREE.MeshBasicMaterial({ color: 0xffc67c }));
    porchBulb.position.set(0.0, 2.83, -0.95);
    var porchHalo = ctx.makeHaloMesh(0xffa94c, 1.8, 0.28);
    porchHalo.position.set(0.0, 2.75, -0.98); porchHalo.rotation.y = Math.PI;
    var porchCone = ctx.makeLightCone(0xffb466, 0.22, 1.75, 2.8, 0.09);
    porchCone.position.set(0.0, 1.42, -0.95);
    streetGroup.add(canopy, porchBulb, porchHalo, porchCone);

    // SovietPanelKit modules with rare emissive lit windows (15%)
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
        if (wi === 5 || wi === 13 || wi === 22 || wi === 33) gm = litGlassWarmMat;
        else if (wi === 19 || wi === 29) gm = litGlassCoolMat;
        else if (wi === 37) gm = litGlassWarmSoftMat;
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

    for (var bz = -32.0; bz <= 0.0; bz += 3.2) {
      addKitClone(kitPlinth, -8.35, 0.0, bz, Math.PI / 2, false);
      addKitClone((Math.abs(Math.round(bz)) % 2 === 0) ? kitWin : kitWinD, -8.35, 0.6, bz, Math.PI / 2, true);
      addKitClone(kitWinD, -8.35, 3.3, bz, Math.PI / 2, true);
      if (bz === -19.2 || bz === -9.6) addKitClone(kitAC, -8.28, 2.4, bz + 1.1, Math.PI / 2, false);

      addKitClone(kitPlinth, 8.35, 0.0, bz, -Math.PI / 2, false);
      addKitClone((Math.abs(Math.round(bz)) % 2 === 1) ? kitWin : kitWinD, 8.35, 0.6, bz, -Math.PI / 2, true);
      addKitClone(kitWin, 8.35, 3.3, bz, -Math.PI / 2, true);
      if (bz === -16.0 || bz === -6.4) addKitClone(kitAC, 8.28, 2.5, bz + 1.6, -Math.PI / 2, false);
    }
    for (var bx = -6.4; bx <= 6.4; bx += 3.2) {
      addKitClone((Math.abs(Math.round(bx)) % 2 === 0) ? kitWinD : kitWin, bx, 0.6, -33.6, 0, true);
      addKitClone(kitWin, bx, 3.3, -33.6, 0, true);
    }
    for (var fx = -6.4; fx <= 6.4; fx += 3.2) {
      if (Math.abs(fx) >= 3.0) addKitClone(kitWinD, fx, 3.2, -0.05, Math.PI, false);
    }

    // Panelka facade & corner seals — Concrete002 POT 1024x1024 (#8b959a)
    var facadeMat = new THREE.MeshStandardMaterial({
      color: 0x8b959a,
      map: facadePBR.map,
      normalMap: facadePBR.normalMap,
      normalScale: new THREE.Vector2(0.82, 0.82),
      roughnessMap: facadePBR.roughnessMap,
      roughness: 0.90,
      metalness: 0.0
    });
    [[8.95, 3.25, -0.15], [-8.95, 3.25, -0.15], [8.95, 3.25, -33.65], [-8.95, 3.25, -33.65]].forEach(function(pos) {
      var cs = new THREE.Mesh(new THREE.BoxGeometry(2.4, 7.2, 2.4), facadeMat);
      cs.position.set(pos[0], pos[1], pos[2]); streetGroup.add(cs);
    });
    var entSealL = new THREE.Mesh(new THREE.BoxGeometry(8.6, 7.2, 0.36), facadeMat);
    entSealL.position.set(-5.48, 3.25, 0.24);
    var entSealR = new THREE.Mesh(new THREE.BoxGeometry(8.6, 7.2, 0.36), facadeMat);
    entSealR.position.set(5.48, 3.25, 0.24);
    var entSealTop = new THREE.Mesh(new THREE.BoxGeometry(2.60, 4.20, 0.36), facadeMat);
    entSealTop.position.set(0.0, 4.78, 0.32);
    streetGroup.add(entSealL, entSealR, entSealTop);

    // Curb streetlamps
    var poleMat = new THREE.MeshStandardMaterial({ color: 0x1a2125, roughness: 0.72, metalness: 0.38 });
    var bulbHeadMat = new THREE.MeshBasicMaterial({ color: 0xffc67d });
    [[-2.45, -14.8], [2.45, -7.8]].forEach(function(pt) {
      var dir = pt[0] < 0 ? 1 : -1;
      var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 4.75, 8), poleMat);
      pole.position.set(pt[0], 2.375, pt[1]);
      var arm = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.06, 0.07), poleMat);
      arm.position.set(pt[0] + dir * 0.43, 4.72, pt[1]);
      var lx = pt[0] + dir * 0.80;
      var head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 0.16), bulbHeadMat);
      head.position.set(lx, 4.66, pt[1]);
      var halo = ctx.makeHaloMesh(0xff9f44, 1.7, 0.30);
      halo.position.set(lx, 4.56, pt[1]); halo.rotation.y = Math.PI;
      var cone = ctx.makeLightCone(0xff9f44, 0.18, 2.0, 4.5, 0.065);
      cone.position.set(lx, 2.25, pt[1]);
      streetGroup.add(pole, arm, head, halo, cone);
    });

    // Lyuda's Kiosk 23:41 + P.T. dark shift
    var kioskTexLit = makeKioskWindowTex(true);
    var kioskTexDark = makeKioskWindowTex(false);
    var kioskWinMat = new THREE.MeshStandardMaterial({
      map: kioskTexLit, emissive: 0xffb862, emissiveMap: kioskTexLit, emissiveIntensity: 0.62, roughness: 0.38
    });
    var kioskWinMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.88), kioskWinMat);
    kioskWinMesh.position.set(4.42, 1.48, -14.2);
    kioskWinMesh.rotation.y = -Math.PI / 2;
    var kioskLight = new THREE.PointLight(0xffa44a, 2.2, 10.5, 1.8);
    kioskLight.position.set(3.85, 1.65, -14.2);
    var kioskCone = ctx.makeLightCone(0xffa850, 0.25, 1.55, 2.2, 0.085);
    kioskCone.position.set(3.82, 0.82, -14.2);
    streetGroup.add(kioskWinMesh, kioskLight, kioskCone);

    // Courtyard Bulletin Board (normal + P.T. loop-shifted crossed-out "НЕ ЗВОНИТЬ В КВ. 14")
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

    var yardBoardPost = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.0, 0.08), new THREE.MeshStandardMaterial({ color: 0x3b3d3c, roughness: 0.9 }));
    yardBoardPost.position.set(-3.35, 1.0, -8.6);
    var yardBoardFace = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.72, 0.06), new THREE.MeshStandardMaterial({ map: yardBoardTex, roughness: 0.85 }));
    yardBoardFace.position.set(-3.35, 1.62, -8.56);
    yardBoardFace.rotation.y = Math.PI * 0.72;
    streetGroup.add(yardBoardPost, yardBoardFace);

    // Distant Bus #47 headlights sweeping through fog at z = -31.8
    var busBeamGrp = new THREE.Group();
    var busBeamMat = new THREE.MeshBasicMaterial({ color: 0xffd596, transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending });
    var busHeadL = new THREE.Mesh(new THREE.CircleGeometry(0.32, 14), busBeamMat); busHeadL.position.set(-0.7, 1.05, 0);
    var busHeadR = new THREE.Mesh(new THREE.CircleGeometry(0.32, 14), busBeamMat); busHeadR.position.set(0.7, 1.05, 0);
    busBeamGrp.add(busHeadL, busHeadR); busBeamGrp.position.set(-14, 0, -31.8);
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
    winSilhouette.position.set(8.12, 3.85, -16.0);
    winSilhouette.rotation.y = -Math.PI / 2;
    streetGroup.add(winSilhouette);

    // 3 front-facing GOST signs (5.12 / 3.1 / УЛ. ГАГАРИНА · ДОМ 14 · ПОДЪЕЗД 4)
    var postMat = new THREE.MeshStandardMaterial({ color: 0x454e52, roughness: 0.85, metalness: 0.35 });
    var bsGrp = new THREE.Group();
    var bsPost = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 2.6, 8), postMat);
    bsPost.position.y = 1.3;
    var bsPlate = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 0.04), new THREE.MeshStandardMaterial({ map: makeGostSignTex('bus'), roughness: 0.62 }));
    bsPlate.position.set(0, 2.38, 0);
    bsGrp.add(bsPost, bsPlate);
    bsGrp.position.set(-3.75, 0.0, -25.4); bsGrp.rotation.y = Math.PI;
    bsGrp.userData.propKey = 'sign_busstop';
    streetGroup.add(bsGrp); ctx.placedProps.push(bsGrp);

    var neGrp = new THREE.Group();
    var nePost = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 2.4, 8), postMat);
    nePost.position.y = 1.2;
    var neDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.04, 24), new THREE.MeshStandardMaterial({ map: makeGostSignTex('noentry'), roughness: 0.62 }));
    neDisc.rotation.x = Math.PI / 2; neDisc.rotation.y = Math.PI;
    neDisc.position.set(0, 2.18, 0);
    neGrp.add(nePost, neDisc);
    neGrp.position.set(-1.35, 0.0, -20.8); neGrp.rotation.y = Math.PI;
    neGrp.userData.propKey = 'sign_noentry';
    streetGroup.add(neGrp); ctx.placedProps.push(neGrp);

    var gpPlate = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.44, 0.04), new THREE.MeshStandardMaterial({ map: makeGostSignTex('plate'), roughness: 0.58 }));
    gpPlate.position.set(-2.28, 2.26, -0.22); gpPlate.rotation.y = Math.PI;
    gpPlate.userData.propKey = 'sign_gagarina'; gpPlate.userData.isSupport = true;
    streetGroup.add(gpPlate); ctx.placedProps.push(gpPlate);

    // Stop #47 crisp ОСТАНОВКА banner
    var ostCv = document.createElement('canvas'); ostCv.width = 1024; ostCv.height = 192;
    var ox = ostCv.getContext('2d');
    ox.fillStyle = '#dde2e0'; ox.fillRect(0, 0, 1024, 192);
    ox.strokeStyle = '#24486b'; ox.lineWidth = 10; ox.strokeRect(10, 10, 1004, 172);
    ox.fillStyle = '#1b2a44'; ox.font = 'bold 116px "Courier New", monospace';
    ox.textAlign = 'center'; ox.textBaseline = 'middle';
    ox.fillText('ОСТАНОВКА', 512, 100);
    var ostTex = new THREE.CanvasTexture(ostCv); ostTex.encoding = THREE.sRGBEncoding;
    var ostSign = new THREE.Mesh(new THREE.PlaneGeometry(3.12, 0.56), new THREE.MeshStandardMaterial({ map: ostTex, roughness: 0.72 }));
    ostSign.position.set(-4.08, 2.38, -28.0); ostSign.rotation.y = Math.PI / 2;
    streetGroup.add(ostSign);

    // Slanted rain
    var rainCount = 420;
    var rainPos = new Float32Array(rainCount * 6);
    for (var i = 0; i < rainCount; i++) {
      var rx0 = (Math.random() - 0.5) * 6.8, ry0 = Math.random() * 6.6, rz0 = -Math.random() * 25.0;
      rainPos[i*6] = rx0; rainPos[i*6+1] = ry0; rainPos[i*6+2] = rz0;
      rainPos[i*6+3] = rx0 - 0.14; rainPos[i*6+4] = ry0 - 0.46; rainPos[i*6+5] = rz0;
    }
    var rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    var rainLines = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0x89a9ba, transparent: true, opacity: 0.25 }));
    streetGroup.add(rainLines);

    // Staged GLB props from assets/models/ (individual try/catch, zero freeze)
    var propJobs = [
      function() {
        ctx.placeGLBUrl(streetGroup, 'assets/models/yard_busstop.glb', 'yard_busstop', -5.45, 0.0, -28.0, Math.PI / 2, 1.0, { pixelated: true, tint: 0x9eb0b8 });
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
        ctx.placeGLBUrl(streetGroup, 'assets/models/yard_trash.glb', 'yard_trash', -6.35, 0.0, -5.8, Math.PI / 2, 1.0, { pixelated: true, tint: 0x808e8a });
        var darkBottleOpts = { tint: 0x263428, onMesh: function(m) { m.material = new THREE.MeshStandardMaterial({ color: 0x243326, roughness: 0.34, metalness: 0.08 }); } };
        var darkCanOpts = { tint: 0x5c4636, onMesh: function(m) { m.material = new THREE.MeshStandardMaterial({ color: 0x564234, roughness: 0.72, metalness: 0.38 }); } };
        var darkPackOpts = { ground: false, tint: 0x625a50, onMesh: function(m) { m.material = new THREE.MeshStandardMaterial({ color: 0x5d564c, roughness: 0.88, metalness: 0.0 }); } };
        var darkCupOpts = { ground: false, tint: 0x414e52, onMesh: function(m) { m.material = new THREE.MeshStandardMaterial({ color: 0x3f4c50, roughness: 0.36, metalness: 0.12 }); } };
        ctx.placeGLBUrl(streetGroup, 'assets/models/din_bottle.glb', 'din_bottle', -5.45, 0.0, -5.05, 0.4, 1.05, darkBottleOpts);
        ctx.placeGLBUrl(streetGroup, 'assets/models/din_can.glb', 'din_can', -5.28, 0.0, -5.32, -0.7, 1.05, darkCanOpts);
        ctx.placeGLBUrl(streetGroup, 'assets/models/yard_bench.glb', 'yard_bench', -2.45, 0.0, -1.65, 0, 1.0, { pixelated: true, tint: 0x9aa6a2 });
        ctx.placeGLBUrl(streetGroup, 'assets/models/din_sigs.glb', 'din_sigs', -2.18, 0.45, -1.62, 0.25, 1.0, darkPackOpts);
        ctx.placeGLBUrl(streetGroup, 'assets/models/yard_bench.glb', 'yard_bench', 2.65, 0.0, -2.55, -Math.PI / 2, 1.0, { pixelated: true, tint: 0x9aa4a0 });
        ctx.placeGLBUrl(streetGroup, 'assets/models/din_glass.glb', 'din_glass', 2.62, 0.45, -2.18, 0.1, 1.05, darkCupOpts);
      },
      function() {
        ctx.placeGLBUrl(streetGroup, 'assets/models/yard_carpet.glb', 'yard_carpet', 4.95, 0.0, -7.6, Math.PI / 2, 0.92, { pixelated: true, tint: 0x8e9a96 });
        ctx.placeGLBUrl(streetGroup, 'assets/models/yard_pullup.glb', 'yard_pullup', 5.25, 0.0, -3.9, Math.PI / 2, 0.95, { pixelated: true, tint: 0x909ea0 });
        [[-3.95, -24.5], [3.95, -9.8]].forEach(function(lp) {
          ctx.placeGLBUrl(streetGroup, 'assets/models/yard_lamp.glb', 'yard_lamp', lp[0], 0.0, lp[1], lp[0] < 0 ? -Math.PI / 2 : Math.PI / 2, 0.72, { pixelated: true, tint: 0x98a0a4 });
        });
        ctx.placeGLBUrl(streetGroup, 'assets/models/yard_balcony.glb', 'yard_balcony', -7.80, 3.35, -7.2, Math.PI / 2, 1.0, { pixelated: true, tint: 0x8c969a, ground: false });
        ctx.placeGLBUrl(streetGroup, 'assets/models/yard_balcony.glb', 'yard_balcony', 7.80, 3.35, -22.8, -Math.PI / 2, 1.0, { pixelated: true, tint: 0x8c969a, ground: false });
      }
    ];

    function applyPTShift() {
      kioskWinMat.map = kioskTexDark;
      kioskWinMat.emissiveMap = kioskTexDark;
      kioskWinMat.emissiveIntensity = 0.06;
      kioskWinMat.needsUpdate = true;
      kioskLight.intensity = 0.12;
      kioskCone.visible = false;
      yardBoardFace.material.map = yardBoardShiftTex;
      yardBoardFace.material.needsUpdate = true;
    }

    function resetVisuals() {
      kioskWinMat.map = kioskTexLit;
      kioskWinMat.emissiveMap = kioskTexLit;
      kioskWinMat.emissiveIntensity = 0.62;
      kioskWinMat.needsUpdate = true;
      kioskLight.intensity = 2.2;
      kioskCone.visible = true;
      yardBoardFace.material.map = yardBoardTex;
      yardBoardFace.material.needsUpdate = true;
      winSilhouette.visible = true;
    }

    function update(t, dt, state, player) {
      // Rain animation
      var arr = rainGeo.attributes.position.array;
      for (var ri = 0; ri < rainCount; ri++) {
        var i6 = ri * 6;
        arr[i6 + 1] -= dt * 9.5;
        arr[i6 + 4] -= dt * 9.5;
        if (arr[i6 + 1] < 0) {
          var ny = 6.6;
          arr[i6 + 1] = ny;
          arr[i6 + 4] = ny - 0.46;
        }
      }
      rainGeo.attributes.position.needsUpdate = true;

      // Overhead wire sway
      swayCable.rotation.x = Math.sin(t * 0.9) * 0.015;

      // Bus #47 distant headlights sweep (periodic every 28s)
      var cycle = t % 28.0;
      if (cycle > 18.0 && cycle < 25.0) {
        var p = (cycle - 18.0) / 7.0;
        busBeamGrp.position.x = -14.0 + p * 28.0;
        busBeamMat.opacity = Math.sin(p * Math.PI) * 0.48;
      } else {
        busBeamMat.opacity = 0.0;
      }

      // 3rd-floor silhouette vanishes if player stares towards it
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
