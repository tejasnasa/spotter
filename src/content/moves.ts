export type Level = "starter" | "easy" | "steady";
export type Place = "bedroom" | "living_room" | "desk";
export type MoveUnit = "reps" | "seconds";
export type MoveGroup = "legs" | "push_hold" | "whole_body";

export interface MoveDefinition {
  id: string;
  name: string;
  group: MoveGroup;
  cue: string;
  easierVersion: string;
  unit: MoveUnit;
  targets: Record<Level, number>;
  secondsPerRep: number;
  places: Place[];
}

export const MOVES: MoveDefinition[] = [
  {
    id: "chair_sit_stand",
    name: "Chair sit-to-stand",
    group: "legs",
    cue: "Feet flat, stand up smoothly and sit back down with control.",
    easierVersion: "Use your hands lightly on the armrests to help stand.",
    unit: "reps",
    targets: { starter: 6, easy: 8, steady: 12 },
    secondsPerRep: 4,
    places: ["bedroom", "living_room", "desk"],
  },
  {
    id: "squat",
    name: "Bodyweight squat",
    group: "legs",
    cue: "Hips back, chest relaxed, go only as low as feels steady.",
    easierVersion: "Half squat or touch a chair behind you.",
    unit: "reps",
    targets: { starter: 6, easy: 10, steady: 14 },
    secondsPerRep: 3.5,
    places: ["bedroom", "living_room"],
  },
  {
    id: "reverse_lunge",
    name: "Reverse lunge",
    group: "legs",
    cue: "Step one foot back softly, tap or hover the knee, return.",
    easierVersion: "Hold a wall or desk for balance and step shorter.",
    unit: "reps",
    targets: { starter: 6, easy: 8, steady: 12 },
    secondsPerRep: 4,
    places: ["bedroom", "living_room"],
  },
  {
    id: "calf_raise",
    name: "Calf raise",
    group: "legs",
    cue: "Rise onto the balls of your feet, pause a beat, lower slowly.",
    easierVersion: "Lightly touch a wall or chair back for balance.",
    unit: "reps",
    targets: { starter: 10, easy: 14, steady: 18 },
    secondsPerRep: 2.5,
    places: ["bedroom", "living_room", "desk"],
  },
  {
    id: "wall_pushup",
    name: "Wall push-up",
    group: "push_hold",
    cue: "Hands shoulder-width on the wall, bend elbows, press back.",
    easierVersion: "Stand a little closer to the wall.",
    unit: "reps",
    targets: { starter: 6, easy: 10, steady: 14 },
    secondsPerRep: 3.5,
    places: ["bedroom", "living_room", "desk"],
  },
  {
    id: "knee_pushup",
    name: "Knee push-up",
    group: "push_hold",
    cue: "Knees down, straight line from head to knees, lower gently.",
    easierVersion: "Switch to wall push-ups or do half range.",
    unit: "reps",
    targets: { starter: 5, easy: 8, steady: 12 },
    secondsPerRep: 4,
    places: ["bedroom", "living_room"],
  },
  {
    id: "floor_pushup",
    name: "Floor push-up",
    group: "push_hold",
    cue: "Steady core, elbows at a soft angle, press the floor away.",
    easierVersion: "Drop knees to the floor or use a sturdy desk edge.",
    unit: "reps",
    targets: { starter: 4, easy: 6, steady: 10 },
    secondsPerRep: 4,
    places: ["bedroom", "living_room"],
  },
  {
    id: "forearm_plank",
    name: "Forearm plank",
    group: "push_hold",
    cue: "Elbows under shoulders, breathe steadily, keep hips level.",
    easierVersion: "Rest your knees on the floor during the hold.",
    unit: "seconds",
    targets: { starter: 15, easy: 24, steady: 36 },
    secondsPerRep: 1,
    places: ["bedroom", "living_room"],
  },
  {
    id: "march_in_place",
    name: "March in place",
    group: "whole_body",
    cue: "Lift one knee at a time at a relaxed, steady rhythm.",
    easierVersion: "Keep knees lower and swing arms gently.",
    unit: "seconds",
    targets: { starter: 30, easy: 45, steady: 60 },
    secondsPerRep: 1,
    places: ["bedroom", "living_room", "desk"],
  },
  {
    id: "step_jack",
    name: "Step jack",
    group: "whole_body",
    cue: "Step one foot out while raising arms, no jumping needed.",
    easierVersion: "Keep arms at shoulder height or slower pace.",
    unit: "reps",
    targets: { starter: 10, easy: 14, steady: 20 },
    secondsPerRep: 2.5,
    places: ["bedroom", "living_room"],
  },
  {
    id: "glute_bridge",
    name: "Glute bridge",
    group: "whole_body",
    cue: "Lie on your back, feet flat, lift hips gently and lower.",
    easierVersion: "Smaller lift and pause at the bottom each rep.",
    unit: "reps",
    targets: { starter: 8, easy: 12, steady: 15 },
    secondsPerRep: 3.5,
    places: ["bedroom", "living_room"],
  },
  {
    id: "standing_side_reach",
    name: "Standing side reach",
    group: "whole_body",
    cue: "Reach one arm overhead and lean softly to the side, alternate.",
    easierVersion: "Do it seated on a chair with smaller reaches.",
    unit: "reps",
    targets: { starter: 8, easy: 12, steady: 16 },
    secondsPerRep: 3,
    places: ["bedroom", "living_room", "desk"],
  },
];

export const MOVES_BY_ID: Record<string, MoveDefinition> = Object.fromEntries(
  MOVES.map((m) => [m.id, m]),
);

export function getAllowedMoves(place: Place): MoveDefinition[] {
  return MOVES.filter((m) => m.places.includes(place));
}

export function estimateMoveSeconds(move: MoveDefinition, target: number): number {
  return Math.ceil(target * move.secondsPerRep);
}

/**
 * Timed moves count 1 rep equivalent every 3 seconds.
 */
export function effectiveTarget(move: MoveDefinition, target: number): number {
  return move.unit === "seconds" ? Math.max(1, Math.round(target / 3)) : target;
}
