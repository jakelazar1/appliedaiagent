// Heading changes rotate the body through the water, going nose-on halfway
// through a turn. The tail follows slightly later than the shoulders.
function createSwimmer() {
  let time = 0,
    beat = 6.106,
    x = 0,
    y = 0,
    direction = 1,
    turn = 1,
    bend = 0,
    weight = 0;
  let targetX = 0,
    targetY = 0,
    until = 0;
  function steer(horizontal, vertical) {
    targetX = Math.max(-1, Math.min(1, horizontal));
    targetY = Math.max(-1, Math.min(1, vertical));
    // Leave a neutral strip in the middle to avoid reversals from hand jitter.
    if (Math.abs(targetX) > 0.14) direction = Math.sign(targetX);
    until = time + 4.6;
  }
  function reset() {
    until = 0;
  }
  function step(dt, instant = false) {
    if (instant) {
      turn = direction;
      weight = 1;
      bend = 0;
      x = targetX;
      y = targetY;
    }
    time += dt;
    const ease = (speed) => 1 - Math.exp(-speed * dt);
    const active = time < until;
    weight += ((active ? 1 : 0) - weight) * ease(active ? 5.8 : 1.35);
    x += ((active ? targetX : 0) - x) * ease(active ? 4.15 : 1.75);
    y += ((active ? targetY : 0) - y) * ease(active ? 4.15 : 1.75);
    const previous = turn;
    const step = dt * (active ? 2.56 : 1.16);
    turn += Math.max(-step, Math.min(step, direction - turn));
    const spin = dt ? (turn - previous) / dt : 0;
    bend += (spin * 0.214 - bend) * ease(5.6);
    beat += dt * (1.32 + 0.34 * weight + 0.25 * Math.abs(spin));
    const glide = 1 - weight;
    const heading = Math.sin((turn * Math.PI) / 2);
    const sweep = 1 - heading * heading;
    const sway = Math.sin(beat) - Math.sin(6.106);
    return {
      time,
      beat,
      bend,
      heading,
      px: x,
      py: y,
      x: x * 1.32 + glide * (0.62 * Math.sin(0.49 * time) - 0.076) - 0.27 * bend,
      y: y * 1.28 + glide * (0.029 + 0.25 * Math.sin(0.67 * time)) + 0.075 * sway,
      z: 2.635 - 1.9 * Math.abs(x) - 3.4 * sweep - 0.44 * (1 - Math.cos(0.84 * time)),
      roll: 0.041 + 0.136 * Math.sin(0.78 * time) + 0.43 * bend,
      yaw: -Math.PI / 2 + heading * (1.324 - 0.117 * Math.sin(0.79 * time)),
      pitch: y * 0.408 + 0.036 * sway + glide * (0.19 + 0.258 * Math.cos(0.724 * time)) + 0.083 * sweep,
    };
  }
  return { steer, step, reset };
}

// The sets move separately, but share a single view of the water. Tuck the
// sets closest to the pointer back into the wall, revealing their bevels.
const monitors = Array.from({ length: 15 }, (_, i) => {
  const noise = (n) => {
    const value = Math.sin(230.102 * n + 13.101) * 16273.81;
    return value - Math.floor(value);
  };
  return {
    x: (i % 5) - 2,
    y: Math.floor(i / 5) - 1,
    phase: noise(i + 11) * 2 * Math.PI,
    gain: noise(i + 25),
    tint: noise(i + 4),
  };
});
function positionScreens({ time, px, py }, draw) {
  for (const { x, y, phase, gain, tint } of monitors) {
    const ripple = 0.5 - 0.5 * Math.cos(time * 1.04 - x * 0.74 + y * 0.42);
    const distance = (2.24 * px - x) ** 2 + (1.35 * py - y) ** 2;
    const push = Math.exp(-0.81 * distance) * Math.min(1, Math.hypot(px, py) * 2.2);
    const sway = Math.sin(phase + time * 0.49 + 2.88);
    const tilt = Math.cos(phase + time * 0.49 + 2.88);
    const open = 0.198 + 0.43 * ripple + 0.64 * push;
    const z = 1.73 + open * (-4.12 + 1.23 * sway - 0.19 * Math.abs(x) + 0.23 * y) + 0.11 * tilt;
    const move = open + 0.121;
    draw(
      2.68 * x + open * (0.505 * x + 0.09 * sway),
      2.535 * y + open * (0.552 * y + 0.159 * tilt),
      z,
      move * (-0.031 * y + 0.131 * tilt) + py * 0.102,
      move * (0.033 * x + 0.163 * sway) - px * 0.108,
      move * (0.113 * tilt + 0.023 * y * x),
      gain,
      tint,
      open,
    );
  }
}

