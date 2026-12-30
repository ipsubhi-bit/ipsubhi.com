// The person in the hero: a 3D figure made of points. figure.bin holds 12 bytes a point: position, normal, brightness, head?, accent?
(async () => {
  const box = document.querySelector('.figure'), hero = document.querySelector('.hero'), canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true });
  if (!gl) return;                                                     // the picture stays
  const still = matchMedia('(prefers-reduced-motion: reduce)'), hover = matchMedia('(hover: hover)').matches;
  const data = await fetch('figure.bin').then(r => r.ok ? r.arrayBuffer() : Promise.reject()).catch(() => null);
  if (!data) return;

  const VS = `#version 300 es
    layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec3 k; // k: brightness, head, accent
    uniform vec2 turn, ptr; uniform float time, born, away, split, px, aspect;
    out float a; out vec3 c; out float soft;
    vec3 rnd(float i) { return fract(sin(vec3(i, i + 7.1, i + 13.7) * vec3(12.9898, 78.233, 37.719)) * 43758.5453); }
    mat3 ry(float a) { float c = cos(a), s = sin(a); return mat3(c, 0, -s, 0, 1, 0, s, 0, c); }
    mat3 rx(float a) { float c = cos(a), s = sin(a); return mat3(1, 0, 0, 0, c, s, 0, -s, c); }
    void main() {
      vec3 r = rnd(float(gl_VertexID)), o = vec3(0, -1, -.1), q = p * 32767. / 8000., m = n;
      mat3 body = ry(turn.x * .3), head = ry(turn.x) * rx(turn.y);
      if (k.y > .5) { q = head * (q - o) + o; m = head * m; } else { q = body * q; m = body * m; }
      float edge = smoothstep(.0, .22, m.z);
      // a few points keep drifting off to the bright side; the rest breathe
      float dust = step(.965, r.x), life = fract(time * .05 * (.5 + r.y) + r.z);
      q += (r - .5) * .018 + .010 * sin(time * (.6 + r) + r.zxy * 6.28);
      q += dust * life * vec3(2.2 + r.z * 1.6, (r.y - .35) * 1.8, r.x * .6);
      // points arrive from a cloud, and leave as the page scrolls on
      float go = clamp(born * 1.7 - r.y * .7, 0., 1.); go = 1. - pow(1. - go, 3.);
      vec3 cloud = normalize(r - .5) * (2.2 + 2.4 * r.z);
      q = mix(cloud + vec3(0, -.8, 0), q, go) + away * (cloud * .8 + vec3(1.4, .8, 0)) * (.3 + r.x);
      vec2 s = vec2(q.x, q.y + .78) / (9.6 - q.z) * 3.88;
      // the pointer pushes points aside
      vec2 d = s - ptr; float f = exp(-dot(d, d) * 38.); s += normalize(d + 1e-4) * f * .07;
      gl_Position = vec4(s, 0, 1);
      float lit = smoothstep(split - .012, split + .012, s.x);
      soft = 1. - lit;
      a = edge * mix(.34, 1., lit) * (.05 + 1.05 * k.x) * go * (1. - away * .8) * mix(1., 1. - life, dust);
      c = mix(vec3(.93, .96, 1.), vec3(.37, .91, 1.), max(k.z, soft * .35));
      gl_PointSize = px * (.62 + .75 * r.z + .5 * k.x) * mix(1., 1.9, soft) * (1. + dust * 1.5 * r.y);
    }`;
  const FS = `#version 300 es
    precision mediump float; in float a, soft; in vec3 c; out vec4 o;
    void main() { float d = length(gl_PointCoord - .5) * 2., v = a * (1. - smoothstep(mix(.62, .0, soft), 1., d)); o = vec4(c * v, v); }`;
  const prog = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return console.error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  [[gl.SHORT, 0], [gl.BYTE, 6], [gl.UNSIGNED_BYTE, 9]].forEach(([type, at], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, type, true, 12, at); });
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const at = Object.fromEntries(['turn', 'ptr', 'time', 'born', 'away', 'split', 'px', 'aspect'].map(n => [n, gl.getUniformLocation(prog, n)]));

  const now = { x: 0, y: 0, split: 0, away: 0, px: 9, py: 9 }, want = { ...now };
  let size = 0, count = 0, begun, last = 0, seen = true, raf = 0;
  const fit = () => {
    size = Math.round(box.clientWidth * Math.min(devicePixelRatio, 2));
    if (canvas.width !== size) { canvas.width = canvas.height = size; gl.viewport(0, 0, size, size); }
    count = Math.min(data.byteLength / 12, box.clientWidth < 520 ? 18000 : 30000);
  };
  const frame = t => {
    raf = 0;
    const quiet = still.matches, dt = Math.min((t - last) / 1000, .05); last = t; begun ??= t;
    if (!hover && !quiet) { want.x = Math.sin(t / 2600) * .32; want.split = Math.sin(t / 3400) * .22; }
    want.away = quiet ? 0 : Math.min(Math.max((innerHeight * .28 - box.getBoundingClientRect().top - box.clientHeight / 2) / (box.clientHeight * .5), 0), 1);
    for (const k in now) now[k] += (want[k] - now[k]) * (quiet ? 1 : 1 - Math.exp(-dt * (k === 'away' ? 12 : 5)));
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(at.turn, now.x, now.y); gl.uniform2f(at.ptr, now.px, now.py);
    gl.uniform1f(at.time, quiet ? 0 : t / 1000); gl.uniform1f(at.born, quiet ? 1 : Math.min((t - begun) / 1900, 1));
    gl.uniform1f(at.away, now.away); gl.uniform1f(at.split, now.split); gl.uniform1f(at.px, size / 235);
    gl.drawArrays(gl.POINTS, 0, count);
    box.style.setProperty('--split', (now.split + 1) * 50 + '%');
    if (!quiet && seen && !document.hidden) raf = requestAnimationFrame(frame);
  };
  const wake = () => { if (!raf) raf = requestAnimationFrame(t => { last = t; frame(t); }); };
  if (hover) addEventListener('pointermove', e => {
    if (still.matches || !seen) return;
    const r = box.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = 1 - (e.clientY - r.top) / r.height * 2;
    want.x = Math.min(Math.max(x * .42, -.5), .5); want.y = Math.min(Math.max(-y * .16, -.14), .16);
    want.split = Math.min(Math.max(x * .8, -.62), .62); want.px = x; want.py = y;
    if (now.px === 9) { now.px = x; now.py = y; }
  }, { passive: true });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); }).observe(hero);
  new ResizeObserver(() => { fit(); wake(); }).observe(box);
  document.addEventListener('visibilitychange', wake); still.addEventListener('change', wake);
  canvas.addEventListener('webglcontextlost', () => { canvas.remove(); box.classList.remove('live'); });
  fit(); box.append(canvas); box.classList.add('live');
})();
