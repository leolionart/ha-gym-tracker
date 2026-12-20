/* Gym Tracker: 2D exercise figures drawn from joint angles (no images, transparent background).
   A figure is a side-view stick person plus equipment. Each exercise maps to a motion ("archetype")
   defined by two poses; the markup is plain SVG (SMIL), coloured by the card's CSS. */

const BONE = { torso: 10.5, neck: 4.6, thigh: 9.5, shin: 9, upper: 6.4, fore: 6.4, foot: 3 };
const rad = (a) => (a * Math.PI) / 180;
const at = (p, a, l) => [p[0] + l * Math.cos(rad(a)), p[1] + l * Math.sin(rad(a))];
const f1 = (n) => Math.round(n * 10) / 10;

/* Two-bone inverse kinematics: joint between origin `o` and target `t`; returns [joint, end]. */
function ik(o, t, l1, l2, bend) {
  const dx = t[0] - o[0], dy = t[1] - o[1];
  const dist = Math.min(Math.max(Math.hypot(dx, dy), Math.abs(l1 - l2) + 0.1), l1 + l2 - 0.05);
  const base = Math.atan2(dy, dx);
  const c = Math.max(-1, Math.min(1, (l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist)));
  const a = base + bend * Math.acos(c);
  return [[o[0] + l1 * Math.cos(a), o[1] + l1 * Math.sin(a)], [o[0] + dist * Math.cos(base), o[1] + dist * Math.sin(base)]];
}

/* Arm or leg from either a target (hand/foot, solved with IK) or two absolute angles. */
function limb(origin, p, s, l1, l2, joint, target, a1, a2) {
  // a limb without its own far-side values mirrors the near side
  if (s && [target, "r" + target[0], a1].every((k) => p[k + s] === undefined)) s = "";
  const rel = p["r" + target[0] + s];   // target relative to the shoulder (arms only)
  const tgt = p[target + s] || (rel && [origin[0] + rel[0], origin[1] + rel[1]]);
  // Joints only bend one way: elbows fold the forearm forward (+1), knees fold the shin back (-1);
  // `mir` flips both for a body drawn face-down with its head on the left.
  if (tgt) return ik(origin, tgt, l1, l2, (joint === "elbow" ? 1 : -1) * (p.mir ? -1 : 1));
  const j = at(origin, p[a1 + s], l1);
  return [j, at(j, p[a2 + s], l2)];
}

export function solve(p) {
  const hip = p.hip, sh = at(hip, p.t, BONE.torso), head = at(sh, p.t + (p.hd || 0), BONE.neck);
  const side = (s) => {
    const [knee, ankle] = limb(hip, p, s, BONE.thigh, BONE.shin, "knee", "foot", "th", "sh");
    const [elbow, hand] = limb(sh, p, s, BONE.upper, BONE.fore, "elbow", "hand", "ua", "fa");
    // foot points forward: perpendicular to the shin, unless a foot angle is given
    const toe = at(ankle, p["fo" + s] ?? Math.atan2(ankle[1] - knee[1], ankle[0] - knee[0]) * 180 / Math.PI - 90, BONE.foot);
    return { knee, ankle, toe, elbow, hand };
  };
  const has = (s) => ["hand", "rh", "foot", "ua", "th", "fa", "sh"].some((k) => p[k + s] !== undefined);
  return { hip, sh, head, near: side(""), far: has("2") ? side("2") : null };
}

const lerp = (a, b, u) => (Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * u) : a + (b - a) * u);
/* Pose at phase s (0..1): A -> B -> A with an eased cosine, unless the motion has its own `gen`. */
export function poseAt(motion, s) {
  if (motion.gen) return motion.gen(s);
  const u = (1 - Math.cos(2 * Math.PI * s)) / 2, out = { ...motion.A };
  for (const k of Object.keys(motion.B)) {
    out[k] = typeof motion.B[k] === "number" || Array.isArray(motion.B[k]) ? lerp(motion.A[k] ?? motion.B[k], motion.B[k], u) : motion.B[k];
  }
  return out;
}

const J = (pose, name) => ({ hand: pose.near.hand, ankle: pose.near.ankle, knee: pose.near.knee, hip: pose.hip, sh: pose.sh, toe: pose.near.toe }[name]);

