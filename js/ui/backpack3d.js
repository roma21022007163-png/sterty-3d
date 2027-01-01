/* СТЁРТЫЙ — Акт I: js/ui/backpack3d.js
 * Upgraded 3D backpack inspector (6 slots) — single WebGL context!
 * Detailed layered metallic/bakelite geometry for 35mm Camera and UVB-76 Radio (Р-305).
 */
(function(global) {
  'use strict';

  var bagScene = null;
  var bagCam = null;
  var bagPivot = null;
  var bagMeshes = {};
  var activeKey = 'ticket';
  var dragActive = false;
  var lastX = 0;
  var lastY = 0;
  var rotY = 0.35;
  var rotX = 0.14;

  function makeCardTex(title, line1, line2, bg, fg, accent) {
    var cv = document.createElement('canvas');
    cv.width = 512; cv.height = 320;
    var cx = cv.getContext('2d');
    cx.fillStyle = bg; cx.fillRect(0, 0, 512, 320);
    cx.strokeStyle = accent; cx.lineWidth = 8; cx.strokeRect(14, 14, 484, 292);
    cx.fillStyle = accent; cx.fillRect(14, 14, 484, 52);
    cx.fillStyle = '#121518'; cx.font = 'bold 26px "Courier New", monospace';
    cx.textAlign = 'center'; cx.fillText(title, 256, 48);
    cx.fillStyle = fg; cx.font = 'bold 34px "Courier New", monospace';
    cx.fillText(line1, 256, 158);
    cx.font = '24px "Courier New", monospace';
    cx.fillText(line2, 256, 224);
    var t = new THREE.CanvasTexture(cv);
    t.encoding = THREE.sRGBEncoding;
    t.needsUpdate = true;
    return t;
  }

  function makeRadioDialTex() {
    var cv = document.createElement('canvas');
    cv.width = 512; cv.height = 192;
    var cx = cv.getContext('2d');
    var bg = cx.createLinearGradient(0, 0, 0, 192);
    bg.addColorStop(0, '#1e160d');
    bg.addColorStop(0.5, '#3b240f');
    bg.addColorStop(1, '#181108');
    cx.fillStyle = bg; cx.fillRect(0, 0, 512, 192);
    // Warm amber backlight glow
    var glow = cx.createRadialGradient(296, 96, 12, 296, 96, 220);
    glow.addColorStop(0, 'rgba(255,190,85,0.52)');
    glow.addColorStop(1, 'rgba(255,140,40,0.0)');
    cx.fillStyle = glow; cx.fillRect(0, 0, 512, 192);
    // Border & ticks
    cx.strokeStyle = '#6c5234'; cx.lineWidth = 6; cx.strokeRect(6, 6, 500, 180);
    cx.fillStyle = '#ffd59a'; cx.font = 'bold 20px "Courier New", monospace';
    cx.fillText('КВ / СВ  ·  Р-305', 24, 38);
    cx.fillStyle = '#ff9852'; cx.textAlign = 'right';
    cx.fillText('УВБ-76', 488, 38);
    cx.textAlign = 'center';
    for (var i = 0; i <= 24; i++) {
      var x = 36 + i * 18.3;
      var tall = (i % 4 === 0);
      cx.fillStyle = tall ? '#ffe2b3' : '#a8845a';
      cx.fillRect(x, tall ? 66 : 78, tall ? 3 : 2, tall ? 34 : 22);
    }
    cx.fillStyle = '#ffe5ba'; cx.font = 'bold 22px monospace';
    cx.fillText('3800', 54, 128);
    cx.fillText('4200', 176, 128);
    cx.fillStyle = '#ffaa55'; cx.fillText('4625 kHz', 298, 128);
    cx.fillStyle = '#ffe5ba'; cx.fillText('5100', 432, 128);
    // Red tuning needle
    cx.fillStyle = '#e03e2d';
    cx.fillRect(295, 52, 5, 96);
    cx.fillStyle = 'rgba(255,205,140,0.75)'; cx.font = '18px monospace';
    cx.fillText('ЖУЖЖАЛКА · 23:41', 256, 168);
    var t = new THREE.CanvasTexture(cv);
    t.encoding = THREE.sRGBEncoding;
    t.needsUpdate = true;
    return t;
  }

  function makeSpeakerGrilleTex() {
    var cv = document.createElement('canvas');
    cv.width = 512; cv.height = 512;
    var cx = cv.getContext('2d');
    cx.fillStyle = '#1b1d1c'; cx.fillRect(0, 0, 512, 512);
    // Subtle brushed frame
    cx.strokeStyle = '#505652'; cx.lineWidth = 14; cx.strokeRect(10, 10, 492, 492);
    // Perforated dot grid
    for (var y = 44; y <= 468; y += 22) {
      for (var x = 44; x <= 468; x += 22) {
        var dx = x - 256, dy = y - 256;
        var dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > 205) continue;
        cx.fillStyle = '#070809';
        cx.beginPath(); cx.arc(x, y, 6.4, 0, Math.PI * 2); cx.fill();
        cx.fillStyle = 'rgba(200,195,180,0.12)';
        cx.beginPath(); cx.arc(x - 1, y + 1, 2.2, 0, Math.PI * 2); cx.fill();
      }
    }
    // Center chrome badge
    cx.fillStyle = '#7c827e';
    cx.fillRect(216, 240, 80, 32);
    cx.fillStyle = '#161a18'; cx.font = 'bold 18px monospace';
    cx.textAlign = 'center'; cx.textBaseline = 'middle';
    cx.fillText('П-09', 256, 256);
    var t = new THREE.CanvasTexture(cv);
    t.encoding = THREE.sRGBEncoding;
    t.needsUpdate = true;
    return t;
  }

  function makeDetailedCamera() {
    var grp = new THREE.Group();
    var bakelite = new THREE.MeshStandardMaterial({ color: 0x1a1e21, roughness: 0.72, metalness: 0.14 });
    var chrome = new THREE.MeshStandardMaterial({ color: 0xbac4c2, roughness: 0.24, metalness: 0.88 });
    var darkMetal = new THREE.MeshStandardMaterial({ color: 0x252b2f, roughness: 0.36, metalness: 0.72 });
    var gripMat = new THREE.MeshStandardMaterial({ color: 0x141618, roughness: 0.94, metalness: 0.04 });

    // Main leatherette body
    var body = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.56, 0.34), bakelite);
    grp.add(body);
    // Top & bottom brushed chrome plates
    var topPlate = new THREE.Mesh(new THREE.BoxGeometry(1.07, 0.14, 0.35), chrome);
    topPlate.position.y = 0.29;
    var botPlate = new THREE.Mesh(new THREE.BoxGeometry(1.07, 0.06, 0.35), chrome);
    botPlate.position.y = -0.27;
    grp.add(topPlate, botPlate);
    // Textured right-hand grip
    var grip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.54, 0.38), gripMat);
    grip.position.set(0.42, 0.0, 0.03);
    grp.add(grip);
    // Pentaprism housing / viewfinder
    var prism = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.30), chrome);
    prism.position.set(0.0, 0.41, 0.0);
    var vfGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.09), new THREE.MeshStandardMaterial({ color: 0x355866, roughness: 0.12, metalness: 0.85 }));
    vfGlass.position.set(0.0, 0.41, 0.152);
    var vfBack = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.10, 0.04), darkMetal);
    vfBack.position.set(0.0, 0.40, -0.17);
    grp.add(prism, vfGlass, vfBack);
    // Layered lens barrel + focus/aperture rings + coated glass glint
    var mount = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.29, 0.06, 28), chrome);
    mount.rotation.x = Math.PI / 2; mount.position.set(0.0, -0.02, 0.18);
    var barrel1 = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.27, 0.18, 28), darkMetal);
    barrel1.rotation.x = Math.PI / 2; barrel1.position.set(0.0, -0.02, 0.28);
    var focusRing = new THREE.Mesh(new THREE.CylinderGeometry(0.258, 0.258, 0.08, 24), gripMat);
    focusRing.rotation.x = Math.PI / 2; focusRing.position.set(0.0, -0.02, 0.31);
    var chromeTrim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.03, 28), chrome);
    chromeTrim.rotation.x = Math.PI / 2; chromeTrim.position.set(0.0, -0.02, 0.38);
    var innerTube = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.22, 0.08, 24), darkMetal);
    innerTube.rotation.x = Math.PI / 2; innerTube.position.set(0.0, -0.02, 0.40);
    var glass = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.36),
      new THREE.MeshStandardMaterial({ color: 0x2f6b7d, roughness: 0.08, metalness: 0.92, emissive: 0x102833, emissiveIntensity: 0.45 })
    );
    glass.rotation.x = Math.PI / 2; glass.position.set(0.0, -0.02, 0.30);
    grp.add(mount, barrel1, focusRing, chromeTrim, innerTube, glass);
    // Chrome rewind knob + shutter button + hot-shoe flash
    var rewind = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.085, 0.08, 16), chrome);
    rewind.position.set(-0.36, 0.40, 0.0);
    var shutter = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.07, 14), chrome);
    shutter.position.set(0.36, 0.39, 0.04);
    var dial = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.072, 0.06, 16), darkMetal);
    dial.position.set(0.22, 0.385, -0.02);
    var flashBox = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.16), darkMetal);
    flashBox.position.set(-0.32, 0.20, 0.12);
    var flashLens = new THREE.Mesh(
      new THREE.PlaneGeometry(0.22, 0.09),
      new THREE.MeshStandardMaterial({ color: 0xdff2ff, emissive: 0x8cc2d8, emissiveIntensity: 0.52, roughness: 0.18 })
    );
    flashLens.position.set(-0.32, 0.20, 0.205);
    grp.add(rewind, shutter, dial, flashBox, flashLens);
    // Strap lugs
    [-0.545, 0.545].forEach(function(sx) {
      var lug = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.008, 8, 16), chrome);
      lug.position.set(sx, 0.22, 0.0);
      grp.add(lug);
    });
    return grp;
  }

  function makeDetailedRadio() {
    var grp = new THREE.Group();
    var bakelite = new THREE.MeshStandardMaterial({ color: 0x2c3330, roughness: 0.62, metalness: 0.16 });
    var darkTrim = new THREE.MeshStandardMaterial({ color: 0x161a19, roughness: 0.78, metalness: 0.24 });
    var chrome = new THREE.MeshStandardMaterial({ color: 0xc2cbc6, roughness: 0.24, metalness: 0.88 });
    var strapMat = new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.88, metalness: 0.02 });

    // Main body + recessed face frame
    var rBody = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.08, 0.28), bakelite);
    var rBezel = new THREE.Mesh(new THREE.BoxGeometry(0.70, 1.02, 0.04), darkTrim);
    rBezel.position.set(0, 0, 0.13);
    grp.add(rBody, rBezel);
    // Chrome edge trim strips
    [-0.37, 0.37].forEach(function(tx) {
      var strip = new THREE.Mesh(new THREE.BoxGeometry(0.024, 1.09, 0.29), chrome);
      strip.position.x = tx; grp.add(strip);
    });
    // Backlit amber 4625 kHz dial scale
    var rDial = new THREE.Mesh(
      new THREE.PlaneGeometry(0.60, 0.24),
      new THREE.MeshBasicMaterial({ map: makeRadioDialTex() })
    );
    rDial.position.set(0, 0.30, 0.155);
    // Clear glass cover slightly proud of dial
    var rGlass = new THREE.Mesh(
      new THREE.PlaneGeometry(0.61, 0.25),
      new THREE.MeshStandardMaterial({ color: 0xffe4b8, transparent: true, opacity: 0.12, roughness: 0.08, metalness: 0.6 })
    );
    rGlass.position.set(0, 0.30, 0.165);
    grp.add(rDial, rGlass);
    // Perforated speaker grille (CanvasTexture)
    var rGrill = new THREE.Mesh(
      new THREE.PlaneGeometry(0.58, 0.56),
      new THREE.MeshStandardMaterial({ map: makeSpeakerGrilleTex(), roughness: 0.82, metalness: 0.28 })
    );
    rGrill.position.set(0, -0.17, 0.155);
    grp.add(rGrill);
    // Power LED indicator (warm red-amber glow)
    var led = new THREE.Mesh(
      new THREE.SphereGeometry(0.018, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xff5a36 })
    );
    led.position.set(-0.26, 0.13, 0.158);
    grp.add(led);
    // Knurled chrome tuning wheel & volume knob on right side
    var tuneWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.055, 22), chrome);
    tuneWheel.rotation.z = Math.PI / 2;
    tuneWheel.position.set(0.39, 0.28, 0.0);
    var volKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.072, 0.07, 18), darkTrim);
    volKnob.rotation.z = Math.PI / 2;
    volKnob.position.set(0.39, -0.05, 0.0);
    var volCap = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.016, 18), chrome);
    volCap.rotation.z = Math.PI / 2;
    volCap.position.set(0.43, -0.05, 0.0);
    grp.add(tuneWheel, volKnob, volCap);
    // Telescoping chrome antenna (3 tapered segments)
    var antBase = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.038, 0.06, 12), darkTrim);
    antBase.position.set(0.24, 0.56, -0.04);
    var ant1 = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.020, 0.36, 10), chrome);
    ant1.position.set(0.24, 0.74, -0.04);
    var ant2 = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.015, 0.34, 10), chrome);
    ant2.position.set(0.24, 1.04, -0.04);
    var antTip = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 10), chrome);
    antTip.position.set(0.24, 1.21, -0.04);
    grp.add(antBase, ant1, ant2, antTip);
    // Leather wrist strap loop on left
    var strap = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.016, 8, 18), strapMat);
    strap.position.set(-0.42, 0.36, 0.0);
    strap.rotation.y = Math.PI / 2;
    grp.add(strap);
    return grp;
  }

  function init() {
    if (bagScene) return;
    bagScene = new THREE.Scene();
    bagCam = new THREE.PerspectiveCamera(36, 1.6, 0.1, 20);
    bagCam.position.set(0, 0.16, 2.55);

    var hemi = new THREE.HemisphereLight(0xaad0d8, 0x1a1e20, 0.95);
    var key = new THREE.DirectionalLight(0xffd79e, 1.45);
    key.position.set(2.4, 3.0, 2.8);
    var rim = new THREE.DirectionalLight(0x6fb2c4, 0.9);
    rim.position.set(-2.4, 1.2, -1.5);
    bagScene.add(hemi, key, rim);

    bagPivot = new THREE.Group();
    bagScene.add(bagPivot);

    function makeCardMesh(w, h, d, frontMat, backHex, backLabel, edgeHex) {
      var bTex = makeCardTex('ОБОРОТ', backLabel, 'СТЁРТЫЙ · 23:41', backHex, '#2c2822', '#70685c');
      var backMat = new THREE.MeshStandardMaterial({ map: bTex, roughness: 0.92, metalness: 0.0 });
      var edgeMat = new THREE.MeshStandardMaterial({ color: edgeHex, roughness: 0.94, metalness: 0.0 });
      return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [edgeMat, edgeMat, edgeMat, edgeMat, frontMat, backMat]);
    }
    bagMeshes.ticket = makeCardMesh(1.18, 0.74, 0.035,
      new THREE.MeshStandardMaterial({ map: makeCardTex('АВТОБУС №47 · 23:41', 'БИЛЕТ МОКРЫЙ', 'СЕРИЯ П-09 · КВ. 14', '#cfc4ac', '#1c1915', '#c45242'), roughness: 0.85 }),
      '#bfb298', 'ГОРОДСКОЙ ТРАНСПОРТ · ШТАМП 47', 0x9a8f7a
    );
    bagMeshes.note = makeCardMesh(1.12, 0.78, 0.03,
      new THREE.MeshStandardMaterial({ map: makeCardTex('ЗАПИСКА КАТИ', 'НЕ САДИСЬ НА 47-Й', 'I ↑  ·  II ↓  ·  III ↑', '#ddd5c2', '#1b1a17', '#8f2d24'), roughness: 0.88 }),
      '#cec5b0', 'СЛОЖЕННЫЙ ЛИСТОК В КЛЕТКУ', 0xa69d8a
    );
    bagMeshes.cam = makeDetailedCamera();
    bagMeshes.fuse = makeCardMesh(1.16, 0.72, 0.036,
      new THREE.MeshStandardMaterial({ map: makeCardTex('ЭЛЕКТРОЩИТОК №4', 'I ↑  ·  II ↓  ·  III ↑', 'ЛИФТ · МАГН. ЗАМОК', '#222b2e', '#eef4f2', '#d4964f'), roughness: 0.80 }),
      '#2a3234', 'ИНСТРУКЦИЯ ЖЭУ-4 · 220В', 0x1a2022
    );
    bagMeshes.receipt = makeCardMesh(0.76, 1.08, 0.028,
      new THREE.MeshStandardMaterial({ map: makeCardTex('КИОСК У ЛЮДЫ', 'ЧЕК №14 · 23:41', '«НЕ ХОДИ В ЧЕТВЁРТЫЙ»', '#e8e2d4', '#1a1916', '#5e6b66'), roughness: 0.92 }),
      '#d9d2c4', 'КАССОВАЯ ЛЕНТА · ТЕРМОБУМАГА', 0xb4ac9c
    );
    bagMeshes.radio = makeDetailedRadio();

    Object.keys(bagMeshes).forEach(function(k) {
      bagMeshes[k].visible = (k === activeKey);
      bagPivot.add(bagMeshes[k]);
    });

    var modal = document.getElementById('bagModal');
    if (modal) {
      modal.addEventListener('pointerdown', function(e) {
        if (e.target.closest('#bagDock')) return;
        dragActive = true; lastX = e.clientX; lastY = e.clientY;
      });
      global.addEventListener('pointermove', function(e) {
        if (!dragActive) return;
        rotY += (e.clientX - lastX) * 0.012;
        rotX = Math.max(-0.85, Math.min(0.85, rotX + (e.clientY - lastY) * 0.008));
        lastX = e.clientX; lastY = e.clientY;
      });
      global.addEventListener('pointerup', function() { dragActive = false; });
      global.addEventListener('pointercancel', function() { dragActive = false; });
    }
  }

  function selectItem(key, text, btnId) {
    activeKey = key;
    Object.keys(bagMeshes).forEach(function(k) {
      if (bagMeshes[k]) bagMeshes[k].visible = (k === key);
    });
    document.querySelectorAll('#bagDock .invSlot').forEach(function(b) { b.classList.remove('active'); });
    var btn = btnId ? document.getElementById(btnId) : null;
    if (btn) btn.classList.add('active');
    var insp = document.getElementById('invInspect');
    if (insp && text) insp.textContent = text;
    if (key === 'radio' && global.STERTY_AUDIO) {
      global.STERTY_AUDIO.playUvbBuzzer();
      global.STERTY_STATE.state.flags.radioCaught = true;
      global.STERTY_STATE.persistFlags();
    } else if (global.STERTY_AUDIO) {
      global.STERTY_AUDIO.playUiClick(340);
    }
  }

  function syncUI() {
    var st = global.STERTY_STATE.state;
    var nState = document.getElementById('slotNoteState');
    if (nState) nState.textContent = st.noteRead ? 'Найдена' : 'Не найдена';
    applyProgressiveSlots();
    var cState = document.getElementById('slotCamState');
    if (cState) cState.textContent = 'Зарядов: ' + st.frames + ' / ' + st.maxFrames;
    var fState = document.getElementById('slotFuseState');
    if (fState) fState.textContent = (st.noteRead || st.clueRevealed) ? 'I↑ II↓ III↑' : 'Пусто';
    var rState = document.getElementById('slotReceiptState');
    if (rState) rState.textContent = st.flags.kioskVisited ? '23:41 · Взят' : 'Не взят';
    var radState = document.getElementById('slotRadioState');
    if (radState) radState.textContent = st.flags.radioCaught ? 'УВБ-76 · Эфир' : 'УВБ-76';
  }

  function render(renderer, aspect, dt) {
    if (!bagScene || !bagCam || !bagPivot) init();
    bagCam.aspect = aspect;
    bagCam.updateProjectionMatrix();
    if (!dragActive) rotY += dt * 0.42;
    bagPivot.rotation.set(rotX, rotY, 0);
    var prevClear = renderer.autoClear;
    renderer.autoClear = true;
    renderer.render(bagScene, bagCam);
    renderer.autoClear = prevClear;
  }

  // Progressive unlock visibility helper (keep starting inventory lean!)
  function applyProgressiveSlots() {
    var st = global.STERTY_STATE.state;
    var f = st.flags || {};
    var sr = document.getElementById('slotReceipt');
    var sf = document.getElementById('slotFuse');
    var srad = document.getElementById('slotRadio');
    if (sr) sr.style.display = f.kioskVisited ? '' : 'none';
    if (sf) sf.style.display = (f.boardRead || f.phoneUsed || st.panelSolved) ? '' : 'none';
    if (srad) srad.style.display = (f.phoneUsed || f.radioCaught) ? '' : 'none';
  }
  function bindSlots() {
    var binds = [
      ['slotTicket', 'ticket', 'Мокрый билет на 47-й маршрут. Выбит в 23:41 — в кармане оказался сам.'],
      ['slotNote', 'note', function() {
        return global.STERTY_STATE.state.noteRead
          ? '«Не садись на 47-й после 04:00.» На обороте: I ↑ · II ↓ · III ↑.'
          : 'Ящик №14 ещё не проверен.';
      }],
      ['slotCam', 'cam', function() {
        var st = global.STERTY_STATE.state;
        return 'Старая 35-мм камера со вспышкой. Осталось зарядов: ' + st.frames + ' / ' + st.maxFrames + '. Ослепляет Стёртого на 2.2 с.';
      }],
      ['slotFuse', 'fuse', function() {
        var st = global.STERTY_STATE.state;
        return (st.noteRead || st.clueRevealed)
          ? 'Пометка щитка: I ↑ · II ↓ · III ↑. Подаёт питание на лифт.'
          : 'Схема пуста. Осмотрите ящик №14 или сделайте вспышку [C] у стены.';
      }],
      ['slotReceipt', 'receipt', function() {
        return global.STERTY_STATE.state.flags.kioskVisited
          ? 'Чек из киоска Люды (23:41). На полях карандашом: «не ходи в четвёртый».'
          : 'Киоск Люды во дворе справа — подойдите ближе.';
      }],
      ['slotRadio', 'radio', 'Карманный приёмник Р-305 на волне УВБ-76 (4625 kHz): «...П-09, кв. 14... не открывай на втором звонке...».']
    ];
    binds.forEach(function(item) {
      var el = document.getElementById(item[0]);
      if (!el) return;
      el.addEventListener('click', function() {
        var txt = typeof item[2] === 'function' ? item[2]() : item[2];
        selectItem(item[1], txt, item[0]);
      });
    });
  }

  global.STERTY_BAG3D = {
    init: init,
    bindSlots: bindSlots,
    selectItem: selectItem,
    syncUI: syncUI,
    render: render
  };
})(window);
