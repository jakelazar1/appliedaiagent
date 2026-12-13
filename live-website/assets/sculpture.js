// A ribbed tube following a closed space curve. The near faces are rounded to
// catch the studio light, and the inside folds shade one another.
function createSculpture(canvas) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true });
  if (!gl) return null;

  const program = gl.createProgram();
  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
  }
  compile(
    gl.VERTEX_SHADER,
    `
    attribute vec3 position, normal, targetPosition, targetNormal;
    attribute vec2 targetShading;
    uniform float morph;
    attribute vec2 shading;
    uniform mat3 rotation;

    varying vec3 n;
    varying vec2 shade;
    void main(){
      float blend=smoothstep(0.,1.,morph);
      vec3 center=mix(position,targetPosition,blend);
      n=rotation*mix(normal,targetNormal,blend);
      shade=mix(shading,targetShading,blend);
      vec3 p=rotation*center;
      gl_Position=vec4(p.xy*.25,-p.z*.16,1.);
    }`,
  );
  compile(
    gl.FRAGMENT_SHADER,
    `
    precision highp float;
    varying vec3 n;
    varying vec2 shade;
    void main(){
      vec3 N=normalize(n);
      vec3 L=normalize(vec3(-0.45,0.85,0.66));
      vec3 H=normalize(L+vec3(0.,0.,1.));
      float diffuse=dot(N,L)*.5+.5;
      float light=diffuse*shade.x;
      float ridge=shade.y;
      vec3 color=mix(vec3(.36,.032,.008),vec3(1.,.195,.006),smoothstep(.0,.54,light));
      color=mix(color,vec3(1.,.49,.12),smoothstep(.5,1.1,light));
      color*=mix(vec3(.32,.12,.04),vec3(1.),ridge);
      float spec=pow(max(dot(N,H),0.),20.)*.44;
      float rim=pow(1.-abs(N.z),3.)*.38;
      color += (spec+rim)*shade.x*ridge*vec3(.93,.75,.54);
      gl_FragColor=vec4(color,1.);
    }`,
  );
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);
  gl.cullFace(gl.FRONT);

  const TAU = 2 * Math.PI;
  const { cos, sin, hypot } = Math;
  const add = (a, b, k = 1) => [a[0] + k * b[0], a[1] + k * b[1], a[2] + k * b[2]];
  const mul = (v, k) => v.map((x) => x * k);
  const unit = (v) => mul(v, 1 / hypot(...v));
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = ([x, y, z], [a, b, c]) => [y * c - z * b, z * a - x * c, x * b - y * a];
  // The forms use the same indexed sections, so the GPU can interpolate
  // between the paths while retaining the bevels on individual ribs.
  const forms = [
    {
      curve: (u) => [cos(u) + 2 * cos(2 * u), sin(u) - 2 * sin(2 * u), -1.07 * sin(3 * u)],
      radius: 0.73,
      power: 0.37,
      shadow: 0.44,
    },
    {
      curve: (u) => [2.3 * cos(u), -2.3 * sin(u), 0.85 * sin(2 * u)],
      radius: 1.18,
      power: 0.31,
      shadow: 0.36,
    },
    {
      curve: (u) => {
        const r = 2.14 + 0.84 * cos(5 * u);
        return [r * cos(2 * u), -r * sin(2 * u), -1.07 * sin(5 * u)];
      },
      radius: 0.69,
      power: 0.45,
      shadow: 0.22,
    },
  ];
  const layers = 216,
    segments = 24;
  const triangles = [];
  // Each pleat has six samples [distance along the path, radius, brightness].
  const profile = [
    [-0.5, 0.68, 0.02],
    [-0.29, 0.98, 0.88],
    [-0.22, 1, 1.12],
    [0.16, 1, 1],
    [0.29, 0.98, 0.84],
    [0.5, 0.68, 0.02],
  ];
  const pow = (x, b) => Math.sign(x) * Math.pow(Math.abs(x), b);
  function geometry({ curve, radius, power, shadow }, index) {
    const path = Array.from({ length: layers }, (_, i) => curve((i * TAU) / layers));
    const data = new Float32Array(layers * segments * profile.length * 8);
    let cursor = 0;
    path.forEach((p, i) => {
      const last = path[(i + layers - 1) % layers],
        next = path[(i + 1) % layers];
      const T = unit(add(next, last, -1)),
        X = unit(cross(T, [0, 0, 1])),
        Y = cross(T, X);
      const p1 = unit(add(p, last, -1)),
        p2 = unit(add(next, p, -1));
      const bend = add(p2, p1, -1);
      const step = hypot(...add(next, last, -1)) * 0.5;
      const twist = ((i * TAU) / layers) * 1.5 + 0.45,
        U = add(mul(X, cos(twist)), Y, sin(twist)),
        V = cross(T, U);
      for (let j = 0; j < segments; j++) {
        const angle = (TAU * j) / segments;
        const q = power;
        const D = add(mul(U, pow(cos(angle), q)), V, pow(sin(angle), q));
        const N = unit(add(mul(U, pow(cos(angle), 2 - q)), V, pow(sin(angle), 2 - q)));
        const point = add(p, D, radius);
        const width = Math.max(0.005, step - radius * dot(bend, D));
        // Approximate ambient occlusion once, independent of the view.
        let occ = 0;
        for (let k = 0; k < layers; k += 3) {
          const dx = path[k][0] - point[0],
            dy = path[k][1] - point[1],
            dz = path[k][2] - point[2];
          const len = dx * dx + dy * dy + dz * dz;
          occ += Math.max(0, dx * N[0] + dy * N[1] + dz * N[2] + 0.25) / (len * len);
        }
        const ambient = Math.exp(-shadow * occ);
        const a = cursor / 8,
          b = a + (j === segments - 1 ? 1 - segments : 1) * profile.length;
        profile.forEach(([offset, r, gloss], l) => {
          for (let ax = 0; ax < 3; ax++) data[cursor++] = p[ax] + D[ax] * r * radius + T[ax] * width * offset;
          data.set(N, cursor);
          cursor += 3;
          data[cursor++] = ambient;
          data[cursor++] = gloss;
          if (l && index === 0) triangles.push(a + l - 1, a + l, b + l, b + l, b + l - 1, a + l - 1);
        });
        if (index === 0) {
          // Join sections at the bottom of each groove. The last section
          // meets the first after a half-turn, on the opposite side.
          const nextRow = ((i + 1) % layers) * segments;
          const seam = i === layers - 1 ? segments / 2 : 0;
          const c = (nextRow + ((j + seam) % segments)) * profile.length;
          const d = (nextRow + ((j + seam + 1) % segments)) * profile.length;
          const end = profile.length - 1;
          triangles.push(a + end, c, d, d, b + end, a + end);
        }
      }
    });
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return buffer;
  }
  const meshes = [geometry(forms[0], 0)];
  const attributes = ['position', 'normal', 'shading', 'targetPosition', 'targetNormal', 'targetShading'].map(
    (name) => gl.getAttribLocation(program, name),
  );
  attributes.forEach((i) => gl.enableVertexAttribArray(i));
  function bind(index, base) {
    if (!meshes[index]) meshes[index] = geometry(forms[index], index);
    gl.bindBuffer(gl.ARRAY_BUFFER, meshes[index]);
    gl.vertexAttribPointer(attributes[base], 3, gl.FLOAT, false, 32, 0);
    gl.vertexAttribPointer(attributes[base + 1], 3, gl.FLOAT, false, 32, 12);
    gl.vertexAttribPointer(attributes[base + 2], 2, gl.FLOAT, false, 32, 24);
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(triangles), gl.STATIC_DRAW);
  const rotation = gl.getUniformLocation(program, 'rotation');
  const morph = gl.getUniformLocation(program, 'morph');
  function draw(x, y, z, from = 0, to = from, progress = 0) {
    bind(from, 0);
    bind(to, 3);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    // Column-major rotation matrix, composed once per frame (Z, X, Y).
    const cx = cos(x),
      cy = cos(y),
      cz = cos(z),
      sx = sin(x),
      sy = sin(y),
      sz = sin(z);
    gl.uniformMatrix3fv(rotation, false, [
      cy * cz + sy * sx * sz,
      cx * sz,
      cy * sx * sz - sy * cz,
      sy * sx * cz - cy * sz,
      cx * cz,
      cy * sx * cz + sy * sz,
      sy * cx,
      -sx,
      cy * cx,
    ]);
    gl.uniform1f(morph, progress);
    gl.drawElements(gl.TRIANGLES, triangles.length, gl.UNSIGNED_SHORT, 0);
  }
  return { draw, count: forms.length };
}

