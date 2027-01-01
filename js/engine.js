/* СТЁРТЫЙ — Акт I: js/engine.js (Clean Rebuild v3)
 * - Pointer Lock on canvas click + smooth drag-to-look fallback + e.preventDefault() on contextmenu
 * - Strict touch UI detection (body.is-touch) — ZERO leak on desktop!
 * - Solid axis-separated circle-vs-AABB resolveCollisions covering yard, PO-2 fence, props, lobby, elevator cab & КВ. 14
 * - Tight [E] view-cone raycast (dot > 0.65)
 * - Physical working elevator ride (lobby <-> 4th floor КВ. 14)
 * - Living camera accel/decel damping, velocity head-bob & handheld flashlight follow-lag
 * - Subtly flickering lobby ceiling tube & F1 debug HUD
 */
(function(global) {
  'use strict';

  var renderer = null, scene = null, camera = null;
  var yard = null, lobby = null, apt14 = null;
  var placedProps = [];
  var resScale = 1.0, fpsSmooth = 60, debugVisible = false;
  var rafId = 0, lastTime = 0, clockT = 0, stepAccum = 0, chalkTimer = 0, aptChalkTimer = 0;
  var elevStuckPlayed = false;
  var flTargetPos = new THREE.Vector3();
  var flSmoothPos = new THREE.Vector3();
  var _tmpFwd = new THREE.Vector3();
  var _tmpTo = new THREE.Vector3();

  var porchLight, streetLamp1, streetLamp2, lobbyLampMain, elevShaftLight, strobeLight, flashlight;
  var canvas, strobeEl, blackoutEl, reticleEl, subEl, promptEl, objEl, framesBadge, elevBadge, elevFloorEl, hideBadge, stamFill, debugHud;

  // --- SOLID AABB COLLIDERS (minX, maxX, minZ, maxZ) ---
  var YARD_AABBS = [
    [3.65, 7.20, -15.40, -13.00],  // Lyuda + kiosk walls
    [-7.20, -3.70, -24.95, -18.65], // garage 1
    [-7.20, -3.70, -19.00, -14.85], // garage 2
    [-7.05, -5.65, -6.55, -5.05],   // trash dumpster
    [-3.40, -1.50, -1.95, -1.35],   // bench left
    [2.35, 2.95, -3.50, -1.60],     // bench right
    [-3.95, -2.75, -9.10, -8.10],   // notice board
    [-1.58, -1.12, -21.02, -20.58], // no-entry sign post
    [4.80, 5.15, -9.05, -6.15],     // carpet rack
    [5.05, 5.45, -4.60, -3.20],     // pullup bar
    [-2.75, -2.50, -11.58, -11.22], // gas arch leg L
    [2.50, 2.75, -11.58, -11.22],   // gas arch leg R
    [-2.62, -2.28, -14.96, -14.64], // lamp 1
    [2.28, 2.62, -7.96, -7.64],     // lamp 2
    [-6.45, -5.95, -13.75, -13.25], // tree 1
    [6.15, 6.65, -21.25, -20.75],   // tree 2
    [-4.35, -2.05, -28.95, -28.25], // jersey barrier 1
    [-1.19, 1.19, -28.95, -28.25],  // jersey barrier 2
    [2.05, 4.35, -28.95, -28.25]    // jersey barrier 3
  ];

  // Bespoke 23.glb Lobby #14 AABBs (world = (-localX, 4.30 - localZ))
  var LOBBY_AABBS = [
    [-3.80, -2.48, 2.25, 3.75], // Concierge wooden desk (wall-extended so pushout stays inside room)
    [-2.41, -2.03, 2.76, 3.14], // Concierge stool
    [-3.80, -2.96, 5.61, 6.29], // Fusebox cabinet
    [3.18, 3.80, 1.98, 3.32],   // Mailbox bank
    [1.90, 3.80, 4.10, 6.80],   // Stair flight footprint
    [1.45, 3.80, 6.78, 8.60]    // Stair landing + support pillar
  ];

  // Apt 14 local AABBs (offset by OX = 40.0)
  var APT14_AABBS = [
    [-8.55, -7.82, -0.95, 2.05], // kitchen counter
    [-8.55, -7.78, 3.25, 4.05],  // fridge
    [-7.35, -6.15, 2.05, 2.85],  // kitchen table
    [-3.02, -1.85, 3.56, 4.20],  // wardrobe
    [-6.02, -5.54, -1.08, -0.08], // shelf
    [-4.98, -4.32, -0.62, -0.08], // TV
    [-2.82, -2.28, -0.12, 0.42]   // floor lamp
  ];

  function pushOutAABB(x, z, r, b) {
    var cx = Math.max(b[0], Math.min(x, b[1]));
    var cz = Math.max(b[2], Math.min(z, b[3]));
    var dx = x - cx, dz = z - cz;
    var distSq = dx * dx + dz * dz;
    if (distSq >= r * r) return { x: x, z: z };
    if (distSq > 1e-8) {
      var dist = Math.sqrt(distSq);
      return { x: cx + (dx / dist) * r, z: cz + (dz / dist) * r };
    }
    var penL = Math.abs(x - b[0]);
    var penR = Math.abs(b[1] - x);
    var penT = Math.abs(z - b[2]);
    var penB = Math.abs(b[3] - z);
    var m = Math.min(penL, penR, penT, penB);
    if (m === penL) return { x: b[0] - r, z: z };
    if (m === penR) return { x: b[1] + r, z: z };
    if (m === penT) return { x: x, z: b[2] - r };
    return { x: x, z: b[3] + r };
  }

  function resolveCollisions(nx, nz) {
    var st = global.STERTY_STATE.state;
    var r = global.STERTY_STATE.player.radius || 0.35;
    var x = nx, z = nz, i, res;

    if (st.floor === 'apt14') {
      var ox = apt14 ? apt14.originX : 40.0;
      var lx = x - ox, lz = z;
      // Outer bounds across kitchen (-8.5), living room, landing, and cab (+3.1)
      lx = Math.max(-8.18, Math.min(3.05, lx));
      lz = Math.max(-1.02, Math.min(4.42, lz));
      // Landing north/south walls
      if (lx > -1.75) {
        lz = Math.max(0.58, Math.min(3.82, lz));
      }
      // East wall between landing and elevator cab
      if (lx > 1.72 && (lz < 1.55 || lz > 2.85)) {
        lx = 1.72;
      }
      if (lx > 1.78 && st.elevDoorAnim < 0.55) {
        lx = 1.72;
      }
      // West landing wall / КВ. 14 doorway (z = 1.5 .. 2.9 open)
      if (lx > -2.05 && lx < -1.58 && (lz < 1.58 || lz > 2.82)) {
        lx = (nx - ox < -1.82) ? -2.05 : -1.58;
      }
      // Divider wall between living room & kitchen (x = -5.42, arch open z = 1.2 .. 2.8)
      if (lx > -5.72 && lx < -5.12 && (lz < 1.28 || lz > 2.72)) {
        lx = (nx - ox < -5.42) ? -5.72 : -5.12;
      }
      for (i = 0; i < APT14_AABBS.length; i++) {
        res = pushOutAABB(lx, lz, r, APT14_AABBS[i]);
        lx = res.x; lz = res.z;
      }
      return { x: ox + lx, z: lz };
    }

    // --- YARD + LOBBY ---
    x = Math.max(-7.35, Math.min(7.35, x));
    z = Math.max(-29.15, Math.min(9.55, z)); // PO-2 fence hard barrier at z = -29.8!

    if (st.insideLobby || z > -0.05) {
      var elevOpen = st.panelSolved && st.elevDoorAnim > 0.55;
      var inElevX = (x > -0.92 && x < 0.02);
      var maxZ = (elevOpen && inElevX) ? 9.46 : (8.10 - r);
      var minZ = (st.doorOpen && Math.abs(x) <= 0.65) ? -29.15 : (0.50 + r);
      for (i = 0; i < LOBBY_AABBS.length; i++) {
        res = pushOutAABB(x, z, r, LOBBY_AABBS[i]);
        x = res.x; z = res.z;
      }
      // Always re-clamp to room outer walls AFTER AABB pushout so wall-hugging props never push outside
      inElevX = (x > -0.92 && x < 0.02);
      x = Math.max(-3.20 + r, Math.min(3.20 - r, x));
      if (z > 8.10 - r && !inElevX) { z = 8.10 - r; }
      if (z > 8.10) { x = Math.max(-1.05 + r, Math.min(0.15 - r, x)); }
      maxZ = (elevOpen && inElevX) ? 9.46 : (8.10 - r);
      minZ = (st.doorOpen && Math.abs(x) <= 0.65) ? -29.15 : (0.50 + r);
      z = Math.max(minZ, Math.min(maxZ, z));
    } else {
      // Entrance facade wall: ONLY pass through open doorway (|x| <= 0.68)
      if (z > -0.45 && (Math.abs(x) > 0.68 || !st.doorOpen)) {
        z = -0.45;
      }
      for (i = 0; i < YARD_AABBS.length; i++) {
        res = pushOutAABB(x, z, r, YARD_AABBS[i]);
        x = res.x; z = res.z;
      }
    }
    return { x: x, z: z };
  }

  // Tight [E] view-cone check: distance AND facing roughly toward target (dot > 0.65)
  function isLookingAt(wx, wy, wz, maxDist, minDot) {
    var p = global.STERTY_STATE.player;
    var dx = wx - p.x, dy = wy - p.y, dz = wz - p.z;
    var d = Math.sqrt(dx * dx + dz * dz);
    if (d > maxDist) return false;
    var inv = 1.0 / (Math.sqrt(dx * dx + dy * dy + dz * dz) || 1);
    _tmpTo.set(dx * inv, dy * inv, dz * inv);
    _tmpFwd.set(0, 0, -1).applyQuaternion(camera.quaternion);
    return _tmpFwd.dot(_tmpTo) >= (minDot || 0.65);
  }

  function detectTouchDevice() {
    var hasTouch = ('ontouchstart' in global) || (navigator.maxTouchPoints > 0);
    var isCoarse = global.matchMedia && global.matchMedia('(pointer: coarse)').matches;
    var isTouch = hasTouch && (isCoarse || global.innerWidth <= 900);
    document.body.classList.toggle('is-touch', !!isTouch);
  }

  function setBoot(pct, txt) {
    var b = document.getElementById('bootBar'); var t = document.getElementById('bootText');
    if (b) b.style.width = pct + '%';
    if (t) t.textContent = txt;
  }
  function hideBoot() {
    var el = document.getElementById('bootLoader'); if (!el) return;
    el.classList.add('hide'); setTimeout(function() { el.style.display = 'none'; }, 360);
  }

  function bytesToBase64(u8) {
    var bin = '', chunk = 0x8000;
    for (var i = 0; i < u8.length; i += chunk) bin += String.fromCharCode.apply(null, u8.subarray(i, Math.min(i + chunk, u8.length)));
    return btoa(bin);
  }
  function b64ToBytes(b64) {
    var bin = atob(b64), out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function dequant(b64, mn, mx, comps) {
    var bytes = b64ToBytes(b64), u16 = new Uint16Array(bytes.buffer, bytes.byteOffset, bytes.byteLength >> 1);
    var f32 = new Float32Array(u16.length), n = u16.length / comps;
    for (var i = 0; i < n; i++) for (var c = 0; c < comps; c++) f32[i * comps + c] = mn[c] + (u16[i * comps + c] / 65535.0) * (mx[c] - mn[c]);
    return f32;
  }
  function buildGeo(p) {
    var geo = new THREE.BufferGeometry();
    var pos = p.mn && p.mx ? dequant(p.p, p.mn, p.mx, 3) : (Array.isArray(p.p) ? dequant(p.p[0], p.p[1], p.p[2], 3) : new Float32Array(b64ToBytes(p.p).buffer));
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    if (p.nr) {
      var nb = b64ToBytes(p.nr), i8 = new Int8Array(nb.buffer, nb.byteOffset, nb.byteLength), nf = new Float32Array(i8.length);
      for (var i = 0; i < i8.length; i++) nf[i] = i8[i] / 127.0;
      geo.setAttribute('normal', new THREE.BufferAttribute(nf, 3));
    } else geo.computeVertexNormals();
    if (p.uv) {
      var uv = p.un && p.ux ? dequant(p.uv, p.un, p.ux, 2) : (Array.isArray(p.uv) ? dequant(p.uv[0], p.uv[1], p.uv[2], 2) : new Float32Array(b64ToBytes(p.uv).buffer));
      geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    }
    if (p.ix) {
      var ib = b64ToBytes(p.ix);
      var idx = p.is === 2 ? new Uint16Array(ib.buffer, ib.byteOffset, ib.byteLength >> 1) : new Uint32Array(ib.buffer, ib.byteOffset, ib.byteLength >> 2);
      geo.setIndex(new THREE.BufferAttribute(idx, 1));
    }
    return geo;
  }
  function makeDataTex(url, rx, ry, srgb) {
    var tex = new THREE.Texture(), img = new Image();
    img.onload = function() { tex.image = img; tex.needsUpdate = true; };
    img.src = url;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(rx || 1, ry || 1);
    tex.encoding = srgb ? THREE.sRGBEncoding : THREE.LinearEncoding;
    return tex;
  }
  var texLoader = new THREE.TextureLoader();
  function loadPBR(folderUrl, opts) {
    opts = opts || {}; var rx = opts.rx || 1, ry = opts.ry || 1;
    function prep(url, srgb) {
      var t = texLoader.load(url);
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
      t.encoding = srgb ? THREE.sRGBEncoding : THREE.LinearEncoding;
      t.anisotropy = (renderer && renderer.capabilities && renderer.capabilities.getMaxAnisotropy) ? Math.min(renderer.capabilities.getMaxAnisotropy(), 4) : 4;
      return t;
    }
    return {
      map: prep(folderUrl + '/color.jpg', true),
      normalMap: prep(folderUrl + '/normal.jpg', false),
      roughnessMap: prep(folderUrl + '/roughness.jpg', false),
      aoMap: opts.hasAO ? prep(folderUrl + '/ao.jpg', false) : null
    };
  }
  function parseGLBArrayBuffer(ab, opts) {
    opts = opts || {};
    var dv = new DataView(ab);
    if (dv.getUint32(0, true) !== 0x46546C67) throw new Error('Invalid GLB');
    var jsonLen = dv.getUint32(12, true);
    var gltf = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 20, jsonLen)));
    var binStart = 20 + jsonLen + 8;
    function getBufView(i) { var bv = gltf.bufferViews[i]; return new Uint8Array(ab, binStart + (bv.byteOffset || 0), bv.byteLength); }
    function getAccessor(i) {
      var acc = gltf.accessors[i], bv = gltf.bufferViews[acc.bufferView];
      var cmap = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
      var kmap = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
      var T = cmap[acc.componentType] || Float32Array, c = kmap[acc.type] || 1;
      var off = binStart + (bv.byteOffset || 0) + (acc.byteOffset || 0);
      return { array: new T(ab.slice(off, off + acc.count * c * T.BYTES_PER_ELEMENT)), itemSize: c };
    }
    var texCache = [];
    var imgTexCache = {};
    if (gltf.textures && gltf.images) {
      gltf.textures.forEach(function(tx, idx) {
        var srcIdx = tx.source;
        var imDef = gltf.images[srcIdx];
        if (!imDef || imDef.bufferView === undefined) { texCache[idx] = null; return; }
        if (imgTexCache[srcIdx]) { texCache[idx] = imgTexCache[srcIdx]; return; }
        var bytes = getBufView(imDef.bufferView), mime = imDef.mimeType || 'image/png';
        var tex = new THREE.Texture(), img = new Image();
        img.onload = function() { tex.image = img; tex.flipY = false; tex.needsUpdate = true; };
        img.src = 'data:' + mime + ';base64,' + bytesToBase64(bytes);
        tex.encoding = THREE.sRGBEncoding;
        if (opts.wrapRepeat) { tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping; }
        if (opts.pixelated) { tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; }
        if (renderer && renderer.capabilities && renderer.capabilities.getMaxAnisotropy) {
          tex.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
        }
        imgTexCache[srcIdx] = tex;
        texCache[idx] = tex;
      });
    }
    var matCache = [];
    (gltf.materials || []).forEach(function(m, idx) {
      var pbr = m.pbrMetallicRoughness || {}, col = new THREE.Color(1, 1, 1);
      if (pbr.baseColorFactor) col.setRGB(pbr.baseColorFactor[0], pbr.baseColorFactor[1], pbr.baseColorFactor[2]);
      if (opts.tint) col.multiply(new THREE.Color(opts.tint));
      var params = { color: col, roughness: pbr.roughnessFactor !== undefined ? pbr.roughnessFactor : 0.82, metalness: pbr.metallicFactor !== undefined ? pbr.metallicFactor : 0.05, side: opts.doubleSide ? THREE.DoubleSide : THREE.FrontSide };
      if (pbr.baseColorTexture && texCache[pbr.baseColorTexture.index]) params.map = texCache[pbr.baseColorTexture.index];
      if (m.emissiveTexture && texCache[m.emissiveTexture.index]) { params.emissive = new THREE.Color(0xffffff); params.emissiveMap = texCache[m.emissiveTexture.index]; params.emissiveIntensity = opts.emissiveIntensity || 0.85; }
      else if (opts.applyEmissiveFactor && m.emissiveFactor && (m.emissiveFactor[0] > 0 || m.emissiveFactor[1] > 0 || m.emissiveFactor[2] > 0)) {
        params.emissive = new THREE.Color(m.emissiveFactor[0], m.emissiveFactor[1], m.emissiveFactor[2]);
        params.emissiveIntensity = opts.emissiveIntensity || 0.95;
      }
      if (m.alphaMode === 'BLEND') { params.transparent = true; params.opacity = pbr.baseColorFactor ? pbr.baseColorFactor[3] : 0.5; params.depthWrite = false; }
      matCache[idx] = new THREE.MeshStandardMaterial(params);
    });
    var root = new THREE.Group();
    var boneSet = {};
    (gltf.skins || []).forEach(function(sk) { (sk.joints || []).forEach(function(ji) { boneSet[ji] = true; }); });
    var nodeObjs = [];
    var skinnedPending = [];
    (gltf.nodes || []).forEach(function(nd, ni) {
      var obj = boneSet[ni] ? new THREE.Bone() : new THREE.Group();
      obj.name = nd.name || ('node_' + ni);
      if (nd.matrix) { var m4 = new THREE.Matrix4(); m4.fromArray(nd.matrix); m4.decompose(obj.position, obj.quaternion, obj.scale); }
      else {
        if (nd.translation) obj.position.fromArray(nd.translation);
        if (nd.rotation) obj.quaternion.fromArray(nd.rotation);
        if (nd.scale) obj.scale.fromArray(nd.scale);
      }
      nodeObjs[ni] = obj;
    });
    (gltf.nodes || []).forEach(function(nd, ni) {
      var obj = nodeObjs[ni];
      if (nd.mesh !== undefined) {
        var hasSkin = !opts.forceStatic && nd.skin !== undefined && gltf.skins && gltf.skins[nd.skin];
        (gltf.meshes[nd.mesh].primitives || []).forEach(function(pr) {
          var geo = new THREE.BufferGeometry();
          if (pr.attributes.POSITION !== undefined) { var pa = getAccessor(pr.attributes.POSITION); geo.setAttribute('position', new THREE.BufferAttribute(pa.array, pa.itemSize)); }
          if (pr.attributes.NORMAL !== undefined) { var na = getAccessor(pr.attributes.NORMAL); geo.setAttribute('normal', new THREE.BufferAttribute(na.array, na.itemSize)); }
          if (pr.attributes.TEXCOORD_0 !== undefined) { var ta = getAccessor(pr.attributes.TEXCOORD_0); geo.setAttribute('uv', new THREE.BufferAttribute(ta.array, ta.itemSize)); }
          if (hasSkin && pr.attributes.JOINTS_0 !== undefined) { var ja = getAccessor(pr.attributes.JOINTS_0); geo.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(ja.array), ja.itemSize)); }
          if (hasSkin && pr.attributes.WEIGHTS_0 !== undefined) { var wa = getAccessor(pr.attributes.WEIGHTS_0); geo.setAttribute('skinWeight', new THREE.BufferAttribute(new Float32Array(wa.array), wa.itemSize)); }
          if (pr.indices !== undefined) { var ia = getAccessor(pr.indices); geo.setIndex(new THREE.BufferAttribute(ia.array, 1)); }
          else if (!pr.attributes.NORMAL) geo.computeVertexNormals();
          var baseMat = (pr.material !== undefined && matCache[pr.material]) ? matCache[pr.material] : new THREE.MeshStandardMaterial({ color: opts.tint || 0x8a9498, roughness: 0.85 });
          var mesh;
          if (hasSkin) {
            baseMat = baseMat.clone();
            baseMat.skinning = true;
            mesh = new THREE.SkinnedMesh(geo, baseMat);
            skinnedPending.push({ mesh: mesh, skinDef: gltf.skins[nd.skin] });
          } else {
            mesh = new THREE.Mesh(geo, baseMat);
          }
          if (opts.onMesh) opts.onMesh(mesh);
          obj.add(mesh);
        });
      }
      (nd.children || []).forEach(function(ci) { if (nodeObjs[ci]) obj.add(nodeObjs[ci]); });
    });
    (gltf.scenes[(gltf.scene || 0)].nodes || []).forEach(function(ni) { if (nodeObjs[ni]) root.add(nodeObjs[ni]); });
    skinnedPending.forEach(function(sp) {
      var sk = sp.skinDef;
      var bones = (sk.joints || []).map(function(ji) { return nodeObjs[ji]; });
      var invArr = sk.inverseBindMatrices !== undefined ? getAccessor(sk.inverseBindMatrices).array : null;
      var boneInvs = bones.map(function(_, bi) {
        var m = new THREE.Matrix4();
        if (invArr) m.fromArray(invArr, bi * 16);
        return m;
      });
      sp.mesh.bind(new THREE.Skeleton(bones, boneInvs));
    });
    if (opts.loadAnims && gltf.animations && gltf.animations.length && THREE.AnimationClip) {
      var clips = [];
      var filterNames = opts.animFilter || null;
      gltf.animations.forEach(function(an) {
        var nm = an.name || 'clip';
        if (filterNames && filterNames.indexOf(nm) === -1) return;
        var tracks = [];
        (an.channels || []).forEach(function(ch) {
          var sm = an.samplers[ch.sampler];
          var ni = ch.target.node;
          if (ni === undefined || !nodeObjs[ni]) return;
          var tAcc = getAccessor(sm.input).array;
          var vAcc = getAccessor(sm.output).array;
          var path = ch.target.path;
          var targetName = nodeObjs[ni].name;
          if (path === 'translation') tracks.push(new THREE.VectorKeyframeTrack(targetName + '.position', tAcc, vAcc));
          else if (path === 'rotation') tracks.push(new THREE.QuaternionKeyframeTrack(targetName + '.quaternion', tAcc, vAcc));
          else if (path === 'scale') tracks.push(new THREE.VectorKeyframeTrack(targetName + '.scale', tAcc, vAcc));
        });
        if (tracks.length) clips.push(new THREE.AnimationClip(nm, -1, tracks));
      });
      root.userData.animations = clips;
    }
    return root;
  }
  function loadGLBUrl(url, opts) {
    return fetch(url).then(function(r) { return r.ok ? r.arrayBuffer() : null; }).then(function(ab) { return ab ? parseGLBArrayBuffer(ab, opts) : null; }).catch(function() { return null; });
  }
  function placeGLBUrl(targetGroup, url, key, x, y, z, rotY, scale, opts) {
    loadGLBUrl(url, opts).then(function(obj) {
      if (!obj) return;
      obj.position.set(x, y, z);
      if (opts && opts.rotX) { obj.rotation.set(opts.rotX, rotY || 0, opts.rotZ || 0); } else if (rotY) { obj.rotation.y = rotY; }
      if (scale) obj.scale.setScalar(scale);
      obj.userData.propKey = key; obj.userData.isSupport = !!(opts && opts.ground === false);
      targetGroup.add(obj); placedProps.push(obj);
    });
  }
  function decodePackedModel(pack, opts) {
    opts = opts || {};
    var texs = (pack.im || []).map(function(u) { return makeDataTex(u, 1, 1, true); });
    var mats = (pack.mt || []).map(function(m) {
      var col = new THREE.Color(m.c ? m.c[0] : 1, m.c ? m.c[1] : 1, m.c ? m.c[2] : 1);
      if (opts.tint) col.multiply(new THREE.Color(opts.tint));
      var params = { color: col, roughness: m.r !== undefined ? m.r : 0.85, metalness: m.m !== undefined ? m.m : 0.05, side: opts.doubleSide ? THREE.DoubleSide : THREE.FrontSide };
      var ti = m.i !== undefined ? m.i : m.t;
      if (ti !== undefined && ti !== null && texs[ti]) params.map = texs[ti];
      if (m.e && (m.e[0] > 0 || m.e[1] > 0 || m.e[2] > 0)) params.emissive = new THREE.Color(m.e[0], m.e[1], m.e[2]);
      if (m.a === 'MASK') params.alphaTest = 0.45;
      if (m.a === 'BLEND') { params.transparent = true; params.opacity = m.c && m.c[3] !== undefined ? m.c[3] : 0.85; }
      if (opts.onMaterial) opts.onMaterial(m, params);
      return new THREE.MeshStandardMaterial(params);
    });
    var geos = (pack.ms || []).map(function(entry) {
      var prims = Array.isArray(entry) ? entry : (entry && entry.pr ? entry.pr : []);
      return prims.map(function(p) { return { geo: buildGeo(p), mt: p.mi !== undefined ? p.mi : (p.mt || 0) }; });
    });
    function buildNode(idx) {
      var nd = pack.nd[idx], grp = new THREE.Group(), tr = nd.t || nd.p;
      if (tr) grp.position.set(tr[0], tr[1], tr[2]);
      if (nd.q) grp.quaternion.set(nd.q[0], nd.q[1], nd.q[2], nd.q[3]);
      if (nd.s) grp.scale.set(nd.s[0], nd.s[1], nd.s[2]);
      if (nd.m !== undefined && geos[nd.m]) geos[nd.m].forEach(function(pr) {
        var mesh = new THREE.Mesh(pr.geo, mats[pr.mt] || mats[0]);
        mesh.userData.matName = (pack.mt[pr.mt] && pack.mt[pr.mt].n) || '';
        if (opts.onMesh) opts.onMesh(mesh, nd);
        grp.add(mesh);
      });
      (nd.c || []).forEach(function(ci) { grp.add(buildNode(ci)); });
      return grp;
    }
    var root = new THREE.Group();
    if (pack.rt && pack.rt.length) pack.rt.forEach(function(ri) { root.add(buildNode(ri)); });
    else if (pack.nd && pack.nd.length) for (var k = 0; k < pack.nd.length; k++) root.add(buildNode(k));
    return root;
  }
  function makeHaloMesh(colorHex, size, opacity) {
    var mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uCol: { value: new THREE.Color(colorHex) }, uOp: { value: opacity } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: 'precision mediump float; varying vec2 vUv; uniform vec3 uCol; uniform float uOp; void main(){ float d = length(vUv - 0.5) * 2.0; float a = clamp(1.0 - d, 0.0, 1.0); a = a * a * uOp; gl_FragColor = vec4(uCol * a, a); }'
    });
    return new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
  }
  function makeLightCone(colorHex, rTop, rBot, height, opacity) {
    var mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.FrontSide, blending: THREE.AdditiveBlending,
      uniforms: { uCol: { value: new THREE.Color(colorHex) }, uOp: { value: opacity } },
      vertexShader: 'varying vec2 vUv; varying vec3 vNrm; varying vec3 vView; void main(){ vUv=uv; vec4 mv = modelViewMatrix * vec4(position,1.0); vNrm = normalize(normalMatrix * normal); vView = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'precision mediump float; varying vec2 vUv; varying vec3 vNrm; varying vec3 vView; uniform vec3 uCol; uniform float uOp; void main(){ float vFade = smoothstep(0.0, 0.42, vUv.y) * smoothstep(1.0, 0.62, vUv.y); float fres = pow(abs(dot(normalize(vNrm), normalize(vView))), 1.7); float a = vFade * fres * uOp; gl_FragColor = vec4(uCol * a, a); }'
    });
    return new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, height, 18, 1, true), mat);
  }

  function showSub(txt, dur) {
    if (!subEl) return;
    subEl.textContent = txt;
    if (dur > 0) subEl.classList.add('show'); else subEl.classList.remove('show');
    if (dur > 0) { clearTimeout(showSub._t); showSub._t = setTimeout(function() { subEl.classList.remove('show'); }, dur * 1000); }
  }

  function updateObjective() {
    var st = global.STERTY_STATE.state;
    if (!objEl) return;
    if (st.flags.apt14ChalkRevealed) objEl.textContent = 'ЦЕЛЬ: П-09 · ПОСЛЕДНИЙ АВТОБУС (ЛИФТ ВНИЗ)';
    else if (st.floor === 'apt14') objEl.textContent = 'ЦЕЛЬ: ОСМОТРИТЕ КВ. 14 (ЧАЙНИК, ЗАПИСКА, [C])';
    else if (st.phase === 'street') objEl.textContent = 'ЦЕЛЬ: ВОЙДИТЕ В ПОДЪЕЗД №4';
    else if (st.phase === 'lobby_intro') objEl.textContent = 'ЦЕЛЬ: ОТВЕТЬТЕ НА ДОМОФОН [E]';
    else if (st.phase === 'lobby_search') objEl.textContent = 'ЦЕЛЬ: ОСМОТРИТЕ ЯЩИК №14 / ТЕЛЕФОН [E]';
    else if (st.phase === 'fuse_puzzle') objEl.textContent = 'ЦЕЛЬ: ВКЛЮЧИТЕ ЭЛЕКТРОЩИТОК [E]';
    else if (st.elevState === 'open_lobby') objEl.textContent = 'ЦЕЛЬ: ВОЙДИТЕ В ЛИФТ НА 4 ЭТ. (КВ. 14)';
    else if (st.phase === 'chase') objEl.textContent = 'ПОГОНЯ: ВСПЫШКА [C] ИЛИ УКРЫТИЕ [Q]';
  }

  function exitPointerLockSafe() {
    try { if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock(); } catch (e) {}
  }

  function closeAllModals() {
    document.querySelectorAll('.modalBack').forEach(function(m) { m.classList.remove('open'); });
    global.STERTY_STATE.state.modal = null;
  }

  function openModal(name) {
    closeAllModals();
    exitPointerLockSafe();
    global.STERTY_STATE.resetInputs();
    var el = document.getElementById(name + 'Modal');
    if (el) { el.classList.add('open'); global.STERTY_STATE.state.modal = name; }
    if (name === 'bag' && global.STERTY_BAG3D) global.STERTY_BAG3D.syncUI();
    if (name === 'panel') syncSwitchUI();
  }

  function syncSwitchUI() {
    var st = global.STERTY_STATE.state;
    for (var i = 0; i < 3; i++) {
      var b = document.getElementById('sw' + i); if (!b) continue;
      b.classList.toggle('on', st.panelSwitches[i]);
      var sEl = b.querySelector('.swState'); if (sEl) sEl.textContent = st.panelSwitches[i] ? 'ВКЛ' : 'ВЫКЛ';
    }
  }

  function applyGamma(v) {
    var st = global.STERTY_STATE.state;
    st.gamma = Math.max(0.85, Math.min(2.1, parseFloat(v) || 1.18));
    global.STERTY_STATE.safeSetStore(global.STERTY_STATE.STORAGE_GAMMA, st.gamma.toFixed(2));
    if (renderer) renderer.toneMappingExposure = st.gamma;
    ['gammaVal', 'menuGammaVal'].forEach(function(id) { var e = document.getElementById(id); if (e) e.textContent = st.gamma.toFixed(2); });
    ['gammaRange', 'menuGammaRange'].forEach(function(id) { var e = document.getElementById(id); if (e) e.value = st.gamma.toFixed(2); });
  }

  function applyResolutionScale(scale) {
    resScale = Math.max(0.65, Math.min(1.0, scale));
    var w = global.innerWidth, h = global.innerHeight;
    renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, 1.5) * resScale);
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
  }

  function fireFlash() {
    var st = global.STERTY_STATE.state;
    if (st.frames <= 0 || st.modal) return;
    st.frames--;
    st.strobeTimer = 0.22; st.doubleExpTimer = 0.16;
    if (framesBadge) framesBadge.textContent = 'КАДРОВ: ' + st.frames + ' / ' + st.maxFrames;
    global.STERTY_AUDIO.unlock();
    global.STERTY_AUDIO.playShutter(true);
    if (st.floor === 'apt14' && apt14) {
      aptChalkTimer = 6.5;
      st.flags.apt14ChalkRevealed = true;
      global.STERTY_STATE.persistFlags();
      apt14.hiddenClueMat.opacity = 0.95;
      updateObjective();
      showSub('Вспышка! На стене проступило: «П-09 · ПОСЛЕДНИЙ АВТОБУС В ДЕПО · 23:41»', 3.4);
    } else {
      chalkTimer = 4.2;
      st.clueRevealed = true;
      if (lobby && lobby.clueMat) lobby.clueMat.opacity = 0.88;
      if (lobby && lobby.hiddenChalkMat) lobby.hiddenChalkMat.opacity = 0.92;
      if (lobby && lobby.entityGroup && lobby.entityGroup.visible) {
        st.eraserStun = 2.2; lobby.ghostBody.visible = true;
        showSub('Вспышка! Раздвоенный кадр — Стёртый замер на 2.2 секунды.', 2.2);
      } else {
        showSub('Вспышка! На стене проступил мел: КВ. 14 · I↑ II↓ III↑', 2.4);
      }
    }
    if (global.STERTY_BAG3D) global.STERTY_BAG3D.syncUI();
  }

  function triggerPTShift() {
    var st = global.STERTY_STATE.state;
    if (st.flags.loopShifted) return;
    st.flags.loopShifted = true;
    global.STERTY_STATE.persistFlags();
    if (yard) yard.applyPTShift();
    global.STERTY_AUDIO.triggerSilenceDrop(1.8);
    setTimeout(function() { global.STERTY_AUDIO.playDistantCry(); }, 1850);
    showSub('Во дворе погас киоск Люды... Объявление у подъезда перечёркнуто.', 3.2);
  }

  function getActiveInteract() {
    var st = global.STERTY_STATE.state;
    if (st.floor === 'apt14' && apt14) {
      var ox = apt14.originX;
      if (isLookingAt(ox - 6.98, 0.95, 2.52, 2.2, 0.65)) return { id: 'kettle', label: '[E] ЧАЙНИК (ТЁПЛЫЙ)' };
      if (isLookingAt(ox - 6.58, 0.84, 2.38, 2.2, 0.65)) return { id: 'apt_note', label: '[E] ЗАПИСКА И ЧЕК 23:41' };
      if (isLookingAt(ox + 2.15, 1.28, 1.52, 2.1, 0.55) || isLookingAt(ox + 1.69, 1.28, 1.22, 2.0, 0.55)) return { id: 'elev_down', label: '[E] ЛИФТ ВНИЗ (1 ЭТ.)' };
      return null;
    }
    if (!st.insideLobby) {
      if (isLookingAt(4.42, 1.48, -14.2, 2.8, 0.55)) return { id: 'kiosk', label: '[E] ОСМОТРЕТЬ КИОСК ЛЮДЫ' };
      if (isLookingAt(-3.35, 1.62, -8.6, 2.5, 0.60)) return { id: 'board', label: '[E] ДОСКА ОБЪЯВЛЕНИЙ' };
      if (!st.doorOpen && isLookingAt(0.0, 1.35, -0.05, 2.4, 0.60)) return { id: 'door', label: '[E] ОТКРЫТЬ ДВЕРЬ ПОДЪЕЗДА' };
      return null;
    }
    // Lobby #14 bespoke 23.glb (tight view-cone raycast!)
    if (!st.intercomDone && isLookingAt(-0.95, 1.25, 0.61, 2.0, 0.60)) return { id: 'intercom', label: '[E] ОТВЕТИТЬ НА ДОМОФОН' };
    if (isLookingAt(3.12, 1.40, 2.65, 2.2, 0.60)) return { id: 'mailbox', label: '[E] ПОЧТОВЫЙ ЯЩИК №14' };
    if (isLookingAt(-2.83, 0.94, 2.64, 2.2, 0.60)) return { id: 'phone', label: '[E] СТАРЫЙ ТЕЛЕФОН' };
    if (!st.panelSolved && isLookingAt(-2.98, 1.48, 5.95, 2.2, 0.60)) return { id: 'fuse', label: '[E] ЭЛЕКТРОЩИТОК' };
    if (isLookingAt(-1.34, 1.28, 8.08, 2.2, 0.55)) return { id: 'elev_call', label: st.panelSolved ? '[E] ВЫЗВАТЬ ЛИФТ' : '[E] КНОПКА ЛИФТА' };
    if (st.panelSolved && st.elevState === 'open_lobby' && isLookingAt(-0.45, 1.28, 9.01, 2.3, 0.55)) return { id: 'elev_up', label: '[E] ПОЕХАТЬ НА 4 ЭТ. (КВ. 14)' };
    return null;
  }

  function tryInteract() {
    var st = global.STERTY_STATE.state;
    global.STERTY_AUDIO.unlock();
    if (st.modal === 'note') { closeAllModals(); return; }
    if (st.modal) return;
    var act = getActiveInteract();
    if (!act) return;

    switch (act.id) {
      case 'kiosk':
        st.flags.kioskVisited = true; global.STERTY_STATE.persistFlags();
        global.STERTY_AUDIO.playUiClick(360);
        showSub('Чек Люды (23:41): «Не ходи в четвёртый подъезд». Сохранено в рюкзаке.', 3.0);
        break;
      case 'board':
        st.flags.boardRead = true; global.STERTY_STATE.persistFlags();
        global.STERTY_AUDIO.playUiClick(300);
        showSub('Доска объявлений: «Отдам пианино, 5 эт.» · «НЕ ЗВОНИТЬ В КВ. 14».', 3.0);
        break;
      case 'door':
        st.doorOpen = true; st.doorTarget = 1.0; st.phase = 'lobby_intro';
        global.STERTY_AUDIO.playDoorCreak(true); updateObjective();
        showSub('Двери открылись на себя. Входи.', 2.0);
        break;
      case 'intercom':
        st.intercomDone = true; st.phase = 'lobby_search';
        global.STERTY_AUDIO.playIntercomRing(); updateObjective();
        showSub('Домофон: короткие гудки... «Ящик №14 открыт».', 2.8);
        break;
      case 'mailbox':
        st.noteRead = true; if (st.phase === 'lobby_search') st.phase = 'fuse_puzzle';
        global.STERTY_AUDIO.playUiClick(280); updateObjective(); openModal('note');
        break;
      case 'phone':
        st.flags.phoneUsed = true; global.STERTY_STATE.persistFlags();
        global.STERTY_AUDIO.playUvbBuzzer(); triggerPTShift();
        showSub('Трубка хрипит на волне УВБ-76: «П-09... кв. 14... не оборачивайся».', 3.2);
        break;
      case 'fuse':
        openModal('panel');
        break;
      case 'elev_call':
        if (!st.panelSolved) {
          global.STERTY_AUDIO.playUiClick(180);
          showSub('Нет питания. Сначала включите электрощиток.', 2.4);
        } else {
          st.elevState = 'open_lobby'; st.elevDoorTarget = 1.0;
          global.STERTY_AUDIO.playElevDoorSlide(true);
          updateObjective();
          showSub('Двери лифта открываются. Заходите внутрь.', 2.4);
        }
        break;
      case 'elev_up':
        st.elevState = 'riding_up'; st.elevRideTimer = 2.4; st.elevDoorTarget = 0.0;
        global.STERTY_AUDIO.playElevDoorSlide(false);
        global.STERTY_AUDIO.playElevRide(2.3);
        showSub('Лифт поднимается на 4-й этаж...', 2.4);
        break;
      case 'elev_down':
        st.elevState = 'riding_down'; st.elevRideTimer = 2.2; st.elevDoorTarget = 0.0;
        global.STERTY_AUDIO.playElevDoorSlide(false);
        global.STERTY_AUDIO.playElevRide(2.1);
        showSub('Лифт спускается на 1-й этаж...', 2.2);
        break;
      case 'kettle':
        st.flags.kettleInspected = true; global.STERTY_STATE.persistFlags();
        global.STERTY_AUDIO.playUiClick(410);
        showSub('Чайник ещё тёплый. Будто я только что вышел.', 3.0);
        break;
      case 'apt_note':
        st.flags.apt14ReceiptRead = true; global.STERTY_STATE.persistFlags();
        global.STERTY_AUDIO.playUiClick(290);
        showSub('Чек 23:41 и записка моим почерком: «П-09 подписан моим почерком — не вспоминай, что было у остановки».', 4.0);
        break;
    }
  }

  function applyPanelPuzzle() {
    var st = global.STERTY_STATE.state;
    var ok = st.panelSwitches[0] === st.switchesSolution[0] &&
             st.panelSwitches[1] === st.switchesSolution[1] &&
             st.panelSwitches[2] === st.switchesSolution[2];
    var msg = document.getElementById('panelMsg');
    global.STERTY_AUDIO.playBreakerClunk(ok);
    if (ok) {
      st.panelSolved = true;
      st.elevState = 'open_lobby';
      st.elevDoorTarget = 1.0;
      if (lobby && lobby.elevCallLedMat) lobby.elevCallLedMat.color.setHex(0xffb85c);
      if (lobby) lobby.drawElevFloor(1, true);
      if (elevBadge) elevBadge.classList.add('show');
      if (elevFloorEl) elevFloorEl.textContent = '01';
      closeAllModals();
      global.STERTY_AUDIO.playElevDoorSlide(true);
      updateObjective();
      showSub('Питание подано. Двери лифта открылись — можно подняться в КВ. 14.', 3.2);
    } else {
      st.blackoutTimer = 1.4;
      st.eraserAggro += 1;
      global.STERTY_AUDIO.playShortCircuit();
      if (msg) msg.textContent = 'КОРОТКОЕ ЗАМЫКАНИЕ! Неверная комбинация. Проверьте заметку или сделайте вспышку [C] у стены.';
    }
  }

  function resetGame() {
    global.STERTY_STATE.resetAll();
    elevStuckPlayed = false; chalkTimer = 0; aptChalkTimer = 0;
    if (yard) yard.resetVisuals();
    if (lobby) {
      lobby.applyElevDoors(0); lobby.drawElevFloor(14, false);
      if (lobby.elevCallLedMat) lobby.elevCallLedMat.color.setHex(0x483834);
      lobby.entityGroup.visible = false; lobby.ghostBody.visible = false;
      lobby.hiddenChalkMat.opacity = 0; lobby.clueMat.opacity = 0.14;
    }
    if (apt14) { apt14.applyElevDoors(1.0); apt14.hiddenClueMat.opacity = 0; }
    if (framesBadge) framesBadge.textContent = 'КАДРОВ: 3 / 3';
    if (elevBadge) elevBadge.classList.remove('show');
    if (hideBadge) hideBadge.classList.remove('show');
    updateObjective();
  }

  function bindUI() {
    var st = global.STERTY_STATE.state, p = global.STERTY_STATE.player;
    detectTouchDevice();
    global.addEventListener('resize', function() { detectTouchDevice(); applyResolutionScale(resScale); });

    // Prevent context menu across canvas & document + reset inputs
    var stopCtx = function(e) { e.preventDefault(); global.STERTY_STATE.resetInputs(); };
    document.addEventListener('contextmenu', stopCtx);
    canvas.addEventListener('contextmenu', stopCtx);

    global.addEventListener('keydown', function(e) {
      global.STERTY_STATE.keys[e.code] = true;
      if (e.code === 'F1') { e.preventDefault(); debugVisible = !debugVisible; if (debugHud) debugHud.classList.toggle('show', debugVisible); return; }
      if (e.code === 'Tab') { e.preventDefault(); if (st.modal === 'bag') closeAllModals(); else openModal('bag'); return; }
      if (e.code === 'Escape') { if (st.modal) closeAllModals(); else openModal('menu'); return; }
      if (e.code === 'KeyE') { tryInteract(); return; }
      if (e.code === 'KeyC' || e.code === 'Space') { if (!st.modal) { e.preventDefault(); fireFlash(); } return; }
      if (e.code === 'KeyF') {
        st.flashlightOn = !st.flashlightOn;
        global.STERTY_AUDIO.playUiClick(st.flashlightOn ? 420 : 240);
        var lb = document.getElementById('lampBtn'); if (lb) lb.classList.toggle('active', st.flashlightOn);
        return;
      }
      if (e.code === 'KeyQ') { st.crouching = !st.crouching; return; }
      if (e.code === 'KeyG') { var gb = document.getElementById('gammaBar'); if (gb) gb.classList.toggle('open'); return; }
      if (e.code === 'KeyR' && st.ended) { closeAllModals(); resetGame(); }
    });
    global.addEventListener('keyup', function(e) { global.STERTY_STATE.keys[e.code] = false; });
    global.addEventListener('blur', global.STERTY_STATE.resetInputs);
    document.addEventListener('visibilitychange', function() { if (document.hidden) global.STERTY_STATE.resetInputs(); });
    document.addEventListener('pointerlockchange', function() { global.STERTY_STATE.resetInputs(); });

    // Pointer Lock on desktop canvas click + smooth drag-to-look fallback
    var looking = false, lx = 0, ly = 0;
    canvas.addEventListener('pointerdown', function(e) {
      global.STERTY_AUDIO.unlock();
      if (e.target !== canvas || st.modal) return;
      if (e.pointerType === 'mouse' && e.button === 0 && !document.pointerLockElement && canvas.requestPointerLock) {
        try { canvas.requestPointerLock(); } catch (err) {}
      }
      looking = true; lx = e.clientX; ly = e.clientY;
    });
    global.addEventListener('pointermove', function(e) {
      if (st.modal) return;
      if (document.pointerLockElement === canvas) {
        p.yaw -= (e.movementX || 0) * 0.0028;
        p.pitch = Math.max(-0.85, Math.min(0.85, p.pitch - (e.movementY || 0) * 0.0024));
        return;
      }
      if (!looking) return;
      p.yaw -= (e.clientX - lx) * 0.0042;
      p.pitch = Math.max(-0.85, Math.min(0.85, p.pitch - (e.clientY - ly) * 0.0036));
      lx = e.clientX; ly = e.clientY;
    });
    global.addEventListener('pointerup', function() { looking = false; });
    global.addEventListener('pointercancel', function() { looking = false; global.STERTY_STATE.resetInputs(); });

    // Virtual joystick (active only on real touch devices via body.is-touch)
    var joyBase = document.getElementById('joyBase'), joyKnob = document.getElementById('joyKnob'), joyPid = null;
    if (joyBase && joyKnob) {
      joyBase.addEventListener('pointerdown', function(e) { global.STERTY_AUDIO.unlock(); joyPid = e.pointerId; if (joyBase.setPointerCapture) joyBase.setPointerCapture(e.pointerId); updateJoy(e); });
      joyBase.addEventListener('pointermove', function(e) { if (e.pointerId === joyPid) updateJoy(e); });
      var endJoy = function(e) { if (e.pointerId !== joyPid) return; joyPid = null; global.STERTY_STATE.joyVec.x = 0; global.STERTY_STATE.joyVec.y = 0; joyKnob.style.left = '50%'; joyKnob.style.top = '50%'; };
      joyBase.addEventListener('pointerup', endJoy); joyBase.addEventListener('pointercancel', endJoy);
      function updateJoy(e) {
        var r = joyBase.getBoundingClientRect();
        var dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
        var dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
        var l = Math.sqrt(dx * dx + dy * dy); if (l > 1) { dx /= l; dy /= l; }
        global.STERTY_STATE.joyVec.x = dx; global.STERTY_STATE.joyVec.y = -dy;
        joyKnob.style.left = (50 + dx * 32) + '%'; joyKnob.style.top = (50 + dy * 32) + '%';
      }
    }

    var on = function(id, fn) { var e = document.getElementById(id); if (e) e.addEventListener('click', fn); };
    on('btnInteract', tryInteract);
    on('btnFlash', fireFlash);
    on('btnCrouch', function() { st.crouching = !st.crouching; });
    var bRun = document.getElementById('btnRun');
    if (bRun) {
      bRun.addEventListener('pointerdown', function() { global.STERTY_STATE.touchFlags.run = true; });
      bRun.addEventListener('pointerup', function() { global.STERTY_STATE.touchFlags.run = false; });
      bRun.addEventListener('pointercancel', function() { global.STERTY_STATE.touchFlags.run = false; });
    }
    on('lampBtn', function() { st.flashlightOn = !st.flashlightOn; this.classList.toggle('active', st.flashlightOn); global.STERTY_AUDIO.playUiClick(st.flashlightOn ? 420 : 240); });
    on('bagBtn', function() { if (st.modal === 'bag') closeAllModals(); else openModal('bag'); });
    on('menuBtn', function() { openModal('menu'); });
    on('gammaBtn', function() { var gb = document.getElementById('gammaBar'); if (gb) gb.classList.toggle('open'); });
    on('muteBtn', function() { var m = global.STERTY_AUDIO.toggleMute(); this.textContent = m ? 'ТИХО' : 'ЗВУК'; var mm = document.getElementById('menuMuteBtn'); if (mm) mm.textContent = m ? 'ЗВУК: ВЫКЛ' : 'ЗВУК: ВКЛ'; });
    on('menuMuteBtn', function() { var m = global.STERTY_AUDIO.toggleMute(); this.textContent = m ? 'ЗВУК: ВЫКЛ' : 'ЗВУК: ВКЛ'; var hm = document.getElementById('muteBtn'); if (hm) hm.textContent = m ? 'ТИХО' : 'ЗВУК'; });
    on('menuPlayBtn', function() { global.STERTY_AUDIO.unlock(); closeAllModals(); });
    on('menuStartPrologueBtn', function() { global.STERTY_AUDIO.unlock(); resetGame(); closeAllModals(); showSub('Смена кончилась в 23:41. Войдите в подъезд №4.', 3.2); });
    on('menuRestartBtn', function() { resetGame(); closeAllModals(); });
    on('menuActsToggle', function() { document.getElementById('actsDrawer').classList.toggle('open'); });
    on('menuArchiveToggle', function() { document.getElementById('archiveDrawer').classList.toggle('open'); });
    on('noteCloseBtn', closeAllModals); on('bagCloseBtn', closeAllModals); on('panelCloseBtn', closeAllModals);
    on('panelApplyBtn', applyPanelPuzzle); on('restartBtn', function() { closeAllModals(); resetGame(); }); on('promptBox', tryInteract);

    [0, 1, 2].forEach(function(i) {
      on('sw' + i, function() {
        st.panelSwitches[i] = !st.panelSwitches[i];
        syncSwitchUI();
        global.STERTY_AUDIO.playBreakerClunk(st.panelSwitches[i]);
      });
    });
    ['gammaRange', 'menuGammaRange'].forEach(function(id) {
      var r = document.getElementById(id); if (r) r.addEventListener('input', function() { applyGamma(this.value); });
    });
    if (global.STERTY_BAG3D) global.STERTY_BAG3D.bindSlots();
  }

  function updatePrompt() {
    var st = global.STERTY_STATE.state;
    if (!promptEl || st.modal) { if (promptEl) promptEl.classList.remove('show'); if (reticleEl) reticleEl.classList.remove('hot'); return; }
    var act = getActiveInteract();
    promptEl.textContent = act ? act.label : '';
    promptEl.classList.toggle('show', !!act);
    if (reticleEl) reticleEl.classList.toggle('hot', !!act);
  }

  function tick(now) {
    rafId = requestAnimationFrame(tick);
    if (!lastTime) lastTime = now;
    var rawDt = (now - lastTime) * 0.001; lastTime = now;
    var dt = Math.min(Math.max(rawDt, 0.0), 0.05);
    clockT += dt;
    if (rawDt > 0.001) fpsSmooth = fpsSmooth * 0.92 + (1 / rawDt) * 0.08;

    var st = global.STERTY_STATE.state, p = global.STERTY_STATE.player;
    if (fpsSmooth < 22 && resScale > 0.72 && clockT > 6.0 && !st.modal) applyResolutionScale(resScale - 0.05);

    if (st.modal === 'bag' && global.STERTY_BAG3D) {
      global.STERTY_BAG3D.render(renderer, global.innerWidth / Math.max(1, global.innerHeight), dt);
      return;
    }

    // Elevator ride transition (lobby <-> 4th floor КВ. 14)
    if (st.elevState === 'riding_up' || st.elevState === 'riding_down') {
      st.elevRideTimer -= dt;
      if (st.elevRideTimer <= 0) {
        if (st.elevState === 'riding_up') {
          st.floor = 'apt14'; st.elevState = 'open_apt14'; st.elevDoorTarget = 1.0;
          p.x = (apt14 ? apt14.originX : 40.0) + 2.35; p.z = 2.2; p.yaw = Math.PI / 2;
          global.STERTY_AUDIO.setInsideMix(true, true);
          global.STERTY_AUDIO.playElevDoorSlide(true);
          updateObjective();
          showSub('4-й этаж. Дверь КВ. 14 приоткрыта.', 3.0);
        } else {
          st.floor = 'lobby'; st.elevState = 'open_lobby'; st.elevDoorTarget = 1.0;
          p.x = -0.45; p.z = 9.01; p.yaw = 0.0;
          global.STERTY_AUDIO.setInsideMix(true, false);
          global.STERTY_AUDIO.playElevDoorSlide(true);
          updateObjective();
        }
      }
    }

    // Smooth accel/decel movement + velocity-scaled head-bob
    var shakeX = 0, shakeY = 0;
    if (st.elevState === 'riding_up' || st.elevState === 'riding_down') {
      shakeX = Math.sin(clockT * 38.0) * 0.008;
      shakeY = Math.cos(clockT * 29.0) * 0.008;
    }

    if (!st.modal) {
      var mv = global.STERTY_STATE.getMoveInput();
      var moving = Math.abs(mv.x) > 0.01 || Math.abs(mv.z) > 0.01;
      var sprinting = moving && mv.run && st.stamina > 0.05 && !mv.crouch;
      if (sprinting) st.stamina = Math.max(0, st.stamina - dt * 0.34);
      else st.stamina = Math.min(1, st.stamina + dt * 0.22);
      st.crouching = mv.crouch;
      if (stamFill) stamFill.style.width = Math.round(st.stamina * 100) + '%';

      var targetSpeed = sprinting ? 4.2 : (mv.crouch ? 1.45 : 2.65);
      var sinY = Math.sin(p.yaw), cosY = Math.cos(p.yaw);
      var fx = -sinY, fz = -cosY, rx = cosY, rz = -sinY;
      var tvx = (fx * mv.z + rx * mv.x) * targetSpeed;
      var tvz = (fz * mv.z + rz * mv.x) * targetSpeed;
      var damp = Math.min(1.0, dt * (moving ? 10.5 : 14.0));
      p.vx += (tvx - p.vx) * damp;
      p.vz += (tvz - p.vz) * damp;
      var curSpd = Math.sqrt(p.vx * p.vx + p.vz * p.vz);

      var col = resolveCollisions(p.x + p.vx * dt, p.z + p.vz * dt);
      p.x = col.x; p.z = col.z;

      st.hidden = st.floor === 'lobby' && st.insideLobby && mv.crouch && ((p.x < -1.9 && p.z > 1.9 && p.z < 4.0) || (p.x > 1.6 && p.z > 6.2));
      if (hideBadge) hideBadge.classList.toggle('show', st.hidden);

      if (curSpd > 0.15) {
        p.bob += dt * (2.6 + curSpd * 2.1);
        stepAccum += dt * (0.55 + curSpd * 0.38);
        if (stepAccum > 0.72) {
          stepAccum = 0;
          var surf = 'asphalt';
          if (st.floor === 'apt14') surf = (p.x - (apt14 ? apt14.originX : 40.0) > 1.78) ? 'metal' : ((p.x - (apt14 ? apt14.originX : 40.0) < -1.8) ? 'wood' : 'tile');
          else if (st.insideLobby) surf = (p.x > 1.62) ? 'metal' : 'tile';
          global.STERTY_AUDIO.playStepSurface(surf, sprinting ? 1 : 0);
        }
      } else {
        p.bob = 0;
      }

      if (st.floor === 'lobby') {
        var wasIn = st.insideLobby;
        st.insideLobby = p.z > 0.05;
        if (wasIn !== st.insideLobby) {
          global.STERTY_AUDIO.setInsideMix(st.insideLobby, false);
          if (st.insideLobby && st.phase === 'street') { st.phase = 'lobby_intro'; updateObjective(); }
        }
      }
    }

    if (st.modal === 'menu') {
      camera.position.set(Math.sin(clockT * 0.22) * 0.35, 1.85 + Math.sin(clockT * 0.4) * 0.03, -22.5);
      camera.lookAt(0.0, 4.2, -3.0);
    } else {
      var targetY = st.crouching ? 1.08 : 1.62;
      p.y += (targetY - p.y) * Math.min(1, dt * 8.0);
      var spdNorm = Math.min(1.0, Math.sqrt(p.vx * p.vx + p.vz * p.vz) / 3.0);
      var bobOff = Math.sin(p.bob) * 0.032 * spdNorm;
      camera.position.set(p.x + shakeX, p.y + bobOff + shakeY, p.z);
      camera.rotation.order = 'YXZ';
      camera.rotation.y = p.yaw;
      camera.rotation.x = p.pitch;
      camera.rotation.z = 0;
    }

    if (lobby) {
      st.doorAnim += (st.doorTarget - st.doorAnim) * Math.min(1, dt * 4.2);
      lobby.doorPivotL.rotation.y = -st.doorAnim * 1.45;
      lobby.doorPivotR.rotation.y = st.doorAnim * 1.45;
      st.elevDoorAnim += (st.elevDoorTarget - st.elevDoorAnim) * Math.min(1, dt * 2.4);
      lobby.applyElevDoors(st.elevDoorAnim);
      if (apt14) apt14.applyElevDoors(st.floor === 'apt14' ? st.elevDoorAnim : 1.0);
      if (chalkTimer > 0) { chalkTimer -= dt; lobby.hiddenChalkMat.opacity = Math.max(0, Math.min(0.92, chalkTimer * 0.45)); }
    }
    if (aptChalkTimer > 0 && apt14) { aptChalkTimer -= dt; apt14.hiddenClueMat.opacity = Math.max(0, Math.min(0.95, aptChalkTimer * 0.35)); }

    // Subtly flickering lobby ceiling tube for atmospheric tension
    if (lobbyLampMain) {
      var fWave = (Math.sin(clockT * 17.3) * Math.sin(clockT * 6.7) > 0.78) ? 0.45 : 1.0;
      lobbyLampMain.intensity = 1.55 * fWave;
    }

    // Handheld flashlight with subtle follow-lag / sway
    if (st.flashlightOn && !st.modal) {
      flashlight.intensity = 2.7;
      flashlight.position.copy(camera.position);
      _tmpFwd.set(0, 0, -1).applyQuaternion(camera.quaternion);
      flTargetPos.copy(camera.position).addScaledVector(_tmpFwd, 5.2);
      flSmoothPos.lerp(flTargetPos, Math.min(1.0, dt * 11.0));
      flashlight.target.position.copy(flSmoothPos);
    } else {
      flashlight.intensity = 0.0;
    }

    if (st.strobeTimer > 0) { st.strobeTimer -= dt; if (strobeEl) strobeEl.style.opacity = Math.max(0, st.strobeTimer / 0.22); } else if (strobeEl) strobeEl.style.opacity = 0;
    if (st.blackoutTimer > 0) { st.blackoutTimer -= dt; if (blackoutEl) blackoutEl.style.opacity = 0.72; } else if (blackoutEl) blackoutEl.style.opacity = 0;

    var inApt14 = (st.floor === 'apt14');
    if (yard && yard.group) yard.group.visible = !inApt14;
    if (lobby && lobby.group) lobby.group.visible = !inApt14;
    if (apt14 && apt14.group) apt14.group.visible = inApt14;
    if (yard && !inApt14) yard.update(clockT, dt, st, p);
    updatePrompt();
    renderer.render(scene, camera);

    if (debugVisible && debugHud) {
      debugHud.textContent = 'FPS: ' + Math.round(fpsSmooth) + '\nDRAW: ' + renderer.info.render.calls + '\nTRIS: ' + renderer.info.render.triangles + '\nSCALE: ' + resScale.toFixed(2) + '\nPOS: ' + p.x.toFixed(1) + ', ' + p.z.toFixed(1) + ' (' + st.floor + ')';
    }
  }

  function boot() {
    canvas = document.getElementById('gl'); strobeEl = document.getElementById('strobe'); blackoutEl = document.getElementById('blackout');
    reticleEl = document.getElementById('reticle'); subEl = document.getElementById('subtitle'); promptEl = document.getElementById('promptBox');
    objEl = document.getElementById('objectiveText'); framesBadge = document.getElementById('framesBadge'); elevBadge = document.getElementById('elevBadge');
    elevFloorEl = document.getElementById('elevFloor'); hideBadge = document.getElementById('hideBadge'); stamFill = document.getElementById('staminaFill');
    debugHud = document.getElementById('debugHud');

    global.STERTY_STATE.restoreFlags();
    try { renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' }); }
    catch (e) { var fb = document.getElementById('webglFallback'); if (fb) fb.classList.add('show'); hideBoot(); return; }
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = global.STERTY_STATE.state.gamma;
    canvas.addEventListener('webglcontextlost', function(e) { e.preventDefault(); var fb = document.getElementById('webglFallback'); if (fb) fb.classList.add('show'); });

    scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x0d1722, 0.036);
    camera = new THREE.PerspectiveCamera(62, global.innerWidth / Math.max(1, global.innerHeight), 0.1, 140);
    applyResolutionScale(1.0);

    var skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'precision mediump float; varying vec3 vDir; void main(){ float h = clamp(vDir.y * 0.5 + 0.5, 0.0, 1.0); float wave = 0.03 * sin(vDir.x * 7.0 + vDir.z * 5.0) * smoothstep(0.45, 0.9, h); vec3 bot = vec3(0.03, 0.055, 0.085); vec3 mid = vec3(0.065, 0.115, 0.165); vec3 top = vec3(0.032, 0.060, 0.098); vec3 c = mix(bot, mid, smoothstep(0.38, 0.62, h)); c = mix(c, top, smoothstep(0.62, 0.98, h)); c += wave; gl_FragColor = vec4(c, 1.0); }'
    });
    scene.add(new THREE.Mesh(new THREE.SphereGeometry(72, 16, 12), skyMat));

    scene.add(new THREE.HemisphereLight(0x283f52, 0x0a0e12, 0.24));
    porchLight = new THREE.PointLight(0xffa44c, 3.2, 16, 1.7); porchLight.position.set(0.0, 2.7, -1.5); scene.add(porchLight);
    streetLamp1 = new THREE.PointLight(0xff9440, 2.6, 16, 1.8); streetLamp1.position.set(-1.62, 4.35, -14.8); scene.add(streetLamp1);
    streetLamp2 = new THREE.PointLight(0xff9440, 2.0, 15, 1.8); streetLamp2.position.set(1.62, 4.35, -7.8); scene.add(streetLamp2);
    lobbyLampMain = new THREE.PointLight(0x90d0cc, 1.55, 9.5, 1.8); lobbyLampMain.position.set(-0.20, 2.95, 4.65); scene.add(lobbyLampMain);
    elevShaftLight = new THREE.PointLight(0x7faab5, 0.0, 3.8, 1.8); elevShaftLight.position.set(1.22, 2.25, 2.20); scene.add(elevShaftLight);
    strobeLight = new THREE.PointLight(0xd8eeff, 0.0, 16, 1.3); scene.add(strobeLight);
    flashlight = new THREE.SpotLight(0xffe8c2, 0.0, 13.0, Math.PI / 5.2, 0.45, 1.6); scene.add(flashlight); scene.add(flashlight.target);

    setBoot(20, 'ЗАГРУЗКА МОДУЛЕЙ...');
    fetch('assets/models/bundle_inline.json')
      .then(function(r) { return r.json(); })
      .then(function(bundle) {
        var ctx = { scene: scene, bundle: bundle, placedProps: placedProps, loadPBR: loadPBR, loadGLBUrl: loadGLBUrl, placeGLBUrl: placeGLBUrl, makeDataTex: makeDataTex, buildGeo: buildGeo, decodePackedModel: decodePackedModel, makeHaloMesh: makeHaloMesh, makeLightCone: makeLightCone };
        setBoot(42, 'СБОРКА ДВОРА И 5-ЭТАЖКИ...');
        yard = global.STERTY_YARD.build(ctx);
        setBoot(62, 'СБОРКА ПОДЪЕЗДА И ЛИФТА...');
        lobby = global.STERTY_LOBBY.build(ctx);
        setBoot(74, 'СБОРКА КВ. 14...');
        apt14 = global.STERTY_APT14.build(ctx);
        if (global.STERTY_BAG3D) global.STERTY_BAG3D.init();

        var jobs = (yard.propJobs || []).concat(lobby.propJobs || []).concat(apt14.propJobs || []);
        var ji = 0;
        function runJob() {
          if (ji < jobs.length) {
            try { jobs[ji](); } catch (e) {}
            ji++;
            setBoot(78 + Math.round((ji / jobs.length) * 20), 'МОДЕЛИ ' + ji + '/' + jobs.length + '...');
            setTimeout(runJob, 16);
          } else {
            try { renderer.compile(scene, camera); } catch (e) {}
            setBoot(100, 'ГОТОВО'); hideBoot();
          }
        }
        setTimeout(runJob, 0);
        bindUI();
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      })
      .catch(function(err) { console.error('STERTY boot failed:', err); hideBoot(); });
  }

  global.__STERTY_DEBUG__ = {
    getStats: function() {
      return {
        fps: Math.round(fpsSmooth),
        drawCalls: renderer ? renderer.info.render.calls : 0,
        tris: renderer ? renderer.info.render.triangles : 0,
        textures: renderer ? renderer.info.memory.textures : 0,
        resScale: resScale, placedProps: placedProps.length,
        modal: global.STERTY_STATE.state.modal,
        phase: global.STERTY_STATE.state.phase,
        floor: global.STERTY_STATE.state.floor,
        pos: [global.STERTY_STATE.player.x, global.STERTY_STATE.player.z]
      };
    },
    resolveCollisions: resolveCollisions,
    getActiveInteract: getActiveInteract,
    setView: function(x, y, z, yaw, pitch, floorName) {
      var st = global.STERTY_STATE.state, p = global.STERTY_STATE.player;
      if (floorName) st.floor = floorName;
      p.x = x; p.y = y; p.z = z; p.yaw = yaw; p.pitch = pitch || 0; p.vx = 0; p.vz = 0;
      if (st.floor === 'lobby') { st.insideLobby = z > 0.05; if (z > 0.05) st.doorOpen = true; }
    },
    solveFuseBox: function() {
      var st = global.STERTY_STATE.state;
      st.panelSwitches = [true, false, true];
      applyPanelPuzzle();
    },
    openModal: openModal, closeAllModals: closeAllModals, triggerPTShift: triggerPTShift,
    fireFlash: fireFlash, tryInteract: tryInteract,
    selectBagItem: function(k, t, id) { if (global.STERTY_BAG3D) global.STERTY_BAG3D.selectItem(k, t, id); },
    isLobbyReady: function() { return !!(lobby && lobby.group && lobby.group.userData && lobby.group.userData.glbReady); },
    getLobbyInfo: function() { return lobby ? { ready: !!lobby.group.userData.glbReady, glb: lobby.group.userData.loadedGLB || null, elevL: lobby.getElevDoorL ? !!lobby.getElevDoorL() : false, elevR: lobby.getElevDoorR ? !!lobby.getElevDoorR() : false } : null; },
    toggleDebug: function() { debugVisible = !debugVisible; if (debugHud) debugHud.classList.toggle('show', debugVisible); }
  };

  global.STERTY_ENGINE = { boot: boot, openModal: openModal, closeAllModals: closeAllModals, resetGame: resetGame, fireFlash: fireFlash, tryInteract: tryInteract };
})(window);
