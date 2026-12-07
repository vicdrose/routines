import {
  SEED_LOCATIONS, R1_COVER, R1_WORK, R1_ACTIVITY, R1_LEISURE, R1_EXERCISE, R1_MUSIC,
  LR_LEISURE, LR_COVER, LR_EXERCISE, LR_FOOD, LR_MAJOR, LR_MINOR, LR_EVERYTHING
} from './data/seed.js';

const STORAGE_KEY = 'routines.v1';
const APP_NAME = 'Routines';

function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}
function nowISO() { return new Date().toISOString(); }
function clone(v) { return JSON.parse(JSON.stringify(v)); }
function escapeHtml(s = '') {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function fmtDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleString([], { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
}
function fmtDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
}
function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.remove('show'), 2200);
}
function downloadJSON(filename, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 500);
}
function sanitizeSeedHtml(str = '') {
  let s = escapeHtml(str);
  s = s.replace(/&lt;br\s*\/?&gt;/gi, '<br>');
  s = s.replace(/&lt;img\s+src=&quot;(https?:\/\/[^&"]+)&quot;\s*&gt;/gi, (m, src) =>
    `<img src="${src}" alt="scale diagram" loading="lazy" style="max-width:100%;height:auto;border-radius:8px;margin-top:6px;border:1px solid #d7e8e1;">`
  );
  return s;
}
function plainTextFromSeed(str = '') {
  return String(str).replace(/<br\s*\/?>/gi, ' ').replace(/<img[^>]*>/gi, '').replace(/\s+/g, ' ').trim();
}
function debounce(fn, ms = 400) { let t; return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); }; }
const $ = (id) => document.getElementById(id);
const qsa = (sel, el=document) => Array.from(el.querySelectorAll(sel));

function defaultState() {
  const t = nowISO();
  const locations = SEED_LOCATIONS.map((name, i) => ({ id: uid('loc'), name, createdAt: t, order: i }));
  const activities = [];
  const ensureNamed = (name, category) => {
    let a = activities.find(x => x.name.toLowerCase() === name.toLowerCase());
    if (!a) { a = { id: uid('act'), name, description: '', category, notes: '', objectives: '', dataToCollect: '', source: 'seed', createdAt: t, updatedAt: t }; activities.push(a); }
    return a;
  };
  const snackRunStream = { id: uid('act'), name: 'Snack Run Stream (+ music discovery / YouTube in ears)', description: 'Snack run, music discovery, and streaming block.', category: 'Core routine', notes: '', objectives: 'Reset, discover music, complete snack/run/stream block.', dataToCollect: 'What was discovered? What was streamed? Any standout finds?', source: 'seed', createdAt: t, updatedAt: t };
  activities.push(snackRunStream);
  const freestyleKing = ensureNamed('Freestyle King Patreon, YouTube', 'Music / Performance');
  const guitarStream = ensureNamed('Guitar stream: RC 505 over Resolume (3JS shaders)', 'Music / Visuals');
  guitarStream.description = 'Play guitar over Resolume while running and manipulating a Three.js shader.';
  guitarStream.objectives = 'Practice guitar while actively shaping the live visual/system.';
  guitarStream.dataToCollect = 'What worked musically/visually? Shader ideas, riffs, recordings, next tweaks.';
  const burpeethonStream = ensureNamed('Burpeethon Stream', 'Exercise');
  burpeethonStream.description = 'Burpee-focused exercise block.';
  burpeethonStream.objectives = 'Complete a burpeethon session.';
  burpeethonStream.dataToCollect = 'Count, rounds, time, how it felt.';
  const techStudy = ensureNamed('Tech Study (Blender / AI)', 'Work / Creative');
  const redPill = ensureNamed('Red Pill', 'Study');
  const tarot = ensureNamed('Tarot', 'Study');

  const locationInventories = {};
  locations.forEach(loc => { locationInventories[loc.id] = activities.map(a => a.id); });

  const routines = [];
  const routineStates = {};
  function makeRoutine(locationName, label = 'Routine 1') {
    const loc = locations.find(l => l.name === locationName);
    if (!loc) return null;
    const r = {
      id: uid('rtn'), locationId: loc.id, name: label, createdAt: t, updatedAt: t,
      positions: [
        { id: uid('pos'), type: 'rotating', name: 'Position 1', label: 'Performance (with stream rotation)', activityIds: [freestyleKing.id, guitarStream.id, burpeethonStream.id] },
        { id: uid('pos'), type: 'static', name: 'Position 2', activityId: snackRunStream.id, label: snackRunStream.name, description: 'Snack run, music discovery, and streaming.', objectives: 'Reset, discover music, complete snack/run/stream block.', dataToCollect: 'Discoveries, stream notes, standout tracks.', notes: '', pickIds: [techStudy.id, redPill.id, tarot.id] },
        { id: uid('pos'), type: 'rotating', name: 'Position 3', label: 'Open Study Hall (with YouTube staging / clipping)', activityIds: [techStudy.id, redPill.id, tarot.id] }
      ]
    };
    routines.push(r);
    routineStates[r.id] = { routineId: r.id, currentPosition: 1, rotationIndexes: { [r.positions[0].id]: 0, [r.positions[1].id]: 0, [r.positions[2].id]: 0 }, updatedAt: t };
    return r;
  }
  const milwaukeeR = makeRoutine('Milwaukee', 'Basement');
  const atlantaR = makeRoutine('Atlanta', 'Routine 1');
  const activeLocationId = locations.find(l => l.name === 'Milwaukee')?.id || locations[0].id;
  const activeRoutineId = milwaukeeR?.id || routines[0]?.id || null;
  const cycle = makeInitialCycle(activeLocationId, activeRoutineId, routineStates, routines, t);

  return {
    version: 1,
    meta: { app: APP_NAME, createdAt: t, updatedAt: t, seedPatchV2Applied: true, seedPatchV3Applied: true, seedPatchV4Applied: true, seedPatchV5Applied: true, seedPatchV6Applied: true, seedPatchV7Applied: true },
    locations, activities, locationInventories, routines, routineStates,
    cycles: [cycle],
    activeLocationId, activeRoutineId, activeCycleId: cycle.id,
    randomizerLists: {},
    ui: { historyLocationFilter: 'all', historyRoutineFilter: 'all', r1Category: 'Cover songs', lrCategory: 'Everything' }
  };
}

function posId(pos, fallbackIndex = 0) {
  if (!pos.id) pos.id = uid('pos');
  return pos.id;
}
function ensurePositionIds(routine) {
  (routine.positions || []).forEach((p, i) => posId(p, i));
  return routine;
}
function normalizeRoutineState(routine, rs) {
  if (!rs) return rs;
  if (!rs.rotationIndexes || typeof rs.rotationIndexes !== 'object') rs.rotationIndexes = {};
  if (!rs.pickIndexes || typeof rs.pickIndexes !== 'object') rs.pickIndexes = {};
  const positions = (routine?.positions || []);
  positions.forEach((p, i) => {
    const id = posId(p, i);
    if (!Array.isArray(p.activityIds)) p.activityIds = Array.isArray(p.activityIds) ? p.activityIds : [];
    if (!Array.isArray(p.pickIds)) p.pickIds = Array.isArray(p.pickIds) ? p.pickIds : [];
    if (typeof rs.rotationIndexes[id] !== 'number') {
      // legacy fallback
      if (i === 1 && typeof rs.pos2Index === 'number') rs.rotationIndexes[id] = rs.pos2Index;
      else if (i === 2 && typeof rs.pos3Index === 'number') rs.rotationIndexes[id] = rs.pos3Index;
      else rs.rotationIndexes[id] = 0;
    }
    const len = Array.isArray(p.activityIds) ? p.activityIds.length : 0;
    if (len > 0) rs.rotationIndexes[id] = ((rs.rotationIndexes[id] % len) + len) % len;
    else rs.rotationIndexes[id] = 0;

    if (typeof rs.pickIndexes[id] !== 'number') rs.pickIndexes[id] = 0;
    const plen = Array.isArray(p.pickIds) ? p.pickIds.length : 0;
    if (plen > 0) rs.pickIndexes[id] = ((rs.pickIndexes[id] % plen) + plen) % plen;
    else rs.pickIndexes[id] = 0;
  });
  const maxPos = Math.max(1, positions.length || 1);
  if (typeof rs.currentPosition !== 'number' || rs.currentPosition < 1) rs.currentPosition = 1;
  if (rs.currentPosition > maxPos) rs.currentPosition = maxPos;
  return rs;
}
function getPickIndex(rs, routine, posIndex) {
  const pos = routine.positions[posIndex];
  if (!pos) return 0;
  normalizeRoutineState(routine, rs);
  return rs.pickIndexes[pos.id] || 0;
}
function setPickIndex(rs, routine, posIndex, value) {
  const pos = routine.positions[posIndex];
  if (!pos) return;
  normalizeRoutineState(routine, rs);
  rs.pickIndexes[pos.id] = value;
}

function getRotationIndex(rs, routine, posIndex) {
  const pos = routine.positions[posIndex];
  if (!pos) return 0;
  normalizeRoutineState(routine, rs);
  return rs.rotationIndexes[pos.id] || 0;
}
function setRotationIndex(rs, routine, posIndex, value) {
  const pos = routine.positions[posIndex];
  if (!pos) return;
  normalizeRoutineState(routine, rs);
  rs.rotationIndexes[pos.id] = value;
}

function makeInitialCycle(locationId, routineId, routineStates, routines, t = nowISO()) {
  const routine = routines.find(r => r.id === routineId);
  const snap = routine ? snapshotRoutine(routine) : null;
  const rs = routineId ? routineStates[routineId] : null;
  return {
    id: uid('cyc'), locationId, routineId, routineSnapshot: snap,
    startedAt: t, endedAt: null, endedBy: null, endPosition: rs ? rs.currentPosition : 1,
    planned: [], completed: [], notes: '', observations: '', nextPlan: [], status: 'active'
  };
}
function snapshotRoutine(routine) {
  return { routineId: routine.id, name: routine.name, locationId: routine.locationId, capturedAt: nowISO(), positions: clone(routine.positions) };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.locations) || !Array.isArray(parsed.routines)) return defaultState();
    return migrateState(parsed);
  } catch (e) {
    console.error('Failed to load state, using default', e);
    return defaultState();
  }
}
function migrateState(s) {
  if (!s.version) s.version = 1;
  if (!s.meta) s.meta = { app: APP_NAME, createdAt: nowISO(), updatedAt: nowISO() };
  if (!s.activities) s.activities = [];
  if (!s.locationInventories) s.locationInventories = {};
  if (!s.routineStates) s.routineStates = {};
  if (!s.cycles) s.cycles = [];
  if (!s.randomizerLists) s.randomizerLists = {};
  if (!s.ui) s.ui = {};
  s.locations.forEach(loc => { if (!s.locationInventories[loc.id]) s.locationInventories[loc.id] = s.activities.map(a => a.id); });
  s.routines.forEach(r => {
    ensurePositionIds(r);
    if (!s.routineStates[r.id]) s.routineStates[r.id] = { routineId: r.id, currentPosition: 1, rotationIndexes: {}, updatedAt: nowISO() };
    normalizeRoutineState(r, s.routineStates[r.id]);
  });
  if (!s.activeLocationId && s.locations[0]) s.activeLocationId = s.locations[0].id;
  if (!s.activeRoutineId) { const r = s.routines.find(x => x.locationId === s.activeLocationId) || s.routines[0]; s.activeRoutineId = r ? r.id : null; }
  if (!s.activeCycleId || !s.cycles.find(c => c.id === s.activeCycleId)) {
    const active = s.cycles.find(c => c.status === 'active');
    if (active) s.activeCycleId = active.id;
    else { const c = makeInitialCycle(s.activeLocationId, s.activeRoutineId, s.routineStates, s.routines); s.cycles.push(c); s.activeCycleId = c.id; }
  }
  applyContentPatchV2(s);
  applyContentPatchV3(s);
  applyContentPatchV4(s);
  applyContentPatchV5(s);
  applyContentPatchV6(s);
  applyContentPatchV7(s);
  return s;
}

