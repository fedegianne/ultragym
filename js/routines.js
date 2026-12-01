// Routine plans are independent of logged sets. Active workouts own a snapshot.
import { id } from "./model.js";
export const newRoutine = () => ({
  id: id(),
  name: "",
  days: [],
  builtin: false,
});
export const newDay = (name = "") => ({ id: id(), name, exercises: [] });
export const newTarget = (exerciseId) => ({ exerciseId, sets: 3, target: "" });
export function suggestedDay(routine, progress) {
  const index =
    progress?.routineId === routine.id
      ? routine.days.findIndex((d) => d.id === progress.dayId)
      : -1;
  return index < 0
    ? null
    : {
        last: routine.days[index],
        next: routine.days[(index + 1) % routine.days.length],
      };
}
export function snapshot(routine, day) {
  return {
    routineId: routine.id,
    dayId: day.id,
    name: routine.name,
    dayName: day.name,
    exercises: structuredClone(day.exercises),
    currentId: day.exercises[0]?.exerciseId ?? null,
    anchorId: day.exercises[0]?.exerciseId ?? null,
    offer: false,
  };
}
export const completedSets = (workout, exerciseId) =>
  workout.exercises.find((e) => e.exerciseId === exerciseId)?.sets.length || 0;
export const targetFor = (workout, exerciseId) =>
  workout?.routine?.exercises.find((e) => e.exerciseId === exerciseId);
export const remainingExercises = (workout) =>
  workout?.routine?.exercises.filter(
    (e) => completedSets(workout, e.exerciseId) < e.sets,
  ) || [];
export function nextTarget(workout) {
  const r = workout.routine;
  const i = r.exercises.findIndex((e) => e.exerciseId === r.anchorId);
  return r.exercises[i + 1] || null;
}
export function recordCompletion(state, workout) {
  if (!workout.routine) return;
  const { routineId, dayId } = workout.routine;
  state.routineProgress = state.routines.some(
    (r) => r.id === routineId && r.days.some((d) => d.id === dayId),
  )
    ? { routineId, dayId }
    : null;
}
export function hasExerciseReference(state, exerciseId) {
  return (
    state.routines.some((r) =>
      r.days.some((d) => d.exercises.some((e) => e.exerciseId === exerciseId)),
    ) ||
    state.workouts.some((w) =>
      w.routine?.exercises.some((e) => e.exerciseId === exerciseId),
    )
  );
}
export function updateExerciseReferences(state, from, to = null) {
  const update = (entries) => {
    const result = [];
    for (const e of entries) {
      if (e.exerciseId === from && !to) continue;
      if (e.exerciseId === from) e.exerciseId = to;
      if (!result.some((x) => x.exerciseId === e.exerciseId)) result.push(e);
    }
    return result;
  };
  for (const r of state.routines)
    for (const d of r.days) d.exercises = update(d.exercises);
  for (const w of state.workouts)
    if (w.routine) {
      const r = w.routine;
      if (
        !r.exercises.some((e) => e.exerciseId === from) &&
        r.currentId !== from &&
        r.anchorId !== from
      )
        continue;
      r.exercises = update(r.exercises);
      for (const key of ["currentId", "anchorId"])
        if (r[key] === from) r[key] = to;
      if (!r.anchorId || !r.exercises.some((e) => e.exerciseId === r.anchorId))
        r.anchorId = r.exercises[0]?.exerciseId ?? null;
      if (!r.currentId) r.currentId = r.anchorId;
      r.offer = false;
    }
}