// One continuous underwater scene, seen through a wall of 15 CRT screens.
// All meshes are generated locally. +Z points toward the viewer.
function createPassage(gl) {
  const canvas = gl.canvas;
  const { cos, sin, sqrt, PI, pow, abs, min, max } = Math;
  const TAU = 2 * PI;
  const clamp = (x) => min(1, max(0, x));
  const smooth = (a, b, x) => {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
  const mix = (x, y, t) => x + (y - x) * t;
  const unit = ([x, y, z]) => {
    const len = Math.hypot(x, y, z) || 1;
    return [x / len, y / len, z / len];
  };
  const cross = ([x, y, z], [a, b, c]) => [y * c - z * b, z * a - x * c, x * b - y * a];
  const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
  // Cubic Hermite interpolation through non-uniformly spaced cross sections.
  function sample(rows, t) {
    let i = 0;
    while (i < rows.length - 2 && rows[i + 1][0] < t) i++;
    const a = rows[max(0, i - 1)],
      b = rows[i],
      c = rows[i + 1],
      d = rows[min(rows.length - 1, i + 2)];
    const len = c[0] - b[0],
      u = clamp((t - b[0]) / len);
    const result = [];
    for (let j = 1; j < b.length; j++) {
      const m = ((c[j] - a[j]) * len) / (c[0] - a[0]);
      const n = ((d[j] - b[j]) * len) / (d[0] - b[0]);
      result.push(mix(b[j], c[j], u * u * (3 - 2 * u)) + u * (1 - u) * ((1 - u) * m - u * n));
    }
    return result;
  }
  let vertices = [],
    faces = [];
  function grid(cols, rows, point) {
    const begin = vertices.length / 9;
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const [p, n, u, v, material] = point(i, j);
        vertices.push(...p, ...n, u, v, material);
        if (i && j) {
          const b = begin + j * (cols + 1) + i;
          faces.push(b - cols - 2, b - cols - 1, b, b, b - 1, b - cols - 2);
        }
      }
  }
  function surface(cols, rows, position, material, sign = 1, uv = (u, v) => [u, v]) {
    grid(cols, rows, (i, j) => {
      const u = i / cols,
        v = j / rows;
      const du = add(position(min(1, u + 0.0001), v), position(max(0, u - 0.0001), v), -1);
      const dv = add(position(u, v + 0.0001), position(u, v - 0.0001), -1);
      const n = unit(sign === 1 ? cross(du, dv) : cross(dv, du));
      return [position(u, v), n, ...uv(u, v), material];
    });
  }
  function oval(center, size, material, detail = 8) {
    grid(detail, detail / 2, (i, j) => {
      const a = (TAU * i) / detail,
        b = PI * ((2 * j) / detail - 0.5);
      const p = [cos(a) * cos(b), sin(b), sin(a) * cos(b)];
      return [
        p.map((v, k) => center[k] + v * size[k]),
        unit(p.map((v, k) => v / size[k])),
        i / detail,
        (2 * j) / detail,
        material,
      ];
    });
  }

  const SKIN = 0,
    FLIPPER = 1,
    FLUKE = 2,
    DORSAL = 3,
    NODULE = 4,
    LID = 5,
    EYE = 6,
    GLINT = 7,
    SHELL = 8;
  function buildWhale() {
    // Distance from nose, spine height, vertical radius, transverse radius.
    const ribs = [
      [0, -0.046, 0.003, 0.012],
      [0.002, -0.058, 0.108, 0.29],
      [0.008, -0.082, 0.177, 0.456],
      [0.021, -0.083, 0.28, 0.574],
      [0.041, -0.094, 0.367, 0.67],
      [0.09, -0.106, 0.55, 0.777],
      [0.157, -0.115, 0.75, 0.872],
      [0.21, -0.08, 0.888, 0.975],
      [0.259, -0.039, 1.02, 1.072],
      [0.304, 0.003, 1.087, 1.137],
      [0.376, 0.031, 1.125, 1.141],
      [0.468, 0.046, 1.074, 1.033],
      [0.548, 0.058, 0.957, 0.856],
      [0.616, 0.079, 0.807, 0.692],
      [0.676, 0.06, 0.694, 0.512],
      [0.76, 0.012, 0.487, 0.324],
      [0.841, 0.001, 0.347, 0.207],
      [0.91, 0, 0.224, 0.167],
      [0.96, 0, 0.135, 0.238],
      [1, 0, 0.041, 0.053],
    ];
    const mouth = (t) => 0.245 - 0.021 * smooth(0.01, 0.088, t) + 0.073 * smooth(0.094, 0.301, t);
    function body(t, v) {
      const [y, h, w] = sample(ribs, t);
      const arc = 0.5 - abs(v - 0.5);
      const line = arc - mouth(t);
      const jaw = 1 - smooth(0.254, 0.31, t);
      const seam =
        jaw *
        (0.114 * (1 - smooth(0.0, 0.012, abs(line))) - 0.051 * (1 - smooth(0.0, 0.023, abs(line - 0.014))));
      const pleat = smooth(0.009, 0.025, line) * (1 - smooth(0.417, 0.626, t));
      const r = 1 - seam - 0.019 * pleat * pow(0.5 + 0.5 * cos(v * TAU * 52), 2);
      const snout = jaw * smooth(-0.002, 0.018, line) * (1 - smooth(0.01, 0.17, t));
      return [5.5 - 11 * t + 0.074 * snout, y + h * r * cos(v * TAU), w * r * sin(v * TAU)];
    }
    surface(
      118,
      158,
      (u, v) => body(u * u, v),
      SKIN,
      1,
      (u, v) => [u * u, v],
    );
    // Paired pectoral fins with scalloped leading edges and a swept tip.
    for (const side of [-1, 1]) {
      function flipper(t, v) {
        const a = v * TAU;
        const [x, y, z, w] = sample(
          [
            [0, 1.69, -0.23, 0.81, 0.295],
            [0.12, 1.58, -0.414, 1.339, 0.439],
            [0.32, 1.12, -0.926, 1.91, 0.454],
            [0.54, 0.46, -1.51, 2.44, 0.391],
            [0.78, -0.258, -2.04, 2.81, 0.24],
            [0.94, -0.91, -2.313, 2.91, 0.136],
            [1, -1.3, -2.34, 2.92, 0.008],
          ],
          t,
        );
        const scallop = 1 + 0.164 * pow(0.5 + 0.5 * cos(57 * t + 15 * t * t), 3) * smooth(0.2, 0.7, cos(a));
        const chord = w * cos(a) * scallop;
        return [
          x + chord * 0.72 + sin(a) * w * 0.1,
          y - chord * 0.69 + sin(a) * w * 0.14,
          side * (z + sin(a) * w * 0.392),
        ];
      }
      surface(95, 18, flipper, FLIPPER, -side, (u, v) => [u, side * v]);
      // The two flukes meet at a V notch aft of the caudal peduncle.
      function fluke(t, v) {
        const [x, w, y] = sample(
          [
            [0, -5.046, 0.348, 0],
            [0.11, -5.164, 0.542, 0.01],
            [0.35, -5.212, 0.559, 0.019],
            [0.6, -5.366, 0.501, 0.061],
            [0.81, -5.62, 0.348, 0.144],
            [0.96, -5.985, 0.128, 0.234],
            [1, -6.19, 0.006, 0.296],
          ],
          t,
        );
        return [
          x + cos(TAU * v) * w + 0.016 * sin(t * 101) * w * pow(max(0, -cos(TAU * v)), 8),
          y + sin(TAU * v) * w * 0.267 + cos(TAU * v) * 0.136 * w,
          side * t * 2.275,
        ];
      }
      surface(48, 14, fluke, FLUKE, -side);
      const eye = body(0.269, side > 0 ? 0.27 : 0.73);
      const center = [eye[0], eye[1], eye[2] + side * 0.011];
      oval(center, [0.148, 0.064, 0.033], LID, 16);
      oval(add(center, [0.0, 0.006, side * 0.027]), [0.056, 0.042, 0.029], EYE, 16);
      oval(add(center, [0.016, 0.018, side * 0.054]), [0.008, 0.007, 0.005], GLINT);
      oval(body(0.226, side > 0 ? 0.016 : 0.984), [0.105, 0.019, 0.023], LID);
      // Sensory knobs on the rostrum. Variation along both edges of the jaw
      // breaks up the profile. Smaller colonies grow near the tip of the chin.
      for (let i = 0; i < 11; i++) {
        const t = 0.013 + i * 0.02 + 0.004 * cos(41 * i);
        const q = mouth(t) - 0.044 - 0.01 * sin(i * 4);
        const size = 0.038 + 0.019 * cos(i * 2.85);
        const pos = body(t, side > 0 ? q : 1 - q);
        oval(pos, [size * 1.73, size * 1.12, size * 0.89], NODULE);
        if (i % 2 === 0) oval(body(t, side > 0 ? q * 0.54 : 1 - q * 0.54), [0.064, 0.041, 0.049], NODULE);
        if (i < 6) {
          const chin = body(t, side > 0 ? q + 0.083 : 1 - q - 0.083);
          oval(chin, [size * 1.7, size * 1.37, size * 0.82], NODULE);
          for (let j = 0; j < 6; j++) {
            const r = 0.009 + 0.01 * (1 + cos(2.2 * j + i));
            oval(
              add(chin, [size * cos(34 * j + i), size * sin(34 * j + i), side * size * 0.74]),
              [r, r, r],
              SHELL,
              4,
            );
          }
        }
      }
    }
    for (let i = 0; i < 9; i++)
      oval(body(0.016 + i * 0.022, 0), [0.069, 0.032 + 0.012 * sin(i * 8), 0.045], NODULE);
    surface(
      18,
      12,
      (t, v) => {
        const w = 0.54 * pow(1 - t, 1.54) + 0.009;
        return [
          -1.86 - 0.296 * t * t + w * cos(TAU * v),
          0.674 + 0.443 * t + 0.14 * cos(TAU * v) * w,
          w * 0.61 * sin(TAU * v),
        ];
      },
      DORSAL,
    );
    return upload();
  }
  // Broadcast monitors with recessed convex glass, ribbed housings and
  // a slim control strip along the bottom of the tube.
  const CASE = 10,
    BEZEL = 11,
    GLASS = 12,
    METAL = 13,
    DIAL = 14,
    LED = 15,
    GRILLE = 16;
  function cabinet(center, w, h, depth, radius, bevel, kind, segments = 4) {
    const [x, y, z] = center;
    const arc = segments + 1;
    const curve = kind === GLASS;
    // Each ring [inset, depth, angle to the side normal] follows the bevel.
    const b = bevel;
    const rings = [
      [b, -depth, -PI / 2],
      [0, -depth + b, 0],
      [0, -b, 0],
      [b * 0.29, -b * 0.29, 0.7854],
      [b, 0, PI / 2],
    ];
    if (curve) rings.push([0.23, 0.048, PI / 2], [0.48, 0.071, PI / 2]);
    rings.push([null, curve ? 0.08 : 0, PI / 2]);
    grid(arc * 4, rings.length - 1, (i, j) => {
      const [inset, d, angle] = rings[j];
      const k = Math.floor(i / arc) % 4;
      const a = ((k + (i % arc) / segments) * PI) / 2;
      const dx = (k === 0 || k === 3 ? 1 : -1) * (w * 0.5 - radius) + cos(a) * radius;
      const dy = (k < 2 ? 1 : -1) * (h * 0.5 - radius) + sin(a) * radius;
      const rx = inset === null ? 0 : dx * (1 - (2 * inset) / w);
      const ry = inset === null ? 0 : dy * (1 - (2 * inset) / h);
      const normal = curve
        ? unit([rx * 0.28, ry * 0.374, 1])
        : [cos(angle) * cos(a), cos(angle) * sin(a), sin(angle)];
      return [[x + rx, y + ry, z + d], normal, 0.5 + rx / w, 0.5 + ry / h, kind];
    });
    if (kind === CASE) {
      grid(1, 1, (i, j) => [
        [x + (i - 0.5) * (w - 0.16), y + (j - 0.5) * (h - 0.15), z - depth],
        [0, 0, -1],
        i,
        j,
        BEZEL,
      ]);
    }
  }
  function buildTV() {
    cabinet([0, 0, 0.71], 2.46, 2.319, 1.76, 0.113, 0.052, CASE, 6);
    cabinet([0, 0.069, 0.728], 2.367, 2.09, 0.09, 0.165, 0.038, BEZEL, 6);
    cabinet([0, 0.069, 0.739], 2.26, 1.976, 0.08, 0.194, 0.047, GLASS, 9);
    cabinet([-0.571, -1.055, 0.718], 1.054, 0.073, 0.024, 0.022, 0.008, GRILLE, 2);
    cabinet([0.945, -1.052, 0.728], 0.205, 0.092, 0.027, 0.021, 0.009, BEZEL, 2);
    for (const x of [0.255, 0.432, 0.609]) {
      oval([x, -1.054, 0.716], [0.057, 0.057, 0.035], METAL, 12);
      oval([x, -1.054, 0.741], [0.048, 0.048, 0.039], DIAL, 12);
    }
    oval([0.945, -1.052, 0.732], [0.056, 0.016, 0.012], LED);
    return upload();
  }

  function upload() {
    const vertexBuffer = gl.createBuffer(),
      indexBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(faces), gl.STATIC_DRAW);
    const count = faces.length;
    vertices = [];
    faces = [];
    return { vertexBuffer, indexBuffer, count };
  }
  function link(vertex, fragment) {
    const program = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.bindAttribLocation(program, 0, 'position');
    gl.bindAttribLocation(program, 1, 'normal');
    gl.bindAttribLocation(program, 2, 'detail');
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    return program;
  }
  const modelVertex = `
    attribute vec3 position,normal,detail;
    uniform vec3 center;
    uniform mat3 orientation;
    uniform vec2 look;
    uniform float beat, bend;
    varying vec3 N,P,K,local;
    mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}

    void main(){
      vec3 p=position;
      vec3 n=normal;
      if(detail.z<9.){
        // Sweep the pectorals about the shoulders.
        if(detail.z==1.){
          float side=sign(p.z);
          vec2 shoulder=vec2(-.24,side*.85);
          mat2 hinge=turn(side*detail.x*(.18*sin(beat*.52+side*.6)-.085));
          p.yz=hinge*(p.yz-shoulder)+shoulder;
          n.yz=hinge*n.yz;
        }
        // A travelling vertical wave flexes the spine. Rotate each rib
        // to follow its local tangent, with the largest stroke at the flukes.
        float u=clamp((2.75-p.x)/8.96,0.,1.);
        float a=beat-4.1*u;
        float dy=1.37*u*u*sin(a);
        float slope=-1.37*u*(2.*sin(a)-4.1*u*cos(a))/8.96;
        mat2 flex=turn(atan(slope));
        mat2 roll=turn(.875*smoothstep(.42,.915,u)+.173*u*cos(a+.85));
        p.yz=roll*p.yz;
        n.yz=roll*n.yz;
        p.xy=vec2(p.x,dy)+flex*vec2(0.,p.y);
        n.xy=flex*n.xy;
        // Lateral lag propagates toward the tail during a change of heading.
        mat2 twist=turn(bend*u*u);
        p.xz=twist*(p.xz-vec2(1.,0.))+vec2(1.,0.);
        n.xz=twist*n.xz;
      }
      local=position;
      P=center+orientation*p;
      N=orientation*n;
      K=detail;
      vec3 world=P;
      world.xy+=look*(P.z*.12);
      float d=21.-world.z;
      gl_Position=vec4(world.x*2.625,world.y*4.2,d*.96-1.4,d);
    }`;

  const modelFragment = `
    precision highp float;
    varying vec3 N,P,K,local;
    uniform sampler2D grainMap;
    uniform mat3 orientation;
    vec3 whale(vec3 n,vec3 v){
      float kind=K.z;
      float t=K.x;
      float arc=.5-abs(K.y-.5);
      float ao=1.;
      float spec=1.;
      if (kind>3.5&&kind<4.5){
        vec3 tangent=normalize(vec3(.34,local.y+.16,local.z));
        n=normalize(n+(orientation*tangent)*1.25);
      }
      vec2 uv=K.xy*vec2(.081,.057);
      if(kind>.5)uv*=.42;
      vec4 a=texture2D(grainMap,uv*.8);
      vec4 b=texture2D(grainMap,uv*3.35);
      vec4 c=texture2D(grainMap,uv*13.61);
      vec4 d=texture2D(grainMap,uv*57.1);
      vec4 pattern=(.42*a+.29*b+.19*c+.10*d)-.5;
      vec4 streak=texture2D(grainMap,uv*vec2(4.,126.)+pattern.rg*.017);
      n=normalize(n+pattern.rgb*.173+(d.gba-.5)*.071);
      vec3 slate=vec3(.117,.154,.182)+pattern.r*.094+pattern.g*.086;
      vec3 pearl=vec3(.858,.841,.799)+pattern.g*.27+pattern.b*.12;
      vec3 pigment=slate;
      if(kind<.5){
        float mouth=.245-.021*smoothstep(.01,.088,t)+.073*smoothstep(.094,.301,t);
        float lip=arc-mouth;
        float chin=smoothstep(.01,.026,lip);
        float pleats=chin*(1.-smoothstep(.411,.625,t));
        float groove=pow(.5+.5*cos(326.726*K.y+.02*c.r),3.)*pleats;
        // Pale ventral pleats fade into grey, broken up by dark, irregular islands.
        float edge=mouth+.027+.066*smoothstep(.193,.437,t)+.086*smoothstep(.41,.91,t);
        float dist=arc-edge+pattern.r*.064+.014*(c.g-.5);
        float ivory=smoothstep(-.02,.003,dist);
        float islands=smoothstep(.127,.17,pattern.z+.076*c.r);
        pigment=mix(slate,pearl,ivory*(.91-.66*islands));
        pigment+=.096*pleats+.062*smoothstep(.13,.31,arc);
        // Grey lips and a thin occluded seam, tapering behind the jaw.
        float jaw=1.-smoothstep(.246,.297,t);
        pigment+=.086*(1.-smoothstep(.002,.031,abs(lip)))*jaw;
        ao*=1.-(1.-smoothstep(.001,.009,abs(lip)))*.94*jaw;
        ao*=1.-.275*groove;
        spec*=1.-.84*groove;
        float eye=length(vec2((t-.268)*9.,(arc-.27)*5.1));
        ao*=1.-.61*exp(-12.*eye);
        ao*=1.-.62*exp(-11.*length(vec2((t-.36)*6.8,(arc-.323)*4.)));
        float scratches=smoothstep(.87,.995,streak.r)*smoothstep(.23,.61,b.r);
        float flecks=smoothstep(.75,.934,d.x)*smoothstep(.52,.78,a.g);
        pigment+=vec3(.34,.34,.31)*(scratches*.56+flecks*.79);
      }else if(kind<2.5){
        float s=abs(K.y);
        float ragged=pattern.r*.36+pattern.a*.173+.035*cos(57.*t);
        float cream;
        if(kind<1.5){
          float front=abs(s-.5);
          cream=smoothstep(.229,.265,front+ragged-.1*sin(4.4*t));
          cream=max(cream,smoothstep(.43,.48,s+ragged));
          cream=max(cream,smoothstep(.552,.608,t+ragged));
        }else{
          cream=smoothstep(.431,.534,s+ragged*.64);
          cream*=1.-smoothstep(.43,.52,abs(s-.5)+ragged*.61);
        }
        if(kind<1.5)cream*=smoothstep(.09,.24,t+pattern.r*.19);
        pigment=mix(slate,pearl,cream*(.96-.69*smoothstep(.08,.246,pattern.g)));
        pigment+=(.22*smoothstep(.8,.96,c.r)+.045*streak.r)*smoothstep(.07,.24,t);
        ao*=.44+.56*smoothstep(.02,.29,t);
      }else if(kind<3.5){
        pigment=slate+.02;
      }else if(kind<4.5){
        pigment=slate+.016+(c.g-.5)*.063;
      }else if(kind<5.5){
        pigment=slate*.35;spec=.24;
      }else if(kind<6.5){
        pigment=vec3(.013,.018,.022);spec=2.;
      }else if(kind<7.5)return vec3(.67,.79,.84);
      else {pigment=vec3(.48,.407,.289)+pattern.b;spec=.15;}

      // Broad shafts of daylight overhead, cooler fill and warm grazing light.
      vec3 r=reflect(-v,n);
      vec3 L=normalize(vec3(.32,.92,.29));
      float daylight=max(dot(L,n)*.63+.37,0.);
      float up=max(dot(n,normalize(vec3(-.24,.98,-.19))),0.);
      float front=max(dot(n,normalize(vec3(.48,-.23,.8))),0.);
      float fres=pow(1.-clamp(dot(n,v),0.,1.),3.5);
      float rim=pow(max(0.,dot(n,normalize(vec3(-.15,.895,-.29)))),5.);
      float sky=pow(max(0.,r.y),2.);
      vec3 illum=vec3(.215,.263,.284)+daylight*vec3(.68,.8,.812)+front*vec3(.22,.214,.225);
      vec3 color=pigment*illum;
      // The shoulder and the base of the dorsal fin darken at their junctions.
      if(kind<1.5){
        vec3 joint=vec3(local.x-1.476,local.y+.441,abs(local.z)-1.09);
        float overlap=exp(-dot(joint,joint)*5.);
        ao*=1.-overlap*.48;
        spec*=1.-overlap*.86;
      }
      color+=vec3(.499,.681,.72)*(sky*.49+rim*.74+pow(up,3.)*.187)*spec;
      color+=vec3(.47,.698,.772)*spec*(.111+.261*fres)*pow(max(0.,dot(r,normalize(vec3(.32,.96,.36)))),11.);
      color+=vec3(.44,.66,.742)*spec*fres*(.29+.62*n.y*n.y);
      color+=vec3(1.,.452,.176)*(.051+.534*fres)*max(0.,dot(n,normalize(vec3(.85,-.61,-.15))));
      color*=ao;
      return color;
    }

    void main(){
      vec3 n=normalize(N);
      vec3 v=normalize(vec3(0.,0.,21.)-P);
      vec3 c=whale(n,v);
      float fog=smoothstep(1.,19.,-P.z);
      c=mix(c,vec3(.037,.145,.192),fog*.9);
      gl_FragColor=vec4(c,1.);
    }`;
  // This program is the only route from the ocean texture to the display.
  // A fragment outside a glass face never reads the underwater scene.
  const monitorFragment = `
    precision highp float;
    varying vec3 N,P,K,local;
    uniform sampler2D feed;
    uniform vec2 inverseSize;
    uniform vec3 channel;

    vec3 glass(vec2 uv, vec3 n, vec3 v) {
      vec2 q=uv*2.-1.;
      float curve=dot(q,q);
      // Project a single picture through the whole wall. Sampling in screen
      // space preserves the missing sections behind bezels as sets rotate.
      vec2 screen=gl_FragCoord.xy*inverseSize;
      vec2 bow=q*(curve-.53)*vec2(.0016,.0023);
      vec3 image=texture2D(feed,screen+bow).rgb;
      image*=1.-.12*smoothstep(.63,1.,image.g);
      float edge=pow(max(abs(q.x),abs(q.y)),7.);
      float scan=.989+.011*cos(uv.y*432.);
      float gain=.982+.08*channel.x;
      vec3 color=image*(1.04-.063*curve-.14*edge)*gain*scan;
      color*=mix(vec3(.961,1.,1.04),vec3(1.04,1.,.956),channel.y);
      // The soft box and narrow rim reflections stay attached to the glass.
      vec3 r=reflect(-v,n);
      float softbox=smoothstep(.27,.39,r.y+.206*r.x)*(1.-smoothstep(.36,.48,r.y+.203*r.x));
      float band=smoothstep(.06,.65,r.y-.43*r.x);
      color+=vec3(.77,.909,1.)*(.051*softbox+.077*band+.042*edge*max(0.,q.y));
      color+=vec3(.01,.023,.038)*(.63+.48*curve);
      return color;
    }

    void main(){
      vec3 n=normalize(N);
      vec3 v=normalize(vec3(0.,0.,21.)-P);
      float kind=K.z;
      if(kind>11.5&&kind<12.5) {
        gl_FragColor=vec4(glass(K.xy,n,v),1.);
        return;
      }
      vec3 coal=vec3(.052,.059,.065);
      vec3 shell=mix(vec3(.286,.309,.331),vec3(.491,.452,.414),channel.y);
      vec3 base=shell;
      float spec=.37;
      if(kind<10.5) {
        if(abs(local.x)>1.22 || abs(local.y)>1.15){
          float vents=smoothstep(-.785,-.753,local.z)*(1.-smoothstep(.24,.27,local.z))*smoothstep(-.25,.25,sin(local.z*49.));
          float along=abs(local.x)>1.22 ? local.y : local.x;
          float slot=abs(abs(along)-.462);
          vents*=1.-smoothstep(.346,.376,slot);
          base*=(1.-.74*vents)*(.46+.32*smoothstep(-.99,.68,local.z));
        }
      }else if(kind<11.5){
        base=coal*.65;
        spec=.31;
      }else if(kind<13.5){
        base=vec3(.5,.525,.525);
        spec=.67;
      }else if(kind<14.5){
        base=coal;
        spec=.35;
      }else if(kind<15.5){
        gl_FragColor=vec4(1.,.30,.051,1.);
        return;
      }else{
        base=coal*(.26+.68*smoothstep(-.38,.38,sin(K.x*191.)));
        spec=.038;
      }
      vec3 key=normalize(vec3(-.41,.95,.56));
      vec3 warm=normalize(vec3(.92,.24,-.04));
      float bevel=1.-clamp(dot(v,n),0.,1.);
      float l=max(dot(n,key)*.73+.27,0.);
      vec3 fill=vec3(.31,.381,.442)+vec3(.678,.801,.925)*l;
      vec3 color=base*fill;
      color+=spec*vec3(.682,.844,1.)*pow(max(dot(n,normalize(key+v)),0.),23.);
      color+=spec*vec3(1.,.525,.251)*pow(max(dot(n,normalize(warm+v)),0.),20.)*(1.19+channel.z*.57);
      color+=bevel*bevel*vec3(.126,.198,.244)*max(0.,n.y+.49);
      color*=mix(.81,.98,channel.z)*(1.-.23*smoothstep(3.5,8.,length(P.xy)));
      color+=vec3(1.,.19,.017)*.38*exp(-17.*length(local.xy-vec2(.945,-1.052)));
      gl_FragColor=vec4(color,1.);
    }`;
  const fullscreen = `
    attribute vec2 position;
    varying vec2 uv;
    void main(){uv=position;gl_Position=vec4(position,1.,1.);}`;
  const ocean = link(
    fullscreen,
    `
    precision highp float;
    varying vec2 uv;
    uniform float phase;
    void main(){
      float mid=1.-smoothstep(.0,1.25,length(uv-vec2(.025,.235)));
      float sun=pow(max(0.,1.-length((uv-vec2(.215,1.))*vec2(.95,.92))*.88),2.);
      float x=(uv.x-.172)/(2.08-uv.y);
      float beam=.76+.113*sin(x*41.+phase)+.077*sin(x*99.-phase)+.046*cos(x*181.+phase*2.);
      beam+=.024*sin(x*264.-phase*2.);
      float top=smoothstep(-.8,1.,uv.y);
      float rays=beam*(.386+.85*top);
      vec3 c=vec3(.004,.045,.086)+mid*rays*vec3(.028,.315,.383)+beam*sun*vec3(.711,.728,.706)+top*vec3(.01,.076,.112);
      gl_FragColor=vec4(c,1.);
    }`,
  );
  const daylight = gl.getUniformLocation(ocean, 'phase');
  const model = link(modelVertex, modelFragment);
  const wall = link(modelVertex, monitorFragment);
  const screen = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, screen);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const whaleMesh = buildWhale(),
    television = buildTV();
  function uniforms(program, extra) {
    const names = ['look', 'center', 'orientation', ...extra];
    return Object.fromEntries(names.map((name) => [name, gl.getUniformLocation(program, name)]));
  }
  const swim = uniforms(model, ['beat', 'bend']);
  const tv = uniforms(wall, ['channel', 'inverseSize']);
  function bind(mesh) {
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.vertexBuffer);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.indexBuffer);
    for (let i = 0; i < 3; i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 36, i * 12);
    }
  }
  function place(locations, mesh, x, y, z, rx, ry, rz) {
    // Orientation in local roll, pitch, then yaw order.
    const a = cos(rx),
      b = sin(rx),
      c = cos(ry),
      d = sin(ry),
      e = cos(rz),
      f = sin(rz);
    gl.uniformMatrix3fv(locations.orientation, false, [
      c * e,
      f,
      -d * e,
      d * b - c * f * a,
      e * a,
      c * b + d * f * a,
      c * f * b + d * a,
      -e * b,
      c * a - d * f * b,
    ]);
    gl.uniform3f(locations.center, x, y, z);
    gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0);
  }
  // Mipmapped noise for the skin, lichen-like patches and fine scars.
  gl.useProgram(model);
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  const grain = new Uint8Array(256 * 256 * 4);
  let seed = 61091;
  for (let k = 0; k < grain.length; k++) {
    seed = (1664525 * seed + 1013904223) >>> 0;
    grain[k] = seed >>> 24;
  }
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, grain);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.uniform1i(gl.getUniformLocation(model, 'grainMap'), 1);
  gl.activeTexture(gl.TEXTURE0);
  // Render the entire underwater shot once per frame, independent of the
  // number of sets. This framebuffer is never blitted to the main canvas.
  const feed = gl.createTexture();
  const target = gl.createFramebuffer();
  const depth = gl.createRenderbuffer();
  gl.bindTexture(gl.TEXTURE_2D, feed);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  let width = 0,
    height = 0;
  function resizeFeed() {
    if (width === canvas.width && height === canvas.height) return;
    width = canvas.width;
    height = canvas.height;
    gl.bindTexture(gl.TEXTURE_2D, feed);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, feed, 0);
    gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, width, height);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
      throw Error('Cannot render the underwater scene.');
  }
  function backdrop(program) {
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(program);
    gl.disable(gl.DEPTH_TEST);
    gl.bindBuffer(gl.ARRAY_BUFFER, screen);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.disableVertexAttribArray(1);
    gl.disableVertexAttribArray(2);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.DEPTH_TEST);
  }

  const noise = (i) => {
    const k = sin(230.102 * i + 13.101) * 16273.81;
    return k - Math.floor(k);
  };
  // Depth-tested, backlit particles drift with the current. These are
  // point sprites in world space, so the animal occludes distant particles.
  const dustProgram = link(
    `
    attribute vec3 position;
    uniform vec2 look;
    uniform float seconds, density;
    varying vec2 light;
    void main(){
      vec3 p=position;
      float phase=seconds*.523599;
      float seed=fract(position.z*2.126);
      float bokeh=smoothstep(5.,11.,p.z);
      p.x+=sin(phase+p.z+p.y)*.4;
      p.y+=cos(phase+p.x)*.4;
      p.xy+=look*p.z*.12;
      float d=21.-p.z;
      gl_Position=vec4(p.x*2.625,p.y*4.2,d*.96-1.4,d);
      gl_PointSize=max(1.,(1.+seed*1.8+bokeh*bokeh*12.)*density);
      light=vec2((.08+.46*seed*seed)*(1.-.77*bokeh)*(.7+.3*cos(phase+p.z)),seed);
    }`,
    `
    precision mediump float;
    varying vec2 light;
    void main(){
      float radius=length(gl_PointCoord-.5);
      vec3 color=mix(vec3(.65,.92,.99),vec3(1.,.59,.28),step(.94,light.y));
      gl_FragColor=vec4(color,(1.-smoothstep(.038,.5,radius))*light.x);
    }`,
  );
  const specks = gl.createBuffer();
  const points = [];
  for (let i = 0; i < 1250; i++) {
    const z = 21 * noise(i + 11) - 11;
    const s = (21 - z) / 21;
    points.push((noise(i * 2 + 22) - 0.5) * 17 * s, (noise(i * 5 + 19) - 0.5) * 11 * s, z);
  }
  const seconds = gl.getUniformLocation(dustProgram, 'seconds');
  const density = gl.getUniformLocation(dustProgram, 'density');
  const parallax = gl.getUniformLocation(dustProgram, 'look');
  gl.bindBuffer(gl.ARRAY_BUFFER, specks);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points), gl.STATIC_DRAW);
  function dust(time, px, py) {
    gl.useProgram(dustProgram);
    gl.bindBuffer(gl.ARRAY_BUFFER, specks);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.uniform1f(seconds, time);
    gl.uniform1f(density, canvas.width / 920);
    gl.uniform2f(parallax, px, py);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    gl.depthMask(false);
    gl.drawArrays(gl.POINTS, 0, points.length / 3);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  }

  function draw(pose) {
    const { time, beat, x, y, z, roll, yaw, pitch, bend, px, py } = pose;
    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    resizeFeed();
    gl.viewport(0, 0, width, height);
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.useProgram(ocean);
    gl.uniform1f(daylight, time * 0.52 + 2.88);
    backdrop(ocean);
    gl.useProgram(model);
    gl.uniform1f(swim.beat, beat);
    gl.uniform1f(swim.bend, bend);
    gl.uniform2f(swim.look, px * 0.26, py * 0.26);
    bind(whaleMesh);
    place(swim, whaleMesh, x, y, z, roll, yaw, pitch);
    dust(time + 5.5, px * 0.62, py * 0.62);

    // Only the cabinets and their glass touch the page. Leave all gaps
    // transparent, even while the sets separate and rotate.
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(wall);
    bind(television);
    gl.bindTexture(gl.TEXTURE_2D, feed);
    gl.uniform2f(tv.inverseSize, 1 / width, 1 / height);
    gl.uniform2f(tv.look, px * 0.41, py * 0.41);
    positionScreens(pose, (cx, cy, cz, rx, ry, rz, gain, tint, open) => {
      gl.uniform3f(tv.channel, gain, tint, open);
      place(tv, television, cx, cy, cz, rx, ry, rz);
    });
  }
  return { draw };
}