function applyContentPatchV2(s) {
  if (s.meta && s.meta.seedPatchV2Applied) return;
  const byId = (id) => s.activities.find(a => a.id === id) || null;
  const ensureActivity = (name, category, fields = {}) => {
    let a = s.activities.find(x => x.name.toLowerCase() === name.toLowerCase());
    if (!a) {
      a = { id: uid('act'), name, description: '', category, notes: '', objectives: '', dataToCollect: '', source: 'seed', createdAt: nowISO(), updatedAt: nowISO(), ...fields };
      s.activities.push(a);
    } else {
      Object.assign(a, { ...fields, updatedAt: nowISO() });
    }
    // make sure all locations have it
    Object.keys(s.locationInventories || {}).forEach(locId => {
      const arr = s.locationInventories[locId] || (s.locationInventories[locId] = []);
      if (!arr.includes(a.id)) arr.push(a.id);
    });
    return a;
  };

  const guitarResolume = ensureActivity('Guitar over Resolume (3JS shader manipulation)', 'Music / Visuals', {
    description: 'Play guitar over Resolume while running and manipulating a Three.js shader.',
    objectives: 'Practice guitar while actively shaping the live visual/system.',
    dataToCollect: 'What worked musically/visually? Shader ideas, riffs, recordings, next tweaks.'
  });
  const softwareBlenderAi = ensureActivity('Software dev / Blender / AI / OpenCode / ChatGPT', 'Work / Creative', {
    description: 'Combined making/building block: software development, Blender, AI, OpenCode, and ChatGPT work.',
    objectives: 'Move one meaningful build/creative task forward.',
    dataToCollect: 'What shipped/learned? Next step? Blockers?'
  });
  const burpeethon = ensureActivity('Burpeethon', 'Exercise', {
    description: 'Burpee-focused exercise block.',
    objectives: 'Complete a burpeethon session.',
    dataToCollect: 'Count, rounds, time, how it felt.'
  });

  // Update any existing "Exercise" activity named exactly Exercise to Burpeethon if it looks like the default seed.
  s.activities.forEach(a => {
    if (a && a.name === 'Exercise' && (a.category === 'Exercise' || !a.category) && !a.description && !a.objectives) {
      a.name = 'Burpeethon';
      a.description = 'Burpee-focused exercise block.';
      a.objectives = 'Complete a burpeethon session.';
      a.dataToCollect = 'Count, rounds, time, how it felt.';
      a.updatedAt = nowISO();
    }
    if (a && a.name === 'Sleep preparation' && !a.description) {
      a.name = 'Sleep prep';
      a.updatedAt = nowISO();
    }
  });

  let changed = false;
  (s.routines || []).forEach(r => {
    const p2 = r.positions && r.positions[1];
    if (!p2 || p2.type !== 'rotating' || !Array.isArray(p2.activityIds)) return;
    const names = p2.activityIds.map(id => (byId(id)?.name || '').toLowerCase());
    const oldPattern = names.length === 4 && names[0] === 'guitar' && names[1] === 'blender' && names[2] === 'software development' && names[3] === 'exercise';
    const oldPatternBurpee = names.length === 4 && names[0] === 'guitar' && names[1] === 'blender' && names[2] === 'software development' && names[3] === 'burpeethon';
    if (oldPattern || oldPatternBurpee) {
      p2.activityIds = [guitarResolume.id, softwareBlenderAi.id, burpeethon.id];
      p2.label = 'Core activity rotation';
      // clamp index
      const rs = s.routineStates && s.routineStates[r.id];
      if (rs && typeof rs.pos2Index === 'number' && rs.pos2Index >= p2.activityIds.length) rs.pos2Index = 0;
      r.updatedAt = nowISO();
      changed = true;
    }

    // also update static pos1 label if it's missing the new text? keep as-is if already good.
    const p1 = r.positions && r.positions[0];
    if (p1 && p1.type === 'static') {
      // ensure position 1 description is present
      if (!p1.label) p1.label = 'Transcendence 2 — Snack Run / Music Discovery / Streaming';
    }
  });

  if (!s.meta) s.meta = {};
  s.meta.seedPatchV2Applied = true;
  if (changed) s.meta.seedPatchV2AppliedAt = nowISO();
}

// V3: rename the Milwaukee routine and set the user-authored position labels/activities.
function applyContentPatchV3(s) {
  if (!s.meta) s.meta = {};
  if (s.meta.seedPatchV3Applied) return;
  if (!Array.isArray(s.activities)) s.activities = [];

  const ensureActivity = (name, category, fields = {}) => {
    let a = s.activities.find(x => x.name.toLowerCase() === name.toLowerCase());
    if (!a) {
      a = { id: uid('act'), name, description: '', category, notes: '', objectives: '', dataToCollect: '', source: 'seed', createdAt: nowISO(), updatedAt: nowISO(), ...fields };
      s.activities.push(a);
    } else {
      Object.assign(a, { ...fields, updatedAt: nowISO() });
    }
    Object.keys(s.locationInventories || {}).forEach(locId => {
      const arr = s.locationInventories[locId] || (s.locationInventories[locId] = []);
      if (!arr.includes(a.id)) arr.push(a.id);
    });
    return a;
  };

  const snackRunStream = ensureActivity('Snack Run Stream (+ music discovery / YouTube in ears)', 'Core routine', {
    description: 'Snack run, music discovery, and streaming block.',
    objectives: 'Reset, discover music, complete snack/run/stream block.',
    dataToCollect: 'What was discovered? What was streamed? Any standout finds?'
  });
  const freestyleKing = ensureActivity('Freestyle King Patreon, YouTube', 'Music / Performance');
  const guitarStream = ensureActivity('Guitar stream: RC 505 over Resolume (3JS shaders)', 'Music / Visuals', {
    description: 'Play guitar over Resolume while running and manipulating a Three.js shader.',
    objectives: 'Practice guitar while actively shaping the live visual/system.',
    dataToCollect: 'What worked musically/visually? Shader ideas, riffs, recordings, next tweaks.'
  });
  const burpeethonStream = ensureActivity('Burpeethon Stream', 'Exercise', {
    description: 'Burpee-focused exercise block.',
    objectives: 'Complete a burpeethon session.',
    dataToCollect: 'Count, rounds, time, how it felt.'
  });
  const techStudy = ensureActivity('Tech Study (Blender / AI)', 'Work / Creative');
  const redPill = ensureActivity('Red Pill', 'Study');
  const tarot = ensureActivity('Tarot', 'Study');

  const nameOf = (loc) => (loc?.name || '').trim().toLowerCase();
  const milwaukeeIds = new Set((s.locations || []).filter(l => nameOf(l) === 'milwaukee').map(l => l.id));
  const targetLocations = milwaukeeIds.size ? milwaukeeIds : new Set([s.activeLocationId]);

  let changed = false;
  (s.routines || []).forEach(r => {
    if (!targetLocations.has(r.locationId)) return;
    const firstForLocation = (s.routines.find(x => x.locationId === r.locationId) || {}).id === r.id;
    if (!firstForLocation) return;
    if (!Array.isArray(r.positions) || r.positions.length < 3) return;

    const p1 = r.positions[0];
    if (p1 && p1.type === 'static') {
      p1.activityId = snackRunStream.id;
      p1.label = snackRunStream.name;
      p1.description = snackRunStream.description;
      p1.objectives = snackRunStream.objectives;
      p1.dataToCollect = snackRunStream.dataToCollect;
      p1.notes = '';
    }
    const p2 = r.positions[1];
    if (p2 && p2.type === 'rotating') {
      p2.label = 'Performance (with stream rotation)';
      p2.activityIds = [freestyleKing.id, guitarStream.id, burpeethonStream.id];
    }
    const p3 = r.positions[2];
    if (p3 && p3.type === 'rotating') {
      p3.label = 'Open Study Hall (with YouTube staging / clipping)';
      p3.activityIds = [techStudy.id, redPill.id, tarot.id];
    }

    if (milwaukeeIds.has(r.locationId)) r.name = 'Milwaukee Basement';

    const rs = s.routineStates && s.routineStates[r.id];
    if (rs) {
      if (typeof rs.pos2Index === 'number') rs.pos2Index = Math.min(rs.pos2Index, 2);
      if (typeof rs.pos3Index === 'number') rs.pos3Index = Math.min(rs.pos3Index, 2);
      rs.updatedAt = nowISO();
    }
    r.updatedAt = nowISO();
    changed = true;
  });

  s.meta.seedPatchV3Applied = true;
  if (changed) s.meta.seedPatchV3AppliedAt = nowISO();
}

// V4: correct two spellings from V3 — "+" for "plus" in Position 1, and "Burpeethon".
function applyContentPatchV4(s) {
  if (!s.meta) s.meta = {};
  if (s.meta.seedPatchV4Applied) return;
  if (!Array.isArray(s.activities)) s.activities = [];

  s.activities.forEach(a => {
    if (a.name === 'Snack Run Stream (plus music discovery / YouTube in ears)') {
      a.name = 'Snack Run Stream (+ music discovery / YouTube in ears)';
      a.updatedAt = nowISO();
    }
    if (a.name === 'Burpython Stream') {
      a.name = 'Burpeethon Stream';
      a.objectives = 'Complete a burpeethon session.';
      a.updatedAt = nowISO();
    }
  });

  const nameOf = (loc) => (loc?.name || '').trim().toLowerCase();
  const milwaukeeIds = new Set((s.locations || []).filter(l => nameOf(l) === 'milwaukee').map(l => l.id));
  const targetLocations = milwaukeeIds.size ? milwaukeeIds : new Set([s.activeLocationId]);

  (s.routines || []).forEach(r => {
    if (!targetLocations.has(r.locationId)) return;
    const firstForLocation = (s.routines.find(x => x.locationId === r.locationId) || {}).id === r.id;
    if (!firstForLocation || !Array.isArray(r.positions)) return;
    const p1 = r.positions[0];
    if (p1 && p1.type === 'static') {
      const act = s.activities.find(a => a.id === p1.activityId);
      if (act && act.name.indexOf('Snack Run Stream') === 0) p1.label = act.name;
    }
    r.updatedAt = nowISO();
  });

  s.meta.seedPatchV4Applied = true;
  s.meta.seedPatchV4AppliedAt = nowISO();
}

// V7: ensure Snack Run position has YouTube/random picks (Tech Study / Red Pill / Tarot).
function applyContentPatchV7(s) {
  if (!s.meta) s.meta = {};
  if (s.meta.seedPatchV7Applied) return;
  const byName = (name) => (s.activities||[]).find(a => (a.name||'').toLowerCase() === name.toLowerCase());
  const techStudy = byName('Tech Study (Blender / AI)');
  const redPill = byName('Red Pill');
  const tarot = byName('Tarot');
  const pickIds = [techStudy, redPill, tarot].filter(Boolean).map(a => a.id);
  let changed = false;
  (s.routines||[]).forEach(r => {
    (r.positions||[]).forEach(p => {
      const isSnack = ((p.label||'').includes('Snack Run Stream') || (p.description||'').toLowerCase().includes('snack run'));
      if (isSnack && (!Array.isArray(p.pickIds) || p.pickIds.length === 0) && pickIds.length) {
        p.pickIds = pickIds.slice();
        changed = true;
      }
    });
  });
  s.meta.seedPatchV7Applied = true;
  if (changed) s.meta.seedPatchV7AppliedAt = nowISO();
}

// V6: swap Position 1 and Position 2 for the default Basement routine (user requested).
function applyContentPatchV6(s) {
  if (!s.meta) s.meta = {};
  if (s.meta.seedPatchV6Applied) return;
  let changed = false;
  (s.routines || []).forEach(r => {
    if (!Array.isArray(r.positions) || r.positions.length < 2) return;
    const p1 = r.positions[0];
    const p2 = r.positions[1];
    const p1IsSnackStatic = p1 && p1.type === 'static' && ((p1.label||'').includes('Snack Run Stream') || (p1.name||'').includes('Position 1'));
    const p2IsPerfRotating = p2 && p2.type === 'rotating' && (p2.label||'').includes('Performance');
    if (p1IsSnackStatic && p2IsPerfRotating) {
      // Add YouTube picks to Snack Run before swapping, if missing
      if (!Array.isArray(p1.pickIds) || p1.pickIds.length === 0) {
        const techStudy = s.activities.find(a => a.name === 'Tech Study (Blender / AI)');
        const redPill = s.activities.find(a => a.name === 'Red Pill');
        const tarot = s.activities.find(a => a.name === 'Tarot');
        const pickIds = [techStudy, redPill, tarot].filter(Boolean).map(a => a.id);
        if (pickIds.length) p1.pickIds = pickIds;
      }
      r.positions[0] = p2;
      r.positions[1] = p1;
      r.positions[0].name = 'Position 1';
      r.positions[1].name = 'Position 2';
      // keep current slot number the same; contents swapped (slot-based).
      r.updatedAt = nowISO();
      changed = true;
    }
  });
  s.meta.seedPatchV6Applied = true;
  if (changed) s.meta.seedPatchV6AppliedAt = nowISO();
}