function frameParts(spec, s) {
  const k = solve(poseAt(spec.motion || spec, s)), n = k.near;
  const parts = {
    near: `M${f1(k.hip[0])} ${f1(k.hip[1])}L${f1(k.sh[0])} ${f1(k.sh[1])}M${f1(k.hip[0])} ${f1(k.hip[1])}L${f1(n.knee[0])} ${f1(n.knee[1])}L${f1(n.ankle[0])} ${f1(n.ankle[1])}L${f1(n.toe[0])} ${f1(n.toe[1])}M${f1(k.sh[0])} ${f1(k.sh[1])}L${f1(n.elbow[0])} ${f1(n.elbow[1])}L${f1(n.hand[0])} ${f1(n.hand[1])}`,
    head: k.head.map(f1),
    items: (spec.items || []).map((it) => {
      const p = J(k, it.at || "hand"), o = it.off || [0, 0];
      return [f1(p[0] + o[0]), f1(p[1] + o[1])];
    }),
  };
  if (k.far) {
    const m = k.far;
    parts.far = `M${f1(k.hip[0])} ${f1(k.hip[1])}L${f1(m.knee[0])} ${f1(m.knee[1])}L${f1(m.ankle[0])} ${f1(m.ankle[1])}L${f1(m.toe[0])} ${f1(m.toe[1])}M${f1(k.sh[0])} ${f1(k.sh[1])}L${f1(m.elbow[0])} ${f1(m.elbow[1])}L${f1(m.hand[0])} ${f1(m.hand[1])}`;
  }
  return parts;
}

const FRAMES = 16;
const anim = (attr, values, dur) =>
  `<animate attributeName="${attr}" dur="${dur}s" repeatCount="indefinite" values="${values.join(";")}"/>`;

/* SVG markup for one motion. `animated=false` gives the still first pose (thumbnails). */
export function render(spec, animated) {
  const frames = Array.from({ length: FRAMES + 1 }, (_, i) => frameParts(spec, i / FRAMES));
  const f0 = frames[0], dur = spec.dur || 3;
  const a = (attr, pick) => (animated ? anim(attr, frames.map(pick), dur) : "");
  let out = `<svg class="figure" viewBox="0 0 64 48" aria-hidden="true">`;
  if (spec.e) out += `<path class="e" d="${spec.e}"/>`;
  (spec.c || []).forEach(([x, y, r]) => { out += `<circle class="e" cx="${x}" cy="${y}" r="${r}"/>`; });
  (spec.items || []).forEach((it, i) => {
    if (it.t === "cable") {
      const d = (fr) => `M${it.anchor[0]} ${it.anchor[1]}L${fr.items[i][0]} ${fr.items[i][1]}`;
      out += `<path class="cab" d="${d(f0)}">${a("d", (fr) => d(fr))}</path>`;
    }
  });
  if (f0.far) out += `<path class="f" d="${f0.far}">${a("d", (fr) => fr.far)}</path>`;
  out += `<path class="b" d="${f0.near}">${a("d", (fr) => fr.near)}</path>`;
  out += `<circle class="hd" cx="${f0.head[0]}" cy="${f0.head[1]}" r="3">${a("cx", (fr) => fr.head[0])}${a("cy", (fr) => fr.head[1])}</circle>`;
  (spec.items || []).forEach((it, i) => {
    if (it.t === "cable") return;
    const r = it.t === "plate" ? 4.4 : it.t === "db" ? 2.7 : 3;
    out += `<circle class="plate" cx="${f0.items[i][0]}" cy="${f0.items[i][1]}" r="${r}">${a("cx", (fr) => fr.items[i][0])}${a("cy", (fr) => fr.items[i][1])}</circle>`;
  });
  return `${out}</svg>`;
}

/* ---- motions ---- */
const STAND = { hip: [30, 25.4], t: -90, foot: [30, 44] };
const LIE = { hip: [38, 35.6], t: 180, foot: [45, 44] };
const FLOOR = { hip: [34, 41.6], t: 180, foot: [42, 44] };
const SEAT = { hip: [27, 33.4], t: -90, foot: [38, 44] };
const BENCH = "M12 38H46M16 38V44M42 38V44";
const SEAT_E = "M20 36H36M27 36V44";
const PLANK = { hip: [30, 30], t: -8, foot: [10, 43.5], hand: [43, 44] };
const HANG = { hand: [34, 4] };
const sin = (s, k = 1, o = 0) => Math.sin(2 * Math.PI * (s * k + o));
const cos = (s, k = 1, o = 0) => Math.cos(2 * Math.PI * (s * k + o));
const PLATE = [{ t: "plate" }], DB = [{ t: "db" }];

