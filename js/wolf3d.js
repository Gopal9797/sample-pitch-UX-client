/* Esselen the wolf: the real mascot artwork rendered as a depth-sculpted, skeleton-deformed
   3D mesh (Three.js). It walks to the section / card you are on, turns in 3D, bobs, wags its
   tail, nods while talking and hops when it arrives. */
(function () {
  if (!window.THREE || !window.WOLF_TEX) return;
  var T = THREE;
  var canvas = document.createElement('canvas');
  canvas.id = 'wolf3d';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);

  var renderer;
  try { renderer = new T.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true }); }
  catch (e) { canvas.remove(); return; }
  renderer.setClearColor(0x000000, 0);
  var scene = new T.Scene();
  var FOV = 22, camera = new T.PerspectiveCamera(FOV, 1, 10, 10000);
  var vw = 0, vh = 0;
  function resize() {
    vw = innerWidth; vh = innerHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.setSize(vw, vh, false);
    camera.aspect = vw / vh;
    var d = (vh / 2) / Math.tan(FOV * Math.PI / 360);
    camera.position.set(vw / 2, vh / 2, d);
    camera.lookAt(vw / 2, vh / 2, 0);
    camera.far = d * 4 + 2000;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize); resize();

  // ---- Mesh built from the mascot artwork (image space: 592 x 1024, y down) ----
  var IW = 592, IH = 1024, CX = 296;
  var NX = 40, NY = 72;
  var geo = new T.PlaneGeometry(IW, IH, NX, NY);
  var uv = geo.attributes.uv, pos = geo.attributes.position, n = pos.count;
  var bx = new Float32Array(n), by = new Float32Array(n), bz = new Float32Array(n);
  function ss(a, b, x) { var t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
  for (var i = 0; i < n; i++) {
    var x = uv.getX(i) * IW, y = (1 - uv.getY(i)) * IH;
    bx[i] = x; by[i] = y;
    // Rough depth sculpt: rounded torso, head forward, tail far behind, feet planted
    var torso = Math.max(0, 1 - Math.pow((x - 175) / 215, 2)) * ss(200, 330, y) * (1 - ss(880, 1000, y));
    var headZ = (1 - ss(180, 330, y)) * 1;
    var tailW = ss(270, 340, x) * ss(540, 620, y) * (1 - ss(880, 920, y));
    bz[i] = 46 * torso + 38 * headZ - 85 * tailW;
  }
  var tex = null;
  var mat = new T.MeshBasicMaterial({ transparent: true, alphaTest: 0.02, side: T.DoubleSide, toneMapped: false });
  var puppet = new T.Mesh(geo, mat);
  puppet.frustumCulled = false;
  var rig = new T.Group(); rig.visible = false; rig.add(puppet); scene.add(rig);
  var img = new Image();
  img.onload = function () {
    tex = new T.Texture(img); tex.needsUpdate = true;
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    tex.encoding = T.sRGBEncoding;
    renderer.outputEncoding = T.sRGBEncoding;
    mat.map = tex; mat.needsUpdate = true; rig.visible = true;
  };
  img.src = window.WOLF_TEX;

  // ---- Walk cycle: frames taken from the mascot's own walking animation ----
  var W_ = window.WOLF_WALK, walker = null, wtex = null, wFrame = -1;
  if (W_) {
    var wmat = new T.MeshBasicMaterial({ transparent: true, alphaTest: 0.02, side: T.DoubleSide, toneMapped: false });
    walker = new T.Mesh(new T.PlaneGeometry(IH * W_.fw / W_.fh, IH), wmat);
    walker.position.y = IH / 2; walker.visible = false; walker.frustumCulled = false;
    rig.add(walker);
    var wimg = new Image();
    wimg.onload = function () {
      wtex = new T.Texture(wimg); wtex.needsUpdate = true;
      wtex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      wtex.encoding = T.sRGBEncoding;
      wtex.repeat.set(1 / W_.cols, 1 / W_.rows);
      wmat.map = wtex; wmat.needsUpdate = true;
    };
    wimg.src = W_.src;
  }
  function setWalkFrame(i) {
    if (!wtex || i === wFrame) return;
    wFrame = i;
    var c = i % W_.cols, r = Math.floor(i / W_.cols);
    wtex.offset.set(c / W_.cols, 1 - (r + 1) / W_.rows);
  }

  var shadow = new T.Mesh(new T.CircleGeometry(1, 32), new T.MeshBasicMaterial({ color: 0x0a2a2a, transparent: true, opacity: 0.28, depthWrite: false }));
  scene.add(shadow);

  // ---- Behaviour state ----
  var S = { x: -250, y: innerHeight * 0.7, sc: 1, yaw: 0, phase: 0, walking: false, talkUntil: 0, hopUntil: 0, t: 0, faceR: 1, hopStart: 0, intens: 0 };
  var target = { el: null, mode: 'top', scale: 1 };
  var bubble = document.getElementById('nudge');
  var baseH = function () { return vw < 700 ? 150 : 215; };

  function anchorPoint() {
    var Hpx = baseH() * target.scale, tx, ty;
    if (!target.el) { tx = vw * 0.8; ty = vh - 30; }
    else {
      var r = target.el.getBoundingClientRect();
      tx = r.left + r.width / 2;
      ty = target.mode === 'inside' ? r.bottom - 14 : r.top + 6;
    }
    var bottomLimit = vh - (vw < 820 ? 76 : 18);
    ty = Math.min(Math.max(ty, Hpx + 78), bottomLimit);
    tx = Math.min(Math.max(tx, Hpx * 0.3), vw - Hpx * 0.3);
    return { x: tx, y: ty };
  }
  function lerp(a, b, k) { return a + (b - a) * k; }

  // Per-frame skeletal deformation of the mesh
  function deform(t, p) {
    var arr = pos.array;
    var cph = Math.cos(p.phase), sph = Math.sin(p.phase);
    var tailAmp = 0.55 + p.act * 0.9, tailSp = 2.2 + p.act * 5;
    for (var i = 0; i < n; i++) {
      var x = bx[i], y = by[i], z = bz[i];
      var dx = 0, dy = 0;

      // Legs: stride (only visible while walking)
      if (p.walk > 0.01 && y > 600) {
        var wf = ss(640, 960, y) * p.walk;
        var left = 1 - ss(172, 214, x);
        var ph = left > 0.5 ? p.phase : p.phase + Math.PI;
        var side = left * Math.sin(p.phase) + (1 - left) * Math.sin(p.phase + Math.PI);
        var sideC = left * Math.cos(p.phase) + (1 - left) * Math.cos(p.phase + Math.PI);
        dy -= Math.max(0, side) * 44 * wf;
        dx -= sideC * 26 * wf;
        z += sideC * 20 * wf;
      }

      // Tail wave (travels along the tail)
      var tw = ss(262, 330, x) * ss(540, 620, y) * (1 - ss(880, 920, y));
      if (tw > 0) {
        var s = Math.min(1, Math.max(0, (x - 280) / 310));
        dy += tw * Math.sin(t * tailSp - s * 3.2) * 30 * s * tailAmp;
        dx += tw * Math.cos(t * tailSp * 0.7 - s * 2.4) * 6 * s * tailAmp;
        z += tw * Math.sin(t * tailSp * 0.8 - s * 3) * 30 * s * tailAmp;
      }

      // Head: roll around the neck, nod, small look-around
      var wh = 1 - ss(205, 300, y);
      if (wh > 0) {
        var ang = p.headRoll * wh, c = Math.cos(ang), sn = Math.sin(ang);
        var ox = x - 150, oy = y - 250;
        dx += (ox * c - oy * sn - ox) + p.headLook * wh;
        dy += (ox * sn + oy * c - oy) + p.nod * wh;
      }

      // Body: lean (shear from the feet), breathing
      var hgt = (IH - y) / IH;
      dx += p.lean * hgt * hgt * 90;
      dy += p.breath * ss(150, 450, y) * (1 - ss(520, 640, y)) * 3;

      var X = x + dx - CX, Y = IH - (y + dy);
      arr[i * 3] = X; arr[i * 3 + 1] = Y; arr[i * 3 + 2] = z;
    }
    pos.needsUpdate = true;
  }

  var last = performance.now();
  var P = { phase: 0, walk: 0, act: 0, headRoll: 0, headLook: 0, nod: 0, lean: 0, breath: 0 };

  function frame(now) {
    requestAnimationFrame(frame);
    var dt = Math.min((now - last) / 1000, 0.05); last = now; S.t += dt;
    var t = S.t, k = Math.min(1, dt * 10);

    // Movement toward the current anchor
    var a = anchorPoint(), dx = a.x - S.x, dy = a.y - S.y, dist = Math.hypot(dx, dy);
    if (dist > 5) {
      var sp = Math.min(120 + dist * 3, 640) * (0.8 + S.sc * 0.3), step = sp * dt;
      if (step >= dist) { S.x = a.x; S.y = a.y; } else { S.x += dx / dist * step; S.y += dy / dist * step; }
      S.walking = true; S.speed = sp;
      if (Math.abs(dx) > 8) S.faceR = dx > 0 ? 1 : 0;
    } else if (S.walking) {
      S.walking = false; S.hopStart = t; S.hopUntil = t + 0.9;
    }
    if (!S.walking) S.faceR = S.x < vw / 2 ? 1 : 0; // idle: face the page centre
    S.sc = lerp(S.sc, target.scale, Math.min(1, dt * 4));
    var Hpx = baseH() * S.sc;
    var talking = t < S.talkUntil, hopping = t < S.hopUntil;

    // Smooth 3D turn (0 = faces left as drawn, PI = mirrored)
    var yawT = S.faceR ? Math.PI : 0;
    S.yaw = lerp(S.yaw, yawT, Math.min(1, dt * 7));
    rig.rotation.y = S.yaw + (S.walking ? 0 : Math.sin(t * 0.7) * 0.16);

    // Animation parameters
    // Walk cycle frame rate follows ground speed so feet do not slide (about 0.9 body-heights per full cycle)
    var useWalker = !!(S.walking && walker && wtex);
    if (useWalker) {
      P.phase += dt * (S.speed / (0.9 * Hpx)) * W_.count;
      setWalkFrame(((Math.floor(P.phase) % W_.count) + W_.count) % W_.count);
    }
    walker && (walker.visible = useWalker);
    puppet.visible = !useWalker;
    P.walk = 0;
    P.act = lerp(P.act, (S.walking || talking || hopping) ? 1 : 0, Math.min(1, dt * 4));
    P.lean = lerp(P.lean, S.walking ? 0 : (talking ? 0.025 + Math.sin(t * 2) * 0.012 : 0), k);
    P.headRoll = lerp(P.headRoll, talking ? Math.sin(t * 3.1) * 0.06 : Math.sin(t * 1.1) * 0.02, k);
    P.headLook = lerp(P.headLook, talking ? Math.sin(t * 2.2) * 9 : Math.sin(t * 0.9) * 4, k);
    P.nod = lerp(P.nod, talking ? Math.abs(Math.sin(t * 8.5)) * 7 : 0, k);
    P.breath = Math.sin(t * 2);
    deform(t, P);

    var bob = S.walking ? 0 : Math.sin(t * 1.8) * 0.004 * Hpx;
    var hop = hopping ? Math.abs(Math.sin((t - S.hopStart) * 7)) * 0.05 * Hpx * (1 - (t - S.hopStart) / 0.9) : 0;
    var sc = Hpx / IH;
    rig.scale.setScalar(sc);
    rig.position.set(S.x, vh - S.y + bob + hop, 0);

    shadow.position.set(S.x, vh - S.y + 3, -40);
    shadow.scale.set(Hpx * 0.2 * (1 - (bob + hop) / Hpx * 3), Hpx * 0.032, 1);

    // Speech bubble follows the wolf
    if (bubble && !bubble.classList.contains('hide') && bubble.textContent) {
      var w = bubble.offsetWidth, h = bubble.offsetHeight, headTop = S.y - Hpx - bob - 4;
      var below = headTop - h - 66 < 0;
      var bxp = Math.min(Math.max(S.x, w / 2 + 8), vw - w / 2 - 8);
      bubble.classList.toggle('below', below);
      bubble.style.left = bxp + 'px';
      bubble.style.top = (below ? S.y + 14 : headTop) + 'px';
      bubble.style.setProperty('--tx', Math.min(Math.max(S.x - (bxp - w / 2), 18), w - 18) + 'px');
    }
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);

  window.Wolf3D = {
    go: function (el, opts) {
      target.el = el; opts = opts || {};
      target.mode = opts.mode || 'top'; target.scale = opts.scale || 1;
    },
    talk: function (ms) { S.talkUntil = S.t + ms / 1000; }
  };
})();