// V5: drop "Milwaukee" from the routine name — it is simply "Basement".
function applyContentPatchV5(s) {
  if (!s.meta) s.meta = {};
  if (s.meta.seedPatchV5Applied) return;
  let changed = false;
  (s.routines || []).forEach(r => {
    if (r.name === 'Milwaukee Basement') {
      r.name = 'Basement';
      r.updatedAt = nowISO();
      changed = true;
    }
  });
  s.meta.seedPatchV5Applied = true;
  if (changed) s.meta.seedPatchV5AppliedAt = nowISO();
}
function saveState() {
  state.meta.updatedAt = nowISO();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  renderStorageStatus();
}

let state = loadState();
ensureActiveCycle();
saveState();

function ensureActiveCycle() {
  let cycle = state.cycles.find(c => c.id === state.activeCycleId);
  if (!cycle || cycle.status !== 'active') {
    cycle = state.cycles.find(c => c.status === 'active');
    if (!cycle) { cycle = makeInitialCycle(state.activeLocationId, state.activeRoutineId, state.routineStates, state.routines); state.cycles.push(cycle); }
    state.activeCycleId = cycle.id;
  }
  return cycle;
}
function getActiveLocation() { return state.locations.find(l => l.id === state.activeLocationId) || state.locations[0] || null; }
function getActiveRoutine() {
  let r = state.routines.find(r => r.id === state.activeRoutineId);
  const loc = getActiveLocation();
  if (r && loc && r.locationId !== loc.id) r = null;
  if (!r && loc) r = state.routines.find(x => x.locationId === loc.id) || null;
  if (!r && state.routines[0]) r = state.routines[0];
  if (r) state.activeRoutineId = r.id;
  return r || null;
}
function getRoutineState(routineId) {
  const routine = state.routines.find(r => r.id === routineId);
  if (!state.routineStates[routineId]) state.routineStates[routineId] = { routineId, currentPosition: 1, rotationIndexes: {}, updatedAt: nowISO() };
  const rs = state.routineStates[routineId];
  if (routine) normalizeRoutineState(routine, rs);
  return rs;
}
function getActivity(id) { return state.activities.find(a => a.id === id) || null; }
function getLocation(id) { return state.locations.find(l => l.id === id) || null; }
function getRoutine(id) { return state.routines.find(r => r.id === id) || null; }

function getCurrentPositionData() {
  const routine = getActiveRoutine();
  if (!routine) return null;
  const rs = getRoutineState(routine.id);
  const total = routine.positions.length;
  const posIndex = Math.min(total - 1, Math.max(0, (rs.currentPosition || 1) - 1));
  rs.currentPosition = posIndex + 1;
  const pos = routine.positions[posIndex];
  if (!pos) return null;
  const pickIds = Array.isArray(pos.pickIds) ? pos.pickIds : [];
  const pickIdx = pickIds.length ? getPickIndex(rs, routine, posIndex) : 0;
  const pickId = pickIds[pickIdx] || null;
  const pickAct = pickId ? getActivity(pickId) : null;
  const pick = pickIds.length ? { id: pickId, name: pickAct?.name || '(pick)', index: pickIdx, length: pickIds.length } : null;

  if (pos.type === 'static') {
    const act = getActivity(pos.activityId);
    return { position: posIndex + 1, positionIndex: posIndex, type: 'static', name: pos.label || act?.name || 'Static activity', description: pos.description || act?.description || '', objectives: pos.objectives || act?.objectives || '', dataToCollect: pos.dataToCollect || act?.dataToCollect || '', notes: pos.notes || act?.notes || '', activityId: pos.activityId || null, arrayInfo: null, pick };
  }
  const arr = Array.isArray(pos.activityIds) ? pos.activityIds : [];
  const idx = arr.length ? getRotationIndex(rs, routine, posIndex) : 0;
  const actId = arr[idx];
  const act = actId ? getActivity(actId) : null;
  return { position: posIndex + 1, positionIndex: posIndex, type: 'rotating', name: act?.name || '(No activity in this slot)', description: act?.description || '', objectives: act?.objectives || '', dataToCollect: act?.dataToCollect || '', notes: act?.notes || '', activityId: actId || null, arrayInfo: { index: idx, length: arr.length, label: pos.label || pos.name }, pick };
}

function recordCompletionForCurrentPosition() {
  const cycle = ensureActiveCycle();
  const cur = getCurrentPositionData();
  if (!cur) return;
  cycle.completed.push({ id: uid('done'), activityId: cur.activityId, name: cur.name, position: cur.position, completedAt: nowISO() });
  const match = cycle.planned.find(p => !p.completed && ((p.activityId && p.activityId === cur.activityId) || p.text.toLowerCase() === cur.name.toLowerCase()));
  if (match) { match.completed = true; match.completedAt = nowISO(); }
}
function pushIncompleteForCurrentPosition(cycle) {
  const cur = getCurrentPositionData();
  if (!cur) return;
  const alreadyDone = cycle.completed.some(c => c.activityId === cur.activityId && c.position === cur.position);
  if (!alreadyDone) {
    cycle.incomplete = cycle.incomplete || [];
    cycle.incomplete.push({ id: uid('inc'), activityId: cur.activityId, name: cur.name, position: cur.position, at: nowISO(), source: 'current-position' });
  }
}
function finalizeCycle(cycle, endedBy, endPosition) {
  cycle.endedAt = nowISO();
  cycle.endedBy = endedBy;
  cycle.endPosition = endPosition;
  cycle.status = 'ended';
  const plannedIncomplete = (cycle.planned || []).filter(p => !p.completed).map(p => ({ id: uid('inc'), activityId: p.activityId || null, name: p.text, position: null, at: nowISO(), source: 'plan' }));
  cycle.incomplete = [...(cycle.incomplete || []), ...plannedIncomplete];
  const seen = new Set();
  cycle.incomplete = cycle.incomplete.filter(i => { const k = (i.activityId || '') + '|' + i.name + '|' + (i.position || '') + '|' + (i.source || ''); if (seen.has(k)) return false; seen.add(k); return true; });
}
function createNextCycleFrom(cycle, routine) {
  const rs = routine ? getRoutineState(routine.id) : null;
  return {
    id: uid('cyc'), locationId: state.activeLocationId, routineId: routine ? routine.id : (cycle.routineId || null),
    routineSnapshot: routine ? snapshotRoutine(routine) : cycle.routineSnapshot || null,
    startedAt: nowISO(), endedAt: null, endedBy: null, endPosition: rs ? rs.currentPosition : 1,
    planned: (cycle.nextPlan || []).map(p => ({ id: uid('plan'), text: p.text, activityId: p.activityId || null, completed: false, createdAt: nowISO(), carriedFromCycleId: cycle.id })),
    completed: [], notes: '', observations: '', nextPlan: [], status: 'active'
  };
}
function transitionCycle({ endedBy }) {
  const cycle = ensureActiveCycle();
  const routine = getActiveRoutine();
  const rs = routine ? getRoutineState(routine.id) : null;
  const endPosition = rs ? rs.currentPosition : 1;
  if (endedBy === 'manual-sleep') {
    pushIncompleteForCurrentPosition(cycle);
    // manual sleep preserves current position and does not increment rotating index
  }
  finalizeCycle(cycle, endedBy, endPosition);
  const next = createNextCycleFrom(cycle, routine);
  state.cycles.unshift(next);
  state.activeCycleId = next.id;
  state.activeLocationId = next.locationId;
  state.activeRoutineId = next.routineId;
  saveState();
  render();
  toast(endedBy === 'manual-sleep' ? 'Sleep transition saved. New cycle started.' : 'Routine loop complete. New cycle started.');
}

/* UI rendering and wiring */

