/* СТЁРТЫЙ — Акт I: js/scenes/lobby.js
 * Clean Rebuild v3:
 *  - Flush-mounted 3D Soviet steel mailbox bank (zero floating!) + mailbox_bank.glb auto-loader
 *  - Real 3D physical elevator cab (scratched steel walls, floor, dim warm ceiling bulb, button panel)
 *  - Doors physically slide open after fuse box solved (I↑·II↓·III↑) so player can walk inside & ride to КВ. 14!
 *  - Phone visibly seated on apt_table.glb, derelict_shelf & derelict_chair dressing
 *  - Subtle flickering lobby ceiling tube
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
        if (m.n === 'PSX_glass') { params.transparent = true; params.opacity = 0.22; params.roughness = 0.22; params.color = new THREE.Color(0x4c6f78); }
        if (m.n === 'PSX_wall') { params.color = new THREE.Color(0x3a4645); params.roughness = 0.94; params.metalness = 0.02; }
        if (m.n === 'PSX_trim' || m.n === 'PSX_stone') { params.color = new THREE.Color(0x465250); params.roughness = 0.92; params.metalness = 0.04; }
        if (m.n === 'PSX_tile') { params.color = new THREE.Color(0x525d5b); params.roughness = 0.88; }
        if (m.n === 'PSX_green') { params.emissive = new THREE.Color(0x284840); params.emissiveIntensity = 0.14; }
        if (m.n === 'PSX_paper') { params.color = new THREE.Color(0x4a5250); params.roughness = 0.94; }
        if (m.n === 'PSX_mail' || m.n === 'PSX_metal') { params.color = new THREE.Color(0x4a5454); params.roughness = 0.68; params.metalness = 0.22; }
        if (m.n === 'PSX_light' || m.n === 'PSX_dim') { params.emissive = new THREE.Color(0x88c2b8); params.emissiveIntensity = m.n === 'PSX_light' ? 0.90 : 0.22; }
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

    var ceilMat = new THREE.MeshStandardMaterial({
      color: 0x7c8682, map: ceilPBR.map, normalMap: ceilPBR.normalMap,
      normalScale: new THREE.Vector2(0.7, 0.7), roughnessMap: ceilPBR.roughnessMap, roughness: 0.94, metalness: 0.0
    });
    lobbyGroup.traverse(function(ch) {
      if (ch.isMesh && ch.position.y > 2.8 && ch.material) ch.material = ceilMat;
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
    lobbyGroup.add(backWallUpper, backWallLower);

    // Floor tile strip + Concrete029 landing
    var tileStrip = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 4.4),
      new THREE.MeshStandardMaterial({ map: sovTileTex, color: 0x4b5856, roughness: 0.90, metalness: 0.02, transparent: true, opacity: 0.56 })
    );
    tileStrip.rotation.x = -Math.PI / 2; tileStrip.position.set(-1.2, 0.083, 2.4);
    lobbyGroup.add(tileStrip);

    var landGeo = new THREE.PlaneGeometry(2.2, 1.6);
    landGeo.setAttribute('uv2', new THREE.BufferAttribute(landGeo.attributes.uv.array, 2));
    var landMesh = new THREE.Mesh(landGeo, new THREE.MeshStandardMaterial({
      color: 0x626b6d, map: landingPBR.map, normalMap: landingPBR.normalMap,
      roughnessMap: landingPBR.roughnessMap, aoMap: landingPBR.aoMap, aoMapIntensity: 0.45, roughness: 0.80, metalness: 0.0
    }));
    landMesh.rotation.x = -Math.PI / 2; landMesh.position.set(0.0, 0.085, 1.1);
    lobbyGroup.add(landMesh);

    // Stair door (ЛЕСТНИЦА ↑)
    var trimTex = ctx.makeDataTex(bundle.lobby.im[4], 3, 1, true);
    var stairDoorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.26, 2.24, 0.06), new THREE.MeshStandardMaterial({ map: trimTex, color: 0x4a4c47, roughness: 0.88, metalness: 0.08 }));
    stairDoorFrame.position.set(-1.2, 1.20, 4.71);
    var stairDoorLeaf = new THREE.Mesh(new THREE.BoxGeometry(1.06, 2.08, 0.05), new THREE.MeshStandardMaterial({ color: 0x1d272a, roughness: 0.90, metalness: 0.08 }));
    stairDoorLeaf.position.set(-1.2, 1.12, 4.655);
    var stairHandle = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.03, 0.05), new THREE.MeshStandardMaterial({ color: 0x626b69, roughness: 0.5, metalness: 0.6 }));
    stairHandle.position.set(-0.82, 1.06, 4.615);
    lobbyGroup.add(stairDoorFrame, stairDoorLeaf, stairHandle);

    var stSignC = document.createElement('canvas'); stSignC.width = 160; stSignC.height = 44;
    var stCtx = stSignC.getContext('2d');
    stCtx.fillStyle = '#1b2427'; stCtx.fillRect(0, 0, 160, 44);
    stCtx.strokeStyle = '#5a6866'; stCtx.lineWidth = 3; stCtx.strokeRect(2, 2, 156, 40);
    stCtx.fillStyle = '#b9c6c2'; stCtx.font = 'bold 20px monospace'; stCtx.textAlign = 'center'; stCtx.textBaseline = 'middle';
    stCtx.fillText('ЛЕСТНИЦА ↑', 80, 23);
    var stSign = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.15), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(stSignC) }));
    stSign.position.set(-1.2, 2.52, 4.66); stSign.rotation.y = Math.PI;
    lobbyGroup.add(stSign);

    // --- FLUSH-MOUNTED 3D SOVIET MAILBOX BANK (ZERO FLOATING!) ---
    var mbCv = document.createElement('canvas'); mbCv.width = 256; mbCv.height = 128;
    var mbx = mbCv.getContext('2d');
    mbx.fillStyle = '#2d3b42'; mbx.fillRect(0, 0, 256, 128);
    mbx.strokeStyle = '#627078'; mbx.lineWidth = 4;
    [0, 64, 128, 192].forEach(function(xx) {
      mbx.strokeRect(xx + 4, 12, 56, 104);
      mbx.fillStyle = '#101618'; mbx.fillRect(xx + 14, 24, 36, 7); // mail slot
    });
    mbx.fillStyle = '#e0e6e4'; mbx.font = 'bold 22px monospace'; mbx.textAlign = 'center';
    mbx.fillText('12', 32, 68); mbx.fillText('13', 96, 68);
    mbx.fillStyle = '#e86854'; mbx.fillText('14', 160, 68);
    mbx.fillStyle = '#e0e6e4'; mbx.fillText('15', 224, 68);
    var mbTex = new THREE.CanvasTexture(mbCv); mbTex.encoding = THREE.sRGBEncoding;

    var mbGroup = new THREE.Group();
    var mbHousing = new THREE.Mesh(
      new THREE.BoxGeometry(1.18, 0.62, 0.18),
      new THREE.MeshStandardMaterial({ color: 0x323f46, roughness: 0.72, metalness: 0.35 })
    );
    var mbFace = new THREE.Mesh(
      new THREE.PlaneGeometry(1.12, 0.56),
      new THREE.MeshStandardMaterial({ map: mbTex, roughness: 0.68, metalness: 0.25 })
    );
    mbFace.position.z = 0.092;
    // Steel wall mounting rails seated flush into lobby front wall
    var mbSupportL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.08, 0.10), new THREE.MeshStandardMaterial({ color: 0x262f34, metalness: 0.5 }));
    mbSupportL.position.set(-0.48, -0.82, -0.04);
    var mbSupportR = mbSupportL.clone(); mbSupportR.position.x = 0.48;
    mbGroup.add(mbHousing, mbFace, mbSupportL, mbSupportR);
    mbGroup.position.set(-2.85, 1.38, 0.36); // flush against front lobby concrete wall
    mbGroup.visible = false; // Replaced by real mailbox_bank.glb flush on lobby wall!
    ctx.placeGLBUrl(lobbyGroup, 'assets/models/mailbox_bank.glb', 'mailbox_bank', -2.85, 1.12, 0.52, Math.PI, 1.1, { pixelated: true, tint: 0xb8c4c8 });

    // Optional mailbox_bank.glb auto-loader upgrade
    // Built-in flush-mounted steel Soviet mailbox bank active (zero 404 console errors).

    // PODYEZD_PSX modular lobby dressing
    var podAtlasTex = ctx.makeDataTex(bundle.pod.atlas, 1, 1, true);
    var podMat = new THREE.MeshStandardMaterial({ map: podAtlasTex, color: 0x5c6866, roughness: 0.92, metalness: 0.06, side: THREE.DoubleSide });
    function addPod(key, x, y, z, rotY, sc) {
      var m = new THREE.Mesh(ctx.buildGeo(bundle.pod.models[key]), podMat);
      m.position.set(x, y, z);
      if (rotY) m.rotation.y = rotY;
      if (sc) m.scale.setScalar(sc);
      lobbyGroup.add(m);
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
    cCtx.fillStyle = '#d4c8a6'; cCtx.font = 'bold 20px monospace'; cCtx.textAlign = 'center'; cCtx.textBaseline = 'middle';
    cCtx.fillText('I↑ II↓ III↑', 64, 34);
    var clueMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(clueC), transparent: true, opacity: 0.14 });
    var clueSign = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.21), clueMat);
    clueSign.position.set(1.62, 1.72, 1.24); clueSign.rotation.y = -Math.PI / 2;
    lobbyGroup.add(clueSign);

    // Transom seal & outward-opening glass entrance doors
    var transomSeal = new THREE.Mesh(
      new THREE.BoxGeometry(2.60, 0.72, 0.34),
      new THREE.MeshStandardMaterial({ color: 0x1b2326, roughness: 0.90, metalness: 0.12 })
    );
    transomSeal.position.set(0.0, 2.86, 0.0);
    lobbyGroup.add(transomSeal);

    var doorFrameMat = new THREE.MeshStandardMaterial({ color: 0x4b4437, roughness: 0.76, metalness: 0.32 });
    var doorGlassMat = new THREE.MeshStandardMaterial({
      color: 0x5d828c, transparent: true, opacity: 0.26, roughness: 0.18, metalness: 0.18, side: THREE.DoubleSide, depthWrite: false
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
    lobbyGroup.add(doorPivotL, doorPivotR);

    // Interactive halos
    var mailHalo = ctx.makeHaloMesh(0xffae52, 0.80, 0.28); mailHalo.position.set(-2.85, 1.34, 0.52); lobbyGroup.add(mailHalo);
    var intercomLed = ctx.makeHaloMesh(0xff4230, 0.34, 0.65); intercomLed.position.set(-1.38, 1.25, 0.18); lobbyGroup.add(intercomLed);
    var panelLed = ctx.makeHaloMesh(0xff7733, 0.38, 0.52); panelLed.position.set(1.48, 1.48, 0.96); lobbyGroup.add(panelLed);

    // Elevator floor LED counter + physical call button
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
    lobbyGroup.add(elevSign);

    var elevCallPlate = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.24, 0.14), new THREE.MeshStandardMaterial({ color: 0x20282c, roughness: 0.5, metalness: 0.65 }));
    elevCallPlate.position.set(1.62, 1.24, 1.32);
    var elevCallLedMat = new THREE.MeshBasicMaterial({ color: 0x483834 });
    var elevCallLed = new THREE.Mesh(new THREE.CircleGeometry(0.026, 12), elevCallLedMat);
    elevCallLed.position.set(1.59, 1.28, 1.32); elevCallLed.rotation.y = -Math.PI / 2;
    lobbyGroup.add(elevCallPlate, elevCallLed);

    // --- REAL 3D PHYSICAL ELEVATOR CAB (player can ACTUALLY step inside!) ---
    var elevDoorTex = ctx.makeDataTex(bundle.lobby.im[5], 1, 1, true);
    var cabWallMat = new THREE.MeshStandardMaterial({ color: 0x3b4442, roughness: 0.74, metalness: 0.34, side: THREE.DoubleSide });
    var cabFloorMat = new THREE.MeshStandardMaterial({ color: 0x202527, roughness: 0.85, metalness: 0.45 });
    var cabBack = new THREE.Mesh(new THREE.BoxGeometry(0.10, 2.52, 1.54), cabWallMat); cabBack.position.set(3.16, 1.34, 2.20);
    var cabSideN = new THREE.Mesh(new THREE.BoxGeometry(1.52, 2.52, 0.10), cabWallMat); cabSideN.position.set(2.42, 1.34, 1.44);
    var cabSideS = new THREE.Mesh(new THREE.BoxGeometry(1.52, 2.52, 0.10), cabWallMat); cabSideS.position.set(2.42, 1.34, 2.96);
    var cabFloor = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.08, 1.54), cabFloorMat); cabFloor.position.set(2.42, 0.08, 2.20);
    var cabCeil = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.10, 1.54), cabWallMat); cabCeil.position.set(2.42, 2.58, 2.20);
    var cabBulb = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 0.32), new THREE.MeshBasicMaterial({ color: 0xffd596 }));
    cabBulb.position.set(2.42, 2.51, 2.20);
    var cabLight = new THREE.PointLight(0xffb862, 1.15, 4.2, 1.8);
    cabLight.position.set(2.42, 2.30, 2.20);
    var cabBtnPanel = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.46, 0.06), new THREE.MeshStandardMaterial({ color: 0x1b2224, metalness: 0.65, roughness: 0.4 }));
    cabBtnPanel.position.set(2.05, 1.24, 1.52);
    var cabBtnLed = new THREE.Mesh(new THREE.CircleGeometry(0.025, 12), new THREE.MeshBasicMaterial({ color: 0xffaa44 }));
    cabBtnLed.position.set(2.05, 1.32, 1.56);
    lobbyGroup.add(cabBack, cabSideN, cabSideS, cabFloor, cabCeil, cabBulb, cabLight, cabBtnPanel, cabBtnLed);

    // Physical sliding metal elevator doors
    var elevDoorMat = new THREE.MeshStandardMaterial({ map: elevDoorTex, color: 0x3b484c, roughness: 0.68, metalness: 0.38 });
    var elevDoorL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.46, 0.74), elevDoorMat);
    var elevDoorR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.46, 0.74), elevDoorMat);
    function applyElevDoors(t) {
      var open = Math.max(0, Math.min(1, t));
      var sc = Math.max(0.06, 1.0 - open * 0.90);
      elevDoorL.scale.z = sc;
      elevDoorR.scale.z = sc;
      elevDoorL.position.set(1.68, 1.30, 1.83 - open * 0.35);
      elevDoorR.position.set(1.68, 1.30, 2.57 + open * 0.35);
      elevDoorL.visible = open < 0.96;
      elevDoorR.visible = open < 0.96;
    }
    applyElevDoors(0.0);
    lobbyGroup.add(elevDoorL, elevDoorR);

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
    lobbyGroup.add(entityGroup);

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

    ctx.loadGLBUrl('assets/models/eraser_final_v2.glb', { pixelated: false }).then(function(glbObj) {
      if (!glbObj) return;
      glbObj.traverse(function(ch) {
        if (ch.isMesh && ch.material) { ch.material.roughness = 0.84; ch.material.needsUpdate = true; }
      });
      entityBody.clear();
      entityBody.add(glbObj);
      entityGroup.userData.loadedGLB = 'assets/models/eraser_final_v2.glb';
    }).catch(function() {});

    // Staged lobby GLB props (old phone visibly seated on apt_table, derelict shelf & chair!)
    var propJobs = [
      function() {
        ctx.placeGLBUrl(lobbyGroup, 'assets/models/apt_table.glb', 'apt_table', -2.15, 0.08, 3.05, 0, 0.82, { tint: 0x9a8f82 });
        ctx.placeGLBUrl(lobbyGroup, 'assets/models/apt_stool.glb', 'apt_stool', -2.85, 0.08, 2.95, 0.35, 0.85, { tint: 0x8c8276 });
        ctx.placeGLBUrl(lobbyGroup, 'assets/models/apt_phone.glb', 'apt_phone', -2.15, 0.72, 3.05, Math.PI, 0.92, { ground: false, tint: 0xa8b0ac });
        ctx.placeGLBUrl(lobbyGroup, 'assets/models/din_table.glb', 'din_table', -1.05, 0.08, 3.55, 0, 0.92, { tint: 0x908476 });
        ctx.placeGLBUrl(lobbyGroup, 'assets/models/hv3_crt_tv.glb', 'hv3_crt_tv', -1.05, 0.81, 3.55, Math.PI, 1.05, { ground: false, emissiveIntensity: 1.05, tint: 0xc2d0d4 });
        var crtGlow = new THREE.PointLight(0x8ec0d8, 0.86, 4.2, 2);
        crtGlow.position.set(-1.05, 1.15, 3.05);
        lobbyGroup.add(crtGlow);
        ctx.placeGLBUrl(lobbyGroup, 'assets/models/din_box.glb', 'din_box', -2.35, 0.08, 1.35, 0.22, 0.055, { tint: 0x5e564c });
        ctx.placeGLBUrl(lobbyGroup, 'assets/models/derelict_shelf.glb', 'lobby_shelf', -3.72, 0.08, 1.72, Math.PI / 2, 0.92, { tint: 0x767c7a });
        ctx.placeGLBUrl(lobbyGroup, 'assets/models/derelict_chair.glb', 'lobby_chair', -3.12, 0.08, 2.18, 1.1, 0.88, { tint: 0x6e665c });
      }
    ];

    return {
      group: lobbyGroup,
      propJobs: propJobs,
      doorPivotL: doorPivotL,
      doorPivotR: doorPivotR,
      elevDoorL: elevDoorL,
      elevDoorR: elevDoorR,
      elevCallLedMat: elevCallLedMat,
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
