/* СТЁРТЫЙ — Акт I: js/ui/backpack3d.js
 * Single-WebGL-context 3D backpack inspector (6 slots + UVB-76 pocket radio).
 * Renders inside the same WebGLRenderer via separate THREE.Scene/Camera — ZERO extra GPU context!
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
  var rotY = 0.25;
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

  function init() {
    if (bagScene) return;
    bagScene = new THREE.Scene();
    bagCam = new THREE.PerspectiveCamera(36, 1.6, 0.1, 20);
    bagCam.position.set(0, 0.18, 2.35);

    var hemi = new THREE.HemisphereLight(0xaad0d8, 0x1a1e20, 0.9);
    var key = new THREE.DirectionalLight(0xffd79e, 1.25);
    key.position.set(2.2, 3.0, 2.8);
    var rim = new THREE.DirectionalLight(0x6fb2c4, 0.75);
    rim.position.set(-2.4, 1.2, -1.5);
    bagScene.add(hemi, key, rim);

    bagPivot = new THREE.Group();
    bagScene.add(bagPivot);

    // 1. Ticket #47
    var ticketMat = new THREE.MeshStandardMaterial({
      map: makeCardTex('АВТОБУС №47 · 23:41', 'БИЛЕТ МОКРЫЙ', 'СЕРИЯ П-09 · КВ. 14', '#cfc4ac', '#1c1915', '#c45242'),
      roughness: 0.85, metalness: 0.02
    });
    bagMeshes.ticket = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.74, 0.03), ticketMat);

    // 2. Katya's Note
    var noteMat = new THREE.MeshStandardMaterial({
      map: makeCardTex('ЗАПИСКА КАТИ', 'НЕ САДИСЬ НА 47-Й', 'I ↑  ·  II ↓  ·  III ↑', '#ddd5c2', '#1b1a17', '#8f2d24'),
      roughness: 0.88, metalness: 0.0
    });
    bagMeshes.note = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.78, 0.03), noteMat);

    // 3. 35mm Camera
    var camGrp = new THREE.Group();
    var body = new THREE.Mesh(
      new THREE.BoxGeometry(0.96, 0.62, 0.34),
      new THREE.MeshStandardMaterial({ color: 0x20262a, roughness: 0.62, metalness: 0.45 })
    );
    var lens = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.24, 0.28, 20),
      new THREE.MeshStandardMaterial({ color: 0x161b1e, roughness: 0.40, metalness: 0.72 })
    );
    lens.rotation.x = Math.PI / 2; lens.position.z = 0.24;
    var glass = new THREE.Mesh(
      new THREE.CircleGeometry(0.15, 20),
      new THREE.MeshStandardMaterial({ color: 0x3b6c7a, roughness: 0.14, metalness: 0.90 })
    );
    glass.position.z = 0.382;
    var flash = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.14, 0.06),
      new THREE.MeshStandardMaterial({ color: 0xdcebf2, emissive: 0x8cc2d8, emissiveIntensity: 0.35, roughness: 0.22 })
    );
    flash.position.set(0.26, 0.18, 0.18);
    camGrp.add(body, lens, glass, flash);
    bagMeshes.cam = camGrp;

    // 4. Fuse Scheme
    var fuseMat = new THREE.MeshStandardMaterial({
      map: makeCardTex('ЭЛЕКТРОЩИТОК №4', 'I ↑  ·  II ↓  ·  III ↑', 'ЛИФТ · МАГН. ЗАМОК', '#222b2e', '#eef4f2', '#d4964f'),
      roughness: 0.80, metalness: 0.05
    });
    bagMeshes.fuse = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.72, 0.03), fuseMat);

    // 5. Lyuda's Receipt
    var recMat = new THREE.MeshStandardMaterial({
      map: makeCardTex('КИОСК У ЛЮДЫ', 'ЧЕК №14 · 23:41', '«НЕ ХОДИ В ЧЕТВЁРТЫЙ»', '#e8e2d4', '#1a1916', '#5e6b66'),
      roughness: 0.92, metalness: 0.0
    });
    bagMeshes.receipt = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.08, 0.025), recMat);

    // 6. Pocket Radio UVB-76
    var radioGrp = new THREE.Group();
    var rBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.72, 1.04, 0.28),
      new THREE.MeshStandardMaterial({ color: 0x3a4340, roughness: 0.76, metalness: 0.28 })
    );
    var rDial = new THREE.Mesh(
      new THREE.PlaneGeometry(0.54, 0.24),
      new THREE.MeshBasicMaterial({ map: makeCardTex('УВБ-76', '4625 kHz', 'ЖУЖЖАЛКА', '#121814', '#ffb86c', '#d45848') })
    );
    rDial.position.set(0, 0.26, 0.145);
    var rAnt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.018, 0.86, 8),
      new THREE.MeshStandardMaterial({ color: 0x9aa6a2, roughness: 0.35, metalness: 0.85 })
    );
    rAnt.position.set(0.24, 0.86, 0);
    var rGrill = new THREE.Mesh(
      new THREE.PlaneGeometry(0.52, 0.44),
      new THREE.MeshStandardMaterial({ color: 0x161c1d, roughness: 0.92, metalness: 0.15 })
    );
    rGrill.position.set(0, -0.18, 0.145);
    radioGrp.add(rBody, rDial, rAnt, rGrill);
    bagMeshes.radio = radioGrp;

    Object.keys(bagMeshes).forEach(function(k) {
      bagMeshes[k].visible = (k === activeKey);
      bagPivot.add(bagMeshes[k]);
    });

    // Pointer rotation on bagModal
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
    document.querySelectorAll('#bagDock .invSlot').forEach(function(b) {
      b.classList.remove('active');
    });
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
      ['slotRadio', 'radio', 'Карманный приёмник на волне УВБ-76 (4625 kHz): «...П-09, кв. 14... не открывай на втором звонке...».']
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
