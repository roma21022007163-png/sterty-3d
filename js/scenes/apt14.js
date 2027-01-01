/* СТЁРТЫЙ — Акт I: js/scenes/apt14.js
 * Accessible 4th-floor landing + Apartment КВ. 14 via the physical elevator!
 * Uses real compressed Soviet GLBs (256px JPEG, 2.07 MB total instead of 77.8 MB):
 *  - SM_FloorLamp.glb, SM_TV.glb, SM_Kettle.glb, SM_Rug.glb,
 *    SM_Chair_Soviet.glb, SM_Radiator.glb, SM_Wardrobe.glb
 *  - apt_table.glb, apt_stool.glb (exact same meshes as SM_Table / SM_Stool)
 *  - kitchen_atlas.jpg (PS1/PS2 kitchen props texture atlas)
 */
(function(global) {
  'use strict';

  var OX = 40.0;

  function makeClockTex() {
    var cv = document.createElement('canvas'); cv.width = 256; cv.height = 256;
    var cx = cv.getContext('2d');
    cx.fillStyle = '#ddd6c2';
    cx.beginPath(); cx.arc(128, 128, 118, 0, Math.PI * 2); cx.fill();
    cx.strokeStyle = '#2d261e'; cx.lineWidth = 10; cx.stroke();
    for (var i = 0; i < 12; i++) {
      var a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      cx.fillStyle = '#1d1915';
      cx.beginPath();
      cx.arc(128 + Math.cos(a) * 96, 128 + Math.sin(a) * 96, i % 3 === 0 ? 7 : 4, 0, Math.PI * 2);
      cx.fill();
    }
    cx.strokeStyle = '#1b1714'; cx.lineWidth = 9; cx.lineCap = 'round';
    cx.beginPath(); cx.moveTo(128, 128);
    cx.lineTo(128 + Math.cos(-Math.PI * 0.56) * 58, 128 + Math.sin(-Math.PI * 0.56) * 58); cx.stroke();
    cx.lineWidth = 6;
    cx.beginPath(); cx.moveTo(128, 128);
    cx.lineTo(128 + Math.cos(Math.PI * 0.87) * 84, 128 + Math.sin(Math.PI * 0.87) * 84); cx.stroke();
    cx.fillStyle = '#a83226';
    cx.beginPath(); cx.arc(128, 128, 8, 0, Math.PI * 2); cx.fill();
    cx.fillStyle = '#403830'; cx.font = 'bold 20px monospace'; cx.textAlign = 'center';
    cx.fillText('23:41', 128, 186);
    var t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; return t;
  }

  function makeNightWindowTex() {
    var cv = document.createElement('canvas'); cv.width = 512; cv.height = 512;
    var cx = cv.getContext('2d');
    var g = cx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0.0, '#070e18'); g.addColorStop(0.55, '#102132'); g.addColorStop(1.0, '#1a2d3d');
    cx.fillStyle = g; cx.fillRect(0, 0, 512, 512);
    cx.fillStyle = '#080e14';
    cx.fillRect(30, 200, 140, 312); cx.fillRect(210, 160, 170, 352); cx.fillRect(405, 230, 95, 282);
    cx.fillStyle = 'rgba(255,196,110,0.45)';
    [[55,240],[95,280],[245,210],[320,290],[435,270]].forEach(function(w) { cx.fillRect(w[0], w[1], 14, 18); });
    cx.strokeStyle = 'rgba(170,210,235,0.22)'; cx.lineWidth = 2;
    for (var i = 0; i < 48; i++) {
      var x = Math.random() * 512, y = Math.random() * 512;
      cx.beginPath(); cx.moveTo(x, y); cx.lineTo(x - 10, y + 36); cx.stroke();
    }
    cx.strokeStyle = '#1c2428'; cx.lineWidth = 22; cx.strokeRect(0, 0, 512, 512);
    cx.fillStyle = '#1c2428'; cx.fillRect(246, 0, 20, 512); cx.fillRect(0, 195, 512, 16);
    var t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; return t;
  }

  function makeAptClueTex() {
    var cv = document.createElement('canvas'); cv.width = 768; cv.height = 256;
    var cx = cv.getContext('2d');
    cx.clearRect(0, 0, 768, 256);
    cx.fillStyle = 'rgba(242,246,240,0.95)';
    cx.font = 'bold 46px "Courier New", monospace';
    cx.textAlign = 'center';
    cx.fillText('П-09 · ПОСЛЕДНИЙ АВТОБУС', 384, 96);
    cx.fillText('В ДЕПО · 23:41', 384, 166);
    var t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; return t;
  }

  function makeBlankPhotoTex() {
    var cv = document.createElement('canvas'); cv.width = 256; cv.height = 320;
    var cx = cv.getContext('2d');
    cx.fillStyle = '#d4ccb8'; cx.fillRect(0, 0, 256, 320);
    var g = cx.createRadialGradient(128, 130, 8, 128, 135, 92);
    g.addColorStop(0, 'rgba(255,252,244,0.95)');
    g.addColorStop(1, 'rgba(130,122,108,0.22)');
    cx.fillStyle = g; cx.fillRect(24, 24, 208, 272);
    cx.strokeStyle = '#3a2d22'; cx.lineWidth = 18; cx.strokeRect(9, 9, 238, 302);
    var t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; return t;
  }

  function build(ctx) {
    var scene = ctx.scene;
    var grp = new THREE.Group();
    grp.name = 'APT14_GROUP';
    grp.position.set(OX, 0, 0);
    scene.add(grp);

    var wallTex = ctx.loadPBR('assets/textures/concrete002', { rx: 2, ry: 1, hasAO: false });
    var floorTex = ctx.loadPBR('assets/textures/concrete029', { rx: 3, ry: 3, hasAO: true });
    var cabCv = document.createElement('canvas'); cabCv.width = 256; cabCv.height = 256;
    var cx = cabCv.getContext('2d');
    cx.fillStyle = '#9aa89e'; cx.fillRect(0, 0, 256, 256);
    for (var i = 0; i < 4; i++) {
      var ox = i * 64;
      cx.fillStyle = (i % 2 === 0) ? '#98a69b' : '#93a296';
      cx.fillRect(ox + 3, 6, 58, 244);
      cx.strokeStyle = '#536058'; cx.lineWidth = 3;
      cx.strokeRect(ox + 4, 8, 56, 240);
      cx.fillStyle = '#6c7670'; cx.fillRect(ox + 44, 108, 6, 36);
      // Subtle bottom grime
      var g = cx.createLinearGradient(0, 190, 0, 256);
      g.addColorStop(0, 'rgba(38,34,26,0)'); g.addColorStop(1, 'rgba(38,34,26,0.34)');
      cx.fillStyle = g; cx.fillRect(ox, 190, 64, 66);
    }
    var kitchenAtlasTex = new THREE.CanvasTexture(cabCv);
    kitchenAtlasTex.encoding = THREE.sRGBEncoding;
    kitchenAtlasTex.wrapS = THREE.RepeatWrapping; kitchenAtlasTex.repeat.set(1.5, 1);

    var landingWallMat = new THREE.MeshStandardMaterial({ color: 0x3b4846, map: wallTex.map, roughness: 0.92, side: THREE.DoubleSide });
    var landingFloorMat = new THREE.MeshStandardMaterial({ color: 0x525b5d, map: floorTex.map, roughness: 0.88 });
    var wallpaperMat = new THREE.MeshStandardMaterial({ color: 0x5e5242, map: wallTex.map, roughness: 0.92, side: THREE.DoubleSide });
    var kitchenWallMat = new THREE.MeshStandardMaterial({ color: 0x4d5d56, map: wallTex.map, roughness: 0.88, side: THREE.DoubleSide });
    var woodFloorMat = new THREE.MeshStandardMaterial({ color: 0x3f2e22, roughness: 0.78, metalness: 0.04 });
    var ceilMat = new THREE.MeshStandardMaterial({ color: 0x4a4842, roughness: 0.96, side: THREE.DoubleSide });
    var kitchenPropMat = new THREE.MeshStandardMaterial({ map: kitchenAtlasTex, color: 0xc8c2b8, roughness: 0.72, metalness: 0.14 });

    // --- 4th-floor landing ---
    var landFloor = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.16, 3.8), landingFloorMat); landFloor.position.set(0.0, 0.0, 2.2);
    var landCeil = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.16, 3.8), ceilMat); landCeil.position.set(0.0, 2.86, 2.2);
    var landWallN = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.9, 0.18), landingWallMat); landWallN.position.set(0.0, 1.45, 0.35);
    var landWallS = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.9, 0.18), landingWallMat); landWallS.position.set(0.0, 1.45, 4.05);
    var landWallWL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.9, 1.25), landingWallMat); landWallWL.position.set(-1.82, 1.45, 0.95);
    var landWallWR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.9, 1.25), landingWallMat); landWallWR.position.set(-1.82, 1.45, 3.45);
    var landWallWT = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.72, 1.4), landingWallMat); landWallWT.position.set(-1.82, 2.54, 2.2);
    grp.add(landFloor, landCeil, landWallN, landWallS, landWallWL, landWallWR, landWallWT);

    // 4th-floor elevator cab
    var cabMat = new THREE.MeshStandardMaterial({ color: 0x3b4442, roughness: 0.76, metalness: 0.32 });
    var cabFloorMat = new THREE.MeshStandardMaterial({ color: 0x222628, roughness: 0.85, metalness: 0.45 });
    var cabFloor = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.16, 1.54), cabFloorMat); cabFloor.position.set(2.54, 0.0, 2.2);
    var cabCeil = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.12, 1.54), cabMat); cabCeil.position.set(2.54, 2.52, 2.2);
    var cabBack = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.52, 1.54), cabMat); cabBack.position.set(3.26, 1.26, 2.2);
    var cabSideN = new THREE.Mesh(new THREE.BoxGeometry(1.48, 2.52, 0.12), cabMat); cabSideN.position.set(2.54, 1.26, 1.44);
    var cabSideS = new THREE.Mesh(new THREE.BoxGeometry(1.48, 2.52, 0.12), cabMat); cabSideS.position.set(2.54, 1.26, 2.96);
    var cabBulb = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.32), new THREE.MeshBasicMaterial({ color: 0xffd596 })); cabBulb.position.set(2.54, 2.44, 2.2);
    var cabLight = new THREE.PointLight(0xffb862, 1.25, 4.5, 1.8); cabLight.position.set(2.54, 2.26, 2.2);
    var landWallEL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.9, 1.15), landingWallMat); landWallEL.position.set(1.82, 1.45, 0.88);
    var landWallER = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.9, 1.15), landingWallMat); landWallER.position.set(1.82, 1.45, 3.52);
    var landWallET = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.50, 1.54), landingWallMat); landWallET.position.set(1.82, 2.68, 2.2);
    grp.add(cabFloor, cabCeil, cabBack, cabSideN, cabSideS, cabBulb, cabLight, landWallEL, landWallER, landWallET);

    var edMat = new THREE.MeshStandardMaterial({ color: 0x3a484a, roughness: 0.62, metalness: 0.55 });
    var elevDoorL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.44, 0.76), edMat);
    var elevDoorR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.44, 0.76), edMat);
    function applyElevDoors(t) {
      var o = Math.max(0, Math.min(1, t));
      elevDoorL.position.set(1.82, 1.26, 1.82 - o * 0.68);
      elevDoorR.position.set(1.82, 1.26, 2.58 + o * 0.68);
    }
    applyElevDoors(1.0);
    grp.add(elevDoorL, elevDoorR);

    var btnMat = new THREE.MeshStandardMaterial({ color: 0x202628, roughness: 0.5, metalness: 0.6 });
    var callPlate = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.24, 0.14), btnMat); callPlate.position.set(1.72, 1.26, 1.22);
    var callLed = new THREE.Mesh(new THREE.CircleGeometry(0.025, 12), new THREE.MeshBasicMaterial({ color: 0xffb85c })); callLed.position.set(1.69, 1.28, 1.22); callLed.rotation.y = -Math.PI / 2;
    var cabBtnPanel = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, 0.05), btnMat); cabBtnPanel.position.set(2.15, 1.24, 1.52);
    var cabLed = new THREE.Mesh(new THREE.CircleGeometry(0.025, 12), new THREE.MeshBasicMaterial({ color: 0xffaa44 })); cabLed.position.set(2.15, 1.32, 1.55);
    grp.add(callPlate, callLed, cabBtnPanel, cabLed);

    var f4cv = document.createElement('canvas'); f4cv.width = 160; f4cv.height = 64;
    var f4x = f4cv.getContext('2d'); f4x.fillStyle = '#0e1012'; f4x.fillRect(0, 0, 160, 64);
    f4x.strokeStyle = '#6c5a44'; f4x.lineWidth = 4; f4x.strokeRect(4, 4, 152, 56);
    f4x.fillStyle = '#ffd28a'; f4x.font = 'bold 38px monospace'; f4x.textAlign = 'center'; f4x.textBaseline = 'middle'; f4x.fillText('04', 80, 34);
    var f4Sign = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.18), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(f4cv) }));
    f4Sign.position.set(1.70, 2.66, 2.2); f4Sign.rotation.y = -Math.PI / 2;
    grp.add(f4Sign);

    var d14cv = document.createElement('canvas'); d14cv.width = 160; d14cv.height = 64;
    var d14x = d14cv.getContext('2d'); d14x.fillStyle = '#2b241d'; d14x.fillRect(0, 0, 160, 64);
    d14x.strokeStyle = '#c8a46e'; d14x.lineWidth = 4; d14x.strokeRect(4, 4, 152, 56);
    d14x.fillStyle = '#ffe5b8'; d14x.font = 'bold 32px monospace'; d14x.textAlign = 'center'; d14x.textBaseline = 'middle'; d14x.fillText('КВ. 14', 80, 34);
    var d14Sign = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.17), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(d14cv) }));
    d14Sign.position.set(-1.70, 2.38, 2.2); d14Sign.rotation.y = Math.PI / 2;
    grp.add(d14Sign);

    var aptDoorPivot = new THREE.Group();
    aptDoorPivot.position.set(-1.82, 0.08, 1.62);
    var aptDoorLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.12, 1.16), new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.72 }));
    aptDoorLeaf.position.set(0, 1.06, 0.58);
    var aptHandle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.10), new THREE.MeshStandardMaterial({ color: 0xc2aa7a, roughness: 0.35, metalness: 0.75 }));
    aptHandle.position.set(0.03, 1.02, 1.04);
    aptDoorPivot.add(aptDoorLeaf, aptHandle);
    aptDoorPivot.rotation.y = -0.35;
    grp.add(aptDoorPivot);

    var landLamp = new THREE.PointLight(0x7ca8b2, 1.05, 6.5, 1.8); landLamp.position.set(0.0, 2.65, 2.2);
    grp.add(landLamp);

    // --- APARTMENT КВ. 14 ---
    var aptFloor = new THREE.Mesh(new THREE.BoxGeometry(6.9, 0.16, 6.0), woodFloorMat); aptFloor.position.set(-5.22, 0.0, 1.7);
    var aptCeil = new THREE.Mesh(new THREE.BoxGeometry(6.9, 0.16, 6.0), ceilMat); aptCeil.position.set(-5.22, 2.86, 1.7);
    var aptWallN = new THREE.Mesh(new THREE.BoxGeometry(6.9, 2.9, 0.18), wallpaperMat); aptWallN.position.set(-5.22, 1.45, -1.22);
    var aptWallS = new THREE.Mesh(new THREE.BoxGeometry(6.9, 2.9, 0.18), wallpaperMat); aptWallS.position.set(-5.22, 1.45, 4.62);
    var aptWallW = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.9, 6.0), kitchenWallMat); aptWallW.position.set(-8.62, 1.45, 1.7);
    var divL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.9, 2.4), wallpaperMat); divL.position.set(-5.42, 1.45, 0.0);
    var divR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.9, 1.8), wallpaperMat); divR.position.set(-5.42, 1.45, 3.7);
    var divTop = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.65, 1.65), wallpaperMat); divTop.position.set(-5.42, 2.58, 2.0);
    grp.add(aptFloor, aptCeil, aptWallN, aptWallS, aptWallW, divL, divR, divTop);

    // Cold rainy night window
    var nightWin = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.48), new THREE.MeshBasicMaterial({ map: makeNightWindowTex() }));
    nightWin.position.set(-3.6, 1.62, -1.11);
    grp.add(nightWin);

    // Warm amber tungsten glow from SM_FloorLamp
    var livingWarm = new THREE.PointLight(0xffb45c, 2.6, 8.8, 1.6);
    livingWarm.position.set(-2.55, 1.62, 0.15);
    grp.add(livingWarm);

    // Subtle CRT static glow from SM_TV
    var tvGlow = new THREE.PointLight(0x88bcd0, 0.72, 3.8, 2.0);
    tvGlow.position.set(-4.65, 0.95, 0.15);
    grp.add(tvGlow);

    // Stopped wall clock at 23:41 + wiped/blank photo frame
    var clockMesh = new THREE.Mesh(new THREE.CircleGeometry(0.24, 24), new THREE.MeshStandardMaterial({ map: makeClockTex(), roughness: 0.7 }));
    clockMesh.position.set(-3.6, 2.15, 4.50); clockMesh.rotation.y = Math.PI;
    var photoMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.58), new THREE.MeshStandardMaterial({ map: makeBlankPhotoTex(), roughness: 0.65 }));
    photoMesh.position.set(-2.45, 1.58, 4.50); photoMesh.rotation.y = Math.PI;
    grp.add(clockMesh, photoMesh);

    // Hidden flash [C] chalk clue
    var hiddenClueMat = new THREE.MeshBasicMaterial({ map: makeAptClueTex(), transparent: true, opacity: 0.0, depthWrite: false });
    var hiddenClue = new THREE.Mesh(new THREE.PlaneGeometry(2.15, 0.72), hiddenClueMat);
    hiddenClue.position.set(-3.65, 1.62, 4.49); hiddenClue.rotation.y = Math.PI;
    grp.add(hiddenClue);

    // --- KITCHEN ---
    var kitchenWarm = new THREE.PointLight(0xffbe72, 2.0, 6.8, 1.7);
    kitchenWarm.position.set(-7.0, 2.25, 1.85);
    grp.add(kitchenWarm);

    var counter = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.88, 2.95), kitchenPropMat); counter.position.set(-8.18, 0.52, 0.55);
    var upperCab = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.72, 2.45), kitchenPropMat); upperCab.position.set(-8.32, 2.02, 0.55);
    var fridge = new THREE.Mesh(new THREE.BoxGeometry(0.72, 1.88, 0.72), new THREE.MeshStandardMaterial({ color: 0x9aa4a0, roughness: 0.52, metalness: 0.25 }));
    fridge.position.set(-8.16, 1.02, 3.65);
    var fridgeHandle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.36, 0.04), new THREE.MeshStandardMaterial({ color: 0xc2cbc8, metalness: 0.8, roughness: 0.3 }));
    fridgeHandle.position.set(-7.78, 1.25, 3.45);
    // Second receipt 23:41 + handwritten note on kitchen table
    var recNote = new THREE.Mesh(new THREE.PlaneGeometry(0.30, 0.22), new THREE.MeshStandardMaterial({ color: 0xe2dac6, roughness: 0.92 }));
    recNote.rotation.x = -Math.PI / 2; recNote.rotation.z = 0.22;
    recNote.position.set(-6.58, 0.84, 2.38);
    var steamHalo = ctx.makeHaloMesh(0xffdfb0, 0.38, 0.20);
    steamHalo.position.set(-6.98, 1.12, 2.52);
    grp.add(counter, upperCab, fridge, fridgeHandle, recNote, steamHalo);

    // Stage ALL authentic compressed Soviet SM_*.glb models!
    var propJobs = [
      function() {
        ctx.placeGLBUrl(grp, 'assets/models/SM_FloorLamp.glb', 'sm_floorlamp', -2.55, 0.08, 0.15, 0.4, 1.0, { tint: 0xe8d0aa });
        ctx.placeGLBUrl(grp, 'assets/models/SM_TV.glb', 'sm_tv', -4.65, 0.08, -0.35, 0.42, 1.0, { tint: 0xbac4c4 });
        ctx.placeGLBUrl(grp, 'assets/models/SM_Rug.glb', 'sm_rug', -3.65, 0.11, 1.85, 0, 1.0, { ground: false, rotX: -Math.PI / 2, tint: 0xc0a694 });
        ctx.placeGLBUrl(grp, 'assets/models/SM_Radiator.glb', 'sm_radiator', -3.6, 0.08, -1.04, 0, 1.0, { tint: 0xc8ccca });
        ctx.placeGLBUrl(grp, 'assets/models/SM_Wardrobe.glb', 'sm_wardrobe', -2.42, 0.08, 3.88, Math.PI, 1.0, { tint: 0xb8a28c });
      },
      function() {
        ctx.placeGLBUrl(grp, 'assets/models/apt_table.glb', 'apt14_table', -6.75, 0.08, 2.45, 0, 1.0, { tint: 0xa49280 });
        ctx.placeGLBUrl(grp, 'assets/models/SM_Kettle.glb', 'sm_kettle', -6.98, 0.83, 2.52, 0.6, 1.0, { ground: false, tint: 0xd0c0b2 });
        ctx.placeGLBUrl(grp, 'assets/models/SM_Chair_Soviet.glb', 'sm_chair_soviet', -6.75, 0.08, 3.12, Math.PI, 1.0, { tint: 0xac9886 });
        ctx.placeGLBUrl(grp, 'assets/models/apt_stool.glb', 'apt14_stool', -6.75, 0.08, 1.78, 0.25, 1.0, { tint: 0x9c8b7a });
        ctx.placeGLBUrl(grp, 'assets/models/derelict_shelf.glb', 'apt14_shelf', -5.78, 0.08, -0.58, Math.PI / 2, 0.95, { tint: 0x827466 });
        ctx.placeGLBUrl(grp, 'assets/models/volna_radio.glb', 'volna_radio', -8.14, 0.96, 1.38, Math.PI / 2, 1.0, { ground: false, tint: 0xd0baa0 });
      }
    ];

    return {
      group: grp,
      originX: OX,
      propJobs: propJobs,
      applyElevDoors: applyElevDoors,
      aptDoorPivot: aptDoorPivot,
      hiddenClueMat: hiddenClueMat
    };
  }

  global.STERTY_APT14 = { build: build, originX: OX };
})(window);
