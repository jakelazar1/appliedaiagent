// The paint is wrapped around a single 24-gore balloon. Each design repeats on
// the opposite side so it can be seen when visitors turn the basket around.
(() => {
  'use strict';
  const { sin, cos, PI, hypot, exp, pow } = Math,
    tau = 2 * PI;
  const names = ['Sunrise', 'Wine Country', 'Night Flight'];
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

  function paint(style) {
    const sheet = document.createElement('canvas');
    sheet.width = 2048;
    sheet.height = 1024;
    const pen = sheet.getContext('2d');
    pen.scale(sheet.width / 2400, sheet.height / 1200);

    function rect(color, x, y, w, h) {
      pen.fillStyle = color;
      pen.fillRect(x, y, w, h);
    }
    function band(color, y, h) {
      rect(color, 0, y, 2400, h);
    }
    function patch(color, ...corners) {
      pen.fillStyle = color;
      pen.beginPath();
      for (let i = 0; i < corners.length; i += 2) pen.lineTo(corners[i], corners[i + 1]);
      pen.closePath();
      pen.fill();
    }
    // Same tapered rays as the Applied AI Agent mark.
    function sunburst(x, y, size, color) {
      pen.save();
      pen.translate(x, y);
      pen.scale(size / 20, size / 20);
      for (let i = 0; i < 16; i++) {
        patch(color, -2, -20, 2, -20, 1.4, -5, -1.4, -5);
        pen.rotate(tau / 16);
      }
      pen.restore();
    }
    const ivory = '#ffefce',
      orange = '#ff571b',
      ink = '#24242b',
      gold = '#eca447';
    if (style === 0) {
      // Broad race stripes with a continuous orange field for the mark.
      band(orange, 0, 1200);
      for (let i = 0; i < 24; i++) {
        const k = Math.min(i % 12, 11 - (i % 12));
        if (k === 2 || k === 4) rect(ivory, 100 * i, 104, 100, 934);
        if (k === 3 || k === 5) rect('#f84310', 100 * i, 104, 100, 934);
      }
      for (let x = 0; x <= 2400; x += 1200) sunburst(x, 590, 144, ivory);
      band('#cc3210', 0, 90);
      band(ivory, 72, 9);
      band('#ff7b22', 1038, 67);
      band(ivory, 1052, 11);
      band('#da370e', 1105, 95);
    } else if (style === 1) {
      // A continuous mural, with the vineyard rows meeting at the throat.
      band('#ffedc4', 0, 1200);
      for (let x = 0; x <= 2400; x += 1200) {
        pen.fillStyle = '#ff5816';
        pen.beginPath();
        pen.arc(x, 580, 169, 0, tau);
        pen.fill();
      }
      const hills = ['#f5a144', '#e86b22', '#be4218', '#782c1d', '#35231f'];
      hills.forEach((color, k) => {
        pen.beginPath();
        for (let x = 0; x <= 2400; x += 3) {
          const t = (x * tau) / 1200;
          const y = 598 + k * 77 + 64 * sin(1.5 * t + k * 2.3) + 21 * cos(3 * t + k) + 7 * sin(6 * t + k * 4);
          pen.lineTo(x, y + 1.4 * sin(37 * t));
          if (k === 3 && x % 54 === 0 && cos(t * 4) > 0.2) {
            const h = 54 + 18 * sin(3 * t);
            pen.bezierCurveTo(x - 13, y, x - 3, y - h, x, y - h);
            pen.bezierCurveTo(x + 3, y - h, x + 11, y, x, y);
          }
        }
        pen.lineTo(2400, 1200);
        pen.lineTo(0, 1200);
        pen.fillStyle = color;
        pen.fill();
      });
      for (let x = -600; x <= 3000; x += 1200) {
        for (let i = -9; i <= 9; i++) {
          const r = x + 500 + i * 8,
            b = x + 500 + i * 73;
          patch('#e17929', r, 842, b, 1180, b + 34, 1180);
        }
        sunburst(x + 600, 227, 65, '#d94615');
      }
      band(ink, 0, 90);
      band(orange, 90, 12);
      band(ink, 1120, 80);
    } else {
      band(ink, 0, 1200);
      for (let i = 0; i < 24; i++) {
        const x = i * 100;
        patch(i % 2 ? orange : gold, x, 165, x + 100, 165, x + 50, i % 2 ? 346 : 296);
        patch(i % 2 ? gold : orange, x, 1010, x + 50, i % 2 ? 795 : 745, x + 100, 1010);
        patch(gold, x + 50, 1010, x + 100, 1072, x + 50, 1134, x, 1072);
        if (i % 6 === 2 || i % 6 === 3) {
          patch(orange, x, 575, x + 50, 472, x + 100, 575, x + 50, 678);
        }
      }
      for (let x = 0; x <= 2400; x += 600) sunburst(x, 575, 134, ivory);
      band(orange, 0, 135);
      band(gold, 151, 7);
      band(gold, 987, 7);
      band(orange, 1140, 60);
    }
    band('#2c2020', 0, 34);
    band('#361e18', 1180, 20);
    return sheet;
  }

  // A tile of ripstop cloth. RG hold the slope of small puckers near the
  // load tapes. B holds the threads, seam shadows and fine woven grain.
  function cloth() {
    const n = 256,
      data = new Uint8ClampedArray(n * n * 4),
      height = new Float32Array(n * n);
    let seed = 68;
    const noise = () => (seed = Math.imul(16807, seed) >>> 0) / 4294967296 - 0.5;
    const at = (i, j) => (j & 255) * n + (i & 255);
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const x = i / n,
          y = j / n,
          u = x * tau,
          v = y * tau;
        const h = sin(9 * v + 2 * cos(3 * v) + 2 * sin(2 * u)) + 0.6 * sin(21 * v + 3 * sin(u) + cos(11 * v));
        const w = sin(12 * u + cos(7 * u) + 1.6 * sin(v)) + 0.55 * sin(29 * u + 2 * cos(2 * v) + sin(8 * u));
        height[at(i, j)] =
          h * (0.2 + pow(Math.abs(cos(u * 0.5)), 12)) +
          w * (0.18 + pow(Math.abs(cos(v * 0.5)), 22)) +
          0.16 * sin(4 * u + 2 * v);
      }
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const k = at(i, j) * 4,
          edge = Math.min(i, n - i),
          row = Math.min(j, n - j);
        data[k] = 128 + (height[at(i + 1, j)] - height[at(i - 1, j)]) * 53;
        data[k + 1] = 128 + (height[at(i, j + 1)] - height[at(i, j - 1)]) * 62;
        data[k + 2] =
          221 +
          noise() * 25 +
          (i % 12 === 0 || j % 12 === 0 ? -8 : 0) -
          (edge < 1 ? 96 : edge < 5 ? 56 : edge < 7 ? 16 : 0) -
          (row < 1 ? 75 : row < 4 ? 31 : 0) +
          (edge === 6 || row === 4 ? 27 : 0);
        data[k + 3] = 255;
      }
    return data;
  }

  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const unit = (a) => {
    const d = hypot(...a) || 1;
    return a.map((x) => x / d);
  };
  const cross = ([x, y, z], [u, v, w]) => [y * w - z * v, z * u - x * w, x * v - y * u];
  const polar = (a, r, y) => [sin(a) * r, y, cos(a) * r];

  function model() {
    const vertices = [],
      faces = [];
    function vertex(p, n, albedo, material = 1, u = 0, v = 0) {
      vertices.push(...p, ...n, ...albedo, material, u, v);
    }
    // Adjacent parametric patches share one indexed draw call.
    function grid(cols, rows, sample) {
      let i = vertices.length / 12;
      for (let y = 0; y <= rows; y++)
        for (let x = 0; x <= cols; x++, i++) {
          sample(x / cols, y / rows);
          if (x && y) {
            const a = i - cols - 2;
            faces.push(a, a + 1, i, a, i, i - 1);
          }
        }
    }
    // Arc length parametrization keeps the print undistorted around the crown.
    const rings = [];
    let length = 0;
    function cubic(a, b, c, d, t) {
      const s = 1 - t;
      return a * s * s * s + 3 * b * t * s * s + 3 * c * t * t * s + d * t * t * t;
    }
    for (let i = 0; i <= 120; i++) {
      const crown = i < 54,
        t = crown ? i / 54 : (i - 54) / 66;
      const r = crown ? cubic(0.001, 0.59, 1, 1, t) : cubic(1, 1, 0.3, 0.174, t);
      const y = crown ? cubic(1.32, 1.32, 0.98, 0.435, t) : cubic(0.435, -0.13, -0.61, -0.838, t);
      if (i) length += hypot(r - rings[i - 1].r, y - rings[i - 1].y);
      rings.push({ r, y, length });
    }
    for (const row of rings) row.v = row.length / length;

    const gores = 24,
      divisions = 12;
    const point = (a, i) => {
      const { r, y, v } = rings[i];
      const seam = pow(Math.abs(cos(a * gores * 0.5)), 3.2);
      const bulge = (0.005 - 0.03 * seam) * r;
      const puff = 0.004 * sin(v * PI) * sin(PI * v * 14) ** 2;
      const flutter = 0.0008 * sin(48 * a + 38 * v) * cos(77 * v + 22 * a);
      const d = bulge + puff + flutter * r;
      return polar(a, r + d * rowNormals[i][0], y + d * rowNormals[i][1]);
    };
    const rowNormals = rings.map((row, i) => {
      const lo = rings[i - 1] || row,
        hi = rings[i + 1] || row;
      return unit([lo.y - hi.y, hi.r - lo.r]);
    });
    grid(gores * divisions, rings.length - 1, (u, t) => {
      const a = (u - 0.5) * tau,
        i = Math.round(t * (rings.length - 1)),
        v = rings[i].v;
      const da = add(point(a + 0.002, i), point(a - 0.002, i), -1);
      const dv = add(point(a, Math.min(120, i + 1)), point(a, Math.max(0, i - 1)), -1);
      const n = unit(cross(dv, da));
      const seam = pow(Math.abs(cos(a * gores * 0.5)), 9);
      const panel = 0.992 + 0.018 * sin(7 * Math.floor(u * gores) + 9 * Math.floor(v * 14));
      vertex(point(a, i), n, [1 - 0.16 * seam, panel, 0], 0, u, v);
    });

    function pipe(path, steps, radius, color, guide = [0, 1, 0], sides = 6) {
      let p, X, Y;
      grid(sides, steps, (u, v) => {
        if (!u) {
          p = path(v);
          const along = unit(add(path(v + 0.001), path(v - 0.001), -1));
          X = unit(cross(along, guide));
          Y = cross(X, along);
        }
        const n = add(
          X.map((x) => x * sin(u * tau)),
          Y,
          cos(u * tau),
        );
        vertex(add(p, n, radius), n, color);
      });
    }
    function strut(a, b, radius, color) {
      const d = add(b, a, -1);
      pipe((t) => add(a, d, t), 1, radius, color, Math.abs(d[0]) < Math.abs(d[1]) ? [1, 0, 0] : [0, 1, 0]);
    }
    const cord = [0.23, 0.14, 0.085],
      leather = [0.29, 0.13, 0.065],
      brass = [0.85, 0.54, 0.22],
      steel = [0.25, 0.23, 0.22];
    const band = (r, y, w, color) => pipe((t) => polar(t * tau, r, y), 40, w, color);
    band(0.105, 1.312, 0.007, cord);
    band(0.173, -0.838, 0.007, leather);
    // Reinforced mouth, load lines, and the burner frame.
    grid(48, 1, (u, v) =>
      vertex(
        polar(tau * u, 0.174 - 0.017 * v, -0.837 - v * 0.063),
        polar(tau * u, 1, -0.18),
        [0.21, 0.146, 0.13],
        2,
        u,
        v,
      ),
    );
    band(0.157, -0.901, 0.005, brass);
    const basketAngle = 0.52;
    function basketPoint(a, r, y) {
      const x = r * sin(a),
        z = 0.8 * r * cos(a);
      return [x * cos(basketAngle) + z * sin(basketAngle), y, z * cos(basketAngle) - x * sin(basketAngle)];
    }
    for (let i = 0; i < 4; i++) {
      const a = PI / 4 + (i * PI) / 2;
      const post = basketPoint(a, 0.131, -1.087);
      for (let j = -1; j <= 1; j++) {
        strut(polar(a + basketAngle + (j * tau) / 12, 0.158, -0.899), post, 0.0027, cord);
      }
      strut(post, basketPoint(a, 0.157, -1.205), 0.008, steel);
      strut(post, basketPoint(a + PI / 2, 0.131, -1.087), 0.005, brass);
      strut(post, basketPoint(a - PI / 2, 0.157, -1.205), 0.0024, leather);
    }
    for (let i = 0; i < 5; i++) band(0.045, -1.102 + i * 0.008, 0.005, i % 2 ? steel : brass);
    band(0.046, -1.118, 0.007, steel);
    // A glowing core sits inside the burner. Its light also reaches the nylon.
    grid(18, 16, (u, v) =>
      vertex(
        polar(u * tau, (0.026 + 0.036 * v) * (1 - v ** 7), -1.074 + v * 0.292),
        polar(u * tau, 1, 0),
        [1, 1, 1],
        3,
        u,
        v,
      ),
    );
    // Tapered wicker basket with braided courses, padded rails and leather stays.
    function perimeter(t, h, offset = 0) {
      const a = t * tau,
        rounded = (x) => Math.sign(x) * pow(Math.abs(x), 0.34);
      const x = rounded(sin(a)),
        z = rounded(cos(a));
      return basketPoint(Math.atan2(x, z), (0.107 + 0.018 * h + offset) * hypot(x, z), -1.366 + h * 0.16);
    }
    const wicker = [0.68, 0.386, 0.154];
    grid(40, 1, (u, v) => vertex(perimeter(u, v, -0.005), polar(u * tau + basketAngle, 1, 0), leather));
    grid(40, 1, (u, v) => vertex(v ? perimeter(u, 0) : [0, -1.366, 0], [0, -1, 0], cord));
    for (let i = 0; i <= 13; i++) {
      const edge = !i || i === 13;
      const color = edge ? leather : wicker.map((k) => k * (0.94 + 0.12 * cos(4 * i)));
      pipe(
        (t) => perimeter(t, i / 13, 0.002 * cos(32 * t * tau + i * PI)),
        edge ? 48 : 96,
        edge ? 0.013 : 0.0067,
        color,
      );
    }
    for (let i = 0; i < 8; i++) {
      const t = i / 8 + 1 / 16;
      strut(perimeter(t, 0, 0.008), perimeter(t, 1, 0.008), 0.0085, leather);
      strut(perimeter(t, 0.72, 0.014), perimeter(t, 0.825, 0.014), 0.0085, brass);
    }
    // Draw the translucent bloom around the jet last so the rig is lit through it.
    grid(1, 1, (u, v) => vertex([0, -0.982, 0], [0, 0, 1], [1, 1, 1], 4, u, v));
    return { vertices: new Float32Array(vertices), faces: new Uint16Array(faces) };
  }

  function renderer(gl) {
    const program = gl.createProgram();
    function shader(type, source) {
      const s = gl.createShader(type);
      gl.shaderSource(s, source);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(program, s);
      gl.deleteShader(s);
    }
    shader(
      gl.VERTEX_SHADER,
      `
      attribute vec3 position, normal;
      attribute vec4 material;
      attribute vec2 texCoord;
      uniform mat3 rotation;
      uniform vec3 drift;
      uniform float fire, clock;
      varying vec3 N, P;
      varying vec4 paint;
      varying vec2 uv;
      void main(){
        vec3 local=position;
        if (material.w>2.5 && material.w<3.5) {
          float v=texCoord.y;
          local.y=-1.074+(local.y+1.074)*fire*(.94+.06*cos(31.*clock));
          local.xz*=.94+.18*sin(v*20.-clock*28.+texCoord.x*12.566);
          local.x+=.013*sin(21.*clock+v*6.)*v;
        }
        N=rotation*normal;
        P=rotation*local;
        if (material.w>3.5) {
          P.xy+=(texCoord-.5)*vec2(.52,.6);
          P.z+=.18;
        }
        paint=material;
        uv=texCoord;
        // Recede slightly as we climb. The extra 9% above the stage is headroom.
        gl_Position=vec4(.658*(P.xy+drift.xy),-P.z*.28,1.-P.z*.13+.106*drift.z);
        gl_Position.y=(gl_Position.y+(.178*drift.z-.09)*gl_Position.w)/1.09;
      }`,
    );
    shader(
      gl.FRAGMENT_SHADER,
      `
      precision highp float;
      uniform sampler2D oldPaint, newPaint, stitches;
      uniform float phase, fire;
      varying vec3 N, P;
      varying vec4 paint;
      varying vec2 uv;
      void main(){
        vec3 n=normalize(N);
        vec3 view=normalize(vec3(0.,0.,7.69)-P);
        vec3 L=normalize(vec3(-.79,.83,.54));
        vec3 color;
        if(paint.w<.5){
          // Pinched seams and small folds in the sunlit translucent fabric.
          vec3 fabric=texture2D(stitches,uv*vec2(24.,14.)).rgb;
          vec3 tangent=normalize(vec3(n.z,0.,-n.x)+vec3(.0001,0.,0.));
          n=normalize(n+.39*((fabric.r-.5)*tangent+(fabric.g-.5)*cross(n,tangent)));
          float sweep=smoothstep(0.,.35,1.35*phase-(.5-.45*P.x+.08*P.y));
          vec3 base=mix(texture2D(oldPaint,uv).rgb,texture2D(newPaint,uv).rgb,sweep);
          float shade=dot(n,L);
          float rim=pow(max(0.,1.-abs(dot(n,view))),3.);
          float satin=pow(max(0.,dot(n,normalize(view+L))),15.);
          float lit=smoothstep(-.35,1.,shade);
          float sky=.5+.5*n.y;
          vec3 light=vec3(.45,.31,.32)+sky*vec3(.35,.41,.46)+lit*vec3(.43,.435,.38);
          float fade=1.-smoothstep(.73,1.04,uv.y);
          color=base*light*mix(.61,1.,fade);
          color+=vec3(1.,.78,.52)*(.15*satin+.085*rim+.046*lit);
          color+=base.r*vec3(.18,.046,.015)*(1.-lit)*sky;
          color*=paint.r*paint.g*fabric.b*1.15;
          color.gb = min(color.gb, vec2(.83)) + .44 * max(vec2(0.),color.gb - .83);
          float glow=smoothstep(.59,1.04,uv.y);
          color+=fire*glow*vec3(1.,.49,.065)*(.29+.84*base.r);
          if (dot(n,view)<-.35) color*=.37;
        }else if(paint.w<2.5){
          float shine=pow(max(0.,dot(n,normalize(view+L))),9.);
          color=paint.rgb*(.69+.48*dot(n,L)+.12*n.y)+.2*shine;
          if(paint.w>1.5){
            color+=vec3(1.,.35,.05)*fire*(.1+.67*uv.y*uv.y);
          }else{
            color+=fire*vec3(1.,.36,.045)*.41*smoothstep(-1.33,-1.01,P.y);
          }
        }else{
          if(paint.w>3.5){
            vec2 r=uv-.5;
            float aura=fire*.56*exp(-dot(r,r)*26.);
            gl_FragColor=vec4(vec3(1.,.49,.06)*aura,aura);
            return;
          }
          if(fire<.04) discard;
          float core=smoothstep(.24,.94,dot(n,view));
          vec3 jet=mix(vec3(1.,.28,.01),vec3(1.,1.,.87),core);
          color=mix(vec3(.2,.56,1.),jet,smoothstep(.02,.17,uv.y));
        }
        gl_FragColor=vec4(color,1.);
      }`,
    );
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const { vertices, faces } = model();
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, faces, gl.STATIC_DRAW);
    function input(name, n, start) {
      const index = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(index);
      gl.vertexAttribPointer(index, n, gl.FLOAT, false, 48, start * 4);
    }
    input('position', 3, 0);
    input('normal', 3, 3);
    input('material', 4, 6);
    input('texCoord', 2, 10);
    const uniform = (key) => gl.getUniformLocation(program, key);
    const rotation = uniform('rotation'),
      move = uniform('drift'),
      phase = uniform('phase'),
      fire = uniform('fire'),
      clock = uniform('clock');
    function texture(index) {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      if (index < 0) {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, cloth());
      } else {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, paint(index));
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      }
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      return tex;
    }
    gl.uniform1i(uniform('oldPaint'), 0);
    gl.uniform1i(uniform('newPaint'), 1);
    gl.uniform1i(uniform('stitches'), 2);
    gl.activeTexture(gl.TEXTURE2);
    texture(-1);
    const paints = [];
    return ({ pitch: x, yaw: y, roll: z, dx, dy, altitude = 0, heat, time, current, target, progress }) => {
      const cx = cos(x),
        sx = sin(x),
        cy = cos(y),
        sy = sin(y),
        cz = cos(z),
        sz = sin(z);
      // First turn about the vertical axis, then tilt and rock the whole rig.
      gl.uniformMatrix3fv(rotation, false, [
        cz * cy - sz * sx * sy,
        sz * cy + cz * sx * sy,
        -cx * sy,
        -sz * cx,
        cz * cx,
        sx,
        cz * sy + sz * sx * cy,
        sz * sy - cz * sx * cy,
        cx * cy,
      ]);
      gl.uniform3f(move, dx, dy, altitude);
      gl.uniform1f(phase, progress);
      gl.uniform1f(fire, heat);
      gl.uniform1f(clock, time);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, (paints[current] ??= texture(current)));
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, (paints[target] ??= texture(target)));
      gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.drawElements(gl.TRIANGLES, faces.length, gl.UNSIGNED_SHORT, 0);
    };
  }

  // Flight controls
  function mount(stage) {
    const area = stage.querySelector('.balloon-art');
    const canvas = area.querySelector('canvas');
    const poster = area.querySelector('img');
    const fallback = ['balloon', 'balloon-valley', 'balloon-night'];
    const caption = stage.querySelector('.turn-hint');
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
      spin = 0;
    let hoverX = 0,
      hoverY = 0,
      tiltX = 0,
      tiltY = 0,
      scroll = 0;
    let previousY = null,
      fuel = 0,
      warmth = 0,
      altitude = 0;
    let current = 0,
      target = 0,
      requested = 0,
      progress = 0,
      nextChange = 12;

    function label() {
      const name = names[current] + ' hot air balloon.';
      canvas.setAttribute(
        'aria-label',
        name +
          ' Move your mouse up, tap, or press Enter to fire the burner. Drag or use arrow keys to rotate. Space pauses or resumes flight.',
      );
      caption.textContent = art ? 'Drag to rotate' : names[current];
      if (!art) {
        poster.alt = name;
        poster.src = 'assets/' + fallback[current] + '.webp';
      }
    }
    function draw() {
      const wave = time * 0.86;
      const sweep = sin(PI * progress);
      // A low pilot pulse warms the balloon during its natural drifting cycle.
      const idle = 0.97 * pow(Math.max(0, cos(wave + 0.23)), 8);
      const heat = Math.max(idle, clamp(2 * fuel, 0, 1));
      const dx = 0.125 * sin(time * 0.53) + 0.085 * tiltX;
      const dy = clamp(
        (0.072 * sin(wave) + 0.017 * sin(time * 0.31)) * (1 - 0.65 * altitude) +
          0.098 * altitude -
          0.026 * tiltY +
          0.075 * scroll,
        -0.057,
        0.124,
      );
      const roll =
        -0.066 +
        0.059 * sin(time * 0.53 - 0.3) +
        0.018 * sin(time * 1.32) +
        0.018 +
        0.05 * tiltX +
        0.055 * sweep;
      area.style.setProperty('--shadow-shift', (dx * 62 + roll * 54).toFixed(2) + '%');
      area.style.setProperty('--shadow-depth', (1 - dy * 1.8 - altitude * 0.27).toFixed(3));
      if (!art) {
        // Devices without WebGL still get a moving render and design controls.
        area.style.setProperty('--burn', heat.toFixed(3));
        const position = `translate(${dx * 33}%, ${-dy * 33 - altitude * 8.9}%)`;
        const sway = `rotate(${-roll - 0.066}rad) scale(${1 - 0.096 * altitude})`;
        area.style.setProperty('--flight', position + ' ' + sway);
        return;
      }
      art({
        pitch: clamp(-0.085 + 0.068 * sin(time * 0.69) + pitch + 0.14 * tiltY + 0.24 * scroll, -0.68, 0.61),
        yaw: -0.086 + 0.255 * sin(time * 0.45) + yaw + 0.42 * tiltX + 0.43 * sweep,
        roll,
        dx,
        dy,
        altitude,
        heat,
        time,
        current,
        target,
        progress,
      });
    }
    function settle() {
      current = target = requested;
      progress = 0;
      label();
      draw();
    }
    function change(direction) {
      requested = (requested + direction + names.length) % names.length;
      nextChange = time + 12;
      if (!playing || !art) settle();
    }
    stage.querySelector('.previous').addEventListener('click', () => change(-1));
    stage.querySelector('.next').addEventListener('click', () => change(1));

    // Small strokes crack the valve open. Longer strokes fill it. The two
    // response times let the flame precede the climb and the air cool slowly.
    function fire(amount = 1) {
      if (canPlay()) fuel = clamp(fuel + amount, 0, 1);
    }
    function fly(dt) {
      const heating = clamp(fuel * 1.6, 0, 1);
      const rate = heating > warmth ? 5 : 0.85;
      warmth += (heating - warmth) * (1 - exp(-rate * dt));
      altitude += (warmth - altitude) * (1 - exp(-3.6 * dt));
      // Retain enough heat to respond even to slow trackpad movement.
      fuel = Math.max(0, fuel - Math.min(0.76, 0.18 + 1.94 * fuel) * dt);
    }
    function canPlay() {
      return playing && visible && !modal.open && !document.hidden;
    }
    function animate(now) {
      frame = 0;
      if (!canPlay()) return;
      const elapsed = now - last;
      if (elapsed >= 1000 / 60 - 1) {
        const dt = Math.min(elapsed, 100) * 0.001;
        time += dt;
        last = now;
        if (!drag && time >= nextChange) change(1);
        if (target === current) target = requested;
        if (target !== current) {
          progress += dt / 1.3;
          if (progress >= 1) {
            current = target;
            progress = 0;
            label();
          }
        }
        fly(dt);
        if (!drag) {
          yaw += spin * dt;
          spin *= exp(-3.6 * dt);
          pitch *= exp(-1.05 * dt);
        }
        const ease = 1 - exp(-5 * dt);
        tiltX += (hoverX - tiltX) * ease;
        tiltY += (hoverY - tiltY) * ease;
        scroll += (clamp(scrollY / area.clientHeight, 0, 1) - scroll) * ease;
        draw();
      }
      frame = requestAnimationFrame(animate);
    }
    function sync() {
      toggle.setAttribute('aria-label', playing ? 'Pause balloon motion' : 'Play balloon motion');
      stage.querySelector('.lift-hint').hidden = !playing;
      toggle.classList.toggle('is-paused', !playing);
      if (!canPlay()) previousY = null;
      if (!frame && canPlay()) {
        last = performance.now();
        frame = requestAnimationFrame(animate);
      }
    }
    function setPlaying(on) {
      playing = on;
      spin = 0;
      if (!on && (target !== current || current !== requested)) settle();
      sync();
    }
    toggle.addEventListener('click', () => setPlaying(!playing));
    motion.addEventListener('change', () => setPlaying(!motion.matches));

    function resize() {
      const px = Math.min(1120, Math.round(area.clientWidth * Math.max(1.25, devicePixelRatio)));
      if (art && px && (canvas.width !== px || canvas.height !== Math.round(px * 1.09))) {
        canvas.width = px;
        canvas.height = Math.round(px * 1.09);
      }
      draw();
    }
    function start() {
      try {
        const gl = canvas.getContext('webgl', { alpha: true, antialias: true });
        art = gl && renderer(gl);
      } catch (error) {
        console.warn('Using pre-rendered balloons.', error);
        art = null;
      }
      stage.classList.add('is-ready');
      stage.classList.toggle('is-interactive', !!art);
      canvas.tabIndex = art ? 0 : -1;
      label();
      resize();
      sync();
    }
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      drag = art = null;
      canvas.tabIndex = -1;
      stage.classList.remove('is-interactive');
      settle();
      sync();
    });
    canvas.addEventListener('webglcontextrestored', start);
    start();
    new ResizeObserver(resize).observe(area);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }).observe(area);
    document.addEventListener('visibilitychange', sync);
    new MutationObserver(sync).observe(modal, { attributes: true, attributeFilter: ['open'] });

    // Listen across the whole opening view. Measure pointer movement
    // independently of the moving model or the pointer's horizontal position.
    window.addEventListener(
      'pointermove',
      (e) => {
        if (e.pointerType !== 'mouse' || !canPlay()) return;
        if (previousY !== null && e.clientY < previousY)
          fire(((previousY - e.clientY) * 5) / area.clientHeight);
        previousY = e.clientY;
      },
      { passive: true },
    );
    document.documentElement.addEventListener('pointerleave', () => {
      previousY = null;
    });
    area.addEventListener('pointerup', (e) => {
      if (e.button === 0 && (!art || (drag?.id === e.pointerId && drag.distance < 6))) fire();
    });
    canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || drag) return;
      canvas.setPointerCapture(e.pointerId);
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, distance: 0, stamp: e.timeStamp };
      spin = hoverX = hoverY = 0;
      nextChange = time + 12;
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!drag) {
        if (playing && e.pointerType === 'mouse') {
          hoverX = (2 * e.offsetX) / canvas.clientWidth - 1;
          hoverY = (2 * e.offsetY) / canvas.clientHeight - 1;
        }
        return;
      }
      if (drag.id !== e.pointerId) return;
      const dx = e.clientX - drag.x,
        dy = e.clientY - drag.y;
      const turn = (dx * 5) / canvas.clientWidth;
      yaw += turn;
      pitch = clamp(pitch + (dy * 2.5) / canvas.clientHeight, -0.61, 0.61);
      spin = clamp((turn * 1000) / Math.max(12, e.timeStamp - drag.stamp), -6, 6);
      drag.distance += hypot(dx, dy);
      drag.x = e.clientX;
      drag.y = e.clientY;
      drag.stamp = e.timeStamp;
      if (!playing) draw();
    });
    canvas.addEventListener('pointerleave', () => {
      hoverX = hoverY = 0;
    });
    canvas.addEventListener('lostpointercapture', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      if (!playing || e.timeStamp - drag.stamp > 90 || drag.distance < 6) spin = 0;
      drag = null;
      sync();
    });
    canvas.addEventListener('keydown', (e) => {
      switch (e.key) {
        case 'ArrowRight':
          yaw += 0.2;
          break;
        case 'ArrowLeft':
          yaw -= 0.2;
          break;
        case 'ArrowUp':
          fire(0.6);
          pitch = Math.max(-0.61, pitch - 0.18);
          break;
        case 'ArrowDown':
          pitch = Math.min(0.61, pitch + 0.18);
          break;
        case 'Enter':
          if (!e.repeat) fire();
          break;
        case ' ':
          if (!e.repeat) setPlaying(!playing);
          break;
        default:
          return;
      }
      e.preventDefault();
      spin = 0;
      nextChange = time + 12;
      draw();
    });
  }
  // Allow the poster to paint before preparing the GPU resources.
  requestAnimationFrame(() => requestAnimationFrame(() => mount(document.querySelector('.balloon'))));
})();
