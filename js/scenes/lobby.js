/* СТЁРТЫЙ — Акт I: js/scenes/lobby.js
 * Bespoke Blender Lobby #14 integration (v6):
 *  - Loads assets/models/lobby14_unique.glb (optimized from 23.glb: 9,688 tris, 4x 1024px POT JPEGs, 1.42 MB)
 *  - Aligned 180 deg Y + Z=3.94 so entrance doorway sits cleanly at world (0, 0, 0) linking to the yard
 *  - Separate Elevator_Door_L / Elevator_Door_R nodes slide open along X on fusebox unlock (I↑·II↓·III↑)
 *  - Entrance_Door_L_* / Entrance_Door_R_* reparented to hinge pivots so doors swing open smoothly
 *  - Real volna_radio.glb & apt_phone.glb Box3-grounded onto Concierge_TableTop (y = 0.84)
 *  - Fixes Concierge_Stool_Leg_NE symmetry offset (x = 3.061 -> 2.361)
 *  - Moody Soviet horror lighting: cool fluorescent tubes, warm mailbox sconce, dim amber elevator cab slit
 */
(function(global) {
  'use strict';

  function groundToY(obj, targetY) {
    obj.updateMatrixWorld(true);
    var box = new THREE.Box3().setFromObject(obj);
    if (isFinite(box.min.y)) {
      obj.position.y += (targetY - box.min.y);
      obj.updateMatrixWorld(true);
    }
  }

  function build(ctx) {
    var scene = ctx.scene;
    var bundle = ctx.bundle;

    var lobbyGroup = new THREE.Group();
    lobbyGroup.name = 'LOBBY_GROUP';
    scene.add(lobbyGroup);

    // Local space container aligned with yard entrance:
    // world(x, y, z) = (-localX, localY, 4.30 - localZ)
    var lobbyInner = new THREE.Group();
    lobbyInner.name = 'LOBBY14_TRANSFORM';
    lobbyInner.rotation.y = Math.PI;
    lobbyInner.position.set(0.0, 0.0, 4.30);
    lobbyGroup.add(lobbyInner);

    var lobbyFluoroMats = [];
    var elevDoorL = null, elevDoorR = null;
    var elevDoorLBaseX = 0.105, elevDoorRBaseX = 0.795;
    var elevCallLedMat = new THREE.MeshBasicMaterial({ color: 0x483834 });
    var currentElevOpen = 0.0;

    // Hinge pivots for entrance doors (created immediately so engine.js can always animate them)
    var doorPivotL = new THREE.Group();
    doorPivotL.name = 'DOOR_PIVOT_L';
    doorPivotL.position.set(-0.70, 0.0, 3.935);
    var doorPivotR = new THREE.Group();
    doorPivotR.name = 'DOOR_PIVOT_R';
    doorPivotR.position.set(0.70, 0.0, 3.935);
    lobbyInner.add(doorPivotL, doorPivotR);

    function applyElevDoors(t) {
      var open = Math.max(0, Math.min(1, t));
      currentElevOpen = open;
      if (elevDoorL) elevDoorL.position.x = elevDoorLBaseX - open * 0.56;
      if (elevDoorR) elevDoorR.position.x = elevDoorRBaseX + open * 0.56;
    }

    // Dynamic elevator floor LED display (placed right above the elevator frame)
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
    var elevSign = new THREE.Mesh(
      new THREE.PlaneGeometry(0.46, 0.18),
      new THREE.MeshBasicMaterial({ map: elevTex })
    );
    // In lobbyInner local coords: Elevator_Plaque_KV14_LED is at (0.45, 2.50, -3.746), facing +Z
    elevSign.position.set(0.45, 2.50, -3.732);
    lobbyInner.add(elevSign);

    // Subtle dark backing trim sealing gap between yard's wider facade opening and 23.glb's 1.40m jambs
    var sealMat = new THREE.MeshStandardMaterial({ color: 0x1e2423, roughness: 0.94, metalness: 0.08 });
    var sealW = new THREE.Mesh(new THREE.BoxGeometry(0.58, 2.66, 0.28), sealMat);
    sealW.position.set(-1.04, 1.33, 4.04);
    var sealE = new THREE.Mesh(new THREE.BoxGeometry(0.58, 2.66, 0.28), sealMat);
    sealE.position.set(1.04, 1.33, 4.04);
    var sealTop = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.56, 0.28), sealMat);
    sealTop.position.set(0.0, 2.52, 4.04);
    lobbyInner.add(sealW, sealE, sealTop);

    // Hidden chalk clue revealed by camera flash [C] on north wall near elevator
    var chalkCv = document.createElement('canvas'); chalkCv.width = 512; chalkCv.height = 256;
    var chx = chalkCv.getContext('2d');
    chx.clearRect(0, 0, 512, 256);
    chx.fillStyle = 'rgba(232,240,236,0.94)'; chx.font = 'bold 54px monospace'; chx.textAlign = 'center';
    chx.fillText('КВ. 14 · 23:41', 256, 108);
    chx.font = 'bold 34px monospace'; chx.fillText('I ↑   II ↓   III ↑', 256, 174);
    var chalkTex = new THREE.CanvasTexture(chalkCv); chalkTex.encoding = THREE.sRGBEncoding;
    var hiddenChalkMat = new THREE.MeshBasicMaterial({ map: chalkTex, transparent: true, opacity: 0.0, depthWrite: false });
    var hiddenChalkMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.38, 0.68), hiddenChalkMat);
    hiddenChalkMesh.position.set(2.15, 1.85, -3.77);
    lobbyInner.add(hiddenChalkMesh);

    var clueC = document.createElement('canvas'); clueC.width = 128; clueC.height = 64;
    var cCtx = clueC.getContext('2d');
    cCtx.fillStyle = '#182022'; cCtx.fillRect(0, 0, 128, 64);
    cCtx.fillStyle = '#d4c8a6'; cCtx.font = 'bold 20px monospace'; cCtx.textAlign = 'center'; cCtx.textBaseline = 'middle';
    cCtx.fillText('I↑ II↓ III↑', 64, 34);
    var clueMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(clueC), transparent: true, opacity: 0.14 });
    var clueSign = new THREE.Mesh(new THREE.PlaneGeometry(0.40, 0.20), clueMat);
    clueSign.position.set(2.96, 1.98, -1.65);
    clueSign.rotation.y = -Math.PI / 2;
    lobbyInner.add(clueSign);

    // Interactive halos aligned to 23.glb local coordinates
    var mailHalo = ctx.makeHaloMesh(0xffae52, 0.78, 0.26);
    mailHalo.position.set(-3.12, 1.40, 1.65);
    mailHalo.rotation.y = Math.PI / 2;
    lobbyInner.add(mailHalo);

    var intercomLed = ctx.makeHaloMesh(0xff4230, 0.28, 0.60);
    intercomLed.position.set(0.95, 1.25, 3.74);
    intercomLed.rotation.y = Math.PI;
    lobbyInner.add(intercomLed);

    var panelLed = ctx.makeHaloMesh(0xff7733, 0.36, 0.48);
    panelLed.position.set(2.93, 1.48, -1.38);
    panelLed.rotation.y = -Math.PI / 2;
    lobbyInner.add(panelLed);

    // --- MOODY THREE.JS LIGHTING INSIDE BESPOKE LOBBY #14 ---
    // Cool fluorescent fill near north elevator wall
    var fluoroNorth = new THREE.PointLight(0x88beb8, 1.15, 7.5, 1.8);
    fluoroNorth.position.set(0.45, 2.86, -2.95);
    lobbyInner.add(fluoroNorth);

    // Warm sconce above mailboxes
    var mailLight = new THREE.PointLight(0xffb86c, 1.65, 5.2, 1.7);
    mailLight.position.set(-2.88, 2.08, 1.65);
    lobbyInner.add(mailLight);

    // Dim amber glow from the elevator cab slit
    var cabLight = new THREE.PointLight(0xffa64d, 1.35, 5.2, 1.8);
    cabLight.position.set(0.45, 2.15, -4.65);
    lobbyInner.add(cabLight);

    // Subtle warm bounce above concierge wooden desk so volna_radio.glb reads crisply
    var deskLight = new THREE.PointLight(0xffcfa0, 0.72, 3.8, 1.9);
    deskLight.position.set(2.48, 1.85, 1.30);
    lobbyInner.add(deskLight);

    // --- LOAD BESPOKE BLENDER LOBBY #14 (lobby14_unique.glb) ---
    lobbyGroup.userData.glbReady = false;
    var lobbyLoadPromise = ctx.loadGLBUrl('assets/models/lobby14_unique.glb', {
      doubleSide: true,
      wrapRepeat: true,
      applyEmissiveFactor: true,
      tint: 0xdce0dc
    }).then(function(glbObj) {
      if (!glbObj) {
        console.error('STERTY lobby: failed to load assets/models/lobby14_unique.glb');
        return;
      }
      glbObj.name = 'LOBBY14_GLB';
      lobbyInner.add(glbObj);

      var moveDoorL = [];
      var moveDoorR = [];

      glbObj.traverse(function(ch) {
        if (!ch.name) return;
        // Fix Concierge_Stool_Leg_NE double-offset from Blender script (3.061 -> 2.361)
        if (ch.name === 'Concierge_Stool_Leg_NE' && ch.position.x > 2.6) {
          ch.position.x = 2.361;
        }
        // Separate sliding elevator doors
        if (ch.name === 'Elevator_Door_L') {
          elevDoorL = ch;
          elevDoorLBaseX = ch.position.x;
        } else if (ch.name === 'Elevator_Door_R') {
          elevDoorR = ch;
          elevDoorRBaseX = ch.position.x;
        } else if (ch.name === 'Elevator_CallButton') {
          ch.traverse(function(m) {
            if (m.isMesh) {
              m.material = elevCallLedMat;
            }
          });
        } else if (ch.name.indexOf('Entrance_Door_L_') === 0) {
          moveDoorL.push(ch);
        } else if (ch.name.indexOf('Entrance_Door_R_') === 0) {
          moveDoorR.push(ch);
        } else if (ch.name.indexOf('Ceiling_Fluorescent_') === 0 && ch.name.indexOf('Diffuser') !== -1) {
          ch.traverse(function(m) {
            if (m.isMesh && m.material) {
              m.material.emissive = new THREE.Color(0xbce8f5);
              m.material.emissiveIntensity = 1.15;
              lobbyFluoroMats.push(m.material);
            }
          });
        } else if (ch.name === 'Mailbox_Sconce_Diffuser') {
          ch.traverse(function(m) {
            if (m.isMesh && m.material) {
              m.material.emissive = new THREE.Color(0xffc278);
              m.material.emissiveIntensity = 1.25;
            }
          });
        } else if (ch.name === 'Elevator_Cab_LightPanel') {
          ch.traverse(function(m) {
            if (m.isMesh && m.material) {
              m.material.emissive = new THREE.Color(0xffb45c);
              m.material.emissiveIntensity = 1.35;
            }
          });
        }
      });

      // Reparent entrance door leaf parts under hinge pivots (offset by pivot local pos)
      moveDoorL.forEach(function(part) {
        doorPivotL.add(part);
        part.position.sub(doorPivotL.position);
      });
      moveDoorR.forEach(function(part) {
        doorPivotR.add(part);
        part.position.sub(doorPivotR.position);
      });

      applyElevDoors(currentElevOpen);
      lobbyGroup.userData.glbReady = true;
      lobbyGroup.userData.loadedGLB = 'assets/models/lobby14_unique.glb';
    }).catch(function(err) {
      console.error('STERTY lobby GLB error:', err);
    });

    // --- ERASER ENTITY (CC-BY: Man in Gray Trench Coat (Shaved Head) by SidewalkNZ) ---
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
    entityGroup.position.set(0.45, 0.0, -4.55); // Inside elevator shaft gap
    lobbyInner.add(entityGroup);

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

    // --- STAGED REAL GLB PROPS ON CONCIERGE WOODEN DESK (top Y = 0.84) ---
    var propJobs = [
      function() {
        // Real volna_radio.glb neatly grounded on the wooden concierge desk facing the lobby
        ctx.loadGLBUrl('assets/models/volna_radio.glb', { tint: 0xd0ccc2, doubleSide: true }).then(function(radioObj) {
          if (!radioObj) return;
          radioObj.name = 'LOBBY_VOLNA_RADIO';
          radioObj.scale.setScalar(0.85);
          radioObj.rotation.y = -Math.PI * 0.62;
          radioObj.position.set(2.83, 0.84, 1.05);
          groundToY(radioObj, 0.84);
          lobbyInner.add(radioObj);
          if (ctx.placedProps) ctx.placedProps.push(radioObj);
        }).catch(function() {});

        // Real apt_phone.glb neatly grounded on the other end of the concierge desk
        ctx.loadGLBUrl('assets/models/apt_phone.glb', { tint: 0xb8beb8, doubleSide: true }).then(function(phoneObj) {
          if (!phoneObj) return;
          phoneObj.name = 'LOBBY_APT_PHONE';
          phoneObj.scale.setScalar(0.88);
          phoneObj.rotation.y = -Math.PI * 0.5;
          phoneObj.position.set(2.83, 0.84, 1.66);
          groundToY(phoneObj, 0.84);
          lobbyInner.add(phoneObj);
          if (ctx.placedProps) ctx.placedProps.push(phoneObj);
        }).catch(function() {});
      }
    ];

    return {
      group: lobbyGroup,
      inner: lobbyInner,
      loadPromise: lobbyLoadPromise,
      propJobs: propJobs,
      doorPivotL: doorPivotL,
      doorPivotR: doorPivotR,
      getElevDoorL: function() { return elevDoorL; },
      getElevDoorR: function() { return elevDoorR; },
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
