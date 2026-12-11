// BLOB UNLEASHED! what the creature is made of. Each skin is the stuff of its whole body: its colour, how wet it is, the
// glow in its veins, the colour of its eyes, the inside of its mouth, its teeth, and the residue it leaves. (Stage 10 of
// the plan adds each skin's own tendrils, attacks and sounds; this is the base every skin shares.)
//   col / col2: the body, and the slightly lighter stuff flowing through it     rim: the cold light along its edges
//   vein: the thin glow that pulses with its heartbeat (glow: how strong)     irid: oily rainbow sheen along its edges
//   rough / coat: how dull the stuff is under its wet coat, and how wet the coat is     env: how strongly it mirrors light
//   eye / maw / teeth: its temporary eyes, the inside of its mouth, its teeth     trail: the residue on the street
export const BLOB_SKINS = {
  blob: { name: 'BLOB', icon: '<img src="blob-icon.svg" alt="" class="blobIco" style="width:1.05em;height:1.05em;vertical-align:-0.18em">', col: 0x08090f, col2: 0x101020, rim: 0x8f9dff, vein: 0x7a4dff, glow: 0.3, irid: 0.05, eye: 0xdcd6ff, maw: 0xb0122e, teeth: 0xf2ecd8, rough: 0.3, coat: 0.75, env: 1, trail: 0x06060a },
  blood: { name: 'BLOOD', icon: '🩸', col: 0x2a0205, col2: 0x6a0810, rim: 0xff6a5a, vein: 0xff2a1a, glow: 0.6, irid: 0.03, eye: 0xfff2c8, maw: 0x1a0002, teeth: 0xfff4e0, rough: 0.24, coat: 0.85, env: 1, trail: 0x4a0408 },
  acid: { name: 'ACID', icon: '🧪', col: 0x0a2205, col2: 0x2f8a0c, rim: 0xd8ff4a, vein: 0xc8ff2a, glow: 1.3, irid: 0.05, eye: 0xffffff, maw: 0x0a1a02, teeth: 0xf4ffd0, rough: 0.28, coat: 0.7, env: 1, trail: 0x3a8a0a },
  // these open as the towns are beaten (lv: the town to beat)
  lava: { name: 'LAVA', icon: '🌋', lv: 1, col: 0x120604, col2: 0x3a0e04, rim: 0xff9a3a, vein: 0xff6a1a, glow: 2.6, irid: 0.02, eye: 0xffe27a, maw: 0xff7a1a, teeth: 0x2a1408, rough: 0.5, coat: 0.45, env: 0.7, trail: 0x2a0a04 },
  slime: { name: 'SLIME', icon: '🟢', lv: 1, col: 0x1a5a12, col2: 0x4ad02a, rim: 0xd8ff9a, vein: 0xeaffb0, glow: 0.5, irid: 0.08, eye: 0xffffff, maw: 0x0a2a06, teeth: 0xf4ffd0, rough: 0.2, coat: 0.95, env: 1.2, trail: 0x2a8a1a },
  ghost: { name: 'GHOST', icon: '👻', lv: 2, col: 0xb8c4d8, col2: 0xeef4ff, rim: 0xffffff, vein: 0x9ad8ff, glow: 0.9, irid: 0.12, eye: 0x101828, maw: 0x1a2030, teeth: 0xffffff, rough: 0.35, coat: 0.6, env: 0.8, trail: 0x9aa8c0 },
  pumpkin: { name: 'PUMPKIN', icon: '🎃', lv: 2, col: 0x8a3204, col2: 0xff7a14, rim: 0xffd24a, vein: 0xffe27a, glow: 1.6, irid: 0.03, eye: 0xfff2a0, maw: 0xffc21a, teeth: 0x2a1204, rough: 0.4, coat: 0.6, env: 0.9, trail: 0x6a2804 },
  candy: { name: 'CANDY', icon: '🍬', lv: 3, col: 0xb01a5a, col2: 0xff6ab0, rim: 0xffffff, vein: 0xfff0f8, glow: 0.7, irid: 0.2, eye: 0xffffff, maw: 0x5a0a2a, teeth: 0xffffff, rough: 0.18, coat: 1, env: 1.3, trail: 0xa02a60 },
  gold: { name: 'GOLD', icon: '💰', lv: 3, col: 0x6a4a06, col2: 0xe8b82a, rim: 0xfff2a0, vein: 0xffffff, glow: 0.5, irid: 0.1, eye: 0x1a1204, maw: 0x3a2804, teeth: 0xfff6c8, rough: 0.16, coat: 1, env: 1.8, trail: 0x8a6a10 },
  ice: { name: 'ICE', icon: '🧊', lv: 4, col: 0x1a4a6a, col2: 0x8ad8ff, rim: 0xffffff, vein: 0xe0f8ff, glow: 1.1, irid: 0.16, eye: 0xffffff, maw: 0x0a2a4a, teeth: 0xe8fbff, rough: 0.14, coat: 1, env: 1.5, trail: 0x4a8ab0 },
  void: { name: 'VOID', icon: '🕳️', lv: 4, col: 0x000000, col2: 0x05020a, rim: 0xc04aff, vein: 0xff4ae0, glow: 2.2, irid: 0.3, eye: 0xff4ae0, maw: 0xc04aff, teeth: 0xffffff, rough: 0.6, coat: 0.3, env: 0.3, trail: 0x000000 },
  disco: { name: 'DISCO', icon: '🪩', lv: 5, col: 0x2a2a3a, col2: 0x9a9ac8, rim: 0xffffff, vein: 0xff5ae0, glow: 1.4, irid: 0.9, eye: 0xffe27a, maw: 0x3a0a5a, teeth: 0xffffff, rough: 0.08, coat: 1, env: 2.2, trail: 0x4a4a6a },
  glitch: { name: 'GLITCH', icon: '👾', lv: 5, col: 0x021a1a, col2: 0x0a5a5a, rim: 0xff2ad0, vein: 0x2affea, glow: 2.8, irid: 0.5, eye: 0x2affea, maw: 0xff2ad0, teeth: 0xffffff, rough: 0.3, coat: 0.7, env: 1, trail: 0x042a2a },
  cosmic: { name: 'COSMIC', icon: '🌌', lv: 6, col: 0x06041a, col2: 0x2a1a6a, rim: 0x8ad8ff, vein: 0xffffff, glow: 2, irid: 0.6, eye: 0xffffff, maw: 0x4a2ad0, teeth: 0xe8f0ff, rough: 0.22, coat: 0.9, env: 1.4, trail: 0x0a0624 },
  nukular: { name: 'NUKULAR', icon: '☢️', col: 0x040705, col2: 0x0e2a10, rim: 0x7dff5a, vein: 0x5aff2a, glow: 3.2, irid: 0.06, eye: 0xd8ff4a, maw: 0x7dff2a, teeth: 0xf0ffe0, rough: 0.3, coat: 0.75, env: 1, trail: 0x0a1a08, hidden: true },
};
export const BLOB_KEYS = Object.keys(BLOB_SKINS).filter((k) => !BLOB_SKINS[k].hidden);
