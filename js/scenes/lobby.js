/* СТЁРТЫЙ — Акт I: js/scenes/lobby.js
 * Lobby interior with real stripped 1K-JPG PBR maps:
 *  - concrete002 -> lobby ceiling (#7c8682, POT 1024x1024)
 *  - concrete029 -> stairs & landings (#888f92, matte 0.80)
 * Mailboxes 12/13/15 (#14 note), SM_RotaryPhone / UVB-76 beat, fuse box I↑·II↓·III↑,
 * elevator 07 -> 01, [C] flash stun 2.2s + chalk reveal КВ. 14, crouch [Q] noiseLevel,
 * eraser_final_v2.glb loader path with fallback to packed bundle_inline.json eraser.
 */
(function(global) {
  'use strict';

  function build(ctx) {
    var scene = ctx.scene;
    var bundle = ctx.bundle;

    var lobbyFluoroMats = [];
    var sovTileTex = ctx.makeDataTex(bundle.sov_tile, 4, 3, true);
    var sovGreenTex = ctx.makeDataTex(bundle.sov_wall_green, 3, 1, true);
    var stuccoTex = ctx.makeDataTex(bundle.stucco_diff, 3, 2, true);

    var ceilPBR = ctx.loadPBR('assets/textures/concrete002', { rx: 3, ry: 3, hasAO: false });
    var landingPBR = ctx.loadPBR('assets/textures/concrete029', { rx: 2, ry: 2, hasAO: true });

    var lobbyGroup = ctx.decodePackedModel(bundle.lobby, {
      tint: 0x6f7f7c,
      doubleSide: true,
      onMaterial: function(m, params) {
        if (m.n === 'PSX_glass') {
          params.transparent = true; params.opacity = 0.22; params.roughness = 0.22;
          params.color = new THREE.Color(0x4c6f78);
        }
        if (m.n === 'PSX_wall') {
          params.color = new THREE.Color(0x3a4645);
          params.roughness = 0.94;
          params.metalness = 0.02;
        }
        if (m.n === 'PSX_trim' || m.n === 'PSX_stone') {
          params.color = new THREE.Color(0x465250);
          params.roughness = 0.92;
          params.metalness = 0.04;
        }
        if (m.n === 'PSX_tile') {
          params.color = new THREE.Color(0x525d5b);
          params.roughness = 0.88;
        }
        if (m.n === 'PSX_green') {
          params.emissive = new THREE.Color(0x284840);
          params.emissiveIntensity = 0.14;
        }
        if (m.n === 'PSX_paper') {
          params.color = new THREE.Color(0x4a5250);
          params.roughness = 0.94;
        }
        if (m.n === 'PSX_mail' || m.n === 'PSX_metal') {
          params.color = new THREE.Color(0x4a5454);
          params.roughness = 0.68;
          params.metalness = 0.22;
        }
        if (m.n === 'PSX_light' || m.n === 'PSX_dim') {
          params.emissive = new THREE.Color(0x88c2b8);
          params.emissiveIntensity = m.n === 'PSX_light' ? 0.90 : 0.22;
        }
      },
      onMesh: function(mesh, nd) {
        var nm = nd.n || '';
        if (nm.indexOf('07_GlazedAutomaticDoorFacade') === 0 && (mesh.userData.matName === 'PSX_glass' || mesh.userData.matName === 'PSX_metal' || mesh.userData.matName === 'PSX_paper')) mesh.visible = false;
        if (nm.indexOf('08_ElevatorDoorFrame') === 0 && (mesh.userData.matName === 'PSX_mail' || mesh.userData.matName === 'PSX_dark')) mesh.visible = false;
        if (nm.indexOf('15_BronzeTwinFluorescent') === 0 && mesh.userData.matName === 'PSX_light') lobbyFluoroMats.push(mesh.material);
      }
    });
    lobbyGroup.position.set(-1.2, 0.0, 2.4);
    lobbyGroup.name = 'LOBBY_GROUP';
    scene.add(lobbyGroup);

    // Real Concrete002 POT ceiling (#7c8682)
    var ceilMat = new THREE.MeshStandardMaterial({
      color: 0x7c8682,
      map: ceilPBR.map,
      normalMap: ceilPBR.normalMap,
      normalScale: new THREE.Vector2(0.7, 0.7),
      roughnessMap: ceilPBR.roughnessMap,
      roughness: 0.94,
      metalness: 0.0
    });
    lobbyGroup.traverse(function(ch) {
      if (ch.isMesh && ch.position.y > 2.8 && ch.material) {
        ch.material = ceilMat;
      }
    });

    // Back wall upper stucco + lower Soviet green wainscot
    var backWallUpper = new THREE.Mesh(
      new THREE.BoxGeometry(6.28, 1.90, 0.16),
      new THREE.MeshStandardMaterial({ map: stuccoTex, color: 0x3a4645, roughness: 0.96, metalness: 0.0, side: THREE.DoubleSide })
    );
    backWallUpper.position.set(-1.2, 2.26, 4.82);
    var backWallLower = new THREE.Mesh(
      new THREE.BoxGeometry(6.28, 1.26, 0.16),
      new THREE.MeshStandardMaterial({ map: sovGreenTex, color: 0x31433e, roughness: 0.94, metalness: 0.0, side: THREE.DoubleSide })
    );
    backWallLower.position.set(-1.2, 0.70, 4.82);
    scene.add(backWallUpper, backWallLower);

    // Floor tile strip + Concrete029 landing (#888f92, matte 0.80)
    var tileStrip = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 4.4),
      new THREE.MeshStandardMaterial({ map: sovTileTex, color: 0x4b5856, roughness: 0.90, metalness: 0.02, transparent: true, opacity: 0.56 })
    );
    tileStrip.rotation.x = -Math.PI / 2;
    tileStrip.position.set(-1.2, 0.083, 2.4);
    scene.add(tileStrip);

    var landGeo = new THREE.PlaneGeometry(2.2, 1.6);
    landGeo.setAttribute('uv2', new THREE.BufferAttribute(landGeo.attributes.uv.array, 2));
    var landMesh = new THREE.Mesh(landGeo, new THREE.MeshStandardMaterial({
      color: 0x626b6d, map: landingPBR.map, normalMap: landingPBR.normalMap,
      roughnessMap: landingPBR.roughnessMap, aoMap: landingPBR.aoMap, aoMapIntensity: 0.45,
      roughness: 0.80, metalness: 0.0
    }));
    landMesh.rotation.x = -Math.PI / 2;
    landMesh.position.set(0.0, 0.085, 1.1);
    scene.add(landMesh);

    // Stair door (ЛЕСТНИЦА ↑)
    var trimTex = ctx.makeDataTex(bundle.lobby.im[4], 3, 1, true);
    var stairDoorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.26, 2.24, 0.06), new THREE.MeshStandardMaterial({ map: trimTex, color: 0x4a4c47, roughness: 0.88, metalness: 0.08 }));
    stairDoorFrame.position.set(-1.2, 1.20, 4.71);
    var stairDoorLeaf = new THREE.Mesh(new THREE.BoxGeometry(1.06, 2.08, 0.05), new THREE.MeshStandardMaterial({ color: 0x1d272a, roughness: 0.90, metalness: 0.08 }));
    stairDoorLeaf.position.set(-1.2, 1.12, 4.655);
    var stairHandle = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.03, 0.05), new THREE.MeshStandardMaterial({ color: 0x626b69, roughness: 0.5, metalness: 0.6 }));
    stairHandle.position.set(-0.82, 1.06, 4.615);
    scene.add(stairDoorFrame, stairDoorLeaf, stairHandle);

    var stSignC = document.createElement('canvas'); stSignC.width = 160; stSignC.height = 44;
    var stCtx = stSignC.getContext('2d');
    stCtx.fillStyle = '#1b2427'; stCtx.fillRect(0, 0, 160, 44);
    stCtx.strokeStyle = '#5a6866'; stCtx.lineWidth = 3; stCtx.strokeRect(2, 2, 156, 40);
    stCtx.fillStyle = '#b9c6c2'; stCtx.font = 'bold 20px monospace';
    stCtx.textAlign = 'center'; stCtx.textBaseline = 'middle';
    stCtx.fillText('ЛЕСТНИЦА ↑', 80, 23);
    var stSign = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.15), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(stSignC) }));
    stSign.position.set(-1.2, 2.52, 4.66); stSign.rotation.y = Math.PI;
    scene.add(stSign);

    // Mailboxes labeled 12, 13, 15 (14 missing/ajar)
    var mbCv = document.createElement('canvas'); mbCv.width = 256; mbCv.height = 128;
    var mbx = mbCv.getContext('2d');
    mbx.fillStyle = '#2d3b42'; mbx.fillRect(0, 0, 256, 128);
    mbx.strokeStyle = '#627078'; mbx.lineWidth = 4;
    [0, 64, 128, 192].forEach(function(xx) { mbx.strokeRect(xx + 4, 12, 56, 104); });
    mbx.fillStyle = '#e0e6e4'; mbx.font = 'bold 22px monospace'; mbx.textAlign = 'center';
    mbx.fillText('12', 32, 46); mbx.fillText('13', 96, 46);
    mbx.fillStyle = '#d45848'; mbx.fillText('14', 160, 46);
    mbx.fillStyle = '#e0e6e4'; mbx.fillText('15', 224, 46);
    var mbTex = new THREE.CanvasTexture(mbCv); mbTex.encoding = THREE.sRGBEncoding;
    var mbPlate = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 0.56), new THREE.MeshStandardMaterial({ map: mbTex, roughness: 0.72, metalness: 0.25 }));
    mbPlate.position.set(-2.85, 1.38, 0.36);
    scene.add(mbPlate);

    // PODYEZD_PSX modular lobby dressing (single shared atlas)
    var podAtlasTex = ctx.makeDataTex(bundle.pod.atlas, 1, 1, true);
    var podMat = new THREE.MeshStandardMaterial({ map: podAtlasTex, color: 0x5c6866, roughness: 0.92, metalness: 0.06, side: THREE.DoubleSide });
    function addPod(key, x, y, z, rotY, sc) {
      var m = new THREE.Mesh(ctx.buildGeo(bundle.pod.models[key]), podMat);
      m.position.set(x, y, z);
      if (rotY) m.rotation.y = rotY;
      if (sc) m.scale.setScalar(sc);
      scene.add(m);
      return m;
    }
    addPod('panel', 1.62, 0.08, 0.82, -Math.PI / 2, 0.92);
    addPod('stair', -3.92, 0.28, 4.62, 0, 0.92);
    addPod('winrad', -3.98, 0.08, 3.85, Math.PI / 2, 0.90);
    addPod('lamp', -0.25, 0.56, 0.24, 0, 0.95);
    addPod('lamp', 1.38, 0.52, 0.95, -Math.PI / 2, 0.90);
    addPod('ash', 1.24, 0.08, 0.52, 0.4, 1.35);

    // Hidden chalk clue revealed by camera flash [C]
    var chalkCv = document.createElement('canvas'); chalkCv.width = 512; chalkCv.height = 256;
    var chx = chalkCv.getContext('2d');
    chx.clearRect(0, 0, 512, 256);
    chx.fillStyle = 'rgba(232,240,236,0.92)'; chx.font = 'bold 54px monospace'; chx.textAlign = 'center';
    chx.fillText('КВ. 14 · 23:41', 256, 108);
    chx.font = 'bold 34px monospace'; chx.fillText('I ↑   II ↓   III ↑', 256, 174);
    var chalkTex = new THREE.CanvasTexture(chalkCv); chalkTex.encoding = THREE.sRGBEncoding;
    var hiddenChalkMat = new THREE.MeshBasicMaterial({ map: chalkTex, transparent: true, opacity: 0.0, depthWrite: false });
    var hiddenChalkMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 0.72), hiddenChalkMat);
    hiddenChalkMesh.position.set(0.0, 1.82, 4.32); hiddenChalkMesh.rotation.y = Math.PI;
    lobbyGroup.add(hiddenChalkMesh);

    var clueC = document.createElement('canvas'); clueC.width = 128; clueC.height = 64;
    var cCtx = clueC.getContext('2d');
    cCtx.fillStyle = '#182022'; cCtx.fillRect(0, 0, 128, 64);
    cCtx.fillStyle = '#d4c8a6'; cCtx.font = 'bold 20px monospace';
    cCtx.textAlign = 'center'; cCtx.textBaseline = 'middle';
    cCtx.fillText('I↑ II↓ III↑', 64, 34);
    var clueMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(clueC), transparent: true, opacity: 0.16 });
    var clueSign = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.21), clueMat);
    clueSign.position.set(1.62, 1.72, 1.24); clueSign.rotation.y = -Math.PI / 2;
    scene.add(clueSign);

    // Transom seal above entrance door
    var transomSeal = new THREE.Mesh(
      new THREE.BoxGeometry(2.60, 0.72, 0.34),
      new THREE.MeshStandardMaterial({ color: 0x1b2326, roughness: 0.90, metalness: 0.12 })
    );
    transomSeal.position.set(0.0, 2.86, 0.0);
    scene.add(transomSeal);

    // Outward-opening hinged glass entrance doors
    var doorFrameMat = new THREE.MeshStandardMaterial({ color: 0x4b4437, roughness: 0.76, metalness: 0.32 });
    var doorGlassMat = new THREE.MeshStandardMaterial({
      color: 0x5d828c, transparent: true, opacity: 0.26, roughness: 0.18, metalness: 0.18,
      side: THREE.DoubleSide, depthWrite: false
    });
    var doorBarMat = new THREE.MeshStandardMaterial({ color: 0x9aa4a0, roughness: 0.45, metalness: 0.55 });
    function makeDoorLeaf(dir) {
      var grp = new THREE.Group();
      var w = 1.11, h = 2.46, cx = dir * w * 0.5;
      var glass = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.12, h - 0.16), doorGlassMat); glass.position.set(cx, h * 0.5, 0.0);
      var topRail = new THREE.Mesh(new THREE.BoxGeometry(w, 0.10, 0.06), doorFrameMat); topRail.position.set(cx, h - 0.05, 0.0);
      var botRail = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, 0.06), doorFrameMat); botRail.position.set(cx, 0.06, 0.0);
      var stileOuter = new THREE.Mesh(new THREE.BoxGeometry(0.08, h, 0.06), doorFrameMat); stileOuter.position.set(dir * 0.04, h * 0.5, 0.0);
      var stileInner = new THREE.Mesh(new THREE.BoxGeometry(0.08, h, 0.06), doorFrameMat); stileInner.position.set(dir * (w - 0.04), h * 0.5, 0.0);
      var pushBar = new THREE.Mesh(new THREE.BoxGeometry(w - 0.16, 0.05, 0.08), doorBarMat); pushBar.position.set(cx, 1.08, -0.04);
      var handlePlate = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.10, 0.05), doorBarMat); handlePlate.position.set(dir * (w - 0.22), 1.08, -0.06);
      grp.add(glass, topRail, botRail, stileOuter, stileInner, pushBar, handlePlate);
      return grp;
    }
    var doorPivotL = new THREE.Group(); doorPivotL.position.set(-1.12, 0.08, -0.04); doorPivotL.add(makeDoorLeaf(1));
    var doorPivotR = new THREE.Group(); doorPivotR.position.set(1.12, 0.08, -0.04); doorPivotR.add(makeDoorLeaf(-1));
    scene.add(doorPivotL, doorPivotR);

    // Interactive halos
    var mailHalo = ctx.makeHaloMesh(0xffae52, 0.80, 0.28); mailHalo.position.set(-2.85, 1.34, 0.42); scene.add(mailHalo);
    var intercomLed = ctx.makeHaloMesh(0xff4230, 0.34, 0.65); intercomLed.position.set(-1.38, 1.25, 0.18); scene.add(intercomLed);
    var panelLed = ctx.makeHaloMesh(0xff7733, 0.38, 0.52); panelLed.position.set(1.48, 1.48, 0.96); scene.add(panelLed);

    // "ЛИФТ НЕ РАБОТАЕТ" plaque
    var lnrCv = document.createElement('canvas'); lnrCv.width = 256; lnrCv.height = 64;
    var lx = lnrCv.getContext('2d');
    lx.fillStyle = '#d9ccb2'; lx.fillRect(0, 0, 256, 64);
    lx.strokeStyle = '#6d231d'; lx.lineWidth = 4; lx.strokeRect(4, 4, 248, 56);
    lx.fillStyle = '#6d231d'; lx.font = 'bold 21px monospace'; lx.textAlign = 'center';
    lx.fillText('ЛИФТ НЕ РАБОТАЕТ', 128, 40);
    var lnrMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.14), new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(lnrCv), roughness: 0.88 }));
    lnrMesh.position.set(1.36, 1.62, 3.16); lnrMesh.rotation.y = -Math.PI / 2;
    lobbyGroup.add(lnrMesh);

    // Elevator floor LED counter + taller shaft portal (2.48m)
    var elevCanvas = document.createElement('canvas'); elevCanvas.width = 160; elevCanvas.height = 64;
    var elevCtx = elevCanvas.getContext('2d');
    var elevTex = new THREE.CanvasTexture(elevCanvas); elevTex.encoding = THREE.sRGBEncoding;
    function drawElevFloor(num, hot) {
      elevCtx.fillStyle = '#0c0d0e'; elevCtx.fillRect(0, 0, 160, 64);
      elevCtx.strokeStyle = hot ? '#d45848' : '#5e5648'; elevCtx.lineWidth = 4; elevCtx.strokeRect(4, 4, 152, 56);
      elevCtx.fillStyle = hot ? '#ff7354' : '#f2b86a'; elevCtx.font = 'bold 38px monospace';
      elevCtx.textAlign = 'center'; elevCtx.textBaseline = 'middle';
      elevCtx.fillText(String(num).padStart(2, '0'), 80, 34);
      elevTex.needsUpdate = true;
    }
    drawElevFloor(14, false);
    var elevSign = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.18), new THREE.MeshBasicMaterial({ map: elevTex }));
    elevSign.position.set(1.56, 2.74, 2.20); elevSign.rotation.y = -Math.PI / 2;
    scene.add(elevSign);

    var elevDoorTex = ctx.makeDataTex(bundle.lobby.im[5], 1, 1, true);
    var shaftBack = new THREE.Mesh(new THREE.PlaneGeometry(1.50, 2.48), new THREE.MeshBasicMaterial({ color: 0x020406, side: THREE.DoubleSide }));
    shaftBack.position.set(1.73, 1.32, 2.20); shaftBack.rotation.y = -Math.PI / 2;
    var shaftRimTop = new THREE.Mesh(new THREE.PlaneGeometry(1.50, 0.10), new THREE.MeshBasicMaterial({ color: 0x0f191d, side: THREE.DoubleSide }));
    shaftRimTop.position.set(1.72, 2.52, 2.20); shaftRimTop.rotation.y = -Math.PI / 2;
    var shaftFloor = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 1.48), new THREE.MeshStandardMaterial({ color: 0x11181b, roughness: 0.90, metalness: 0.18 }));
    shaftFloor.position.set(1.46, 0.086, 2.20); shaftFloor.rotation.x = -Math.PI / 2;
    scene.add(shaftBack, shaftRimTop, shaftFloor);

    var elevDoorMat = new THREE.MeshStandardMaterial({ map: elevDoorTex, color: 0x364447, roughness: 0.80, metalness: 0.18 });
    var elevDoorL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.44, 0.74), elevDoorMat);
    var elevDoorR = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.44, 0.74), elevDoorMat);
    function applyElevDoors(t) {
      var open = Math.max(0, Math.min(1, t));
      var sc = 1.0 - open * 0.86;
      var w = 0.74 * sc;
      elevDoorL.scale.z = sc; elevDoorR.scale.z = sc;
      elevDoorL.position.set(1.66, 1.30, 1.48 + w * 0.5);
      elevDoorR.position.set(1.66, 1.30, 2.92 - w * 0.5);
    }
    applyElevDoors(0.0);
    scene.add(elevDoorL, elevDoorR);

    // eraser_final_v2.glb (CC-BY: Man in Gray Trench Coat (Shaved Head) by SidewalkNZ)
    var entityGroup = new THREE.Group();
    var entityBody = new THREE.Group();
    var ghostBody = new THREE.Group();
    var contactShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.42, 16),
      new THREE.MeshBasicMaterial({ color: 0x020304, transparent: true, opacity: 0.72, depthWrite: false })
    );
    contactShadow.rotation.x = -Math.PI / 2; contactShadow.position.y = 0.015;
    ghostBody.position.set(0.08, 0.0, 0.0); ghostBody.visible = false;
    entityGroup.add(entityBody, ghostBody, contactShadow);
    entityGroup.visible = false;
    scene.add(entityGroup);

    // Pack fallback immediately so Eraser is always ready with 0 SEVERE
    var ep = bundle.eraser;
    if (ep && ep.parts) {
      var erTexSkin = ctx.makeDataTex(ep.im[0], 1, 1, true);
      var erTexCoat = ctx.makeDataTex(ep.im[1], 1, 1, true);
      var erTexMR   = ctx.makeDataTex(ep.im[2], 1, 1, false);
      var erMatSkin = new THREE.MeshStandardMaterial({ map: erTexSkin, color: 0xe6e8e4, roughness: 0.84, metalness: 0.0, emissive: 0x262b2b, emissiveIntensity: 0.42 });
      var erMatCoat = new THREE.MeshStandardMaterial({ map: erTexCoat, roughnessMap: erTexMR, color: 0xc8d0d2, roughness: 0.86, metalness: 0.10, emissive: 0x0b0f12, emissiveIntensity: 0.25 });
      var erGhostSkin = new THREE.MeshBasicMaterial({ map: erTexSkin, color: 0x9ab8c0, transparent: true, opacity: 0.22, depthWrite: false });
      var erGhostCoat = new THREE.MeshBasicMaterial({ map: erTexCoat, color: 0x7e969e, transparent: true, opacity: 0.20, depthWrite: false });
      ep.parts.forEach(function(part) {
        var g = ctx.buildGeo(part);
        entityBody.add(new THREE.Mesh(g, part.mat === 0 ? erMatSkin : erMatCoat));
        ghostBody.add(new THREE.Mesh(g, part.mat === 0 ? erGhostSkin : erGhostCoat));
      });
    }

    // Attempt live external GLB upgrade: assets/models/eraser_final_v2.glb
    ctx.loadGLBUrl('assets/models/eraser_final_v2.glb', { pixelated: false }).then(function(glbObj) {
      if (!glbObj) return;
      glbObj.traverse(function(ch) {
        if (ch.isMesh && ch.material) {
          ch.material.roughness = 0.84;
          ch.material.needsUpdate = true;
        }
      });
      entityBody.clear();
      entityBody.add(glbObj);
      entityGroup.userData.loadedGLB = 'assets/models/eraser_final_v2.glb';
    }).catch(function() {});

    // Staged lobby GLB props (КВ. 14 corner + HorrorVol3 CRT TV + SM_RotaryPhone)
    var propJobs = [
      function() {
        ctx.placeGLBUrl(lobbyGroup, 'assets/models/apt_table.glb', 'apt_table', -2.15, 0.08, 3.05, 0, 0.82, { tint: 0x9a8f82 });
        ctx.placeGLBUrl(lobbyGroup, 'assets/models/apt_stool.glb', 'apt_stool', -2.85, 0.08, 2.95, 0.35, 0.85, { tint: 0x8c8276 });
        ctx.placeGLBUrl(lobbyGroup, 'assets/models/apt_phone.glb', 'apt_phone', -2.15, 0.82, 3.05, Math.PI, 0.88, { ground: false, tint: 0xa4aca8 });
        ctx.placeGLBUrl(lobbyGroup, 'assets/models/din_table.glb', 'din_table', -1.05, 0.08, 3.55, 0, 0.92, { tint: 0x908476 });
        ctx.placeGLBUrl(lobbyGroup, 'assets/models/hv3_crt_tv.glb', 'hv3_crt_tv', -1.05, 0.81, 3.55, Math.PI, 1.05, { ground: false, emissiveIntensity: 1.05, tint: 0xc2d0d4 });
        var crtGlow = new THREE.PointLight(0x8ec0d8, 0.86, 4.2, 2);
        crtGlow.position.set(-1.05, 1.15, 3.05);
        lobbyGroup.add(crtGlow);
        ctx.placeGLBUrl(lobbyGroup, 'assets/models/din_box.glb', 'din_box', -2.35, 0.08, 1.35, 0.22, 0.055, { tint: 0x5e564c });
      }
    ];

    return {
      group: lobbyGroup,
      propJobs: propJobs,
      doorPivotL: doorPivotL,
      doorPivotR: doorPivotR,
      elevDoorL: elevDoorL,
      elevDoorR: elevDoorR,
      applyElevDoors: applyElevDoors,
      drawElevFloor: drawElevFloor,
      entityGroup: entityGroup,
      entityBody: entityBody,
      ghostBody: ghostBody,
      hiddenChalkMat: hiddenChalkMat,
      clueMat: clueMat,
      mailHalo: mailHalo,
      intercomLed: intercomLed,
      panelLed: panelLed,
      lobbyFluoroMats: lobbyFluoroMats
    };
  }

  global.STERTY_LOBBY = { build: build };
})(window);
