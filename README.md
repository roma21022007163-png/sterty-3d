# СТЁРТЫЙ — Акт I: Ночной подъезд (GitHub / WebView Package)

Модульная статическая сборка **Акта I** на Three.js r128 с реальными **1K-JPG PBR текстурами ambientCG (CC0)** и оптимизированным бюджетом для **GitHub Pages** и **Android WebView (Capacitor APK)**.

## Структура репозитория

```text
index.html                  # Точка входа, SH2R/SIGNALIS меню, F1 debug HUD
css/style.css               # Мобильный CSS (touch-action, overscroll-behavior, safe-area)
js/
  lib/three.min.js          # Локальный Three.js r128 (без CDN)
  state.js                  # Идемпотентные флаги Акта I, localStorage, e.code, resetInputs()
  audio.js                  # Процедурный 70/20/10 Web Audio (дождь, гул, УВБ-76, крик)
  engine.js                 # Единый WebGLRenderer, DPR <= 1.5, тач-джойстик, Auto-scale, F1
  scenes/yard.js            # Двор с PBR Asphalt025C/Concrete002/026/029, ГОСТ-знаки, киоск Люды
  scenes/lobby.js           # Подъезд, щиток I↑·II↓·III↑, домофон, лифт 07→01, Стёртый
  ui/backpack3d.js          # 3D-рюкзак в едином WebGL-контексте (6 слотов + радио УВБ-76)
assets/
  textures/
    asphalt025c/            # Дорога / двор / лужи (#8f9aa0, repeat 10×14)
    concrete002/            # Фасады панелек и потолок (приведены 1024×596 → 1024×1024 POT)
    concrete029/            # Крыльцо, цоколь, лестница, площадки
    concrete026/            # Тротуары и бордюры (#747c78)
    reserve_act3_depot/     # Concrete041D + Metalness.jpg (резерв Акта III, НЕ грузится в Акте I)
  models/
    eraser_final_v2.glb     # Силуэт Стёртого (CC-BY: SidewalkNZ)
    bundle_inline.json      # Упакованные базовые меши (лобби, PODYEZD, SovietPanelKit)
    yard_*.glb, din_*.glb, hv3_crt_tv.glb, apt_*.glb, sign_*.glb
  audio/
    step_*.mp3, wind.mp3, static.mp3, sfx_hum.ogg, sfx_drip.ogg, sfx_clunk.ogg
CREDITS.md                  # Атрибуция CC-BY / CC0 и слоты Mixkit
.github/workflows/pages.yml # Автоматический деплой на GitHub Pages
```

> **Файлы моделей в `assets/models/`:** при замене или обновлении моделей сохраняйте точные имена: `eraser_final_v2.glb`, `yard_kiosk.glb`, `yard_busstop.glb`, `yard_garage.glb`, `yard_gas_arch.glb`, `yard_gas_straight.glb`, `yard_bench.glb`, `yard_trash.glb`, `yard_carpet.glb`, `yard_pullup.glb`, `yard_lamp.glb`, `yard_balcony.glb`, `hv3_crt_tv.glb`, `din_table.glb`, `din_chair.glb`, `din_box.glb`, `din_bottle.glb`, `din_glass.glb`, `din_sigs.glb`, `din_can.glb`, `apt_table.glb`, `apt_stool.glb`, `apt_phone.glb`, `sign_busstop.glb`, `sign_noentry.glb`, `sign_gagarina.glb`. Если какой-то `.glb` отсутствует, загрузчик перехватывает ошибку и сцена запускается без `CONSOLE_SEVERE`.

## 1. Публикация на GitHub (БЕЗ Git LFS!)

Общий размер репозитория около **7 МБ** — Git LFS **не нужен** и даже мешает GitHub Pages (бесплатный Pages не отдаёт LFS-указатели как бинарники).

```bash
git init
git add .
git commit -m "STERTY Act I modular release with 1K PBR textures"
git branch -M main
git remote add origin https://github.com/<username>/<repo>.git
git push -u origin main
```

## 2. Включение GitHub Pages

1. Откройте репозиторий → **Settings** → **Pages**.
2. В разделе **Build and deployment → Source** выберите **GitHub Actions**.
3. Workflow `.github/workflows/pages.yml` автоматически опубликует статический сайт по адресу `https://<username>.github.io/<repo>/`.

## 3. Проверка на реальном Android-телефоне

1. Откройте опубликованную ссылку в Chrome на Android (обязательно HTTPS дляPointer/Audio API).
2. Проверьте:
   - плавный вход в меню без скроллбаров;
   - удобство плавающего джойстика (отступ `>= 20 px`) и тач-кнопок `[E]`, `[C]`, `[SHIFT]`, `[Q]`;
   - отсутствие вылетов по памяти и плавность FPS (клавиша **`F1`** показывает FPS, `drawCalls`, `tris` и масштаб разрешения).

## 4. Следующий шаг — Capacitor APK

```bash
npm init -y
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap init "Sterty Act I" "com.sterty.act1" --web-dir .
npx cap add android
npx cap sync
npx cap open android
```

## Лицензия и заметка о доноре
См. `CREDITS.md`. Замороженный донор `STERTY_VS58_1` (`src/audio.js`) не изменялся.
