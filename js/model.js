export const TYPES = {
  weight: "Weight × reps",
  bw: "Bodyweight × reps",
  time: "Time",
  weighttime: "Weight × time",
  distance: "Distance",
  weightdistance: "Weight × distance",
};
export const MUSCLES = [
  "Chest",
  "Back",
  "Shoulders",
  "Triceps",
  "Biceps",
  "Forearms",
  "Quadriceps",
  "Hamstrings",
  "Glutes",
  "Calves",
  "Abdominals",
  "Traps",
  "Lower back",
  "Adductors",
  "Abductors",
];
export const BUILTIN_GEAR = [
  { id: "belt", name: "Belt" },
  { id: "straps", name: "Straps" },
  { id: "wraps", name: "Wrist wraps" },
];
export const id = () => crypto.randomUUID();
export const day = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const date = (s) => new Date(`${s}T12:00:00`);
const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});
export const dateLabel = (s) => dateFormatter.format(date(s));
export const isDay = (s) =>
  typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && day(date(s)) === s;
export const durationText = (s) =>
  `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
const numberFormatters = new Map();
export function num(v, digits = 2) {
  if (!Number.isFinite(v)) return "—";
  if (!numberFormatters.has(digits))
    numberFormatters.set(
      digits,
      new Intl.NumberFormat("en-GB", { maximumFractionDigits: digits }),
    );
  return numberFormatters.get(digits).format(v);
}
export const massFactor = (settings) =>
  settings.unit === "lb" ? 0.45359237 : 1;
export const distanceFactor = (settings) =>
  settings.distanceUnit === "ft" ? 0.3048 : 1;
export const displayMass = (v, s) => v / massFactor(s);
export const displayDistance = (v, s) => v / distanceFactor(s);
export const inputMass = (v, s) => v * massFactor(s);
export const inputDistance = (v, s) => v * distanceFactor(s);
export const hasWeight = (type) =>
  ["weight", "weighttime", "weightdistance"].includes(type);
export const hasReps = (type) => ["weight", "bw"].includes(type);
export const hasTime = (type) => ["time", "weighttime"].includes(type);
export const hasDistance = (type) =>
  ["distance", "weightdistance"].includes(type);
export const defaults = () => ({
  version: 1,
  exercises: [],
  workouts: [],
  routines: [],
  routineProgress: null,
  bodyweights: [],
  activeId: null,
  settings: {
    theme: "auto",
    unit: "kg",
    distanceUnit: "m",
    formula: "epley",
    maxReps: 10,
    increment: 2.5,
    rest: 180,
    restSound: true,
    restAudioMode: "mix",
    restVibration: false,
    restVisual: true,
    muscles: [...MUSCLES],
    gear: BUILTIN_GEAR.map((g) => ({ ...g, archived: false })),
  },
  timer: { deadline: null, duration: 180 },
});
export function newExercise(name, type = "weight") {
  return {
    id: id(),
    name,
    type,
    includesBw: false,
    muscles: [],
    notes: "",
    favourite: false,
    archived: false,
  };
}
// Remove all references together so saved backups remain valid.
export function deleteExercise(state, exerciseId) {
  if (!state.exercises.some((e) => e.id === exerciseId)) return false;
  for (const w of state.workouts) {
    w.exercises = w.exercises.filter((e) => e.exerciseId !== exerciseId);
  }
  state.exercises = state.exercises.filter((e) => e.id !== exerciseId);
  return true;
}
export function newWorkout(d = day()) {
  return {
    id: id(),
    date: d,
    startedAt: Date.now(),
    finishedAt: null,
    status: "active",
    notes: "",
    exercises: [],
    program: null,
  };
}
export function bodyweightAt(state, d) {
  let best = null;
  for (const b of state.bodyweights) {
    if (b.date <= d && (!best || b.date > best.date)) best = b;
  }
  return best;
}
// Transient indexes: built from current data, never stored in a backup.
export function bodyweightIndex(state) {
  return [...state.bodyweights].sort((a, b) => a.date.localeCompare(b.date));
}
export function indexedBodyweightAt(sorted, d) {
  let lo = 0,
    hi = sorted.length;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (sorted[mid].date <= d) lo = mid + 1;
    else hi = mid;
  }
  return lo ? sorted[lo - 1] : null;
}
export function exerciseIndex(state) {
  const byExercise = new Map();
  for (const workout of state.workouts) {
    for (const entry of workout.exercises) {
      if (!entry.sets.length) continue;
      if (!byExercise.has(entry.exerciseId))
        byExercise.set(entry.exerciseId, []);
      byExercise.get(entry.exerciseId).push({ workout, entry });
    }
  }
  return byExercise;
}
export function estimated(set, ex, bw, settings) {
  if (
    ex.type !== "weight" ||
    !Number.isInteger(set.reps) ||
    set.reps < 1 ||
    set.reps > settings.maxReps
  )
    return null;
  if (set.reps === 1) return set.weight;
  if (ex.includesBw && !(bw > 0)) return null;
  const base = ex.includesBw ? bw : 0;
  const w = set.weight + base;
  const r = set.reps;
  const result =
    settings.formula === "brzycki" ? (36 * w) / (37 - r) : w * (1 + r / 30);
  return result - base;
}
export function setVolume(set, ex) {
  if (ex.type === "weight") return set.weight * set.reps;
  if (ex.type === "weighttime") return set.weight * set.seconds;
  if (ex.type === "weightdistance") return set.weight * set.distance;
  return null;
}
export function stats(sets, ex, bw, settings) {
  const rms = sets
    .map((s) => estimated(s, ex, bw, settings))
    .filter(Number.isFinite);
  const weights = sets.map((s) => s.weight).filter(Number.isFinite);
  const volumes = sets.map((s) => setVolume(s, ex)).filter(Number.isFinite);
  return {
    sets: sets.length,
    reps: sets.reduce((a, s) => a + (s.reps || 0), 0),
    seconds: sets.reduce((a, s) => a + (s.seconds || 0), 0),
    distance: sets.reduce((a, s) => a + (s.distance || 0), 0),
    volume: volumes.length ? volumes.reduce((a, v) => a + v, 0) : null,
    rm: rms.length ? Math.max(...rms) : null,
    top: weights.length ? Math.max(...weights) : null,
    bestReps: sets.length ? Math.max(...sets.map((s) => s.reps || 0)) : null,
    bestTime: sets.length ? Math.max(...sets.map((s) => s.seconds || 0)) : null,
    bestDistance: sets.length
      ? Math.max(...sets.map((s) => s.distance || 0))
      : null,
  };
}
export function sessions(
  state,
  exId,
  {
    includeActive = false,
    gear = {},
    includeBodyweight = true,
    index = null,
    bwIndex = null,
  } = {},
) {
  const candidates = index
    ? index.get(exId) || []
    : state.workouts.flatMap((workout) => {
        const entry = workout.exercises.find((e) => e.exerciseId === exId);
        return entry ? [{ workout, entry }] : [];
      });
  const filters = Object.entries(gear).filter(([, v]) => v !== "any");
  const weights = includeBodyweight
    ? (bwIndex ?? bodyweightIndex(state))
    : null;
  const result = [];
  for (const { workout, entry } of candidates) {
    if (!includeActive && workout.status !== "finished") continue;
    const sets = filters.length
      ? entry.sets.filter((s) =>
          filters.every(
            ([k, v]) =>
              Array.isArray(s.gear) &&
              (v === "with" ? s.gear.includes(k) : !s.gear.includes(k)),
          ),
        )
      : entry.sets.slice();
    if (!sets.length) continue;
    const bw = weights ? indexedBodyweightAt(weights, workout.date) : null;
    result.push({
      workout,
      entry,
      sets,
      bw: bw?.weight ?? null,
      bwDate: bw?.date ?? null,
    });
  }
  return result.sort(
    (a, b) =>
      a.workout.date.localeCompare(b.workout.date) ||
      a.workout.startedAt - b.workout.startedAt,
  );
}
export function cutoff(range, today = day()) {
  if (range === "all") return "0000-00-00";
  const d = date(today),
    n = Number(range),
    original = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() - n);
  d.setDate(
    Math.min(
      original,
      new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(),
    ),
  );
  return day(d);
}
export function records(state, ex, opts = {}) {
  const since = cutoff(opts.range || "all");
  const all = sessions(state, ex.id, {
    ...opts,
    includeBodyweight: !!ex.includesBw,
  }).filter((s) => s.workout.date >= since);
  const reps = new Map();
  let best = null,
    peak = null;
  for (const session of all)
    for (const set of session.sets) {
      const item = {
        set,
        session,
        rm: estimated(set, ex, session.bw, state.settings),
      };
      if (Number.isFinite(item.rm) && (!best || item.rm > best.rm)) best = item;
      const score =
        ex.type === "bw"
          ? set.reps
          : hasTime(ex.type)
            ? set.seconds
            : hasDistance(ex.type)
              ? set.distance
              : set.weight;
      if (!peak || score > peak.score) peak = { ...item, score };
      if (hasReps(ex.type)) {
        const existing = reps.get(set.reps);
        if (!existing || (set.weight ?? 0) > (existing.set.weight ?? 0))
          reps.set(set.reps, item);
      }
    }
  return {
    all,
    best,
    peak,
    reps: [...reps.entries()].sort((a, b) => a[0] - b[0]).map(([, v]) => v),
  };
}
export function formatSet(s, ex, settings) {
  const w = hasWeight(ex.type)
    ? `${num(displayMass(s.weight, settings))} ${settings.unit}`
    : "";
  const q = hasReps(ex.type)
    ? `${s.reps} reps`
    : hasTime(ex.type)
      ? durationText(s.seconds)
      : `${num(displayDistance(s.distance, settings), 1)} ${settings.distanceUnit}`;
  return [w, q].filter(Boolean).join(" × ");
}
export function validate(raw) {
  const fail = () => {
    throw new Error("Invalid or unsupported UltraGYM backup.");
  };
  if (
    !raw ||
    raw.version !== 1 ||
    !Array.isArray(raw.exercises) ||
    !Array.isArray(raw.workouts) ||
    !Array.isArray(raw.bodyweights) ||
    !raw.settings
  )
    fail();
  const d = defaults();
  const s = { ...d.settings, ...raw.settings };
  for (const key of ["restSound", "restVibration", "restVisual"]) {
    if (typeof s[key] !== "boolean") s[key] = d.settings[key];
  }
  if (!["mix", "media"].includes(s.restAudioMode))
    s.restAudioMode = d.settings.restAudioMode;
  if (
    !["auto", "light", "dark"].includes(s.theme) ||
    !["kg", "lb"].includes(s.unit) ||
    !["m", "ft"].includes(s.distanceUnit) ||
    !["epley", "brzycki"].includes(s.formula) ||
    !Number.isInteger(s.maxReps) ||
    s.maxReps < 1 ||
    s.maxReps > 30 ||
    !Number.isFinite(s.increment) ||
    s.increment <= 0 ||
    !Number.isInteger(s.rest) ||
    s.rest < 1 ||
    s.rest > 5999 ||
    !Array.isArray(s.gear)
  )
    fail();
  if (
    !Array.isArray(s.muscles) ||
    s.muscles.some((m) => typeof m !== "string" || !m.trim())
  )
    fail();
  s.muscles = [...new Set(s.muscles)];
  const gearIds = new Set();
  for (const g of s.gear) {
    if (
      !g ||
      typeof g.id !== "string" ||
      typeof g.name !== "string" ||
      !g.name.trim() ||
      gearIds.has(g.id)
    )
      fail();
    gearIds.add(g.id);
  }
  for (const g of BUILTIN_GEAR) {
    const old = s.gear.find((x) => x.id === g.id);
    if (old) Object.assign(old, g, { archived: false });
    else s.gear.unshift({ ...g, archived: false });
  }
  const exs = new Map(),
    names = new Set();
  for (const e of raw.exercises) {
    if (
      !e ||
      typeof e.id !== "string" ||
      exs.has(e.id) ||
      typeof e.name !== "string" ||
      !e.name.trim() ||
      names.has(e.name.trim().toLowerCase()) ||
      !Object.hasOwn(TYPES, e.type)
    )
      fail();
    exs.set(e.id, e);
    names.add(e.name.trim().toLowerCase());
    e.muscles = Array.isArray(e.muscles)
      ? e.muscles.filter((m) => s.muscles.includes(m)).slice(0, 2)
      : [];
    e.notes = typeof e.notes === "string" ? e.notes : "";
  }
  const workIds = new Set(),
    setIds = new Set();
  for (const w of raw.workouts) {
    if (
      !w ||
      typeof w.id !== "string" ||
      workIds.has(w.id) ||
      !isDay(w.date) ||
      !Number.isFinite(w.startedAt) ||
      !["active", "finished"].includes(w.status) ||
      !Array.isArray(w.exercises)
    )
      fail();
    workIds.add(w.id);
    const seen = new Set();
    for (const entry of w.exercises) {
      const e = exs.get(entry?.exerciseId);
      if (!e || seen.has(e.id) || !Array.isArray(entry.sets)) fail();
      seen.add(e.id);
      for (const x of entry.sets) {
        if (
          !x ||
          typeof x.id !== "string" ||
          setIds.has(x.id) ||
          !Number.isFinite(x.at)
        )
          fail();
        setIds.add(x.id);
        if (hasWeight(e.type) && (!Number.isFinite(x.weight) || x.weight < 0))
          fail();
        if (hasReps(e.type) && (!Number.isInteger(x.reps) || x.reps < 1))
          fail();
        if (hasTime(e.type) && (!Number.isInteger(x.seconds) || x.seconds < 1))
          fail();
        if (
          hasDistance(e.type) &&
          (!Number.isFinite(x.distance) || x.distance <= 0)
        )
          fail();
        if (
          x.gear != null &&
          (!Array.isArray(x.gear) || x.gear.some((g) => typeof g !== "string"))
        )
          fail();
        if (
          x.effort != null &&
          (!["RPE", "RIR"].includes(x.effort.type) ||
            !Number.isFinite(x.effort.value) ||
            x.effort.value < 0 ||
            (x.effort.type === "RPE" &&
              (x.effort.value < 1 || x.effort.value > 10)) ||
            (x.effort.type === "RIR" && !Number.isInteger(x.effort.value)))
        )
          fail();
      }
    }
  }
  const dates = new Set();
  for (const b of raw.bodyweights) {
    if (
      !b ||
      !isDay(b.date) ||
      dates.has(b.date) ||
      !Number.isFinite(b.weight) ||
      b.weight <= 0
    )
      fail();
    dates.add(b.date);
  }
  const active = raw.workouts.filter((w) => w.status === "active");
  if (
    active.length > 1 ||
    (active.length === 1 && raw.activeId !== active[0].id) ||
    (!active.length && raw.activeId != null)
  )
    fail();
  const t = raw.timer || d.timer;
  if (
    !Number.isInteger(t.duration) ||
    t.duration < 1 ||
    t.duration > 5999 ||
    !(t.deadline === null || Number.isFinite(t.deadline))
  )
    fail();
  const routines = raw.routines ?? [];
  if (!Array.isArray(routines)) fail();
  const routineIds = new Set();
  const validateTargets = (entries) => {
    if (!Array.isArray(entries)) fail();
    const seen = new Set();
    for (const e of entries) {
      if (
        !e ||
        !exs.has(e.exerciseId) ||
        seen.has(e.exerciseId) ||
        !Number.isInteger(e.sets) ||
        e.sets < 1 ||
        e.sets > 999 ||
        typeof e.target !== "string" ||
        e.target.length > 60
      )
        fail();
      seen.add(e.exerciseId);
    }
  };
  for (const r of routines) {
    if (
      !r ||
      typeof r.id !== "string" ||
      routineIds.has(r.id) ||
      typeof r.name !== "string" ||
      !r.name.trim() ||
      !Array.isArray(r.days) ||
      typeof r.builtin !== "boolean"
    )
      fail();
    routineIds.add(r.id);
    const dayIds = new Set();
    for (const day of r.days) {
      if (
        !day ||
        typeof day.id !== "string" ||
        dayIds.has(day.id) ||
        typeof day.name !== "string" ||
        !day.name.trim()
      )
        fail();
      dayIds.add(day.id);
      validateTargets(day.exercises);
    }
  }
  for (const w of raw.workouts)
    if (w.routine != null) {
      const r = w.routine;
      if (
        typeof r.routineId !== "string" ||
        typeof r.dayId !== "string" ||
        typeof r.name !== "string" ||
        typeof r.dayName !== "string" ||
        typeof r.offer !== "boolean" ||
        (r.currentId !== null && !exs.has(r.currentId)) ||
        (r.anchorId !== null && !exs.has(r.anchorId))
      )
        fail();
      validateTargets(r.exercises);
    }
  const progress = raw.routineProgress ?? null;
  if (
    progress !== null &&
    (!progress ||
      !routines.some(
        (r) =>
          r.id === progress.routineId &&
          r.days.some((day) => day.id === progress.dayId),
      ))
  )
    fail();
  return {
    ...d,
    ...raw,
    routines,
    routineProgress: progress,
    settings: s,
    timer: t,
  };
}
