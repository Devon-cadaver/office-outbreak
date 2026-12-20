// The era kit: what an era looks like and how it behaves, worked out from its line in eras/list.js. For now a kit is
// only the era's meta, its base chain and its look family; the art slots (palettes, flags, builders) move in here step
// by step later. Until an era has its own art it builds exactly like its family: Stone Age as the Wild West, Mars Colony
// as the Future. No 3D code in here yet.
import { eraMeta } from './list.js';
import { getEra } from '../progress.js';
const CACHE = new Map();
// eraKit(id): { id, meta, family, look, chain }. family: the town builder's name for the look ('past' | 'now' | 'future').
// look: the same as an era id ('past' | 'present' | 'future'), for tables keyed by era. chain: the era, then its base,
// then that era's base, down to the Present (the order a missing slot is looked up in)
export function eraKit(id = getEra()) { let k = CACHE.get(id); if (k) return k; const meta = eraMeta(id), chain = [];
  for (let m = meta; m && !chain.includes(m.id); m = m.base ? eraMeta(m.base) : null) chain.push(m.id);
  const family = meta.town === 'past' || meta.town === 'future' ? meta.town : 'now';
  k = { id: meta.id, meta, family, look: family === 'now' ? 'present' : family, chain }; CACHE.set(id, k); return k; }
export const eraFamily = (id = getEra()) => eraKit(id).family; /* 'past' | 'now' | 'future' */
export const eraLook = (id = getEra()) => eraKit(id).look; /* 'past' | 'present' | 'future' */
export const eraId = (id = getEra()) => eraKit(id).id; /* the era itself ('stone', 'mars' ...), for the places where a new era has a model of its own */
