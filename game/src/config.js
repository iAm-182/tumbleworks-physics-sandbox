// TUMBLEWORKS — shared tuning constants for the physics sandbox.
// One clear job: every number the engine, parts and renderer agree on lives here.
export const WORLD = {
  width: 1280,
  height: 800,
  gravity: 1500,          // px / s^2, earthy and readable on screen
  substeps: 3,            // verlet substeps per rendered frame
  constraintIterations: 24,
  airDrag: 0.999,
  maxParticles: 900,
  maxConstraints: 1400,
};

export const MATERIALS = {
  wood:  { breakStrain: 0.22, color: '#b5773a', dark: '#8a5424', light: '#d99a55', density: 1.0 },
  steel: { breakStrain: 0.55, color: '#7d8aa0', dark: '#55627a', light: '#a8b6cc', density: 1.6 },
  rope:  { breakStrain: 0.45, color: '#c9a86a', dark: '#9c7c46', light: '#e0c48d', density: 0.4 },
  spring:{ breakStrain: 0.9,  color: '#e0655a', dark: '#a83e35', light: '#f28a7e', density: 0.7 },
  ball:  { breakStrain: 1.0,  color: '#e8b23a', dark: '#b57f1d', light: '#ffd66e', density: 1.2 },
  crate: { breakStrain: 0.3,  color: '#a06b35', dark: '#7a4e22', light: '#c08a4e', density: 1.0 },
};

export const TOOLS = [
  { id: 'grab',    key: '1', label: 'Grab',    hint: 'Drag parts around' },
  { id: 'plank',   key: '2', label: 'Plank',   hint: 'Wood beam — drag to place' },
  { id: 'beam',    key: '3', label: 'Beam',    hint: 'Steel beam — strong' },
  { id: 'ball',    key: '4', label: 'Ball',    hint: 'Heavy boulder' },
  { id: 'crate',   key: '5', label: 'Crate',   hint: 'Stackable box' },
  { id: 'wheel',   key: '6', label: 'Wheel',   hint: 'Rolls — build vehicles' },
  { id: 'rope',    key: '7', label: 'Rope',    hint: 'Drag between two points' },
  { id: 'spring',  key: '8', label: 'Spring',  hint: 'Bouncy connector' },
  { id: 'wreck',   key: '9', label: 'Wrecker', hint: 'Swinging wrecking ball' },
  { id: 'erase',   key: '0', label: 'Erase',   hint: 'Click a part to remove it' },
];

export const CHALLENGES = [
  { id: 'tower',  name: 'Topple the Tower', desc: 'Knock all 3 stars off the tower' },
  { id: 'bridge', name: 'Bridge the Gap',  desc: 'Span the gap so the cart rolls across' },
  { id: 'free',   name: 'Free Build',      desc: 'Build anything. Break everything.' },
];
