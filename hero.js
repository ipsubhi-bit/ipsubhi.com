// 3D tiles in the Software section: the app icons as solid tiles. Without WebGL 2 the plain image wall stays in place.
{
  const hero = document.querySelector('.stage'), wall = hero.querySelector('.wall'), canvas = hero.querySelector('canvas');
  const links = [...wall.querySelectorAll('a')];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gl = canvas.getContext('webgl2', { antialias: true, failIfMajorPerformanceCaveat: true });
  const atlas = new Image();
  if (gl) { atlas.onload = start; atlas.src = 'icons/hero-atlas.webp?v=4'; }

  function start() {
    const VS = `#version 300 es
      in vec3 aPos, aNor; in vec2 aUV;
      uniform mat3 uGroup, uTile; uniform vec3 uCenter; uniform vec2 uScale, uOffset, uCell;
      out vec3 vNor, vPos; out vec2 vUV; out float vSide;
      void main() {
        vec3 p = uGroup * (uTile * aPos + uCenter); p.z -= 7.;
        vNor = uGroup * uTile * aNor; vPos = p; vUV = (uCell + mix(vec2(.006), vec2(.994), aUV)) / vec2(4., 3.); vSide = 1. - aNor.z;
        gl_Position = vec4(p.xy * 3.95 * uScale + uOffset * -p.z, (-p.z - 6.) * 1.1 - 1., -p.z);
      }`;
    const FS = `#version 300 es
      precision highp float;
      in vec3 vNor, vPos; in vec2 vUV; in float vSide;
      uniform sampler2D uTex; uniform vec3 uLight; uniform float uAlpha, uLift; out vec4 color;
      void main() {
        vec3 n = normalize(vNor), v = normalize(-vPos), l = normalize(uLight - vPos);
        vec3 base = texture(uTex, vUV).rgb;
        float spec = pow(max(dot(n, normalize(l + v)), 0.), 38.);
        vec3 face = base * (.7 + .42 * max(dot(n, l), 0.)) + spec * .3;
        // The visible top and right edges catch the accent colour
        vec3 edge = base * .4 + vec3(.37, .906, 1.) * (pow(max(dot(n.xy, vec2(.6, .8)), 0.), 2.) * .6 + uLift * .4);
        color = vec4(mix(face, edge, smoothstep(.2, .7, vSide)), 1.) * uAlpha;
      }`;
    const prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return console.warn('Hero shader:', gl.getProgramInfoLog(prog));
    gl.useProgram(prog);

    // One rounded slab, drawn once per app: a flat front plus a bevelled side wall
    const outline = [], R = .23, STEPS = 10;
    for (let c = 0; c < 4; c++) for (let i = 0; i <= STEPS; i++) {
      const a = (c + i / STEPS) * Math.PI / 2, x = Math.cos(a), y = Math.sin(a);
      outline.push([[1, -1, -1, 1][c] * (.5 - R) + x * R, [1, 1, -1, -1][c] * (.5 - R) + y * R, x, y]);
    }
    const data = [], T = .09, B = .02;
    const put = (x, y, z, nx, ny, nz) => data.push(x, y, z, nx, ny, nz, x + .5, .5 - y);
    outline.forEach((p, i) => {
      const q = outline[(i + 1) % outline.length];
      const at = ([x, y, nx, ny], inset, z, side) => put(x - nx * inset, y - ny * inset, z, nx * side, ny * side, side ? 1 - side : 1);
      put(0, 0, T, 0, 0, 1); at(p, B, T, 0); at(q, B, T, 0);
      for (const [i0, z0, s0, i1, z1, s1] of [[B, T, 0, 0, T - B, 1], [0, T - B, 1, 0, -T, 1]]) {
        at(p, i0, z0, s0); at(p, i1, z1, s1); at(q, i1, z1, s1);
        at(p, i0, z0, s0); at(q, i1, z1, s1); at(q, i0, z0, s0);
      }
    });
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    [['aPos', 3, 0], ['aNor', 3, 12], ['aUV', 2, 24]].forEach(([name, size, at]) => {
      const loc = gl.getAttribLocation(prog, name);
      gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 32, at);
    });
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const u = Object.fromEntries(['uGroup', 'uTile', 'uCenter', 'uScale', 'uOffset', 'uCell', 'uLight', 'uAlpha', 'uLift'].map(n => [n, gl.getUniformLocation(prog, n)]));

    // Column-major 3x3 rotation, X then Y then Z
    const rot = (x, y, z) => {
      const [a, b, c, d, e, f] = [Math.cos(x), Math.sin(x), Math.cos(y), Math.sin(y), Math.cos(z), Math.sin(z)];
      return [e * c, f * c, -d, e * d * b - f * a, f * d * b + e * a, c * b, e * d * a + f * b, f * d * a - e * b, c * a];
    };
    const mul = (m, [x, y, z]) => [m[0] * x + m[3] * y + m[6] * z, m[1] * x + m[4] * y + m[7] * z, m[2] * x + m[5] * y + m[8] * z];

    let box;
    const measure = () => {
      const h = hero.getBoundingClientRect(), w = wall.getBoundingClientRect(), dpr = Math.min(devicePixelRatio, 2);
      box = { w: h.width, h: h.height, size: w.width, x: w.left - h.left + w.width / 2, y: w.top - h.top + w.height / 2, wh: w.height };
      canvas.width = box.w * dpr; canvas.height = box.h * dpr;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(u.uScale, box.size / box.w, box.size / box.h);
      gl.uniform2f(u.uOffset, box.x / box.w * 2 - 1, 1 - box.y / box.h * 2);
    };

    // Uneven depths, so tiles pull apart in layers instead of as one sheet
    const depth = [.5, 1.7, .9, 1.1, 1.4, .2, 2.1, .8, 1.9, 1.2];
    // Staggered columns of 3, 4 and 3, in reading order from the top
    const spot = [[0, 1.5], [-1, 1], [1, 1], [0, .5], [-1, 0], [1, 0], [0, -.5], [-1, -1], [1, -1], [0, -1.5]];
    const lift = links.map(() => 0);
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    let scroll = 0, begun;
    const draw = now => {
      // Assemble once the tiles are properly on screen, and pull apart only after they pass the middle
      const mid = hero.getBoundingClientRect().top + box.y;
      if (!still && begun === undefined && mid - box.h / 2 > innerHeight * .95) return;
      begun ??= now;
      const t = still ? 0 : (now - begun) / 1000;
      const target = still ? 0 : Math.min(Math.max((innerHeight * .45 - mid) / box.h, 0), 1);
      scroll += (target - scroll) * .14;
      pointer.x += (pointer.tx - pointer.x) * .07; pointer.y += (pointer.ty - pointer.y) * .07;
      const group = rot(.3 + pointer.y * .16 + scroll * .45, -.38 + pointer.x * .24 - scroll * .6, .1 + scroll * .14);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix3fv(u.uGroup, false, group);
      gl.uniform3f(u.uLight, -2.5 + pointer.x * 3, 4 - pointer.y * 2, 1);
      links.forEach((a, i) => {
        const [col, row] = spot[i];
        const p = still ? 1 : Math.min(Math.max((t - .15 - i * .04) / 1.1, 0), 1), e = 1 - (1 - p) ** 4;
        lift[i] += ((a.matches(':hover, :focus-visible') ? 1 : 0) - lift[i]) * (still ? 1 : .16);
        const spread = 1.19 * (1 + scroll * .35);
        const c = [col * spread, row * spread + scroll * depth[i] * .25,
          scroll * depth[i] * 1.5 + lift[i] * .38 + (1 - e) * -(2 + depth[i]) + (still ? 0 : Math.sin(t * .8 + i * 1.7) * .045 * e)];
        gl.uniformMatrix3fv(u.uTile, false, rot((1 - e) * -1.1, (1 - e) * 1.3 + scroll * (depth[i] - 1) * .4, 0));
        gl.uniform3fv(u.uCenter, c); gl.uniform2f(u.uCell, i % 4, Math.floor(i / 4));
        gl.uniform1f(u.uAlpha, Math.min(p * 3, 1)); gl.uniform1f(u.uLift, lift[i]);
        if (p) gl.drawArrays(gl.TRIANGLES, 0, data.length / 8);
        // Keep the real link under its tile, so click, hover and keyboard focus all work natively
        const [x, y, z] = mul(group, c), k = 3.95 / (7 - z) * box.size / 2;
        a.style.transform = `translate(${box.size / 2 + x * k}px, ${box.wh / 2 - y * k}px) translate(-50%, -50%)`;
      });
    };

    hero.classList.add('gl');
    measure();
    if (still) {
      const once = () => draw(0);
      once();
      ['pointerover', 'pointerout', 'focusin', 'focusout'].forEach(e => wall.addEventListener(e, once));
      new ResizeObserver(() => { measure(); once(); }).observe(hero);
      return;
    }
    new ResizeObserver(() => { measure(); draw(performance.now()); }).observe(hero);
    addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      pointer.tx = e.clientX / innerWidth * 2 - 1; pointer.ty = e.clientY / innerHeight * 2 - 1;
    }, { passive: true });
    let frame = 0;
    const loop = now => { draw(now); frame = requestAnimationFrame(loop); };
    // Draw only while the hero is on screen
    new IntersectionObserver(([e]) => {
      cancelAnimationFrame(frame);
      if (e.isIntersecting) frame = requestAnimationFrame(loop);
    }).observe(hero);
    canvas.addEventListener('webglcontextlost', () => {
      cancelAnimationFrame(frame); hero.classList.remove('gl'); links.forEach(a => { a.style.transform = ''; });
    });
  }
}
