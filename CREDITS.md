# Credits & Attribution — СТЁРТЫЙ (Акт I)

## 3D Character Model (Required Attribution)
- **`eraser_final_v2.glb`** (The Eraser / Стёртый)
  - Derived from: **Man in Gray Trench Coat (Shaved Head)** by **SidewalkNZ**
  - License: **Creative Commons Attribution (CC-BY)**

## PBR Textures (ambientCG — CC0 Public Domain)
Stripped 1K-JPG PBR maps (`Color`, `NormalGL`, `Roughness`, `AmbientOcclusion`, `Metalness` only; all `.blend`, `.mtlx`, `.tres`, `.usdc`, previews, `NormalDX`, and `Displacement` removed):
- `assets/textures/asphalt025c/` — **Asphalt025C** (ambientCG, CC0) → yard/road/puddle base
- `assets/textures/concrete002/` — **Concrete002** (ambientCG, CC0, resized `1024×596` → `1024×1024` POT) → panelka facade & lobby ceiling
- `assets/textures/concrete029/` — **Concrete029** (ambientCG, CC0) → porch, plinth, stairs & landings
- `assets/textures/concrete026/` — **Concrete026** (ambientCG, CC0, muted `#747c78` tint) → sidewalks/curbs
- `assets/textures/reserve_act3_depot/` — **Concrete041D** (ambientCG, CC0, includes `metalness.jpg`) → **RESERVED for Act III Bus #47 Depot (NOT loaded in Act I)**

## Environment & Prop Assets
- PODYEZD PSX Free
- AI101 Apartment Lobby
- SovietPanelKit PS1
- PSX Post-Soviet Yard v0.1
- Free Horror Vol.3 (CRT TV)
- Post-Soviet Retro Dining Pack
- Soviet Apartment Props (table, stool, rotary phone)
- Three.js r128 (MIT License)

## Audio (`assets/audio/`)
- Built-in procedural 70/20/10 Web Audio engine (`js/audio.js`) — separate from the frozen `STERTY_VS58_1` donor `src/audio.js`.
- Included extracted ambient/foley files: `step_c1.mp3`, `step_c2.mp3`, `step_s1.mp3`, `step_s2.mp3`, `wind.mp3`, `static.mp3`, `sfx_hum.ogg`, `sfx_drip.ogg`, `sfx_clunk.ogg`.
- **Mixkit SFX slots (ready to drop in):** You can drop optional licensed Mixkit MP3/OGG replacements into `assets/audio/` (`rain_loop.mp3`, `fluoro_hum.ogg`, `elev_clunk.ogg`, `uvb76_loop.mp3`, `distant_cry.mp3`) following the Mixkit Sound Effects Free License.

## Frozen Donor Reference
- `STERTY_VS58_1` and its `src/audio.js` are kept completely separate and untouched as the frozen canon/audio donor.