// For browsers without hardware WebGL, use a contact sheet generated from
// the same model. Steering, the swim cycle and the screens are independent.
function createCanvasPassage(canvas, sheet) {
  const ctx = canvas.getContext('2d');
  const water = document.createElement('canvas');
  const sea = water.getContext('2d');
  // Forty fluke positions, fourteen turn angles, the ocean and nine cases.
  const cellWidth = 496,
    cellHeight = 288;
  function stamp(context, index, x, y, w, h) {
    context.drawImage(
      sheet,
      (index % 8) * cellWidth + 2,
      Math.floor(index / 8) * cellHeight + 2,
      cellWidth - 4,
      cellHeight - 4,
      x,
      y,
      w,
      h,
    );
  }

  // Project a clipping path just inside each case, under the black bezel.
  // This keeps the ocean in screen space even as the housings move around.
  function opening(rx, ry) {
    const mask = new Path2D();
    const c = Math.cos(rx),
      s = Math.sin(rx),
      ca = Math.cos(ry),
      sa = Math.sin(ry);
    for (const x of [-1.168, 1.168]) {
      for (const y of [1.022 * Math.sign(x) + 0.069, -1.022 * Math.sign(x) + 0.069]) {
        const depth = y * s + 0.74 * c;
        const scale = 21 / (21 + x * sa - depth * ca);
        mask.lineTo((x * ca + depth * sa) * scale, -(y * c - 0.74 * s) * scale);
      }
    }
    mask.closePath();
    return mask;
  }
  const masks = Array.from({ length: 9 }, (_, i) =>
    opening((Math.floor(i / 3) - 1) * 0.185, ((i % 3) - 1) * 0.261),
  );
  function draw(pose) {
    const { x, y, z, pitch, beat, heading, time, px, py } = pose;
    const w = canvas.width,
      h = canvas.height,
      unit = w / 16;
    if (water.width !== w || water.height !== h) {
      water.width = w;
      water.height = h;
    }
    stamp(sea, 54, 0, 0, w, h);
    const frame = Math.round((beat * 20) / Math.PI) % 40;
    const turn = Math.round(14 * (1 - Math.abs(heading)));
    const size = ((unit / 36) * 21) / (21 - z);
    sea.save();
    sea.translate(w / 2 + x * size * 36, h / 2 - y * size * 36);
    sea.scale(heading < 0 ? -size : size, size);
    sea.rotate(-pitch * Math.abs(heading));
    stamp(sea, turn ? 39 + turn : frame, -248, -144, 496, 288);
    sea.restore();
    sea.fillStyle = 'rgba(218,245,255,.52)';
    for (let i = 0; i < 96; i++) {
      const u = 0.5 + 0.47 * Math.cos(i * 31) + 0.025 * Math.sin(time * 0.61 + i);
      const v = 0.5 + 0.47 * Math.sin(i * 23) + 0.036 * Math.cos(time * 0.51 + i);
      sea.fillRect(w * u, h * v, unit * 0.022, unit * 0.022);
    }

    ctx.clearRect(0, 0, w, h);
    positionScreens(pose, (cx, cy, cz, rx, ry, rz) => {
      const face = 4 + (Math.abs(cx) > 1 ? Math.sign(cx) : 0) - 3 * Math.round(cy / 2.75);
      const scale = (unit * 21) / (21 - cz);
      ctx.save();
      ctx.translate(w / 2 + (cx + px * cz * 0.049) * scale, h / 2 - (cy + py * cz * 0.049) * scale);
      ctx.rotate(-rz);
      ctx.scale(scale * (1 - 0.27 * Math.abs(ry)), scale * (1 - 0.26 * Math.abs(rx)));
      ctx.save();
      ctx.clip(masks[face]);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(water, 0, 0);
      ctx.restore();
      stamp(ctx, 55 + face, -248 / 90, -144 / 90, 496 / 90, 288 / 90);
      ctx.restore();
    });
  }
  return { draw };
}

