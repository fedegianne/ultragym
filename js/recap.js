// Read-only historical comparisons. Routine progress is intentionally irrelevant.
import { hasWeight, hasReps, hasTime, hasDistance } from "./model.js";
const order = (a, b) =>
  a.date.localeCompare(b.date) || (a.startedAt || 0) - (b.startedAt || 0);
export const priorWorkouts = (state, w) =>
  state.workouts
    .filter((x) => x.id !== w.id && x.status === "finished" && order(x, w) < 0)
    .sort((a, b) => order(b, a));
export const routineReference = (prior, w) =>
  w.routine
    ? prior.find(
        (x) =>
          x.routine?.routineId === w.routine.routineId &&
          x.routine?.dayId === w.routine.dayId,
      ) || null
    : null;
const setsOf = (w, id) =>
  w?.exercises.find((e) => e.exerciseId === id)?.sets || [];
export const exerciseReference = (prior, same, id) =>
  setsOf(same, id).length
    ? same
    : prior.find((x) => setsOf(x, id).length) || null;
export function setKeys(type) {
  return [
    ...(hasWeight(type) ? ["weight"] : []),
    ...(hasReps(type) ? ["reps"] : []),
    ...(hasTime(type) ? ["seconds"] : []),
    ...(hasDistance(type) ? ["distance"] : []),
  ];
}
export function metricKeys(type) {
  return [
    ["sets", "Sets"],
    ...(hasReps(type) ? [["reps", "Total reps"]] : []),
    ...(hasWeight(type)
      ? [
          ["top", "Max weight"],
          ["volume", "Volume"],
        ]
      : []),
    ...(type === "weight" ? [["rm", "Est. 1RM"]] : []),
    ...(type === "bw" ? [["bestReps", "Best set"]] : []),
    ...(hasTime(type)
      ? [
          ["seconds", "Total time"],
          ["bestTime", "Best time"],
        ]
      : []),
    ...(hasDistance(type)
      ? [
          ["distance", "Total distance"],
          ["bestDistance", "Best distance"],
        ]
      : []),
  ];
}
export const sameSets = (a, b, type) =>
  a.length === b.length &&
  a.every((s, i) => setKeys(type).every((k) => s[k] === b[i][k]));
export function personalRecords(prior, ex, sets) {
  const history = prior.flatMap((w) => setsOf(w, ex.id));
  if (!history.length) return [];
  const key = hasReps(ex.type)
    ? "reps"
    : hasTime(ex.type)
      ? "seconds"
      : "distance";
  const group = (s) =>
    ex.type === "weight" ? s.reps : hasWeight(ex.type) ? s.weight : 0;
  const score = (s) => (ex.type === "weight" ? s.weight : s[key]);
  const best = new Map(),
    old = new Map();
  for (const s of history)
    old.set(group(s), Math.max(old.get(group(s)) ?? -Infinity, score(s)));
  for (const s of sets)
    if (!best.has(group(s)) || score(s) > score(best.get(group(s))))
      best.set(group(s), s);
  return [...best.values()].filter(
    (s) => score(s) > (old.get(group(s)) ?? -Infinity),
  );
}