/* Walking/running cycle: the feet and arms swing in antiphase. */
const gait = (lean, stride, lift, extra = {}) => (s) => ({
  hip: [30, 25.2 + 0.6 * Math.abs(cos(s))], t: lean,
  foot: [30 + stride * sin(s), 44 - lift * Math.max(0, cos(s))],
  foot2: [30 - stride * sin(s), 44 - lift * Math.max(0, -cos(s))],
  ua: 90 - 28 * sin(s), fa: 20 - 28 * sin(s),
  ua2: 90 + 28 * sin(s), fa2: 20 + 28 * sin(s),
  ...extra,
});

export const MOTIONS = {
  /* arms */
  curl: { motion: { A: { ...STAND, ua: 98, fa: 85 }, B: { ...STAND, ua: 98, fa: -55 } }, items: DB },
  curl_bar: { motion: { A: { ...STAND, ua: 98, fa: 85 }, B: { ...STAND, ua: 98, fa: -55 } }, items: [{ t: "plate", r: 3.2 }] },
  curl_cable: { motion: { A: { ...STAND, ua: 98, fa: 85 }, B: { ...STAND, ua: 98, fa: -55 } }, e: "M46 44V30", items: [{ t: "cable", anchor: [46, 43] }] },
  pushdown: {
    motion: { A: { ...STAND, t: -86, ua: 96, fa: -8 }, B: { ...STAND, t: -86, ua: 96, fa: 86 } },
    e: "M44 2V44M38 3H44", items: [{ t: "cable", anchor: [40, 3] }],
  },
  skull: { motion: { A: { ...LIE, ua: -90, fa: -90 }, B: { ...LIE, ua: -90, fa: -160 } }, e: BENCH, items: PLATE },
  overhead_ext: { motion: { A: { ...STAND, ua: -75, fa: -100 }, B: { ...STAND, ua: -75, fa: -210 } }, items: DB },
  kickback: {
    motion: { A: { ...STAND, hip: [28, 27], t: -22, foot: [28, 44], ua: 170, fa: 100 }, B: { ...STAND, hip: [28, 27], t: -22, foot: [28, 44], ua: 170, fa: 172 } },
    items: DB,
  },
  /* chest */
  bench: { motion: { A: { ...LIE, hand: [27, 21] }, B: { ...LIE, hand: [27, 31] } }, e: BENCH, items: PLATE },
  db_press: { motion: { A: { ...LIE, hand: [27, 21] }, B: { ...LIE, hand: [28, 30] } }, e: BENCH, items: DB },
  incline: {
    motion: { A: { hip: [36, 35], t: -145, foot: [44, 44], hand: [24, 14] }, B: { hip: [36, 35], t: -145, foot: [44, 44], hand: [25, 25] } },
    e: "M34 38H42M38 38V44M33 37L16 25M25 31V44", items: PLATE,
  },
  fly: { motion: { A: { ...LIE, ua: -92, fa: -88 }, B: { ...LIE, ua: -165, fa: -160 } }, e: BENCH, items: DB },
  crossover: {
    motion: { A: { ...STAND, ua: -40, fa: -58 }, B: { ...STAND, ua: 70, fa: 55 } },
    e: "M46 2V44", items: [{ t: "cable", anchor: [46, 3] }],
  },
  seated_press: {
    motion: { A: { ...SEAT, rh: [14, 0] }, B: { ...SEAT, rh: [4, 2] } },
    e: "M22 12V36H36M27 36V44",
    items: [{ t: "cable", anchor: [50, 24] }],
  },
  pec_fly: {
    motion: { A: { ...SEAT, ua: 165, fa: 140 }, B: { ...SEAT, ua: 8, fa: -12 } },
    e: "M22 12V36H36M27 36V44",
  },
  stand_cable_press: {
    motion: { A: { ...STAND, t: -86, ua: 150, fa: 0 }, B: { ...STAND, t: -86, ua: 5, fa: -5 } },
    e: "M6 2V44", items: [{ t: "cable", anchor: [6, 17] }],
  },
  pushup: {
    motion: { A: { ...PLANK }, B: { ...PLANK, hip: [30, 38.5], t: -4 } },
  },
  dips: {
    motion: { A: { hip: [31, 28], t: -84, foot: [26, 43], hand: [34, 31] }, B: { hip: [31, 37], t: -84, foot: [24, 43], hand: [34, 31] } },
    e: "M26 31H40M28 31V44M38 31V44",
  },
  /* back */
  pulldown: {
    motion: { A: { ...SEAT, hip: [30, 34], hand: [36, 5] }, B: { ...SEAT, hip: [30, 34], hand: [37, 17] } },
    e: "M23 36H37M30 36V44M32 31H42", items: [{ t: "cable", anchor: [36, 2] }],
  },
  straight_arm: {
    motion: { A: { ...STAND, t: -86, ua: -62, fa: -62 }, B: { ...STAND, t: -86, ua: 80, fa: 80 } },
    e: "M44 2V44", items: [{ t: "cable", anchor: [44, 3] }],
  },
  seated_row: {
    motion: { A: { hip: [26, 34], t: -82, foot: [44, 41], hand: [40, 24] }, B: { hip: [26, 34], t: -98, foot: [44, 41], hand: [30, 27] } },
    e: "M18 36H32M26 36V44M45 34V44", items: [{ t: "cable", anchor: [50, 24] }],
  },
  bent_row: {
    motion: { A: { ...STAND, hip: [26, 27], t: -25, foot: [27, 44], hand: [37, 40] }, B: { ...STAND, hip: [26, 27], t: -25, foot: [27, 44], hand: [31, 27] } },
    items: PLATE,
  },
  deadlift: {
    motion: { A: { ...STAND, hip: [22, 33], t: -48, hand: [32, 39.5] }, B: { ...STAND, hip: [29, 26], t: -88, hand: [31, 33] } },
    items: PLATE,
  },
  hinge: {
    motion: { A: { ...STAND, hand: [31, 34] }, B: { ...STAND, hip: [22, 27], t: -38, foot: [29, 44], hand: [34, 34] } },
    items: PLATE,
  },
  pullup: {
    motion: { A: { ...HANG, hip: [30, 31], t: -90, foot: [26, 43] }, B: { ...HANG, hip: [30, 21], t: -90, foot: [25, 33] } },
    e: "M18 4H42",
  },
  back_ext: {
    motion: { A: { hip: [27, 30], t: 55, foot: [8, 36], ua: 55, fa: 55 }, B: { hip: [27, 30], t: -12, foot: [8, 36], ua: -12, fa: -12 } },
    e: "M20 33H34M27 33V44M9 35H15",
  },
  shrug: {
    motion: { A: { ...STAND, hand: [32.5, 33] }, B: { ...STAND, hip: [30, 24], foot: [30, 44], hand: [32.5, 31] } },
    items: PLATE,
  },
  /* shoulders */
  press: { motion: { A: { ...STAND, ua: -70, fa: -105 }, B: { ...STAND, ua: 60, fa: -85 } }, items: PLATE },
  press_db: { motion: { A: { ...STAND, ua: -70, fa: -105 }, B: { ...STAND, ua: 60, fa: -85 } }, items: DB },
  raise: { motion: { A: { ...STAND, ua: 92, fa: 88 }, B: { ...STAND, ua: 3, fa: -8 } }, items: DB },
  raise_cable: { motion: { A: { ...STAND, ua: 92, fa: 88 }, B: { ...STAND, ua: 3, fa: -8 } }, e: "M46 44V34", items: [{ t: "cable", anchor: [46, 43] }] },
  rear_fly: {
    motion: { A: { ...STAND, hip: [28, 27], t: -30, foot: [28, 44], ua: 92, fa: 90 }, B: { ...STAND, hip: [28, 27], t: -30, foot: [28, 44], ua: 165, fa: 160 } },
    items: DB,
  },
  face_pull: {
    motion: { A: { ...STAND, rh: [16, -1] }, B: { ...STAND, rh: [6, -2] } },
    e: "M52 4V44", items: [{ t: "cable", anchor: [52, 13] }],
  },
  upright_row: { motion: { A: { ...STAND, rh: [3.5, 13] }, B: { ...STAND, rh: [4, -1] } }, items: PLATE },
  /* legs */
  squat: {
    motion: { A: { ...STAND, rh: [4, 1] }, B: { ...STAND, hip: [21, 33.5], t: -58, rh: [5, 1] } },
    items: [{ t: "plate", at: "sh", off: [-2, -0.5] }],
  },
  front_squat: {
    motion: { A: { ...STAND, rh: [6, 0] }, B: { ...STAND, hip: [23, 33.5], t: -70, rh: [6, 0] } },
    items: [{ t: "plate", at: "sh", off: [3.5, 0] }],
  },
  smith_squat: {
    motion: { A: { ...STAND, rh: [3, 0] }, B: { ...STAND, hip: [28, 33.5], t: -76, foot: [34, 44], rh: [3, 0] } },
    e: "M30 4V44", items: [{ t: "plate", at: "sh", off: [0, -0.5] }],
  },
  hack_squat: {
    motion: {
      A: { hip: [27, 29], t: -120, foot: [42, 37], rh: [4, -1] },
      B: { hip: [34, 37], t: -120, foot: [42, 37], rh: [4, -1] },
    },
    e: "M12 10L34 40M36 44L49 33", items: [{ t: "plate", at: "hip", off: [-6, -4] }],
  },
  jump_squat: {
    gen: (s) => {
      const air = Math.max(0, Math.sin(2 * Math.PI * s));
      const crouch = Math.max(0, -Math.sin(2 * Math.PI * s));
      return {
        hip: [30 - 5 * crouch, 25.4 + 7.5 * crouch - 8.5 * air],
        t: -90 + 24 * crouch,
        foot: [30, 44 - 8.5 * air],
        rh: [6 - 2 * crouch, 2 + 4 * crouch - 6 * air],
      };
    },
    dur: 1.4,
  },
  goblet: {
    motion: { A: { ...STAND, rh: [4, 4] }, B: { ...STAND, hip: [24, 34], t: -75, foot: [31, 44], rh: [4, 4] } },
    items: [{ t: "db", at: "hand" }],
  },
  leg_press: {
    motion: { A: { hip: [24, 36], t: -155, foot: [37, 24], ua: -150, fa: -150 }, B: { hip: [24, 36], t: -155, foot: [30, 30], ua: -150, fa: -150 } },
    e: "M6 36L22 40M26 40V44", items: [{ t: "db", at: "ankle", off: [2, -1] }],
  },
  leg_ext: {
    motion: { A: { ...SEAT, hip: [24, 32], th: 0, sh: 90, foot: undefined, ua: 95, fa: 95 }, B: { ...SEAT, hip: [24, 32], th: 0, sh: 0, foot: undefined, ua: 95, fa: 95 } },
    e: "M16 34H34M22 34V44M17 16V34", items: [{ t: "db", at: "ankle", off: [1, 0] }],
  },
  leg_curl: {
    motion: { A: { hip: [28, 36.4], t: 180, mir: 1, th: 0, sh: 0, ua: 175, fa: 178 }, B: { hip: [28, 36.4], t: 180, mir: 1, th: 0, sh: -115, ua: 175, fa: 178 } },
    e: "M8 39H46M12 39V44M42 39V44", items: [{ t: "db", at: "ankle", off: [0, 0] }],
  },
  lunge: {
    motion: {
      A: { hip: [30, 25.4], t: -90, foot: [37, 44], foot2: [21, 44], ua: 90, fa: 90 },
      B: { hip: [30, 35], t: -90, foot: [38, 44], foot2: [19, 44], ua: 90, fa: 90 },
    },
    items: DB,
  },
  step_up: {
    motion: {
      A: { hip: [33, 27], t: -88, foot: [38, 36], foot2: [27, 44], ua: 90, fa: 90 },
      B: { hip: [38, 18.5], t: -90, foot: [38, 36], foot2: [34, 28], ua: 90, fa: 90 },
    },
    e: "M32 36H52V44H32Z", items: DB,
  },
  hip_thrust: {
    motion: {
      A: { hip: [29, 41], t: -151, foot: [37, 44], hand: [29, 38] },
      B: { hip: [29, 34.5], t: -191, foot: [37, 44], hand: [29, 32] },
    },
    e: "M4 37H17M8 37V44", items: [{ t: "plate", at: "hip", off: [0, -2.5] }],
  },
  calf: {
    motion: { A: { ...STAND, fo: 0, ua: 90, fa: 90 }, B: { ...STAND, hip: [30, 22.4], foot: [30, 41.2], fo: 38, ua: 90, fa: 90 } },
    items: DB,
  },
  abduct: {
    motion: { A: { ...SEAT, th: 8, sh: 85, foot: undefined, ua: 80, fa: 60, hip: [27, 33.4] }, B: { ...SEAT, th: -14, sh: 60, foot: undefined, ua: 80, fa: 60, hip: [27, 33.4] } },
    e: "M19 36H35M27 36V44M20 14V36",
  },
  kb_swing: {
    motion: { A: { ...STAND, hip: [22, 28], t: -38, foot: [29, 44], hand: [33, 36] }, B: { ...STAND, hip: [29, 25.4], t: -90, hand: [44, 14] } },
    items: [{ t: "plate", r: 3.2 }],
  },
  /* core */
  crunch: {
    motion: { A: { ...FLOOR, rh: [-3, -3] }, B: { ...FLOOR, t: 215, rh: [-3, -3] } },
  },
  sit_up: {
    motion: { A: { ...FLOOR, rh: [-3, -3] }, B: { ...FLOOR, t: 262, rh: [-3, -3] } },
  },
  leg_raise: {
    motion: { A: { ...FLOOR, th: 0, sh: 0, foot: undefined, ua: 180, fa: 180 }, B: { ...FLOOR, th: -85, sh: -85, foot: undefined, ua: 180, fa: 180 } },
  },
  hang_leg: {
    motion: { A: { ...HANG, hip: [30, 30], t: -90, th: 92, sh: 92, foot: undefined }, B: { ...HANG, hip: [30, 30], t: -90, th: 0, sh: 2, foot: undefined } },
    e: "M18 4H42",
  },
  cable_crunch: {
    motion: {
      A: { hip: [30, 33.4], t: -90, th: 90, sh: 180, foot: undefined, rh: [3, -2] },
      B: { hip: [30, 33.4], t: -35, th: 90, sh: 180, foot: undefined, rh: [3, -2] },
    },
    e: "M36 2V6", items: [{ t: "cable", anchor: [40, 2] }],
  },
  twist: {
    motion: {
      A: { hip: [30, 39.6], t: -118, th: -40, sh: 10, foot: undefined, rh: [9, 1] },
      B: { hip: [30, 39.6], t: -118, th: -40, sh: 10, foot: undefined, rh: [3, 3] },
    },
    items: DB,
  },
  ab_wheel: {
    motion: {
      A: { hip: [28, 33.5], t: -78, th: 90, sh: 180, foot: undefined, hand: [38, 43] },
      B: { hip: [24, 39.6], t: -10, th: 90, sh: 180, foot: undefined, hand: [47, 43] },
    },
    items: [{ t: "db" }],
  },
  climber: {
    gen: (s) => ({
      ...PLANK, hip: [32, 30], foot: [22 + 8 * cos(s), 43 - 4 * Math.max(0, -cos(s)) - 0],
      foot2: [22 - 8 * cos(s), 43 - 4 * Math.max(0, cos(s))],
    }),
  },
  dead_bug: {
    motion: {
      A: { ...FLOOR, th: -90, sh: 0, foot: undefined, th2: -90, sh2: 0, ua: -90, fa: -90 },
      B: { ...FLOOR, th: 0, sh: 0, foot: undefined, th2: -90, sh2: 0, ua: -90, fa: -90 },
    },
  },
  bicycle: {
    gen: (s) => ({
      ...FLOOR, t: 205, rh: [-3, -3],
      foot: [40 - 6 * cos(s), 44 - 12 * Math.max(0, cos(s)) - 0],
      foot2: [40 + 6 * cos(s), 44 - 12 * Math.max(0, -cos(s))],
    }),
  },
  side_bend: {
    motion: { A: { ...STAND, t: -96, ua: 92, fa: 90 }, B: { ...STAND, t: -84, ua: 92, fa: 90 } },
    items: DB,
  },
  woodchop: {
    motion: { A: { ...STAND, t: -84, rh: [8, -8] }, B: { ...STAND, t: -58, rh: [3, 8] } },
    e: "M46 2V44", items: [{ t: "cable", anchor: [46, 3] }],
  },
  /* cardio */
  walk: { gen: gait(-88, 8, 4), e: "M4 44H52M52 44V6M46 6H56" },
  run: { gen: gait(-80, 10, 8), dur: 1.4, e: "M4 44H52M52 44V6M46 6H56" },
  incline_walk: { gen: gait(-84, 8, 4), e: "M4 47L56 37" },
  stairs: {
    gen: (s) => ({
      ...gait(-84, 0, 0)(s),
      hip: [30, 25.2 - 3 * Math.abs(sin(s))],
      foot: [30, 44 - 5 * (1 + sin(s)) / 2 * 1], foot2: [30, 44 - 5 * (1 - sin(s)) / 2],
    }),
    e: "M4 46H14V40H24V34H34V28H44V22H54",
  },
  elliptical: {
    gen: (s) => ({
      hip: [26, 25.4], t: -88,
      foot: [26 + 8 * cos(s), 43 - 3 * sin(s)], foot2: [26 - 8 * cos(s), 43 + 3 * sin(s)],
      hand: [38 + 4 * cos(s), 20], hand2: [38 - 4 * cos(s), 20],
    }),
    e: "M4 44H48M40 6L36 44",
  },
  cycle: {
    gen: (s) => ({
      hip: [25, 26], t: -62,
      foot: [34 + 5 * cos(s), 36 + 5 * sin(s)], foot2: [34 - 5 * cos(s), 36 - 5 * sin(s)],
      hand: [40, 22],
    }),
    e: "M19 28H29M25 28L34 36M34 36L38 21M35 21H43M4 44H50", c: [[34, 36, 1.5]], dur: 2,
  },
  cycle_road: {
    gen: (s) => ({
      hip: [27, 23], t: -50,
      foot: [30 + 4.5 * cos(s), 36 + 4.5 * sin(s)], foot2: [30 - 4.5 * cos(s), 36 - 4.5 * sin(s)],
      hand: [46, 22],
    }),
    e: "M12 37L30 36L27 25M30 36L46 26L50 37M46 26L45 22M43 22H48M22 25H31", c: [[12, 37, 8], [50, 37, 8]], dur: 2,
  },
  recumbent: {
    gen: (s) => ({
      hip: [14, 34], t: -125,
      foot: [38 + 5.5 * cos(s), 34 + 5.5 * sin(s)], foot2: [38 - 5.5 * cos(s), 34 - 5.5 * sin(s)],
      rh: [8, 4],
    }),
    e: "M4 28L12 38H18M10 38V44M38 34L46 44M30 44H50", c: [[38, 34, 1.6]], dur: 2,
  },
  rowing: {
    gen: (s) => {
      const u = (1 - Math.cos(2 * Math.PI * s)) / 2;
      return {
        hip: [34 - 12 * u, 36], t: -80 - 18 * u, foot: [44, 40],
        hand: [46 - 12 * u, 29 + 0 * u],
      };
    },
    e: "M6 40H50M44 38V42", c: [[54, 32, 7]], items: [{ t: "cable", anchor: [50, 34] }], dur: 2.6,
  },
  jump_rope: {
    gen: (s) => {
      const j = Math.max(0, sin(s, 1)) * 3.5;
      return {
        hip: [30, 25.4 - j], t: -90, foot: [30, 44 - j], rh: [6 + 2 * cos(s), 9 + 2 * sin(s)],
      };
    },
    dur: 0.9,
  },
  swim: {
    gen: (s) => ({
      hip: [26, 31], t: 0, foot: [7, 31.5 + 2.5 * sin(s, 2)], ua: 360 * s - 90, fa: 360 * s - 90,
    }),
    e: "M2 37Q8 33 14 37T26 37T38 37T50 37T62 37", dur: 2.4,
  },
  sled: {
    gen: (s) => ({
      hip: [26, 26], t: -58,
      foot: [22 + 7 * sin(s), 44 - 4 * Math.max(0, cos(s))], foot2: [22 - 7 * sin(s), 44 - 4 * Math.max(0, -cos(s))],
      hand: [42, 19],
    }),
    e: "M40 16H46V44M40 44H58", dur: 1.4,
  },
};