// The artwork is part of the section. Mouse motion anywhere in view can
// steer it without capturing clicks or scroll gestures on the page.
function mountPassage(stage) {
  let canvas = stage.querySelector('canvas');
  const sheetURL = new URL('whale-poses.webp', stage.querySelector('img').src);
  const meeting = document.querySelector('#demoModal');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const swimmer = createSwimmer();
  let scene,
    visible = false,
    started = false,
    paused = false,
    lightweight = false;
  let frame = 0,
    last = 0,
    slow = 0,
    pointer = null;
  let pose = swimmer.step(0);
  let targetX = 0,
    targetY = 0;

  function inView() {
    return visible && !document.hidden && !meeting.open;
  }
  function animate(now) {
    frame = 0;
    if (!scene || !inView() || paused || motion.matches) return;
    const elapsed = now - last;
    if (elapsed >= 1000 / 60 - 1) {
      slow = elapsed > 74 ? slow + 1 : 0;
      if (slow >= 6 && !lightweight) return useSheet();
      last = now;
      pose = swimmer.step(Math.min(elapsed, 100) * 0.001);
      scene.draw(pose);
    }
    frame = requestAnimationFrame(animate);
  }
  function sync() {
    if (scene && inView() && !paused && !motion.matches) {
      if (frame) return;
      last = performance.now();
      slow = 0;
      frame = requestAnimationFrame(animate);
    } else {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }
  function resize() {
    if (!scene) return;
    const width = Math.min(
      lightweight ? 960 : 1440,
      Math.round(canvas.clientWidth * Math.min(2, devicePixelRatio)),
    );
    if (width && width !== canvas.width) {
      canvas.width = width;
      canvas.height = Math.round(width * 0.625);
    }
    scene.draw(pose);
  }
  function ready(art) {
    scene = art;
    canvas.hidden = false;
    canvas.tabIndex = 0;
    resize();
    stage.classList.add('is-interactive');
    sync();
  }
  async function useSheet() {
    if (lightweight) return;
    lightweight = true;
    scene = null;
    sync();
    try {
      const img = new Image();
      img.src = sheetURL;
      await img.decode();
      // A canvas with an existing WebGL context can't switch to 2D.
      const replacement = canvas.cloneNode(false);
      const focused = canvas === document.activeElement;
      canvas.replaceWith(replacement);
      canvas = replacement;
      ready(createCanvasPassage(canvas, img));
      if (focused) canvas.focus({ preventScroll: true });
    } catch (error) {
      scene = null;
      stage.classList.remove('is-interactive');
      canvas.hidden = true;
      console.warn('Using the still whale artwork.', error);
    }
  }
  function start() {
    started = true;
    try {
      const gl = canvas.getContext('webgl', {
        alpha: true,
        antialias: true,
        failIfMajorPerformanceCaveat: true,
      });
      const info = gl?.getExtension('WEBGL_debug_renderer_info');
      if (
        !gl ||
        (info &&
          /swiftshader|llvmpipe|software rasterizer/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)))
      )
        return useSheet();
      canvas.addEventListener('webglcontextlost', useSheet, { once: true });
      ready(createPassage(gl));
    } catch {
      useSheet();
    }
  }
  function aim(x, y) {
    if (paused || !inView()) return;
    targetX = Math.max(-1, Math.min(1, x));
    targetY = Math.max(-1, Math.min(1, y));
    swimmer.steer(targetX, targetY);
    // Direct input still works without drift or animated transitions.
    if (motion.matches) {
      pose = swimmer.step(0, true);
      scene?.draw(pose);
    }
  }
  function point(e) {
    const rect = stage.querySelector('.passage-art').getBoundingClientRect();
    aim((2 * (e.clientX - rect.left)) / rect.width - 1, 1 - (2 * (e.clientY - rect.top)) / rect.height);
  }
  document.addEventListener(
    'pointermove',
    (e) => {
      if (!inView() || !e.isPrimary || paused) return;
      if (e.pointerType === 'mouse') {
        if (!motion.matches || stage.contains(e.target)) point(e);
      } else if (e.pointerId === pointer) point(e);
    },
    { passive: true },
  );
  stage.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0 || e.target !== canvas) return;
    point(e);
    if (e.pointerType !== 'mouse') {
      pointer = e.pointerId;
      canvas.setPointerCapture(pointer);
    }
  });
  stage.addEventListener('lostpointercapture', () => {
    pointer = null;
  });
  stage.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    switch (e.key) {
      case 'ArrowLeft':
        aim(-0.9, targetY);
        break;
      case 'ArrowRight':
        aim(0.9, targetY);
        break;
      case 'ArrowUp':
        aim(targetX, 0.9);
        break;
      case 'ArrowDown':
        aim(targetX, -0.9);
        break;
      case ' ':
        if (!e.repeat) {
          paused = !paused;
          stage.classList.toggle('is-paused', paused);
          sync();
        }
        break;
      default:
        return;
    }
    e.preventDefault();
  });
  new ResizeObserver(resize).observe(stage);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible && !started) start();
    if (!visible) swimmer.reset();
    sync();
  }).observe(stage);
  motion.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  new MutationObserver(sync).observe(meeting, { attributes: true, attributeFilter: ['open'] });
}
mountPassage(document.querySelector('.passage'));
