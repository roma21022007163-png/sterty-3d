/* СТЁРТЫЙ — Акт I: js/engine.js
 * Single WebGLRenderer, dt <= 0.05, DPR <= 1.5, Pointer Events joystick (pointercancel safe),
 * Auto resolution scaling hook, renderer.compile, F1 debug HUD, data-URI image loading only.
 */
(function(global) {
  'use strict';

  var renderer = null;
  var scene = null;
  var camera = null;
  var yard = null;
  var lobby = null;
  var placedProps = [];
  var resScale = 1.0;
  var fpsSmooth = 60;
  var debugVisible = false;
  var rafId = 0;
  var lastTime = 0;
  var clockT = 0;
  var stepAccum = 0;
  var chalkTimer = 0;
  var elevStuckPlayed = false;

  // Lights exposed for updates
  var porchLight, streetLamp1, streetLamp2, lobbyLampMain, elevShaftLight, strobeLight, flashlight;

  // DOM refs
  var canvas, strobeEl, blackoutEl, reticleEl, subEl, promptEl, objEl, framesBadge, elevBadge, elevFloorEl, hideBadge, stamFill, debugHud;

  function setBoot(pct, txt) {
    var b = document.getElementById('bootBar');
    var t = document.getElementById('bootText');
    if (b) b.style.width = pct + '%';
    if (t) t.textContent = txt;
  }

  function hideBoot() {
    var el = document.getElementById('bootLoader');
    if (!el) return;
    el.classList.add('hide');
    setTimeout(function() { el.style.display = 'none'; }, 360);
  }

  function bytesToBase64(u8) {
    var bin = '';
    var chunk = 0x8000;
    for (var i = 0; i < u8.length; i += chunk) {
      bin += String.fromCharCode.apply(null, u8.subarray(i, Math.min(i + chunk, u8.length)));
    }
    return btoa(bin);
  }

  function b64ToBytes(b64) {
    var bin = atob(b64);
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function dequant(b64, mn, mx, comps) {
    var bytes = b64ToBytes(b64);
    var u16 = new Uint16Array(bytes.buffer, bytes.byteOffset, bytes.byteLength >> 1);
    var f32 = new Float32Array(u16.length);
    var n = u16.length / comps;
    for (var i = 0; i < n; i++) {
      for (var c = 0; c < comps; c++) {
        f32[i * comps + c] = mn[c] + (u16[i * comps + c] / 65535.0) * (mx[c] - mn[c]);
      }
    }
    return f32;
  }

  function buildGeo(p) {
    var geo = new THREE.BufferGeometry();
    var pos = p.mn && p.mx ? dequant(p.p, p.mn, p.mx, 3) : (Array.isArray(p.p) ? dequant(p.p[0], p.p[1], p.p[2], 3) : new Float32Array(b64ToBytes(p.p).buffer));
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    if (p.nr) {
      var nb = b64ToBytes(p.nr);
      var i8 = new Int8Array(nb.buffer, nb.byteOffset, nb.byteLength);
      var nf = new Float32Array(i8.length);
      for (var i = 0; i < i8.length; i++) nf[i] = i8[i] / 127.0;
      geo.setAttribute('normal', new THREE.BufferAttribute(nf, 3));
    } else geo.computeVertexNormals();
    if (p.uv) {
      var uv = p.un && p.ux ? dequant(p.uv, p.un, p.ux, 2) : (Array.isArray(p.uv) ? dequant(p.uv[0], p.uv[1], p.uv[2], 2) : new Float32Array(b64ToBytes(p.uv).buffer));
      geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    }
    if (p.ix) {
      var ib = b64ToBytes(p.ix);
      var idx = p.is === 2
        ? new Uint16Array(ib.buffer, ib.byteOffset, ib.byteLength >> 1)
        : new Uint32Array(ib.buffer, ib.byteOffset, ib.byteLength >> 2);
      geo.setIndex(new THREE.BufferAttribute(idx, 1));
    }
    return geo;
  }

  function makeDataTex(url, rx, ry, srgb) {
    var tex = new THREE.Texture();
    var img = new Image();
    img.onload = function() {
      tex.image = img;
      tex.needsUpdate = true;
    };
    img.src = url;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(rx || 1, ry || 1);
    tex.encoding = srgb ? THREE.sRGBEncoding : THREE.LinearEncoding;
    return tex;
  }

  // Real stripped 1K-JPG PBR texture loader (no CDN, no bloat)
  var texLoader = new THREE.TextureLoader();
  function loadPBR(folderUrl, opts) {
    opts = opts || {};
    var rx = opts.rx || 1, ry = opts.ry || 1;
    function prep(url, srgb) {
      var t = texLoader.load(url);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(rx, ry);
      if ('colorSpace' in t && THREE.SRGBColorSpace && THREE.NoColorSpace) {
        t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      } else {
        t.encoding = srgb ? THREE.sRGBEncoding : THREE.LinearEncoding;
      }
      t.anisotropy = (renderer && renderer.capabilities && renderer.capabilities.getMaxAnisotropy)
        ? Math.min(renderer.capabilities.getMaxAnisotropy(), 4)
        : 4;
      return t;
    }
    return {
      map: prep(folderUrl + '/color.jpg', true),
      normalMap: prep(folderUrl + '/normal.jpg', false),
      roughnessMap: prep(folderUrl + '/roughness.jpg', false),
      aoMap: opts.hasAO ? prep(folderUrl + '/ao.jpg', false) : null
    };
  }

  // Minimal self-contained GLB parser (uses data URI for embedded images only!)
  function parseGLBArrayBuffer(ab, opts) {
    opts = opts || {};
    var dv = new DataView(ab);
    if (dv.getUint32(0, true) !== 0x46546C67) throw new Error('Invalid GLB magic');
    var jsonLen = dv.getUint32(12, true);
    var jsonText = new TextDecoder().decode(new Uint8Array(ab, 20, jsonLen));
    var gltf = JSON.parse(jsonText);
    var binOffset = 20 + jsonLen;
    var binLen = dv.getUint32(binOffset, true);
    var binStart = binOffset + 8;

    function getBufView(bvIdx) {
      var bv = gltf.bufferViews[bvIdx];
      return new Uint8Array(ab, binStart + (bv.byteOffset || 0), bv.byteLength);
    }
    function getAccessor(accIdx) {
      var acc = gltf.accessors[accIdx];
      var bv = gltf.bufferViews[acc.bufferView];
      var compMap = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
      var countMap = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
      var T = compMap[acc.componentType] || Float32Array;
      var comps = countMap[acc.type] || 1;
      var off = binStart + (bv.byteOffset || 0) + (acc.byteOffset || 0);
      var slice = ab.slice(off, off + acc.count * comps * T.BYTES_PER_ELEMENT);
      return { array: new T(slice), itemSize: comps, normalized: !!acc.normalized };
    }

    var texCache = [];
    if (gltf.textures && gltf.images) {
      gltf.textures.forEach(function(tx, idx) {
        var imDef = gltf.images[tx.source];
        if (!imDef || imDef.bufferView === undefined) { texCache[idx] = null; return; }
        var bytes = getBufView(imDef.bufferView);
        var mime = imDef.mimeType || 'image/png';
        var tex = new THREE.Texture();
        var img = new Image();
        img.onload = function() { tex.image = img; tex.flipY = false; tex.needsUpdate = true; };
        img.src = 'data:' + mime + ';base64,' + bytesToBase64(bytes);
        tex.encoding = THREE.sRGBEncoding;
        if (opts.pixelated) {
          tex.magFilter = THREE.NearestFilter;
          tex.minFilter = THREE.LinearMipmapLinearFilter;
        }
        texCache[idx] = tex;
      });
    }

    var matCache = [];
    (gltf.materials || []).forEach(function(m, idx) {
      var pbr = m.pbrMetallicRoughness || {};
      var baseCol = new THREE.Color(1, 1, 1);
      if (pbr.baseColorFactor) baseCol.setRGB(pbr.baseColorFactor[0], pbr.baseColorFactor[1], pbr.baseColorFactor[2]);
      if (opts.tint) baseCol.multiply(new THREE.Color(opts.tint));
      var params = {
        color: baseCol,
        roughness: pbr.roughnessFactor !== undefined ? pbr.roughnessFactor : 0.82,
        metalness: pbr.metallicFactor !== undefined ? pbr.metallicFactor : 0.05,
        side: opts.doubleSide ? THREE.DoubleSide : THREE.FrontSide
      };
      if (pbr.baseColorTexture && texCache[pbr.baseColorTexture.index]) params.map = texCache[pbr.baseColorTexture.index];
      if (m.emissiveTexture && texCache[m.emissiveTexture.index]) {
        params.emissive = new THREE.Color(0xffffff);
        params.emissiveMap = texCache[m.emissiveTexture.index];
        params.emissiveIntensity = opts.emissiveIntensity || 0.85;
      }
      if (m.alphaMode === 'BLEND') { params.transparent = true; params.opacity = pbr.baseColorFactor ? pbr.baseColorFactor[3] : 0.5; }
      matCache[idx] = new THREE.MeshStandardMaterial(params);
    });

    var root = new THREE.Group();
    function buildNode(nIdx) {
      var nd = gltf.nodes[nIdx];
      var grp = new THREE.Group();
      if (nd.matrix) {
        var mat4 = new THREE.Matrix4(); mat4.fromArray(nd.matrix);
        mat4.decompose(grp.position, grp.quaternion, grp.scale);
      } else {
        if (nd.translation) grp.position.fromArray(nd.translation);
        if (nd.rotation) grp.quaternion.fromArray(nd.rotation);
        if (nd.scale) grp.scale.fromArray(nd.scale);
      }
      if (nd.mesh !== undefined) {
        var meshDef = gltf.meshes[nd.mesh];
        (meshDef.primitives || []).forEach(function(pr) {
          var geo = new THREE.BufferGeometry();
          if (pr.attributes.POSITION !== undefined) {
            var pa = getAccessor(pr.attributes.POSITION);
            geo.setAttribute('position', new THREE.BufferAttribute(pa.array, pa.itemSize));
          }
          if (pr.attributes.NORMAL !== undefined) {
            var na = getAccessor(pr.attributes.NORMAL);
            geo.setAttribute('normal', new THREE.BufferAttribute(na.array, na.itemSize));
          }
          if (pr.attributes.TEXCOORD_0 !== undefined) {
            var ta = getAccessor(pr.attributes.TEXCOORD_0);
            geo.setAttribute('uv', new THREE.BufferAttribute(ta.array, ta.itemSize));
          }
          if (pr.indices !== undefined) {
            var ia = getAccessor(pr.indices);
            geo.setIndex(new THREE.BufferAttribute(ia.array, 1));
          } else {
            if (!pr.attributes.NORMAL) geo.computeVertexNormals();
          }
          var mObj = (pr.material !== undefined && matCache[pr.material]) ? matCache[pr.material]
            : new THREE.MeshStandardMaterial({ color: opts.tint || 0x8a9498, roughness: 0.85 });
          var mesh = new THREE.Mesh(geo, mObj);
          if (opts.onMesh) opts.onMesh(mesh);
          grp.add(mesh);
        });
      }
      (nd.children || []).forEach(function(cIdx) { grp.add(buildNode(cIdx)); });
      return grp;
    }
    var scDef = gltf.scenes[(gltf.scene || 0)];
    (scDef.nodes || []).forEach(function(ni) { root.add(buildNode(ni)); });
    return root;
  }

  function loadGLBUrl(url, opts) {
    return fetch(url)
      .then(function(r) { if (!r.ok) return null; return r.arrayBuffer(); })
      .then(function(ab) { return ab ? parseGLBArrayBuffer(ab, opts) : null; })
      .catch(function() { return null; });
  }

  function placeGLBUrl(targetGroup, url, key, x, y, z, rotY, scale, opts) {
    loadGLBUrl(url, opts).then(function(obj) {
      if (!obj) return;
      obj.position.set(x, y, z);
      if (rotY) obj.rotation.y = rotY;
      if (scale) obj.scale.setScalar(scale);
      obj.userData.propKey = key;
      obj.userData.isSupport = !!(opts && opts.ground === false);
      targetGroup.add(obj);
      placedProps.push(obj);
    });
  }

  function decodePackedModel(pack, opts) {
    opts = opts || {};
    var texs = (pack.im || []).map(function(u) { return makeDataTex(u, 1, 1, true); });
    var mats = (pack.mt || []).map(function(m) {
      var col = new THREE.Color(m.c ? m.c[0] : 1, m.c ? m.c[1] : 1, m.c ? m.c[2] : 1);
      if (opts.tint) col.multiply(new THREE.Color(opts.tint));
      var params = {
        color: col,
        roughness: m.r !== undefined ? m.r : 0.85,
        metalness: m.m !== undefined ? m.m : 0.05,
        side: opts.doubleSide ? THREE.DoubleSide : THREE.FrontSide
      };
      var texIdx = m.i !== undefined ? m.i : m.t;
      if (texIdx !== undefined && texIdx !== null && texs[texIdx]) params.map = texs[texIdx];
      if (m.e && (m.e[0] > 0 || m.e[1] > 0 || m.e[2] > 0)) {
        params.emissive = new THREE.Color(m.e[0], m.e[1], m.e[2]);
      }
      if (m.a === 'MASK') params.alphaTest = 0.45;
      if (m.a === 'BLEND') { params.transparent = true; params.opacity = m.c && m.c[3] !== undefined ? m.c[3] : 0.85; }
      if (opts.onMaterial) opts.onMaterial(m, params);
      return new THREE.MeshStandardMaterial(params);
    });
    var geos = (pack.ms || []).map(function(entry) {
      var prims = Array.isArray(entry) ? entry : (entry && entry.pr ? entry.pr : []);
      return prims.map(function(p) {
        var mi = p.mi !== undefined ? p.mi : (p.mt || 0);
        return { geo: buildGeo(p), mt: mi };
      });
    });
    function buildNode(idx) {
      var nd = pack.nd[idx];
      var grp = new THREE.Group();
      var tr = nd.t || nd.p;
      if (tr) grp.position.set(tr[0], tr[1], tr[2]);
      if (nd.q) grp.quaternion.set(nd.q[0], nd.q[1], nd.q[2], nd.q[3]);
      if (nd.s) grp.scale.set(nd.s[0], nd.s[1], nd.s[2]);
      if (nd.m !== undefined && geos[nd.m]) {
        geos[nd.m].forEach(function(pr) {
          var mesh = new THREE.Mesh(pr.geo, mats[pr.mt] || mats[0]);
          mesh.userData.matName = (pack.mt[pr.mt] && pack.mt[pr.mt].n) || '';
          if (opts.onMesh) opts.onMesh(mesh, nd);
          grp.add(mesh);
        });
      }
      (nd.c || []).forEach(function(ci) { grp.add(buildNode(ci)); });
      return grp;
    }
    var root = new THREE.Group();
    if (pack.rt && pack.rt.length) {
      pack.rt.forEach(function(ri) { root.add(buildNode(ri)); });
    } else if (pack.nd && pack.nd.length) {
      for (var k = 0; k < pack.nd.length; k++) { root.add(buildNode(k)); }
    }
    return root;
  }

  // Halo & Fresnel Light Cone shaders (mediump float, ZERO if branches in frag!)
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
    if (dur > 0) subEl.classList.add('show');
    else subEl.classList.remove('show');
    if (dur > 0) {
      clearTimeout(showSub._t);
      showSub._t = setTimeout(function() { subEl.classList.remove('show'); }, dur * 1000);
    }
  }

  function updateObjective() {
    var st = global.STERTY_STATE.state;
    if (!objEl) return;
    if (st.phase === 'street') objEl.textContent = 'ЦЕЛЬ: ВОЙДИТЕ В ПОДЪЕЗД №4';
    else if (st.phase === 'lobby_intro') objEl.textContent = 'ЦЕЛЬ: ОТВЕТЬТЕ НА ДОМОФОН [E]';
    else if (st.phase === 'lobby_search') objEl.textContent = 'ЦЕЛЬ: ОСМОТРИТЕ ЯЩИК №14 / ТЕЛЕФОН [E]';
    else if (st.phase === 'fuse_puzzle') objEl.textContent = 'ЦЕЛЬ: ВКЛЮЧИТЕ ЭЛЕКТРОЩИТОК [E]';
    else if (st.phase === 'elevator_descend') objEl.textContent = 'ЦЕЛЬ: ЖДИТЕ ЛИФТ (ИЛИ СКРОЙТЕСЬ [Q])';
    else if (st.phase === 'chase') objEl.textContent = 'ПОГОНЯ: ВСПЫШКА [C] ИЛИ УКРЫТИЕ [Q]';
  }

  function closeAllModals() {
    document.querySelectorAll('.modalBack').forEach(function(m) { m.classList.remove('open'); });
    global.STERTY_STATE.state.modal = null;
  }

  function openModal(name) {
    closeAllModals();
    global.STERTY_STATE.resetInputs();
    var el = document.getElementById(name + 'Modal');
    if (el) { el.classList.add('open'); global.STERTY_STATE.state.modal = name; }
    if (name === 'bag' && global.STERTY_BAG3D) global.STERTY_BAG3D.syncUI();
    if (name === 'panel') syncSwitchUI();
  }

  function syncSwitchUI() {
    var st = global.STERTY_STATE.state;
    for (var i = 0; i < 3; i++) {
      var b = document.getElementById('sw' + i);
      if (!b) continue;
      b.classList.toggle('on', st.panelSwitches[i]);
      var sEl = b.querySelector('.swState');
      if (sEl) sEl.textContent = st.panelSwitches[i] ? 'ВКЛ' : 'ВЫКЛ';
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
    var dpr = Math.min(global.devicePixelRatio || 1, 1.5) * resScale;
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
  }

  function distTo(vx, vz) {
    var p = global.STERTY_STATE.player;
    var dx = p.x - vx, dz = p.z - vz;
    return Math.sqrt(dx * dx + dz * dz);
  }

  function resolveCollisions(nx, nz) {
    var st = global.STERTY_STATE.state;
    var r = global.STERTY_STATE.player.radius;
    var x = Math.max(-6.9, Math.min(6.9, nx));
    var z = Math.max(-31.2, Math.min(4.25, nz));
    if (st.insideLobby || z > -0.1) {
      x = Math.max(-3.8, Math.min(1.32, x));
      z = Math.max(st.doorOpen ? -31.2 : 0.35, Math.min(4.25, z));
    } else if (z > -0.4 && Math.abs(x) > 1.05) {
      z = -0.4;
    } else if (!st.doorOpen && z > -0.45 && Math.abs(x) <= 1.2) {
      z = -0.45;
    }
    return { x: x, z: z };
  }

  function fireFlash() {
    var st = global.STERTY_STATE.state;
    if (st.frames <= 0 || st.modal) return;
    st.frames--;
    st.strobeTimer = 0.22;
    st.doubleExpTimer = 0.16;
    if (framesBadge) framesBadge.textContent = 'КАДРОВ: ' + st.frames + ' / ' + st.maxFrames;
    global.STERTY_AUDIO.unlock();
    global.STERTY_AUDIO.playShutter(true);
    chalkTimer = 4.2;
    st.clueRevealed = true;
    if (lobby && lobby.clueMat) lobby.clueMat.opacity = 0.88;
    if (lobby && lobby.hiddenChalkMat) lobby.hiddenChalkMat.opacity = 0.92;
    if (lobby && lobby.entityGroup && lobby.entityGroup.visible) {
      st.eraserStun = 2.2;
      lobby.ghostBody.visible = true;
      showSub('Вспышка! Раздвоенный кадр — Стёртый замер на 2.2 секунды.', 2.2);
    } else {
      showSub('Вспышка! На стене проступил мел: КВ. 14 · I↑ II↓ III↑', 2.4);
    }
    if (global.STERTY_BAG3D) global.STERTY_BAG3D.syncUI();
  }

  function triggerPTShift() {
    var st = global.STERTY_STATE.state;
    if (st.flags.loopShifted) return;
    st.flags.loopShifted = true;
    global.STERTY_STATE.persistFlags();
    if (yard) yard.applyPTShift();
    global.STERTY_AUDIO.playDistantCry();
    showSub('Во дворе погас киоск Люды... Объявление у подъезда перечёркнуто.', 3.2);
  }

  function tryInteract() {
    var st = global.STERTY_STATE.state;
    var p = global.STERTY_STATE.player;
    global.STERTY_AUDIO.unlock();
    if (st.modal === 'note') { closeAllModals(); return; }
    if (st.modal) return;

    // 1. Lyuda's Kiosk (yard)
    if (!st.insideLobby && distTo(3.8, -14.2) < 2.6) {
      st.flags.kioskVisited = true;
      global.STERTY_STATE.persistFlags();
      global.STERTY_AUDIO.playUiClick(360);
      showSub('Чек Люды (23:41): «Не ходи в четвёртый подъезд». Сохранено в рюкзаке.', 3.0);
      return;
    }
    // 2. Yard bulletin board
    if (!st.insideLobby && distTo(-3.2, -8.6) < 2.3) {
      st.flags.boardRead = true;
      global.STERTY_STATE.persistFlags();
      global.STERTY_AUDIO.playUiClick(300);
      showSub('Доска объявлений: «Отдам пианино, 5 эт.» · «НЕ ЗВОНИТЬ В КВ. 14».', 3.0);
      return;
    }
    // 3. Entrance door [E]
    if (!st.doorOpen && distTo(0.0, -0.4) < 2.2) {
      st.doorOpen = true;
      st.doorTarget = 1.0;
      st.phase = 'lobby_intro';
      global.STERTY_AUDIO.playDoorCreak(true);
      updateObjective();
      showSub('Двери открылись на себя. Входи.', 2.0);
      return;
    }
    // 4. Intercom
    if (st.insideLobby && !st.intercomDone && distTo(-1.38, 0.35) < 1.8) {
      st.intercomDone = true;
      st.phase = 'lobby_search';
      global.STERTY_AUDIO.playIntercomRing();
      updateObjective();
      showSub('Домофон: короткие гудки... «Ящик №14 открыт».', 2.8);
      return;
    }
    // 5. Mailboxes #14 -> Katya's note
    if (st.insideLobby && distTo(-2.85, 0.5) < 1.9) {
      st.noteRead = true;
      if (st.phase === 'lobby_search') st.phase = 'fuse_puzzle';
      global.STERTY_AUDIO.playUiClick(280);
      updateObjective();
      openModal('note');
      return;
    }
    // 6. SM_RotaryPhone / UVB-76 beat
    if (st.insideLobby && distTo(-2.15, 3.05) < 1.8) {
      st.flags.phoneUsed = true;
      global.STERTY_STATE.persistFlags();
      global.STERTY_AUDIO.playUvbBuzzer();
      triggerPTShift();
      showSub('Трубка хрипит на волне УВБ-76: «П-09... кв. 14... не оборачивайся».', 3.2);
      return;
    }
    // 7. Fuse box puzzle
    if (st.insideLobby && distTo(1.3, 0.95) < 1.9 && !st.panelSolved) {
      openModal('panel');
      return;
    }
    // 8. End door / elevator exit after chase
    if (st.insideLobby && st.phase === 'chase' && distTo(1.3, 2.2) < 1.9) {
      st.ended = true;
      openModal('endOverlay');
    }
  }

  function applyPanelPuzzle() {
    var st = global.STERTY_STATE.state;
    var ok = st.panelSwitches[0] === st.switchesSolution[0] &&
             st.panelSwitches[1] === st.switchesSolution[1] &&
             st.panelSwitches[2] === st.switchesSolution[2];
    var msg = document.getElementById('panelMsg');
    if (ok) {
      st.panelSolved = true;
      st.phase = 'elevator_descend';
      closeAllModals();
      global.STERTY_AUDIO.playElevCreak(92);
      if (elevBadge) elevBadge.classList.add('show');
      updateObjective();
      showSub('Замок щёлкнул. Наверху тронулся лифт: 14 -> 01...', 2.8);
    } else {
      st.blackoutTimer = 1.4;
      st.eraserAggro += 1;
      global.STERTY_AUDIO.playShortCircuit();
      if (msg) msg.textContent = 'КОРОТКОЕ ЗАМЫКАНИЕ! Неверная комбинация (подсказка: I↑ II↓ III↑).';
    }
  }

  function resetGame() {
    global.STERTY_STATE.resetAll();
    elevStuckPlayed = false;
    chalkTimer = 0;
    if (yard) yard.resetVisuals();
    if (lobby) {
      lobby.applyElevDoors(0);
      lobby.drawElevFloor(14, false);
      lobby.entityGroup.visible = false;
      lobby.ghostBody.visible = false;
      lobby.hiddenChalkMat.opacity = 0;
      lobby.clueMat.opacity = 0.16;
    }
    if (framesBadge) framesBadge.textContent = 'КАДРОВ: 3 / 3';
    if (elevBadge) elevBadge.classList.remove('show');
    if (hideBadge) hideBadge.classList.remove('show');
    updateObjective();
  }

  function bindUI() {
    var st = global.STERTY_STATE.state;
    var p = global.STERTY_STATE.player;

    // Keyboard e.code (EN+RU WASD/ЦФЫВ)
    global.addEventListener('keydown', function(e) {
      global.STERTY_STATE.keys[e.code] = true;
      if (e.code === 'F1') {
        e.preventDefault();
        debugVisible = !debugVisible;
        if (debugHud) debugHud.classList.toggle('show', debugVisible);
        return;
      }
      if (e.code === 'Tab') {
        e.preventDefault();
        if (st.modal === 'bag') closeAllModals();
        else openModal('bag');
        return;
      }
      if (e.code === 'Escape') {
        if (st.modal === 'menu') closeAllModals();
        else if (st.modal) closeAllModals();
        else openModal('menu');
        return;
      }
      if (e.code === 'KeyE') { tryInteract(); return; }
      if (e.code === 'KeyC' || e.code === 'Space') {
        if (!st.modal) { e.preventDefault(); fireFlash(); }
        return;
      }
      if (e.code === 'KeyF') {
        st.flashlightOn = !st.flashlightOn;
        global.STERTY_AUDIO.playUiClick(st.flashlightOn ? 420 : 240);
        var lb = document.getElementById('lampBtn');
        if (lb) lb.classList.toggle('active', st.flashlightOn);
        return;
      }
      if (e.code === 'KeyQ') {
        st.crouching = !st.crouching;
        return;
      }
      if (e.code === 'KeyG') {
        var gb = document.getElementById('gammaBar');
        if (gb) gb.classList.toggle('open');
        return;
      }
      if (e.code === 'KeyR' && st.ended) {
        closeAllModals(); resetGame();
      }
    });
    global.addEventListener('keyup', function(e) { global.STERTY_STATE.keys[e.code] = false; });

    // Safety resets on blur / focus loss
    global.addEventListener('blur', global.STERTY_STATE.resetInputs);
    document.addEventListener('visibilitychange', function() { if (document.hidden) global.STERTY_STATE.resetInputs(); });
    global.addEventListener('contextmenu', global.STERTY_STATE.resetInputs);

    // Mouse / Touch look on canvas
    var looking = false, lx = 0, ly = 0;
    canvas.addEventListener('pointerdown', function(e) {
      global.STERTY_AUDIO.unlock();
      if (e.target !== canvas || st.modal) return;
      looking = true; lx = e.clientX; ly = e.clientY;
    });
    global.addEventListener('pointermove', function(e) {
      if (!looking || st.modal) return;
      p.yaw -= (e.clientX - lx) * 0.0042;
      p.pitch = Math.max(-0.78, Math.min(0.78, p.pitch - (e.clientY - ly) * 0.0036));
      lx = e.clientX; ly = e.clientY;
    });
    global.addEventListener('pointerup', function() { looking = false; });
    global.addEventListener('pointercancel', function() { looking = false; global.STERTY_STATE.resetInputs(); });

    // Pointer Events floating virtual joystick (>= 20px inset, pointercancel safe)
    var joyBase = document.getElementById('joyBase');
    var joyKnob = document.getElementById('joyKnob');
    var joyPid = null;
    if (joyBase && joyKnob) {
      joyBase.addEventListener('pointerdown', function(e) {
        global.STERTY_AUDIO.unlock();
        joyPid = e.pointerId;
        if (joyBase.setPointerCapture) joyBase.setPointerCapture(e.pointerId);
        updateJoy(e);
      });
      joyBase.addEventListener('pointermove', function(e) { if (e.pointerId === joyPid) updateJoy(e); });
      var endJoy = function(e) {
        if (e.pointerId !== joyPid) return;
        joyPid = null;
        global.STERTY_STATE.joyVec.x = 0; global.STERTY_STATE.joyVec.y = 0;
        joyKnob.style.left = '50%'; joyKnob.style.top = '50%';
      };
      joyBase.addEventListener('pointerup', endJoy);
      joyBase.addEventListener('pointercancel', endJoy);
      function updateJoy(e) {
        var r = joyBase.getBoundingClientRect();
        var dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
        var dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
        var l = Math.sqrt(dx * dx + dy * dy);
        if (l > 1) { dx /= l; dy /= l; }
        global.STERTY_STATE.joyVec.x = dx;
        global.STERTY_STATE.joyVec.y = -dy;
        joyKnob.style.left = (50 + dx * 32) + '%';
        joyKnob.style.top = (50 + dy * 32) + '%';
      }
    }

    // Touch buttons
    var bInt = document.getElementById('btnInteract');
    var bFl = document.getElementById('btnFlash');
    var bRun = document.getElementById('btnRun');
    var bCr = document.getElementById('btnCrouch');
    if (bInt) bInt.addEventListener('click', tryInteract);
    if (bFl) bFl.addEventListener('click', fireFlash);
    if (bRun) {
      bRun.addEventListener('pointerdown', function() { global.STERTY_STATE.touchFlags.run = true; });
      bRun.addEventListener('pointerup', function() { global.STERTY_STATE.touchFlags.run = false; });
      bRun.addEventListener('pointercancel', function() { global.STERTY_STATE.touchFlags.run = false; });
    }
    if (bCr) bCr.addEventListener('click', function() { st.crouching = !st.crouching; });

    // HUD buttons
    var on = function(id, fn) { var e = document.getElementById(id); if (e) e.addEventListener('click', fn); };
    on('lampBtn', function() {
      st.flashlightOn = !st.flashlightOn;
      this.classList.toggle('active', st.flashlightOn);
      global.STERTY_AUDIO.playUiClick(st.flashlightOn ? 420 : 240);
    });
    on('bagBtn', function() { openModal(st.modal === 'bag' ? '' : 'bag'); if (!document.querySelector('.modalBack.open')) st.modal = null; });
    on('menuBtn', function() { openModal('menu'); });
    on('gammaBtn', function() { var gb = document.getElementById('gammaBar'); if (gb) gb.classList.toggle('open'); });
    on('muteBtn', function() {
      var m = global.STERTY_AUDIO.toggleMute();
      this.textContent = m ? 'ТИХО' : 'ЗВУК';
      var mm = document.getElementById('menuMuteBtn'); if (mm) mm.textContent = m ? 'ЗВУК: ВЫКЛ' : 'ЗВУК: ВКЛ';
    });
    on('menuMuteBtn', function() {
      var m = global.STERTY_AUDIO.toggleMute();
      this.textContent = m ? 'ЗВУК: ВЫКЛ' : 'ЗВУК: ВКЛ';
      var hm = document.getElementById('muteBtn'); if (hm) hm.textContent = m ? 'ТИХО' : 'ЗВУК';
    });
    on('menuPlayBtn', function() { global.STERTY_AUDIO.unlock(); closeAllModals(); });
    on('menuStartPrologueBtn', function() { global.STERTY_AUDIO.unlock(); resetGame(); closeAllModals(); showSub('Смена кончилась в 23:41. Войдите в подъезд №4.', 3.2); });
    on('menuRestartBtn', function() { resetGame(); closeAllModals(); });
    on('menuActsToggle', function() { document.getElementById('actsDrawer').classList.toggle('open'); });
    on('menuArchiveToggle', function() { document.getElementById('archiveDrawer').classList.toggle('open'); });
    on('noteCloseBtn', closeAllModals);
    on('bagCloseBtn', closeAllModals);
    on('panelCloseBtn', closeAllModals);
    on('panelApplyBtn', applyPanelPuzzle);
    on('restartBtn', function() { closeAllModals(); resetGame(); });
    on('promptBox', tryInteract);

    [0, 1, 2].forEach(function(i) {
      on('sw' + i, function() {
        st.panelSwitches[i] = !st.panelSwitches[i];
        syncSwitchUI();
        global.STERTY_AUDIO.playUiClick(st.panelSwitches[i] ? 380 : 250);
      });
    });

    ['gammaRange', 'menuGammaRange'].forEach(function(id) {
      var r = document.getElementById(id);
      if (r) r.addEventListener('input', function() { applyGamma(this.value); });
    });
    if (global.STERTY_BAG3D) global.STERTY_BAG3D.bindSlots();
  }

  function updatePrompt() {
    var st = global.STERTY_STATE.state;
    if (!promptEl || st.modal) { if (promptEl) promptEl.classList.remove('show'); return; }
    var txt = '';
    if (!st.insideLobby && distTo(3.8, -14.2) < 2.6) txt = '[E] ОСМОТРЕТЬ КИОСК ЛЮДЫ';
    else if (!st.insideLobby && distTo(-3.2, -8.6) < 2.3) txt = '[E] ДОСКА ОБЪЯВЛЕНИЙ';
    else if (!st.doorOpen && distTo(0.0, -0.4) < 2.2) txt = '[E] ОТКРЫТЬ ДВЕРЬ ПОДЪЕЗДА';
    else if (st.insideLobby && !st.intercomDone && distTo(-1.38, 0.35) < 1.8) txt = '[E] ОТВЕТИТЬ НА ДОМОФОН';
    else if (st.insideLobby && distTo(-2.85, 0.5) < 1.9) txt = '[E] ПОЧТОВЫЙ ЯЩИК №14';
    else if (st.insideLobby && distTo(-2.15, 3.05) < 1.8) txt = '[E] СТАРЫЙ ТЕЛЕФОН';
    else if (st.insideLobby && !st.panelSolved && distTo(1.3, 0.95) < 1.9) txt = '[E] ЭЛЕКТРОЩИТОК';
    else if (st.insideLobby && st.phase === 'chase' && distTo(1.3, 2.2) < 1.9) txt = '[E] ВОЙТИ В ЛИФТ';
    promptEl.textContent = txt;
    promptEl.classList.toggle('show', !!txt);
    if (reticleEl) reticleEl.classList.toggle('hot', !!txt);
  }

  function tick(now) {
    rafId = requestAnimationFrame(tick);
    if (!lastTime) lastTime = now;
    var rawDt = (now - lastTime) * 0.001;
    lastTime = now;
    var dt = Math.min(Math.max(rawDt, 0.0), 0.05); // dt clamped <= 0.05
    clockT += dt;
    if (rawDt > 0.001) fpsSmooth = fpsSmooth * 0.92 + (1 / rawDt) * 0.08;

    var st = global.STERTY_STATE.state;
    var p = global.STERTY_STATE.player;

    // Auto resolution scaling hook (keeps mobile WebView smooth)
    if (fpsSmooth < 22 && resScale > 0.72 && clockT > 6.0 && !st.modal) {
      applyResolutionScale(resScale - 0.05);
    }

    // 3D Backpack inspector renders inside the SINGLE WebGLRenderer
    if (st.modal === 'bag' && global.STERTY_BAG3D) {
      global.STERTY_BAG3D.render(renderer, global.innerWidth / Math.max(1, global.innerHeight), dt);
      return;
    }

    // Movement (locked during modals or !document.hasFocus)
    if (!st.modal) {
      var mv = global.STERTY_STATE.getMoveInput();
      var moving = Math.abs(mv.x) > 0.01 || Math.abs(mv.z) > 0.01;
      var sprinting = moving && mv.run && st.stamina > 0.05 && !mv.crouch;
      if (sprinting) st.stamina = Math.max(0, st.stamina - dt * 0.34);
      else st.stamina = Math.min(1, st.stamina + dt * 0.22);
      st.crouching = mv.crouch;
      st.flags.noiseLevel = sprinting ? 1.0 : (mv.crouch ? 0.12 : (moving ? 0.45 : 0.0));
      if (stamFill) stamFill.style.width = Math.round(st.stamina * 100) + '%';

      var speed = sprinting ? 4.2 : (mv.crouch ? 1.45 : 2.65);
      var sinY = Math.sin(p.yaw), cosY = Math.cos(p.yaw);
      var fx = -sinY, fz = -cosY, rx = cosY, rz = -sinY;
      var nx = p.x + (fx * mv.z + rx * mv.x) * speed * dt;
      var nz = p.z + (fz * mv.z + rz * mv.x) * speed * dt;
      var col = resolveCollisions(nx, nz);
      p.x = col.x; p.z = col.z;

      // Hidden niche check under stairwell
      st.hidden = st.insideLobby && mv.crouch && p.x < -2.3 && p.z > 2.9;
      if (hideBadge) hideBadge.classList.toggle('show', st.hidden);

      if (moving) {
        p.bob += dt * (sprinting ? 11.5 : (mv.crouch ? 5.2 : 7.8));
        stepAccum += dt * (sprinting ? 2.4 : (mv.crouch ? 0.85 : 1.55));
        if (stepAccum > 0.68) { stepAccum = 0; global.STERTY_AUDIO.playStep(st.insideLobby, sprinting ? 1 : 0); }
      }
      var wasInside = st.insideLobby;
      st.insideLobby = p.z > 0.05;
      if (wasInside !== st.insideLobby) {
        global.STERTY_AUDIO.setInsideMix(st.insideLobby);
        if (st.insideLobby && st.phase === 'street') { st.phase = 'lobby_intro'; updateObjective(); }
      }
    }

    // Camera transform (gentle live sway while on SH2R menu)
    if (st.modal === 'menu') {
      camera.position.set(Math.sin(clockT * 0.22) * 0.35, 1.66 + Math.sin(clockT * 0.4) * 0.03, -16.8);
      camera.lookAt(0.0, 1.85, -1.5);
    } else {
      var targetY = st.crouching ? 1.08 : 1.62;
      p.y += (targetY - p.y) * Math.min(1, dt * 8.0);
      camera.position.set(p.x, p.y + Math.sin(p.bob) * 0.025, p.z);
      camera.rotation.order = 'YXZ';
      camera.rotation.y = p.yaw;
      camera.rotation.x = p.pitch;
      camera.rotation.z = 0;
    }

    // Door outward swing
    if (lobby) {
      st.doorAnim += (st.doorTarget - st.doorAnim) * Math.min(1, dt * 4.2);
      lobby.doorPivotL.rotation.y = st.doorAnim * 1.45;
      lobby.doorPivotR.rotation.y = -st.doorAnim * 1.45;

      // Elevator countdown 14 -> 07 -> 01
      if (st.phase === 'elevator_descend') {
        st.elevTimer += dt;
        if (st.elevTimer > 0.95) {
          st.elevTimer = 0;
          if (st.elevStep < st.elevFloors.length - 1) {
            st.elevStep++;
            var fl = st.elevFloors[st.elevStep];
            lobby.drawElevFloor(fl, fl <= 7);
            if (elevFloorEl) elevFloorEl.textContent = String(fl).padStart(2, '0');
            if (fl === 7 && !elevStuckPlayed) {
              elevStuckPlayed = true;
              global.STERTY_AUDIO.playClunk();
              showSub('Лифт дёрнулся на 07... Потом снова пошёл вниз.', 2.4);
            }
          } else {
            st.phase = 'chase';
            lobby.entityGroup.visible = true;
            lobby.entityGroup.position.set(st.eraserX, 0.08, st.eraserZ);
            updateObjective();
            showSub('Двери лифта открылись! Вспышка [C] или укрытие [Q]!', 3.0);
          }
        }
      }
      if (st.phase === 'chase') {
        st.elevDoorAnim = Math.min(1, st.elevDoorAnim + dt * 1.2);
        lobby.applyElevDoors(st.elevDoorAnim);
        elevShaftLight.intensity = 1.45 + Math.sin(clockT * 18.0) * 0.25;
        if (st.eraserStun > 0) {
          st.eraserStun -= dt;
          lobby.ghostBody.visible = (st.eraserStun > 1.2);
        } else {
          lobby.ghostBody.visible = false;
          if (!st.hidden) {
            var dx = p.x - lobby.entityGroup.position.x;
            var dz = p.z - lobby.entityGroup.position.z;
            var d = Math.sqrt(dx * dx + dz * dz) || 1;
            var es = (0.95 + st.eraserAggro * 0.12) * dt;
            lobby.entityGroup.position.x += (dx / d) * es;
            lobby.entityGroup.position.z += (dz / d) * es;
            lobby.entityGroup.lookAt(p.x, 0.08, p.z);
          }
        }
      }

      // Chalk reveal fade
      if (chalkTimer > 0) {
        chalkTimer -= dt;
        lobby.hiddenChalkMat.opacity = Math.max(0, Math.min(0.92, chalkTimer * 0.45));
      }
    }

    // Flashlight follows camera
    if (st.flashlightOn && !st.modal) {
      flashlight.intensity = 2.6;
      flashlight.position.copy(camera.position);
      var fDir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
      flashlight.target.position.copy(camera.position).addScaledVector(fDir, 5.0);
    } else {
      flashlight.intensity = 0.0;
    }

    // Strobe / blackout FX
    if (st.strobeTimer > 0) { st.strobeTimer -= dt; if (strobeEl) strobeEl.style.opacity = Math.max(0, st.strobeTimer / 0.22); }
    else if (strobeEl) strobeEl.style.opacity = 0;
    if (st.blackoutTimer > 0) { st.blackoutTimer -= dt; if (blackoutEl) blackoutEl.style.opacity = 0.72; }
    else if (blackoutEl) blackoutEl.style.opacity = 0;

    if (yard) yard.update(clockT, dt, st, p);
    updatePrompt();

    renderer.render(scene, camera);

    // F1 Debug HUD
    if (debugVisible && debugHud) {
      debugHud.textContent =
        'FPS: ' + Math.round(fpsSmooth) +
        '\nDRAW: ' + renderer.info.render.calls +
        '\nTRIS: ' + renderer.info.render.triangles +
        '\nSCALE: ' + resScale.toFixed(2) +
        '\nPOS: ' + p.x.toFixed(1) + ', ' + p.z.toFixed(1);
    }
  }

  function boot() {
    canvas = document.getElementById('gl');
    strobeEl = document.getElementById('strobe');
    blackoutEl = document.getElementById('blackout');
    reticleEl = document.getElementById('reticle');
    subEl = document.getElementById('subtitle');
    promptEl = document.getElementById('promptBox');
    objEl = document.getElementById('objectiveText');
    framesBadge = document.getElementById('framesBadge');
    elevBadge = document.getElementById('elevBadge');
    elevFloorEl = document.getElementById('elevFloor');
    hideBadge = document.getElementById('hideBadge');
    stamFill = document.getElementById('staminaFill');
    debugHud = document.getElementById('debugHud');

    global.STERTY_STATE.restoreFlags();

    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
    } catch (e) {
      var fb = document.getElementById('webglFallback');
      if (fb) fb.classList.add('show');
      hideBoot();
      return;
    }
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = global.STERTY_STATE.state.gamma;
    canvas.addEventListener('webglcontextlost', function(e) {
      e.preventDefault();
      var fb = document.getElementById('webglFallback');
      if (fb) fb.classList.add('show');
    });

    scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x0b1218, 0.044);
    camera = new THREE.PerspectiveCamera(62, global.innerWidth / Math.max(1, global.innerHeight), 0.1, 120);
    applyResolutionScale(1.0);

    // Overcast Midnight Sky Dome (mediump float, ZERO if!)
    var skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'precision mediump float; varying vec3 vDir; void main(){ float h = clamp(vDir.y * 0.5 + 0.5, 0.0, 1.0); float wave = 0.03 * sin(vDir.x * 7.0 + vDir.z * 5.0) * smoothstep(0.45, 0.9, h); vec3 bot = vec3(0.025, 0.045, 0.068); vec3 mid = vec3(0.055, 0.095, 0.140); vec3 top = vec3(0.030, 0.055, 0.090); vec3 c = mix(bot, mid, smoothstep(0.38, 0.62, h)); c = mix(c, top, smoothstep(0.62, 0.98, h)); c += wave; gl_FragColor = vec4(c, 1.0); }'
    });
    scene.add(new THREE.Mesh(new THREE.SphereGeometry(58, 16, 12), skyMat));

    // Lighting
    scene.add(new THREE.HemisphereLight(0x22333f, 0x080c10, 0.18));
    porchLight = new THREE.PointLight(0xffa44c, 3.2, 16, 1.7); porchLight.position.set(0.0, 2.7, -1.5); scene.add(porchLight);
    streetLamp1 = new THREE.PointLight(0xff9440, 2.6, 16, 1.8); streetLamp1.position.set(-1.62, 4.35, -14.8); scene.add(streetLamp1);
    streetLamp2 = new THREE.PointLight(0xff9440, 2.0, 15, 1.8); streetLamp2.position.set(1.62, 4.35, -7.8); scene.add(streetLamp2);
    lobbyLampMain = new THREE.PointLight(0x78b4ac, 1.55, 9.0, 1.9); lobbyLampMain.position.set(-1.2, 2.86, 2.25); scene.add(lobbyLampMain);
    elevShaftLight = new THREE.PointLight(0x7faab5, 0.0, 3.8, 1.8); elevShaftLight.position.set(1.22, 2.25, 2.20); scene.add(elevShaftLight);
    strobeLight = new THREE.PointLight(0xd8eeff, 0.0, 16, 1.3); scene.add(strobeLight);
    flashlight = new THREE.SpotLight(0xffe8c2, 0.0, 12.0, Math.PI / 5.5, 0.45, 1.6); scene.add(flashlight); scene.add(flashlight.target);

    setBoot(22, 'ЗАГРУЗКА БАЗОВЫХ МОДУЛЕЙ...');
    fetch('assets/models/bundle_inline.json')
      .then(function(r) { return r.json(); })
      .then(function(bundle) {
        var ctx = {
          scene: scene,
          bundle: bundle,
          placedProps: placedProps,
          loadPBR: loadPBR,
          loadGLBUrl: loadGLBUrl,
          placeGLBUrl: placeGLBUrl,
          makeDataTex: makeDataTex,
          buildGeo: buildGeo,
          decodePackedModel: decodePackedModel,
          makeHaloMesh: makeHaloMesh,
          makeLightCone: makeLightCone
        };
        setBoot(48, 'СБОРКА ДВОРА И PBR ТЕКСТУР...');
        yard = global.STERTY_YARD.build(ctx);
        setBoot(72, 'СБОРКА ПОДЪЕЗДА...');
        lobby = global.STERTY_LOBBY.build(ctx);
        if (global.STERTY_BAG3D) global.STERTY_BAG3D.init();

        var jobs = (yard.propJobs || []).concat(lobby.propJobs || []);
        var ji = 0;
        function runJob() {
          if (ji < jobs.length) {
            try { jobs[ji](); } catch (e) {}
            ji++;
            setBoot(76 + Math.round((ji / jobs.length) * 20), 'МОДЕЛИ ' + ji + '/' + jobs.length + '...');
            setTimeout(runJob, 16);
          } else {
            try { renderer.compile(scene, camera); } catch (e) {}
            setBoot(100, 'ГОТОВО');
            hideBoot();
          }
        }
        setTimeout(runJob, 0);

        bindUI();
        global.addEventListener('resize', function() { applyResolutionScale(resScale); });
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      })
      .catch(function(err) {
        console.error('STERTY boot failed:', err);
        hideBoot();
      });
  }

  // Verification / Audit helper (safe read-only stats + deterministic state jumps for headless testing)
  global.__STERTY_DEBUG__ = {
    getStats: function() {
      return {
        fps: Math.round(fpsSmooth),
        drawCalls: renderer ? renderer.info.render.calls : 0,
        tris: renderer ? renderer.info.render.triangles : 0,
        textures: renderer ? renderer.info.memory.textures : 0,
        resScale: resScale,
        placedProps: placedProps.length,
        modal: global.STERTY_STATE.state.modal,
        phase: global.STERTY_STATE.state.phase
      };
    },
    checkOverlaps: function() {
      var boxes = [];
      placedProps.forEach(function(o) {
        if (!o || o.userData.isSupport) return;
        o.updateMatrixWorld(true);
        var b = new THREE.Box3().setFromObject(o);
        if (!b.isEmpty()) boxes.push({ key: o.userData.propKey || '?', box: b });
      });
      var hits = [];
      for (var i = 0; i < boxes.length; i++) {
        for (var j = i + 1; j < boxes.length; j++) {
          if (boxes[i].box.intersectsBox(boxes[j].box)) {
            hits.push(boxes[i].key + '<->' + boxes[j].key);
          }
        }
      }
      return { count: hits.length, pairs: hits };
    },
    setView: function(x, y, z, yaw, pitch) {
      var p = global.STERTY_STATE.player;
      p.x = x; p.y = y; p.z = z; p.yaw = yaw; p.pitch = pitch || 0;
      global.STERTY_STATE.state.insideLobby = z > 0.05;
      if (z > 0.05) global.STERTY_STATE.state.doorOpen = true;
    },
    openModal: openModal,
    closeAllModals: closeAllModals,
    triggerPTShift: triggerPTShift,
    fireFlash: fireFlash,
    tryInteract: tryInteract,
    toggleDebug: function() {
      debugVisible = !debugVisible;
      if (debugHud) debugHud.classList.toggle('show', debugVisible);
    }
  };

  global.STERTY_ENGINE = {
    boot: boot,
    openModal: openModal,
    closeAllModals: closeAllModals,
    resetGame: resetGame,
    fireFlash: fireFlash,
    tryInteract: tryInteract
  };
})(window);