export const GROUP_DEFAULT = { chest: "bench", back: "pulldown", shoulders: "press", arms: "curl", legs: "squat", core: "crunch", cardio: "walk" };
export const MAP = {
  bench_press: "bench", incline_bench_press: "incline", decline_bench_press: "bench", smith_bench_press: "bench",
  close_grip_bench_press: "bench", dumbbell_bench_press: "db_press", incline_db_press: "incline", decline_db_press: "db_press",
  chest_fly: "fly", incline_db_fly: "fly", pec_deck: "pec_fly", cable_crossover: "crossover",
  cable_chest_press: "seated_press", standing_cable_press: "stand_cable_press", machine_chest_press: "seated_press", push_up: "pushup",
  chest_dips: "dips", triceps_dips: "dips", bench_dip: "dips", dumbbell_pullover: "fly",
  lat_pulldown: "pulldown", close_grip_pulldown: "pulldown", underhand_pulldown: "pulldown", straight_arm_pulldown: "straight_arm",
  seated_row: "seated_row", one_arm_cable_row: "seated_row", barbell_row: "bent_row", dumbbell_row: "bent_row",
  t_bar_row: "bent_row", inverted_row: "pullup", deadlift: "deadlift", rack_pull: "deadlift", sumo_deadlift: "deadlift",
  romanian_deadlift: "hinge", stiff_leg_deadlift: "hinge", good_morning: "hinge", pull_up: "pullup", chin_up: "pullup",
  back_extension: "back_ext", barbell_shrug: "shrug", dumbbell_shrug: "shrug",
  shoulder_press: "press_db", overhead_press: "press", push_press: "press", machine_shoulder_press: "press_db",
  arnold_press: "press_db", lateral_raise: "raise", cable_lateral_raise: "raise_cable", front_raise: "raise",
  cable_front_raise: "raise_cable", rear_delt_fly: "rear_fly", reverse_pec_deck: "rear_fly", face_pull: "face_pull",
  upright_row: "upright_row",
  biceps_curl: "curl", hammer_curl: "curl", barbell_curl: "curl_bar", ez_bar_curl: "curl_bar", preacher_curl: "curl_bar",
  concentration_curl: "curl", cable_curl: "curl_cable", spider_curl: "curl", zottman_curl: "curl", incline_db_curl: "curl",
  triceps_pushdown: "pushdown", rope_pushdown: "pushdown", skull_crusher: "skull", overhead_triceps_extension: "overhead_ext",
  db_triceps_extension: "overhead_ext", triceps_kickback: "kickback", wrist_curl: "curl",
  squat: "squat", front_squat: "front_squat", smith_squat: "smith_squat", goblet_squat: "goblet", hack_squat: "hack_squat", jump_squat: "jump_squat",
  leg_press: "leg_press", leg_extension: "leg_ext", leg_curl: "leg_curl", lying_leg_curl: "leg_curl",
  lunge: "lunge", walking_lunge: "lunge", reverse_lunge: "lunge", barbell_lunge: "lunge", split_squat: "lunge",
  step_up: "step_up", hip_thrust: "hip_thrust", glute_bridge: "hip_thrust",
  calf_raise: "calf", seated_calf_raise: "calf", leg_press_calf_raise: "calf", hip_abduction: "abduct", hip_adduction: "abduct",
  kettlebell_swing: "kb_swing",
  cable_crunch: "cable_crunch", crunch: "crunch", sit_up: "sit_up", decline_crunch: "sit_up", machine_crunch: "crunch",
  oblique_crunch: "crunch", bicycle_crunch: "bicycle", reverse_crunch: "leg_raise", hanging_leg_raise: "hang_leg",
  leg_raise: "leg_raise", russian_twist: "twist", ab_wheel: "ab_wheel", mountain_climber: "climber", dead_bug: "dead_bug",
  side_bend: "side_bend", cable_woodchop: "woodchop",
  treadmill: "run", incline_walk: "incline_walk", cycling: "cycle", recumbent_bike: "recumbent", outdoor_cycling: "cycle_road",
  elliptical: "elliptical", rowing_machine: "rowing", stair_climber: "stairs", jump_rope: "jump_rope", swimming: "swim",
  sled_push: "sled",
};

const cache = new Map();
/* SVG markup for an exercise; custom exercises fall back to a motion typical of their muscle group. */
export function figure(exercise, animated = false) {
  const key = MAP[exercise?.id] || GROUP_DEFAULT[exercise?.group] || "squat";
  const id = `${key}:${animated}`;
  if (!cache.has(id)) cache.set(id, render(MOTIONS[key], animated));
  return cache.get(id);
}