function mountSculpture(stage) {
  const canvas = stage.querySelector('canvas');
  const toggle = stage.querySelector('.motion');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const modal = document.querySelector('#demoModal');
  let art,
    playing = !motion.matches,
    visible = false,
    frame = 0,
    last = 0,
    time = 0;
  let pitch = 0,
    yaw = 0,
    drag = null,
    spinX = 0,
    spinY = 0;
  let hoverX = 0,
    hoverY = 0,
    tiltX = 0,
    tiltY = 0,
    scroll = 0;
  let current = 0,
    target = 0,
    requested = 0,
    progress = 0,
    nextChange = 9;

  function draw() {
    if (!art) return;
    const sweep = Math.sin(progress * Math.PI);
    const x = 0.32 + 0.22 * Math.sin(time * 0.67) + pitch + tiltX + scroll * 0.55 - sweep * 0.37;
    const y = 0.35 + 0.24 * Math.sin(time * 0.48) + yaw + tiltY + sweep * 0.44;
    const z = 1.76 + 0.4 * Math.sin(time * 0.51) + scroll * 0.7 + sweep * 0.8;
    art.draw(x, y, z, current, target, progress);
  }

  // Interpolate between adjacent forms. A manual choice gives the visitor
  // time to explore it, even at the end of an automatic rotation.
  function change(direction) {
    if (!art) return;
    requested = (requested + direction + art.count) % art.count;
    nextChange = time + 10;
    if (!playing) {
      current = target = requested;
      progress = 0;
      draw();
    }
  }
  stage.querySelector('.previous').addEventListener('click', () => change(-1));
  stage.querySelector('.next').addEventListener('click', () => change(1));

  function canPlay() {
    return art && playing && visible && !modal.open && !drag && !document.hidden;
  }
  function animate(now) {
    frame = 0;
    if (!canPlay()) return;
    const elapsed = now - last;
    if (elapsed >= 1000 / 60 - 1) {
      const dt = Math.min(elapsed, 100) * 0.001;
      time += dt;
      last = now;
      if (time >= nextChange) change(1);
      if (target === current) target = requested;
      if (target !== current) {
        progress += dt / 1.28;
        if (progress >= 1) {
          current = target;
          progress = 0;
        }
      }
      const friction = Math.exp(-4 * dt);
      pitch += spinX * dt;
      yaw += spinY * dt;
      spinX *= friction;
      spinY *= friction;
      const ease = 1 - Math.exp(-8 * dt);
      tiltX += (hoverX - tiltX) * ease;
      tiltY += (hoverY - tiltY) * ease;
      scroll += (Math.min(1, Math.max(0, scrollY / canvas.clientHeight)) - scroll) * ease;
      draw();
    }
    frame = requestAnimationFrame(animate);
  }
  function sync() {
    toggle.setAttribute('aria-label', playing ? 'Pause rotation' : 'Play rotation');
    toggle.classList.toggle('is-paused', !playing);
    if (!frame && canPlay()) {
      last = performance.now();
      frame = requestAnimationFrame(animate);
    }
  }
  function resize() {
    const px = Math.min(1200, Math.round(canvas.clientWidth * Math.max(1, devicePixelRatio)));
    if (px && canvas.width !== px) {
      canvas.width = canvas.height = px;
    }
    draw();
  }
  function start() {
    try {
      art = createSculpture(canvas);
    } catch (error) {
      console.warn('Using the static loop artwork.', error);
    }
    if (!art) return;
    stage.classList.add('is-interactive');
    canvas.tabIndex = 0;
    resize();
    sync();
  }
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    art = null;
    stage.classList.remove('is-interactive');
    canvas.tabIndex = -1;
    cancelAnimationFrame(frame);
    frame = 0;
  });
  canvas.addEventListener('webglcontextrestored', start);
  start();
  if (!art) return;
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(canvas);
  document.addEventListener('visibilitychange', sync);
  new MutationObserver(sync).observe(modal, { attributes: true, attributeFilter: ['open'] });
  function setPlaying(on) {
    playing = on;
    spinX = spinY = 0;
    if (!on && motion.matches) {
      current = target = requested;
      progress = 0;
      draw();
    }
    sync();
  }
  toggle.addEventListener('click', () => setPlaying(!playing));
  motion.addEventListener('change', () => setPlaying(!motion.matches));

  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || drag) return;
    canvas.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, stamp: e.timeStamp };
    spinX = spinY = hoverX = hoverY = 0;
    nextChange = time + 10;
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) {
      if (e.pointerType === 'mouse') {
        hoverX = (e.offsetY / canvas.clientHeight - 0.5) * 0.36;
        hoverY = (e.offsetX / canvas.clientWidth - 0.5) * 0.48;
      }
      return;
    }
    if (drag.id !== e.pointerId) return;
    const factor = 4 / canvas.clientWidth;
    const dx = (e.clientX - drag.x) * factor,
      dy = (e.clientY - drag.y) * factor;
    yaw += dx;
    pitch += dy;
    const speed = 1000 / Math.max(12, e.timeStamp - drag.stamp);
    spinX = Math.max(-6, Math.min(6, dy * speed));
    spinY = Math.max(-6, Math.min(6, dx * speed));
    drag.x = e.clientX;
    drag.y = e.clientY;
    drag.stamp = e.timeStamp;
    draw();
  });
  canvas.addEventListener('pointerleave', () => {
    hoverX = hoverY = 0;
  });
  canvas.addEventListener('lostpointercapture', (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    if (!playing || e.timeStamp - drag.stamp > 90) spinX = spinY = 0;
    drag = null;
    sync();
  });
  canvas.addEventListener('keydown', (e) => {
    switch (e.key) {
      case 'ArrowRight':
        yaw += 0.18;
        break;
      case 'ArrowLeft':
        yaw -= 0.18;
        break;
      case 'ArrowUp':
        pitch -= 0.18;
        break;
      case 'ArrowDown':
        pitch += 0.18;
        break;
      default:
        return;
    }
    e.preventDefault();
    nextChange = time + 10;
    draw();
  });
}
// Paint the static poster before setting up the GPU resources.
requestAnimationFrame(() =>
  requestAnimationFrame(() => mountSculpture(document.querySelector('.sculpture'))),
);