function showView(name) {
  qsa('.view').forEach(v => v.classList.toggle('active', v.id === `view-${name}`));
  qsa('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === name));
  // close menu
  const menu = document.getElementById('menu-main');
  if (menu && menu.close) menu.close().catch(()=>{});
  // scroll content top
  const content = document.getElementById('app-content');
  if (content && content.scrollToTop) content.scrollToTop(200);
  window.scrollTo({ top: 0, behavior: 'instant' });
  state.ui.lastView = name;
}

function render() {
  renderHeader();
  renderRoutine();
  renderJournal();
  renderHistory();
  renderLocations();
  renderRoutineEditor();
  renderRandomizerOne();
  renderLifestyleRandomizer();
  renderStorageStatus();
}

function renderHeader() {
  const loc = getActiveLocation();
  const routine = getActiveRoutine();
  $('toolbar-location').textContent = loc ? loc.name : 'No location';
  $('menu-current-location').textContent = loc ? loc.name : '—';
  $('chip-location-text').textContent = loc ? loc.name : 'Location';
  $('chip-routine-text').textContent = routine ? routine.name : 'Routine';
  $('ctx-location-routine').textContent = `${loc ? loc.name : 'No location'} · ${routine ? routine.name : 'No routine'}`;
  const cycle = ensureActiveCycle();
  $('ctx-cycle-meta').textContent = `Cycle started ${fmtDateTime(cycle.startedAt)}`;
  $('chip-cycle-text').textContent = cycle.endedAt ? 'Ended' : 'Active cycle';
}

function renderRoutine() {
  const routine = getActiveRoutine();
  const loc = getActiveLocation();
  const cur = getCurrentPositionData();
  if (!routine || !cur) {
    $('activity-name').textContent = 'No routine configured';
    $('activity-desc').textContent = 'Add a routine for this location to begin.';
    $('position-badge').textContent = '—';
    $('array-meta').style.display = 'none';
    return;
  }
  const rs = getRoutineState(routine.id);
  $('position-badge').textContent = `Position ${cur.position} of ${routine.positions.length}`;
  $('activity-kicker').textContent = cur.type === 'static' ? 'Static activity' : `Rotating activity · ${cur.arrayInfo?.label || ''}`;
  $('activity-name').textContent = cur.name;
  $('activity-desc').textContent = cur.description || 'No description.';
  $('activity-objectives').textContent = cur.objectives || '—';
  $('activity-data').textContent = cur.dataToCollect || '—';
  $('activity-notes').textContent = cur.notes || '—';
  const am = $('array-meta');
  if (cur.arrayInfo) {
    am.style.display = 'flex';
    $('array-index-label').textContent = `${cur.arrayInfo.label}: ${cur.arrayInfo.length ? (cur.arrayInfo.index + 1) : 0} of ${cur.arrayInfo.length}`;
  } else {
    am.style.display = 'flex';
    $('array-index-label').textContent = `Static position (does not rotate)`;
  }
  const pickRow = $('pick-row');
  if (cur.pick) {
    pickRow.style.display = 'flex';
    $('pick-name').textContent = cur.pick.name;
    $('pick-meta').textContent = `Pick ${cur.pick.index + 1} of ${cur.pick.length}`;
  } else {
    pickRow.style.display = 'none';
  }

  // progress
  for (let i=1;i<=3;i++){
    const seg = $(`prog-${i}`);
    if (!seg) continue;
    seg.classList.toggle('active', i === cur.position);
    seg.classList.toggle('done', i < cur.position);
    seg.style.display = i <= routine.positions.length ? '' : 'none';
  }
}

function renderJournal() {
  const cycle = ensureActiveCycle();
  const planned = cycle.planned || [];
  const done = planned.filter(p=>p.completed).length;
  $('sum-planned').textContent = planned.length;
  $('sum-done').textContent = done;
  $('sum-open').textContent = planned.length - done;

  // previous cycle summary
  const prev = state.cycles.find(c => c.status === 'ended' && c.id !== cycle.id);
  const prevEl = $('previous-cycle-summary');
  if (!prev) {
    prevEl.innerHTML = '<span class="muted">No previous cycle yet.</span>';
  } else {
    const loc = getLocation(prev.locationId);
    const rName = prev.routineSnapshot?.name || getRoutine(prev.routineId)?.name || 'Routine';
    const plannedNames = (prev.planned||[]).map(p=>p.text);
    const completedNames = (prev.planned||[]).filter(p=>p.completed).map(p=>p.text).concat((prev.completed||[]).map(c=>c.name));
    const incompleteNames = (prev.incomplete||[]).map(i=>i.name);
    const uniq = (arr)=>[...new Set(arr.filter(Boolean))];
    prevEl.innerHTML = `
      <div class="pc-line"><strong>${escapeHtml(loc?.name || 'Location')}</strong> · ${escapeHtml(rName)} · ended ${escapeHtml(fmtDateTime(prev.endedAt))} (${escapeHtml(prev.endedBy === 'manual-sleep' ? 'manual sleep' : 'routine complete')})</div>
      <div class="pc-line"><strong>Intended:</strong> ${uniq(plannedNames).length ? escapeHtml(uniq(plannedNames).join(', ')) : '—'}</div>
      <div class="pc-line"><strong>Completed:</strong> ${uniq(completedNames).length ? escapeHtml(uniq(completedNames).join(', ')) : '—'}</div>
      <div class="pc-line"><strong>Incomplete:</strong> ${uniq(incompleteNames).length ? escapeHtml(uniq(incompleteNames).join(', ')) : '—'}</div>
    `;
  }

  // current plan
  const list = $('current-plan-list');
  if (!planned.length) {
    list.innerHTML = '<div class="plan-empty">No intentions yet. Add what you want to accomplish this cycle.</div>';
  } else {
    list.innerHTML = planned.map(p => `
      <div class="plan-item" data-plan-id="${p.id}">
        <input type="checkbox" ${p.completed ? 'checked' : ''} data-action="toggle-plan" data-id="${p.id}">
        <div class="plan-text ${p.completed ? 'done' : ''}">${escapeHtml(p.text)}</div>
        <button class="plan-del" data-action="delete-plan" data-id="${p.id}" title="Remove"><ion-icon name="close-outline"></ion-icon></button>
      </div>
    `).join('');
  }

  // next plan
  const next = cycle.nextPlan || [];
  const nlist = $('next-plan-list');
  if (!next.length) {
    nlist.innerHTML = '<div class="plan-empty">No next-cycle intentions yet. Add what you want to carry into the next cycle.</div>';
  } else {
    nlist.innerHTML = next.map(p => `
      <div class="plan-item" data-next-id="${p.id}">
        <div class="plan-text">${escapeHtml(p.text)}</div>
        <button class="plan-del" data-action="delete-next-plan" data-id="${p.id}" title="Remove"><ion-icon name="close-outline"></ion-icon></button>
      </div>
    `).join('');
  }

  const notes = $('cycle-notes');
  if (notes.value !== (cycle.notes || '')) notes.value = cycle.notes || '';
}

function renderHistory() {
  const locFilter = $('history-location-filter');
  const rtnFilter = $('history-routine-filter');
  const locVal = state.ui.historyLocationFilter || 'all';
  const rtnVal = state.ui.historyRoutineFilter || 'all';

  locFilter.innerHTML = `<option value="all">All locations</option>` + state.locations.map(l=>`<option value="${l.id}" ${locVal===l.id?'selected':''}>${escapeHtml(l.name)}</option>`).join('');
  const routinesForFilter = locVal === 'all' ? state.routines : state.routines.filter(r=>r.locationId===locVal);
  rtnFilter.innerHTML = `<option value="all">All routines</option>` + routinesForFilter.map(r=>`<option value="${r.id}" ${rtnVal===r.id?'selected':''}>${escapeHtml(r.name)} (${escapeHtml(getLocation(r.locationId)?.name||'')})</option>`).join('');

  let cycles = state.cycles.filter(c=>c.status==='ended');
  if (locVal !== 'all') cycles = cycles.filter(c=>c.locationId===locVal);
  if (rtnVal !== 'all') cycles = cycles.filter(c=>c.routineId===rtnVal);

  const list = $('history-list');
  if (!cycles.length) { list.innerHTML = '<div class="empty-state">No completed cycles yet. End a cycle by completing the routine or using “I’m going to sleep”.</div>'; return; }
  list.innerHTML = cycles.map(c => {
    const loc = getLocation(c.locationId);
    const rName = c.routineSnapshot?.name || getRoutine(c.routineId)?.name || 'Routine';
    const plannedCount = (c.planned||[]).length;
    const doneCount = (c.planned||[]).filter(p=>p.completed).length + (c.completed||[]).length;
    const incompleteCount = (c.incomplete||[]).length;
    const endedHow = c.endedBy === 'manual-sleep' ? 'Manual sleep' : 'Routine complete';
    const uniq = (arr)=>[...new Set(arr.filter(Boolean))];
    const intended = uniq((c.planned||[]).map(p=>p.text));
    const completedNames = uniq([...(c.planned||[]).filter(p=>p.completed).map(p=>p.text), ...(c.completed||[]).map(x=>x.name)]);
    const incompleteNames = uniq((c.incomplete||[]).map(x=>x.name));
    const nextNames = uniq((c.nextPlan||[]).map(p=>p.text));
    const snap = c.routineSnapshot;
    const snapSummary = snap ? snap.positions.map((p,i)=>`P${i+1}: ${p.type==='static' ? (p.label||'Static') : (p.label||p.name)+' ['+(p.activityIds||[]).length+' items]'}`).join(' · ') : '—';
    return `
      <div class="history-item" data-cycle-id="${c.id}">
        <button class="history-head" data-action="toggle-history" data-id="${c.id}">
          <div>
            <div class="history-title">${escapeHtml(loc?.name || 'Unknown location')} · ${escapeHtml(rName)}</div>
            <div class="history-meta">${escapeHtml(fmtDateTime(c.startedAt))} → ${escapeHtml(fmtDateTime(c.endedAt))}<br>${escapeHtml(endedHow)} · Ended at position ${escapeHtml(String(c.endPosition||'—'))}</div>
          </div>
          <div class="history-badge">${doneCount} done / ${incompleteCount} open</div>
        </button>
        <div class="history-body">
          <div class="hist-section"><div class="hist-label">Intended</div><div class="hist-value">${intended.length ? `<ul class="hist-list">${intended.map(x=>`<li>${escapeHtml(x)}</li>`).join('')}</ul>` : '—'}</div></div>
          <div class="hist-section"><div class="hist-label">Completed</div><div class="hist-value">${completedNames.length ? `<ul class="hist-list">${completedNames.map(x=>`<li>${escapeHtml(x)}</li>`).join('')}</ul>` : '—'}</div></div>
          <div class="hist-section"><div class="hist-label">Incomplete / unfinished</div><div class="hist-value">${incompleteNames.length ? `<ul class="hist-list">${incompleteNames.map(x=>`<li>${escapeHtml(x)}</li>`).join('')}</ul>` : '—'}</div></div>
          <div class="hist-section"><div class="hist-label">Notes</div><div class="hist-value">${c.notes ? escapeHtml(c.notes) : '—'}</div></div>
          <div class="hist-section"><div class="hist-label">Observations</div><div class="hist-value">${c.observations ? escapeHtml(c.observations) : '—'}</div></div>
          <div class="hist-section"><div class="hist-label">Routine snapshot</div><div class="hist-value">${escapeHtml(snapSummary)}</div></div>
          <div class="hist-section"><div class="hist-label">Next-cycle intentions (carried forward)</div><div class="hist-value">${nextNames.length ? `<ul class="hist-list">${nextNames.map(x=>`<li>${escapeHtml(x)}</li>`).join('')}</ul>` : '—'}</div></div>
        </div>
      </div>`;
  }).join('');
}

function renderLocations() {
  const list = $('locations-list');
  const activeId = state.activeLocationId;
  list.innerHTML = state.locations.map(loc => {
    const routineCount = state.routines.filter(r => r.locationId === loc.id).length;
    const active = loc.id === activeId;
    return `
      <div class="manage-item">
        <div class="manage-main">
          <div class="manage-title">${escapeHtml(loc.name)} ${active ? '<span class="pill">Active</span>' : ''}</div>
          <div class="manage-sub">${routineCount} routine version${routineCount===1?'':'s'}</div>
        </div>
        <div class="manage-actions">
          <button class="icon-btn" data-action="select-location" data-id="${loc.id}" title="Select"><ion-icon name="checkmark-outline"></ion-icon></button>
          <button class="icon-btn" data-action="edit-location" data-id="${loc.id}" title="Edit"><ion-icon name="create-outline"></ion-icon></button>
          <button class="icon-btn" data-action="duplicate-location" data-id="${loc.id}" title="Duplicate"><ion-icon name="copy-outline"></ion-icon></button>
          <button class="icon-btn danger" data-action="delete-location" data-id="${loc.id}" title="Delete"><ion-icon name="trash-outline"></ion-icon></button>
        </div>
      </div>`;
  }).join('') || '<div class="empty-state">No locations yet. Add one to begin.</div>';
}

function renderRoutineEditor() {
  const locId = state.ui.routineEditorLocationId || state.activeLocationId;
  state.ui.routineEditorLocationId = locId;
  const locSel = $('routine-location-filter');
  locSel.innerHTML = state.locations.map(l => `<option value="${l.id}" ${l.id===locId?'selected':''}>${escapeHtml(l.name)}</option>`).join('');
  const locRoutines = state.routines.filter(r => r.locationId === locId);
  const routineSel = $('routine-version-filter');
  routineSel.innerHTML = locRoutines.map(r => `<option value="${r.id}" ${r.id===(state.ui.routineEditorRoutineId||state.activeRoutineId)?'selected':''}>${escapeHtml(r.name)}</option>`).join('') || '<option value="">No routines</option>';
  let routineId = state.ui.routineEditorRoutineId;
  if (!routineId || !locRoutines.find(r=>r.id===routineId)) routineId = (state.activeRoutineId && locRoutines.find(r=>r.id===state.activeRoutineId)) ? state.activeRoutineId : (locRoutines[0]?.id || null);
  state.ui.routineEditorRoutineId = routineId;
  routineSel.value = routineId || '';

  const container = $('routine-editor-content');
  if (!routineId) { container.innerHTML = '<div class="empty-state">No routine versions for this location yet. Create one.</div>'; return; }
  const routine = getRoutine(routineId);
  const rs = getRoutineState(routineId);

  container.innerHTML = `
    <div class="manage-item">
      <div class="manage-main">
        <div class="manage-title">${escapeHtml(routine.name)} ${routine.id===state.activeRoutineId ? '<span class="pill">Active</span>' : ''}</div>
        <div class="manage-sub">Location: ${escapeHtml(getLocation(routine.locationId)?.name||'')} · Current position: ${rs.currentPosition} of ${routine.positions.length}</div>
      </div>
      <div class="manage-actions">
        <button class="small-primary-btn" data-action="set-active-routine" data-id="${routine.id}">Set active</button>
        <button class="icon-btn" data-action="rename-routine" data-id="${routine.id}" title="Rename"><ion-icon name="create-outline"></ion-icon></button>
        <button class="icon-btn" data-action="duplicate-routine" data-id="${routine.id}" title="Duplicate"><ion-icon name="copy-outline"></ion-icon></button>
        <button class="icon-btn danger" data-action="delete-routine" data-id="${routine.id}" title="Delete"><ion-icon name="trash-outline"></ion-icon></button>
      </div>
    </div>
    <div class="field-help" style="margin:10px 2px 0;">Reorder with ↑/↓. Add/remove positions, change type, and edit picks as needed.</div>
    ${routine.positions.map((pos, idx) => renderPositionEditor(routine, pos, idx, rs)).join('')}
    <div style="margin-top:12px;"><button class="secondary-btn" data-action="add-position" data-routine="${routine.id}" type="button"><ion-icon name="add-outline"></ion-icon><span>Add position</span></button></div>
  `;
}

function renderPositionEditor(routine, pos, idx, rs) {
  const posNum = idx + 1;
  const total = routine.positions.length;
  const isCurrent = rs.currentPosition === posNum;
  const moveBtns = `
      <button class="mini-btn" data-action="move-position" data-dir="up" data-routine="${routine.id}" data-pos="${idx}" title="Move position up" ${idx===0?'disabled':''}>↑</button>
      <button class="mini-btn" data-action="move-position" data-dir="down" data-routine="${routine.id}" data-pos="${idx}" title="Move position down" ${idx===total-1?'disabled':''}>↓</button>
      <button class="mini-btn danger" data-action="delete-position" data-routine="${routine.id}" data-pos="${idx}" title="Delete position">✕</button>`;

  const typeSel = `
    <div class="field" style="max-width:220px;">
      <label>Position type</label>
      <select class="select-input" data-action="set-position-type" data-routine="${routine.id}" data-pos="${idx}">
        <option value="static" ${pos.type==='static'?'selected':''}>Static</option>
        <option value="rotating" ${pos.type==='rotating'?'selected':''}>Rotating array</option>
      </select>
    </div>`;

  const picks = Array.isArray(pos.pickIds) ? pos.pickIds : [];
  const pickIdx = getPickIndex(rs, routine, idx);
  const picksBlock = `
      <div class="subpick-block">
        <div class="subpick-head">
          <div>
            <div class="meta-label">Random picks (optional)</div>
            <div class="muted small">Use this for “what to watch/listen to” during this position. Shows a Roll button on the routine card.</div>
          </div>
        </div>
        <div class="array-list">
          ${picks.map((id, i) => {
            const a = getActivity(id);
            return `<div class="array-row">
              <div class="ar-index">${i+1}</div>
              <input class="text-input array-name-input" type="text" maxlength="240"
                data-action="set-pick-item-name"
                data-routine="${routine.id}" data-pos="${idx}" data-index="${i}"
                value="${escapeHtml(a?.name || '')}" placeholder="Pick name">
              <div class="ar-actions">
                <button class="mini-btn" data-action="move-pick-item" data-dir="up" data-routine="${routine.id}" data-pos="${idx}" data-index="${i}" title="Up">↑</button>
                <button class="mini-btn" data-action="move-pick-item" data-dir="down" data-routine="${routine.id}" data-pos="${idx}" data-index="${i}" title="Down">↓</button>
                <button class="mini-btn danger" data-action="remove-pick-item" data-routine="${routine.id}" data-pos="${idx}" data-index="${i}" title="Remove">✕</button>
              </div>
            </div>`;
          }).join('') || '<div class="empty-state">No random picks yet.</div>'}
        </div>
        <div class="direct-add-row" style="margin-top:10px;">
          <input id="direct-pick-add-${routine.id}-${idx}" class="text-input" type="text" maxlength="240"
            data-action="direct-add-pick-input" data-routine="${routine.id}" data-pos="${idx}"
            placeholder="Type a pick option (e.g. Tech Study (Blender / AI))">
          <button class="small-primary-btn" data-action="add-pick-text" data-routine="${routine.id}" data-pos="${idx}">Add pick</button>
        </div>
        <div class="field" style="margin-top:8px;">
          <label>Current pick index (1-based)</label>
          <div class="form-row">
            <input class="text-input" type="number" min="1" max="${Math.max(1,picks.length)}" value="${picks.length ? (pickIdx + 1) : 1}" id="set-pick-index-${routine.id}-${idx}" style="max-width:140px;">
            <button class="secondary-btn" data-action="set-pick-index" data-routine="${routine.id}" data-pos="${idx}" style="flex:0 0 auto;">Set pick</button>
          </div>
        </div>
      </div>`;

  if (pos.type === 'static') {
    return `
      <div class="pos-editor ${isCurrent ? 'is-current-pos' : ''}">
        <div class="pos-editor-head">
          <div>
            <div class="pos-editor-title">Position ${posNum} · Static ${isCurrent ? '<span class="pill">Current</span>' : ''}</div>
            <div class="pos-editor-sub">This position stays the same unless you edit it.</div>
          </div>
          <div class="manage-actions">${moveBtns}</div>
        </div>
        ${typeSel}
        <div class="inline-form">
          <div class="field"><label>Activity name</label><input class="text-input" data-action="set-static-field" data-field="label" data-routine="${routine.id}" data-pos="${idx}" value="${escapeHtml(pos.label||'')}" placeholder="Type the fixed activity"></div>
          <div class="field"><label>Description</label><textarea class="text-area" rows="2" data-action="set-static-field" data-field="description" data-routine="${routine.id}" data-pos="${idx}" placeholder="What happens in this position?">${escapeHtml(pos.description||'')}</textarea></div>
          <div class="form-row">
            <div class="field"><label>Objectives</label><textarea class="text-area" rows="2" data-action="set-static-field" data-field="objectives" data-routine="${routine.id}" data-pos="${idx}">${escapeHtml(pos.objectives||'')}</textarea></div>
            <div class="field"><label>Information to collect</label><textarea class="text-area" rows="2" data-action="set-static-field" data-field="dataToCollect" data-routine="${routine.id}" data-pos="${idx}">${escapeHtml(pos.dataToCollect||'')}</textarea></div>
          </div>
          <div class="field"><label>Notes</label><input class="text-input" data-action="set-static-field" data-field="notes" data-routine="${routine.id}" data-pos="${idx}" value="${escapeHtml(pos.notes||'')}"></div>
        </div>
        ${picksBlock}
      </div>`;
  }

  const arr = pos.activityIds || [];
  const currentIdx = getRotationIndex(rs, routine, idx);
  return `
    <div class="pos-editor ${isCurrent ? 'is-current-pos' : ''}">
      <div class="pos-editor-head">
        <div>
          <div class="pos-editor-title">Position ${posNum} · Rotating array ${isCurrent ? '<span class="pill">Current</span>' : ''}</div>
          <div class="pos-editor-sub">${escapeHtml(pos.label||pos.name||'')} · Current index ${arr.length ? (currentIdx + 1) : 0} of ${arr.length}</div>
        </div>
        <div class="manage-actions">
          ${moveBtns}
          <button class="icon-btn" data-action="reset-array-index" data-routine="${routine.id}" data-pos="${idx}" title="Reset index"><ion-icon name="refresh-outline"></ion-icon></button>
        </div>
      </div>
      ${typeSel}
      <div class="field"><label>Position label</label><input class="text-input" data-action="set-rotating-label" data-routine="${routine.id}" data-pos="${idx}" value="${escapeHtml(pos.label||'')}"></div>
      <div class="array-list">
        ${arr.map((id, i) => {
          const a = getActivity(id);
          return `<div class="array-row">
            <div class="ar-index">${i+1}</div>
            <input class="text-input array-name-input" type="text" maxlength="240"
              data-action="set-array-item-name"
              data-routine="${routine.id}" data-pos="${idx}" data-index="${i}"
              value="${escapeHtml(a?.name || '')}" placeholder="Activity name">
            <div class="ar-actions">
              <button class="mini-btn" data-action="move-array-item" data-dir="up" data-routine="${routine.id}" data-pos="${idx}" data-index="${i}" title="Up">↑</button>
              <button class="mini-btn" data-action="move-array-item" data-dir="down" data-routine="${routine.id}" data-pos="${idx}" data-index="${i}" title="Down">↓</button>
              <button class="mini-btn danger" data-action="remove-array-item" data-routine="${routine.id}" data-pos="${idx}" data-index="${i}" title="Remove">✕</button>
            </div>
          </div>`;
        }).join('') || '<div class="empty-state">No activities in this rotation yet.</div>'}
      </div>
      <div class="direct-add">
        <label class="field-label" for="direct-add-${routine.id}-${idx}">Add to Position ${posNum}</label>
        <div class="direct-add-row">
          <input id="direct-add-${routine.id}-${idx}" class="text-input direct-add-input" type="text" maxlength="240"
            data-action="direct-add-input" data-routine="${routine.id}" data-pos="${idx}"
            placeholder="Type an activity, then press Enter or Add">
          <button class="small-primary-btn" data-action="add-array-text" data-routine="${routine.id}" data-pos="${idx}">Add</button>
        </div>
        <div class="field-help">Type directly into the rotation. Edit any item above inline.</div>
      </div>
      <div class="field" style="margin-top:8px;">
        <label>Set current index (1-based)</label>
        <div class="form-row">
          <input class="text-input" type="number" min="1" max="${Math.max(1,arr.length)}" value="${arr.length ? (currentIdx + 1) : 1}" id="set-index-${routine.id}-${idx}" style="max-width:140px;">
          <button class="secondary-btn" data-action="set-array-index" data-routine="${routine.id}" data-pos="${idx}" style="flex:0 0 auto;">Set index</button>
        </div>
      </div>
      ${picksBlock}
    </div>`;
}

function getR1Categories() {
  return [
    { name: 'Cover songs', items: R1_COVER },
    { name: 'Music generator', items: null, music: true },
    { name: 'Work', items: R1_WORK },
    { name: 'Activities & inspiration', items: R1_ACTIVITY },
    { name: 'Leisure', items: R1_LEISURE },
    { name: 'Exercise', items: R1_EXERCISE }
  ];
}
function getLRCategories() {
  return [
    { name: 'Everything', items: LR_EVERYTHING.map(plainTextFromSeed) },
    { name: 'Leisure', items: LR_LEISURE.map(plainTextFromSeed) },
    { name: 'Cover songs', items: LR_COVER.map(plainTextFromSeed) },
    { name: 'Exercise', items: LR_EXERCISE.map(plainTextFromSeed) },
    { name: 'Food', items: LR_FOOD.map(plainTextFromSeed) },
    { name: 'Music / Guitar', items: [...LR_MAJOR, ...LR_MINOR].map(plainTextFromSeed) },
  ];
}

function renderRandomizerOne() {
  const cats = getR1Categories();
  const current = state.ui.r1Category || cats[0].name;
  state.ui.r1Category = current;
  $('r1-categories').innerHTML = cats.map(c => `<button class="rando-cat-btn ${c.name===current?'active':''}" data-action="r1-cat" data-name="${escapeHtml(c.name)}">${escapeHtml(c.name)}</button>`).join('');
  const cat = cats.find(c=>c.name===current) || cats[0];
  const wrap = $('r1-list-wrap');
  if (cat.music) {
    wrap.innerHTML = `
      <div class="rando-list-head"><div class="meta-label">Music generator (from Randomizer One)</div></div>
      <div class="manage-list">
        ${Object.entries(R1_MUSIC).map(([k,v]) => `
          <div class="manage-item">
            <div class="manage-main"><div class="manage-title">${escapeHtml(k)}</div><div class="manage-sub" id="r1-music-${cssId(k)}">—</div></div>
            <div class="manage-actions"><button class="small-primary-btn" data-action="r1-roll-music" data-key="${escapeHtml(k)}">Roll</button></div>
          </div>`).join('')}
      </div>`;
  } else {
    wrap.innerHTML = `
      <div class="rando-list-head"><div class="meta-label">Items (${cat.items.length})</div><div class="muted small">Source: original Randomizer One</div></div>
      <ul class="rando-items">${cat.items.map(item => `<li><span>${sanitizeSeedHtml(item)}</span></li>`).join('')}</ul>`;
  }
}
function cssId(s){ return s.replace(/[^a-z0-9]+/gi,'-').toLowerCase(); }

function renderLifestyleRandomizer() {
  const cats = getLRCategories();
  const current = state.ui.lrCategory || cats[0].name;
  state.ui.lrCategory = current;
  $('lr-categories').innerHTML = cats.map(c => `<button class="rando-cat-btn ${c.name===current?'active':''}" data-action="lr-cat" data-name="${escapeHtml(c.name)}">${escapeHtml(c.name)}</button>`).join('');
  const cat = cats.find(c=>c.name===current) || cats[0];
  const items = cat.items || [];
  $('lr-list-wrap').innerHTML = `
    <div class="rando-list-head"><div class="meta-label">Items (${items.length})</div><div class="muted small">From original Lifestyle Randomizer</div></div>
    <ul class="rando-items">${items.map((item) => `<li><span>${sanitizeSeedHtml(item)}</span></li>`).join('')}</ul>`;
}

function renderStorageStatus() {
  const el = document.getElementById('storage-status');
  if (!el) return;
  const bytes = (localStorage.getItem(STORAGE_KEY) || '').length;
  const kb = (bytes/1024).toFixed(1);
  el.textContent = `Local browser storage (localStorage). Approx. ${kb} KB used. Last saved ${fmtDateTime(state.meta?.updatedAt)}.`;
}

/* ---------- Dialog helpers ---------- */
function openDialog({ title, bodyHTML, actionsHTML }) {
  const dlg = $('app-dialog');
  $('dialog-title').textContent = title;
  $('dialog-body').innerHTML = bodyHTML;
  $('dialog-actions').innerHTML = actionsHTML;
  dlg.showModal();
  return dlg;
}
function closeDialog() { const d=$('app-dialog'); if (d.open) d.close(); }

function confirmDialog({ title, message, confirmLabel='Confirm', danger=false }) {
  return new Promise(resolve => {
    openDialog({
      title,
      bodyHTML: `<p style="margin:0; line-height:1.6; color:var(--ink-muted);">${escapeHtml(message)}</p>`,
      actionsHTML: `
        <button type="button" class="secondary-btn" id="dlg-cancel">Cancel</button>
        <button type="button" class="${danger?'danger-btn':'primary-btn'}" id="dlg-confirm">${escapeHtml(confirmLabel)}</button>`
    });
    $('dlg-cancel').onclick = () => { closeDialog(); resolve(false); };
    $('dlg-confirm').onclick = () => { closeDialog(); resolve(true); };
  });
}

function promptLocation(existing=null) {
  return new Promise(resolve => {
    openDialog({
      title: existing ? 'Edit location' : 'Add location',
      bodyHTML: `
        <div class="field"><label class="field-label" for="loc-name">Location name</label>
        <input id="loc-name" class="text-input" value="${escapeHtml(existing?.name||'')}" placeholder="e.g. Milwaukee - Studio"></div>
        <div class="field-help">You can create multiple instances/subdivisions of the same place.</div>`,
      actionsHTML: `<button type="button" class="secondary-btn" id="dlg-cancel">Cancel</button><button type="button" class="primary-btn" id="dlg-confirm">Save</button>`
    });
    $('dlg-cancel').onclick = ()=>{ closeDialog(); resolve(null); };
    $('dlg-confirm').onclick = ()=>{
      const name = $('loc-name').value.trim();
      if (!name) { toast('Enter a location name.'); return; }
      closeDialog(); resolve({ name });
    };
  });
}

function promptText({ title, label, value='', placeholder='', confirmLabel='Save' }) {
  return new Promise(resolve => {
    openDialog({
      title,
      bodyHTML: `<div class="field"><label class="field-label">${escapeHtml(label)}</label><input id="prompt-text" class="text-input" value="${escapeHtml(value)}" placeholder="${escapeHtml(placeholder)}"></div>`,
      actionsHTML: `<button type="button" class="secondary-btn" id="dlg-cancel">Cancel</button><button type="button" class="primary-btn" id="dlg-confirm">${escapeHtml(confirmLabel)}</button>`
    });
    $('dlg-cancel').onclick = ()=>{ closeDialog(); resolve(null); };
    $('dlg-confirm').onclick = ()=>{ const v=$('prompt-text').value.trim(); if(!v){toast('Enter a value.'); return;} closeDialog(); resolve(v); };
  });
}

/* ---------- Actions ---------- */

async function addLocation() {
  const res = await promptLocation();
  if (!res) return;
  const loc = { id: uid('loc'), name: res.name, createdAt: nowISO(), order: state.locations.length };
  state.locations.push(loc);
  state.activeLocationId = loc.id;
  const r = state.routines.find(x=>x.locationId===loc.id);
  state.activeRoutineId = r ? r.id : null;
  saveState(); render();
  showView('locations');
  toast('Location added.');
}

async function editLocation(id) {
  const loc = getLocation(id); if (!loc) return;
  const res = await promptLocation(loc); if (!res) return;
  loc.name = res.name; saveState(); render(); toast('Location updated.');
}
async function duplicateLocation(id) {
  const loc = getLocation(id); if (!loc) return;
  const name = await promptText({ title:'Duplicate location', label:'New location name', value:`${loc.name} (copy)`, confirmLabel:'Duplicate' });
  if (!name) return;
  const newLoc = { id: uid('loc'), name, createdAt: nowISO(), order: state.locations.length };
  state.locations.push(newLoc);
  // duplicate routines too
  state.routines.filter(r=>r.locationId===loc.id).forEach(r => {
    const nr = { ...clone(r), id: uid('rtn'), locationId: newLoc.id, name: r.name, createdAt: nowISO(), updatedAt: nowISO() };
    (nr.positions||[]).forEach(p => { p.id = uid('pos'); });
    state.routines.push(nr);
    state.routineStates[nr.id] = { routineId: nr.id, currentPosition:1, rotationIndexes:{}, updatedAt: nowISO() };
    normalizeRoutineState(nr, state.routineStates[nr.id]);
  });
  saveState(); render(); toast('Location duplicated.');
}
async function deleteLocation(id) {
  const loc = getLocation(id); if (!loc) return;
  if (state.locations.length <= 1) { toast('Keep at least one location.'); return; }
  const ok = await confirmDialog({ title:'Delete location?', message:`Delete “${loc.name}”? Its routine versions will be removed. Historical cycles will remain but may show as unknown location.`, confirmLabel:'Delete', danger:true });
  if (!ok) return;
  state.locations = state.locations.filter(l=>l.id!==id);
  delete state.locationInventories[id];
  const removedRoutineIds = new Set(state.routines.filter(r=>r.locationId===id).map(r=>r.id));
  state.routines = state.routines.filter(r=>r.locationId!==id);
  removedRoutineIds.forEach(rid => delete state.routineStates[rid]);
  if (state.activeLocationId === id) {
    state.activeLocationId = state.locations[0].id;
    const r = state.routines.find(x=>x.locationId===state.activeLocationId);
    state.activeRoutineId = r ? r.id : (state.routines[0]?.id || null);
  }
  saveState(); render(); toast('Location deleted.');
}
function selectLocation(id) {
  const loc = getLocation(id); if (!loc) return;
  state.activeLocationId = id;
  const r = state.routines.find(x=>x.locationId===id);
  if (r) state.activeRoutineId = r.id;
  else state.activeRoutineId = null;
  // Do not mutate cycle/routine progression; just switch active context.
  // Ensure active cycle belongs to current location? No - cycle is independent record. But active cycle should remain the active cycle.
  // However if user switches location for working, we keep active cycle but update its location? Better: keep cycle as-is; location switch affects new work.
  // Simpler: switch active routine to location's routine and keep current cycle (it still records original location). Warn by toast.
  saveState(); render();
  toast(`Switched to ${loc.name}.`);
}

async function addRoutine() {
  const locId = state.ui.routineEditorLocationId || state.activeLocationId;
  const name = await promptText({ title:'New routine version', label:'Routine name', value:`Routine ${state.routines.filter(r=>r.locationId===locId).length+1}`, placeholder:'e.g. Routine 2' });
  if (!name) return;
  const t = nowISO();
  const r = { id: uid('rtn'), locationId: locId, name, createdAt: t, updatedAt: t, positions: [
    { id: uid('pos'), type:'static', name:'Position 1', activityId: null, label:'', description:'', objectives:'', dataToCollect:'', notes:'' },
    { id: uid('pos'), type:'rotating', name:'Position 2', label:'Core activity rotation', activityIds:[] },
    { id: uid('pos'), type:'rotating', name:'Position 3', label:'Sleep-related rotation', activityIds:[] }
  ]};
  state.routines.push(r);
  state.routineStates[r.id] = { routineId:r.id, currentPosition:1, rotationIndexes: {}, updatedAt:t };
  normalizeRoutineState(r, state.routineStates[r.id]);
  state.ui.routineEditorRoutineId = r.id;
  saveState(); render(); toast('Routine created.');
}
async function renameRoutine(id) {
  const r = getRoutine(id); if (!r) return;
  const name = await promptText({ title:'Rename routine', label:'Routine name', value:r.name });
  if (!name) return;
  r.name = name; r.updatedAt = nowISO(); saveState(); render(); toast('Routine renamed.');
}
async function duplicateRoutine(id) {
  const r = getRoutine(id); if (!r) return;
  const name = await promptText({ title:'Duplicate routine', label:'New name', value:`${r.name} (copy)` });
  if (!name) return;
  const nr = { ...clone(r), id: uid('rtn'), name, createdAt: nowISO(), updatedAt: nowISO() };
  (nr.positions||[]).forEach(p => { p.id = uid('pos'); });
  state.routines.push(nr);
  state.routineStates[nr.id] = { routineId:nr.id, currentPosition:1, rotationIndexes:{}, updatedAt: nowISO() };
  normalizeRoutineState(nr, state.routineStates[nr.id]);
  state.ui.routineEditorRoutineId = nr.id;
  saveState(); render(); toast('Routine duplicated.');
}
async function deleteRoutine(id) {
  const r = getRoutine(id); if (!r) return;
  const locRoutines = state.routines.filter(x=>x.locationId===r.locationId);
  if (locRoutines.length <= 1) { toast('Keep at least one routine for this location.'); return; }
  const ok = await confirmDialog({ title:'Delete routine?', message:`Delete “${r.name}”? Historical cycle records will keep their snapshots.`, confirmLabel:'Delete', danger:true });
  if (!ok) return;
  state.routines = state.routines.filter(x=>x.id!==id);
  delete state.routineStates[id];
  if (state.activeRoutineId === id) {
    const next = state.routines.find(x=>x.locationId===r.locationId) || state.routines[0];
    state.activeRoutineId = next?.id || null;
  }
  saveState(); render(); toast('Routine deleted.');
}
function setActiveRoutine(id) {
  const r = getRoutine(id); if (!r) return;
  state.activeRoutineId = r.id;
  state.activeLocationId = r.locationId;
  ensureActiveCycle(); // keep cycle, but it references old routine; that's fine historically
  saveState(); render(); toast(`Active routine: ${r.name}`);
}

/* ---------- Routine interactions ---------- */
async function handleNext() {
  const routine = getActiveRoutine();
  if (!routine) { toast('No active routine.'); return; }
  const rs = getRoutineState(routine.id);
  const cur = getCurrentPositionData();
  if (!cur) return;
  const last = cur.position >= routine.positions.length;

  if (last) {
    const ok = await confirmDialog({
      title: 'Complete routine loop?',
      message: `This will mark the current Position ${cur.position} activity as completed, advance its rotation (if it rotates), and end the current operating cycle. A new cycle will begin at Position 1.`,
      confirmLabel: 'Complete & start next cycle'
    });
    if (!ok) return;
    recordCompletionForCurrentPosition();
    const pos = routine.positions[cur.positionIndex];
    if (pos && pos.type === 'rotating' && (pos.activityIds || []).length) {
      const len = pos.activityIds.length;
      const nextIdx = ((getRotationIndex(rs, routine, cur.positionIndex) % len) + len + 1) % len;
      setRotationIndex(rs, routine, cur.positionIndex, nextIdx);
    }
    rs.currentPosition = 1;
    rs.updatedAt = nowISO();
    saveState();
    transitionCycle({ endedBy: 'routine-complete' });
    return;
  }

  const ok = await confirmDialog({
    title: 'Move to next position?',
    message: `Mark "${cur.name}" as completed for this cycle and move to Position ${cur.position + 1}?`,
    confirmLabel: 'Next'
  });
  if (!ok) return;

  recordCompletionForCurrentPosition();
  const pos = routine.positions[cur.positionIndex];
  if (pos && pos.type === 'rotating' && (pos.activityIds || []).length) {
    const len = pos.activityIds.length;
    const nextIdx = ((getRotationIndex(rs, routine, cur.positionIndex) % len) + len + 1) % len;
    setRotationIndex(rs, routine, cur.positionIndex, nextIdx);
  }
  rs.currentPosition = cur.position + 1;
  rs.updatedAt = nowISO();
  saveState(); render();
}

async function handleBack() {
  const routine = getActiveRoutine(); if (!routine) return;
  const rs = getRoutineState(routine.id);
  if (rs.currentPosition <= 1) { toast('Already at Position 1.'); return; }
  const ok = await confirmDialog({ title:'Go back?', message:`Go back to Position ${rs.currentPosition - 1}? This does not change rotation indexes.`, confirmLabel:'Go back' });
  if (!ok) return;
  rs.currentPosition = rs.currentPosition - 1;
  rs.updatedAt = nowISO();
  saveState(); render();
}

async function handleSleep() {
  const routine = getActiveRoutine();
  const cur = getCurrentPositionData();
  const ok = await confirmDialog({
    title: "I'm going to sleep",
    message: `End the current operating cycle now${cur ? ` at Position ${cur.position} ("${cur.name}")` : ''}? This uses the same cycle transition as completing the routine loop, but it will NOT advance the current rotation index or mark unfinished positions as completed.`,
    confirmLabel: 'End cycle & sleep'
  });
  if (!ok) return;
  transitionCycle({ endedBy: 'manual-sleep' });
}

async function handleResetPosition() {
  const routine = getActiveRoutine(); if (!routine) return;
  const rs = getRoutineState(routine.id);
  const cur = getCurrentPositionData();
  const ok = await confirmDialog({ title:'Reset position?', message:"Reset the current position's rotation index (if any) and return to Position 1?", confirmLabel:'Reset' });
  if (!ok) return;
  if (cur && cur.type === 'rotating') setRotationIndex(rs, routine, cur.positionIndex, 0);
  rs.currentPosition = 1;
  rs.updatedAt = nowISO();
  saveState(); render(); toast('Position reset to 1.');
}

function rollCurrentPick() {
  const routine = getActiveRoutine(); if (!routine) return;
  const rs = getRoutineState(routine.id);
  const cur = getCurrentPositionData();
  if (!cur || !cur.pick) { toast('No picks for this position.'); return; }
  const pos = routine.positions[cur.positionIndex];
  const ids = Array.isArray(pos.pickIds) ? pos.pickIds : [];
  const len = ids.length;
  if (!len) return;
  let next = Math.floor(Math.random() * len);
  if (len > 1) {
    for (let tries = 0; tries < 8 && next === cur.pick.index; tries++) next = Math.floor(Math.random() * len);
  }
  setPickIndex(rs, routine, cur.positionIndex, next);
  rs.updatedAt = nowISO(); saveState(); render();
}

/* ---------- Event wiring ---------- */
function wireEvents() {
  // Tabs
  qsa('.tab-btn').forEach(btn => btn.addEventListener('click', () => showView(btn.dataset.tab)));
  // Menu nav
  qsa('[data-nav]').forEach(item => item.addEventListener('click', () => {
    const nav = item.getAttribute('data-nav');
    showView(nav);
  }));
  // Header location picker
  $('btn-open-location-picker').addEventListener('click', () => showLocationPicker());
  $('chip-location').addEventListener('click', () => showLocationPicker());
  $('chip-routine').addEventListener('click', () => showRoutinePicker());
  $('chip-cycle').addEventListener('click', () => { showView('history'); });
  $('btn-edit-active-routine').addEventListener('click', () => { state.ui.routineEditorLocationId = state.activeLocationId; state.ui.routineEditorRoutineId = state.activeRoutineId; showView('routine-editor'); renderRoutineEditor(); });

  $('btn-next').addEventListener('click', handleNext);
  $('btn-back').addEventListener('click', handleBack);
  $('btn-sleep').addEventListener('click', handleSleep);
  $('btn-reset-position').addEventListener('click', handleResetPosition);
  const rollPickBtn = $('btn-roll-pick');
  if (rollPickBtn) rollPickBtn.addEventListener('click', rollCurrentPick);
  $('btn-edit-current-position').addEventListener('click', () => { state.ui.routineEditorLocationId = state.activeLocationId; state.ui.routineEditorRoutineId = state.activeRoutineId; showView('routine-editor'); renderRoutineEditor(); });

  // Journal
  $('btn-add-plan-item').addEventListener('click', async () => {
    const text = await promptText({ title:'Add intention', label:'What do you intend to accomplish this cycle?', placeholder:'e.g. Guitar practice', confirmLabel:'Add' });
    if (!text) return;
    const cycle = ensureActiveCycle();
    cycle.planned.push({ id: uid('plan'), text, activityId:null, completed:false, createdAt: nowISO() });
    saveState(); renderJournal();
  });
  $('btn-add-next-plan').addEventListener('click', addNextPlanFromInput);
  $('next-plan-input').addEventListener('keydown', (e)=>{ if(e.key==='Enter'){ e.preventDefault(); addNextPlanFromInput(); } });
  $('cycle-notes').addEventListener('input', debounce(() => {
    const cycle = ensureActiveCycle();
    cycle.notes = $('cycle-notes').value;
    saveState(); $('notes-save-status').textContent = `Saved ${new Date().toLocaleTimeString([], {hour:'numeric', minute:'2-digit'})}`;
  }, 500));

  // Delegated clicks
  document.body.addEventListener('click', handleDelegatedClick);
  document.body.addEventListener('change', handleDelegatedChange);
  document.body.addEventListener('input', handleDelegatedInput);
  document.body.addEventListener('keydown', handleDelegatedKeydown);

  // History filters
  $('history-location-filter').addEventListener('change', (e)=>{ state.ui.historyLocationFilter = e.target.value; renderHistory(); });
  $('history-routine-filter').addEventListener('change', (e)=>{ state.ui.historyRoutineFilter = e.target.value; renderHistory(); });

  // Locations
  $('btn-add-location').addEventListener('click', addLocation);

  // Routine manager
  $('btn-add-routine').addEventListener('click', addRoutine);
  $('routine-location-filter').addEventListener('change', (e)=>{ state.ui.routineEditorLocationId = e.target.value; state.ui.routineEditorRoutineId = null; renderRoutineEditor(); });
  $('routine-version-filter').addEventListener('change', (e)=>{ state.ui.routineEditorRoutineId = e.target.value; renderRoutineEditor(); });

  // Randomizer
  $('btn-r1-roll').addEventListener('click', rollR1);
  $('btn-lr-roll').addEventListener('click', rollLR);

  // Settings
  $('btn-export').addEventListener('click', exportData);
  $('import-file').addEventListener('change', importData);
  $('btn-reset-data').addEventListener('click', resetData);
}

function addNextPlanFromInput() {
  const input = $('next-plan-input');
  const text = input.value.trim();
  if (!text) return;
  const cycle = ensureActiveCycle();
  cycle.nextPlan = cycle.nextPlan || [];
  cycle.nextPlan.push({ id: uid('plan'), text, activityId:null, createdAt: nowISO() });
  input.value = '';
  saveState(); renderJournal();
}

async function handleDelegatedClick(e) {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const action = btn.dataset.action;
  const id = btn.dataset.id;
  if (action === 'toggle-plan') return; // handled by change
  if (action === 'delete-plan') {
    const cycle = ensureActiveCycle();
    cycle.planned = cycle.planned.filter(p=>p.id!==id);
    saveState(); renderJournal(); return;
  }
  if (action === 'delete-next-plan') {
    const cycle = ensureActiveCycle();
    cycle.nextPlan = (cycle.nextPlan||[]).filter(p=>p.id!==id);
    saveState(); renderJournal(); return;
  }
  if (action === 'toggle-history') {
    btn.closest('.history-item').classList.toggle('open'); return;
  }
  if (action === 'select-location') { selectLocation(id); showView('routine'); return; }
  if (action === 'edit-location') { editLocation(id); return; }
  if (action === 'duplicate-location') { duplicateLocation(id); return; }
  if (action === 'delete-location') { deleteLocation(id); return; }
  if (action === 'set-active-routine') { setActiveRoutine(id); return; }
  if (action === 'rename-routine') { renameRoutine(id); return; }
  if (action === 'duplicate-routine') { duplicateRoutine(id); return; }
  if (action === 'delete-routine') { deleteRoutine(id); return; }
  if (action === 'reset-array-index') {
    const r = getRoutine(btn.dataset.routine); if (!r) return;
    const rs = getRoutineState(r.id); const pos = Number(btn.dataset.pos);
    setRotationIndex(rs, r, pos, 0);
    rs.updatedAt = nowISO(); saveState(); render(); toast('Index reset.'); return;
  }
  if (action === 'remove-array-item') {
    const r = getRoutine(btn.dataset.routine); if (!r) return;
    const pos = Number(btn.dataset.pos); const idx = Number(btn.dataset.index);
    const arr = r.positions[pos].activityIds || [];
    arr.splice(idx,1);
    const rs = getRoutineState(r.id);
    const curIdx = getRotationIndex(rs, r, pos);
    setRotationIndex(rs, r, pos, Math.max(0, Math.min(curIdx, Math.max(0, arr.length-1))));
    r.updatedAt = nowISO(); saveState(); render(); return;
  }
  if (action === 'move-array-item') {
    const r = getRoutine(btn.dataset.routine); if (!r) return;
    const pos = Number(btn.dataset.pos); const idx = Number(btn.dataset.index); const dir = btn.dataset.dir;
    const arr = r.positions[pos].activityIds || [];
    const ni = dir==='up' ? idx-1 : idx+1;
    if (ni < 0 || ni >= arr.length) return;
    [arr[idx], arr[ni]] = [arr[ni], arr[idx]];
    r.updatedAt = nowISO(); saveState(); render(); return;
  }
  if (action === 'move-position') {
    const r = getRoutine(btn.dataset.routine); if (!r) return;
    const pos = Number(btn.dataset.pos); const dir = btn.dataset.dir;
    const ni = dir==='up' ? pos-1 : pos+1;
    if (ni < 0 || ni >= r.positions.length) return;
    const rs = getRoutineState(r.id);
    [r.positions[pos], r.positions[ni]] = [r.positions[ni], r.positions[pos]];
    // currentPosition stays on the same slot number (the slot's contents changed).
    rs.updatedAt = nowISO(); r.updatedAt = nowISO(); saveState(); render(); toast('Position moved.'); return;
  }
  if (action === 'add-array-text') {
    const r = getRoutine(btn.dataset.routine); if (!r) return;
    const pos = Number(btn.dataset.pos);
    const input = document.getElementById(`direct-add-${r.id}-${pos}`);
    addArrayTextFromInput(input);
    return;
  }
  if (action === 'set-array-index') {
    const r = getRoutine(btn.dataset.routine); if (!r) return;
    const pos = Number(btn.dataset.pos);
    const input = document.getElementById(`set-index-${r.id}-${pos}`);
    const arr = r.positions[pos].activityIds || [];
    let val = parseInt(input.value, 10);
    if (!arr.length) { toast('No items in this rotation.'); return; }
    if (isNaN(val) || val < 1) val = 1;
    if (val > arr.length) val = arr.length;
    const rs = getRoutineState(r.id);
    setRotationIndex(rs, r, pos, val - 1);
    rs.updatedAt = nowISO(); saveState(); render(); toast('Index updated.'); return;
  }
  if (action === 'add-position') {
    const r = getRoutine(btn.dataset.routine); if (!r) return;
    const n = r.positions.length + 1;
    r.positions.push({ id: uid('pos'), type:'static', name:'Position ' + n, label:'', description:'', objectives:'', dataToCollect:'', notes:'', activityIds:[], pickIds:[] });
    const rs = getRoutineState(r.id); normalizeRoutineState(r, rs);
    r.updatedAt = nowISO(); rs.updatedAt = nowISO(); saveState(); render(); toast('Position added.'); return;
  }
  if (action === 'delete-position') {
    const r = getRoutine(btn.dataset.routine); if (!r) return;
    if ((r.positions||[]).length <= 1) { toast('Keep at least one position.'); return; }
    const pos = Number(btn.dataset.pos);
    const ok = await confirmDialog({ title:'Delete position?', message:`Delete Position ${pos+1}? This cannot be undone.`, confirmLabel:'Delete', danger:true });
    if (!ok) return;
    const rs = getRoutineState(r.id);
    const removed = r.positions[pos];
    r.positions.splice(pos,1);
    if (removed && removed.id) { delete rs.rotationIndexes[removed.id]; delete rs.pickIndexes[removed.id]; }
    if (rs.currentPosition > r.positions.length) rs.currentPosition = r.positions.length;
    if (rs.currentPosition < 1) rs.currentPosition = 1;
    r.updatedAt = nowISO(); rs.updatedAt = nowISO(); saveState(); render(); toast('Position deleted.'); return;
  }
  if (action === 'add-pick-text') {
    const r = getRoutine(btn.dataset.routine); if (!r) return;
    const pos = Number(btn.dataset.pos);
    const input = document.getElementById(`direct-pick-add-${r.id}-${pos}`);
    addPickTextFromInput(input);
    return;
  }
  if (action === 'set-pick-index') {
    const r = getRoutine(btn.dataset.routine); if (!r) return;
    const pos = Number(btn.dataset.pos);
    const input = document.getElementById(`set-pick-index-${r.id}-${pos}`);
    const arr = r.positions[pos].pickIds || [];
    let val = parseInt(input.value, 10);
    if (!arr.length) { toast('No picks in this list.'); return; }
    if (isNaN(val) || val < 1) val = 1;
    if (val > arr.length) val = arr.length;
    const rs = getRoutineState(r.id);
    setPickIndex(rs, r, pos, val - 1);
    rs.updatedAt = nowISO(); saveState(); render(); toast('Pick updated.'); return;
  }
  if (action === 'remove-pick-item') {
    const r = getRoutine(btn.dataset.routine); if (!r) return;
    const pos = Number(btn.dataset.pos); const idx = Number(btn.dataset.index);
    const arr = r.positions[pos].pickIds || [];
    arr.splice(idx,1);
    const rs = getRoutineState(r.id);
    const curIdx = getPickIndex(rs, r, pos);
    setPickIndex(rs, r, pos, Math.max(0, Math.min(curIdx, Math.max(0, arr.length-1))));
    r.updatedAt = nowISO(); saveState(); render(); return;
  }
  if (action === 'move-pick-item') {
    const r = getRoutine(btn.dataset.routine); if (!r) return;
    const pos = Number(btn.dataset.pos); const idx = Number(btn.dataset.index); const dir = btn.dataset.dir;
    const arr = r.positions[pos].pickIds || [];
    const ni = dir==='up' ? idx-1 : idx+1;
    if (ni < 0 || ni >= arr.length) return;
    [arr[idx], arr[ni]] = [arr[ni], arr[idx]];
    r.updatedAt = nowISO(); saveState(); render(); return;
  }
  if (action === 'r1-cat') { state.ui.r1Category = btn.dataset.name; renderRandomizerOne(); return; }
  if (action === 'lr-cat') { state.ui.lrCategory = btn.dataset.name; renderLifestyleRandomizer(); return; }
  if (action === 'r1-roll-music') {
    const key = btn.dataset.key;
    const list = R1_MUSIC[key] || [];
    if (!list.length) return;
    const val = list[Math.floor(Math.random()*list.length)];
    const el = document.getElementById(`r1-music-${cssId(key)}`);
    if (el) el.innerHTML = sanitizeSeedHtml(val);
    $('r1-result').innerHTML = sanitizeSeedHtml(`${key}: ${val}`);
    return;
  }
}

function addArrayTextFromInput(input) {
  if (!input) return;
  const text = input.value.trim();
  if (!text) { toast('Type an activity first.'); return; }
  const r = getRoutine(input.dataset.routine);
  if (!r) return;
  const pos = Number(input.dataset.pos);
  const activity = {
    id: uid('act'),
    name: text,
    description: '',
    category: 'Routine activity',
    notes: '',
    objectives: '',
    dataToCollect: '',
    source: 'routine',
    createdAt: nowISO(),
    updatedAt: nowISO()
  };
  state.activities.push(activity);
  r.positions[pos].activityIds = r.positions[pos].activityIds || [];
  r.positions[pos].activityIds.push(activity.id);
  r.updatedAt = nowISO();
  input.value = '';
  saveState();
  renderRoutineEditor();
  if (r.id === state.activeRoutineId) renderRoutine();
  toast('Added to rotation.');
}


function addPickTextFromInput(input) {
  if (!input) return;
  const text = input.value.trim();
  if (!text) { toast('Type a pick option first.'); return; }
  const r = getRoutine(input.dataset.routine);
  if (!r) return;
  const pos = Number(input.dataset.pos);
  const activity = {
    id: uid('act'),
    name: text,
    description: '',
    category: 'Pick',
    notes: '',
    objectives: '',
    dataToCollect: '',
    source: 'routine',
    createdAt: nowISO(),
    updatedAt: nowISO()
  };
  state.activities.push(activity);
  r.positions[pos].pickIds = r.positions[pos].pickIds || [];
  r.positions[pos].pickIds.push(activity.id);
  r.updatedAt = nowISO();
  input.value = '';
  saveState();
  renderRoutineEditor();
  if (r.id === state.activeRoutineId) renderRoutine();
  toast('Pick added.');
}

function handleDelegatedKeydown(e) {
  const t = e.target;
  if (!t || e.key !== 'Enter') return;
  if (t.dataset.action === 'direct-add-input') {
    e.preventDefault();
    addArrayTextFromInput(t);
    return;
  }
  if (t.dataset.action === 'direct-add-pick-input') {
    e.preventDefault();
    addPickTextFromInput(t);
    return;
  }
}

function handleDelegatedChange(e) {
  const t = e.target;
  if (t.dataset.action === 'toggle-plan') {
    const cycle = ensureActiveCycle();
    const p = cycle.planned.find(x=>x.id===t.dataset.id);
    if (p) { p.completed = t.checked; p.completedAt = t.checked ? nowISO() : null; saveState(); renderJournal(); }
    return;
  }
  if (t.dataset.action === 'set-position-type') {
    const r = getRoutine(t.dataset.routine); if (!r) return;
    const pos = r.positions[Number(t.dataset.pos)];
    if (!pos) return;
    const newType = t.value === 'rotating' ? 'rotating' : 'static';
    if (pos.type === newType) return;
    pos.type = newType;
    if (newType === 'rotating') {
      pos.activityIds = Array.isArray(pos.activityIds) ? pos.activityIds : [];
      if (!pos.label) pos.label = pos.name || 'Rotation';
    } else {
      if (!pos.label && pos.activityIds && pos.activityIds[0]) {
        const a = getActivity(pos.activityIds[0]);
        if (a) pos.label = a.name;
      }
      if (typeof pos.activityId === 'undefined') pos.activityId = (pos.activityIds && pos.activityIds[0]) || null;
    }
    r.updatedAt = nowISO(); saveState(); render(); toast('Position type updated.');
    return;
  }
  // static field edits handled on input
}

function handleDelegatedInput(e) {
  const t = e.target;
  if (t.dataset.action === 'set-static-field') {
    const r = getRoutine(t.dataset.routine); if (!r) return;
    const pos = r.positions[Number(t.dataset.pos)];
    pos[t.dataset.field] = t.value;
    r.updatedAt = nowISO(); saveState();
    // update routine view if editing active routine
    if (r.id === state.activeRoutineId) renderRoutine();
    return;
  }
  if (t.dataset.action === 'set-rotating-label') {
    const r = getRoutine(t.dataset.routine); if (!r) return;
    r.positions[Number(t.dataset.pos)].label = t.value;
    r.updatedAt = nowISO(); saveState(); if (r.id===state.activeRoutineId) renderRoutine();
    return;
  }
  if (t.dataset.action === 'set-array-item-name') {
    const r = getRoutine(t.dataset.routine); if (!r) return;
    const pos = r.positions[Number(t.dataset.pos)];
    const actId = (pos.activityIds || [])[Number(t.dataset.index)];
    const a = actId ? getActivity(actId) : null;
    if (!a) return;
    a.name = t.value;
    a.updatedAt = nowISO();
    r.updatedAt = nowISO();
    saveState();
    if (r.id === state.activeRoutineId) renderRoutine();
    return;
  }
  if (t.dataset.action === 'set-pick-item-name') {
    const r = getRoutine(t.dataset.routine); if (!r) return;
    const pos = r.positions[Number(t.dataset.pos)];
    const actId = (pos.pickIds || [])[Number(t.dataset.index)];
    const a = actId ? getActivity(actId) : null;
    if (!a) return;
    a.name = t.value;
    a.updatedAt = nowISO();
    r.updatedAt = nowISO();
    saveState();
    if (r.id === state.activeRoutineId) renderRoutine();
    return;
  }
}

function showLocationPicker() {
  openDialog({
    title: 'Choose location',
    bodyHTML: `<div class="manage-list">${state.locations.map(l => `
      <button type="button" class="manage-item" data-pick-location="${l.id}" style="cursor:pointer;text-align:left;width:100%;">
        <div class="manage-main"><div class="manage-title">${escapeHtml(l.name)}</div><div class="manage-sub">${(state.routines.filter(r=>r.locationId===l.id).length)} routine(s)</div></div>
        ${l.id===state.activeLocationId?'<span class="pill">Active</span>':''}
      </button>`).join('')}</div>`,
    actionsHTML: `<button type="button" class="secondary-btn" id="dlg-cancel">Close</button><button type="button" class="primary-btn" id="dlg-manage-locs">Manage locations</button>`
  });
  $('dlg-cancel').onclick = closeDialog;
  $('dlg-manage-locs').onclick = () => { closeDialog(); showView('locations'); };
  qsa('[data-pick-location]').forEach(btn => btn.addEventListener('click', () => { selectLocation(btn.dataset.pickLocation); closeDialog(); showView('routine'); }));
}
function showRoutinePicker() {
  const loc = getActiveLocation();
  const routines = state.routines.filter(r=>r.locationId===loc?.id);
  openDialog({
    title: `Routines · ${loc?.name||''}`,
    bodyHTML: routines.length ? `<div class="manage-list">${routines.map(r => `
      <button type="button" class="manage-item" data-pick-routine="${r.id}" style="cursor:pointer;text-align:left;width:100%;">
        <div class="manage-main"><div class="manage-title">${escapeHtml(r.name)}</div><div class="manage-sub">Position ${getRoutineState(r.id).currentPosition} · Pos2 ${getRoutineState(r.id).pos2Index+1} · Pos3 ${getRoutineState(r.id).pos3Index+1}</div></div>
        ${r.id===state.activeRoutineId?'<span class="pill">Active</span>':''}
      </button>`).join('')}</div>` : `<div class="empty-state">No routines for this location yet.</div>`,
    actionsHTML: `<button type="button" class="secondary-btn" id="dlg-cancel">Close</button><button type="button" class="primary-btn" id="dlg-manage-routines">Manage routines</button>`
  });
  $('dlg-cancel').onclick = closeDialog;
  $('dlg-manage-routines').onclick = () => { closeDialog(); state.ui.routineEditorLocationId = state.activeLocationId; showView('routine-editor'); renderRoutineEditor(); };
  qsa('[data-pick-routine]').forEach(btn => btn.addEventListener('click', () => { setActiveRoutine(btn.dataset.pickRoutine); closeDialog(); showView('routine'); }));
}

function rollR1() {
  const cats = getR1Categories();
  const cat = cats.find(c=>c.name===state.ui.r1Category) || cats[0];
  if (cat.music) {
    // roll all music generators
    Object.entries(R1_MUSIC).forEach(([k,list]) => {
      const val = list[Math.floor(Math.random()*list.length)];
      const el = document.getElementById(`r1-music-${cssId(k)}`);
      if (el) el.innerHTML = sanitizeSeedHtml(val);
    });
    $('r1-result').innerHTML = 'Rolled all music generators.';
    return;
  }
  const val = cat.items[Math.floor(Math.random()*cat.items.length)];
  $('r1-result').innerHTML = sanitizeSeedHtml(val);
}
function rollLR() {
  const cats = getLRCategories();
  const cat = cats.find(c=>c.name===state.ui.lrCategory) || cats[0];
  const items = cat.items || [];
  if (!items.length) { $('lr-result').textContent = 'No items in this category.'; return; }
  const val = items[Math.floor(Math.random()*items.length)];
  $('lr-result').innerHTML = sanitizeSeedHtml(val);
}
function exportData() {
  const payload = { exportedAt: nowISO(), app: APP_NAME, version: 1, state };
  downloadJSON(`routines-backup-${new Date().toISOString().slice(0,10)}.json`, payload);
  toast('Backup exported.');
}
async function importData(e) {
  const file = e.target.files && e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    const next = parsed.state || parsed;
    if (!next || !Array.isArray(next.locations) || !Array.isArray(next.routines)) throw new Error('Invalid backup file.');
    const ok = await confirmDialog({ title:'Import backup?', message:'This will replace the current local data on this device with the imported backup. Export first if needed.', confirmLabel:'Import', danger:true });
    if (!ok) return;
    state = migrateState(next);
    ensureActiveCycle();
    saveState(); render(); toast('Backup imported.');
  } catch (err) {
    console.error(err);
    toast('Import failed: invalid file.');
  }
}
async function resetData() {
  const ok = await confirmDialog({ title:'Reset local data?', message:'This will erase all local Routines data on this device and restore the default seed setup. Export a backup first if you need to keep anything.', confirmLabel:'Reset data', danger:true });
  if (!ok) return;
  state = defaultState();
  ensureActiveCycle();
  saveState(); render(); showView('routine'); toast('Data reset.');
}

export function boot() {
  wireEvents();
  render();
  showView('routine');
  // Ensure active cycle exists (safety)
  ensureActiveCycle();
  saveState();
}
