(() => {
  const root = document.documentElement;
  root.classList.add("js");

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* =========================================================================
     1. YEAR & HEADER SCROLL STATE
     ========================================================================= */
  const yearEl = document.querySelector("[data-year]");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  const chromeTop = document.getElementById("chrome-top");
  const updateChrome = () => {
    if (!chromeTop) return;
    chromeTop.classList.toggle("is-scrolled", window.scrollY > 36);
  };
  updateChrome();
  window.addEventListener("scroll", updateChrome, { passive: true });

  /* =========================================================================
     2. BRIEF OPENING CURTAIN (000 -> 100)
     ========================================================================= */
  const preloader = document.getElementById("preloader");
  const preloaderCount = document.getElementById("preloader-count");

  const finishIntro = () => {
    root.classList.add("is-ready");
    if (preloader) preloader.classList.add("is-done");
  };

  if (reduceMotion || !preloader || !preloaderCount) {
    finishIntro();
  } else {
    const start = performance.now();
    const duration = 560;
    const step = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const val = Math.round(eased * 100);
      preloaderCount.textContent = String(val).padStart(3, "0");
      if (t < 1) {
        requestAnimationFrame(step);
      } else {
        window.setTimeout(finishIntro, 90);
      }
    };
    requestAnimationFrame(step);
  }

  /* =========================================================================
     3. MONOCHROME INVERT TOGGLE (OBSIDIAN DARK <-> GRAPHITE PAPER)
     ========================================================================= */
  const modeBtn = document.getElementById("mode-toggle");
  const themeMeta = document.querySelector('meta[name="theme-color"]');

  const shaderState = {
    invert: root.getAttribute("data-theme") === "light" ? 1 : 0,
    targetInvert: root.getAttribute("data-theme") === "light" ? 1 : 0,
    freq: 1.0,
    targetFreq: 1.0,
    warp: 1.0,
    targetWarp: 1.0,
    lines: 26.0,
    targetLines: 26.0,
    mouseX: 0.5,
    mouseY: 0.5,
    targetMouseX: 0.5,
    targetMouseY: 0.5,
    vel: 0,
    scroll: 0,
  };

  const applyTheme = (theme, persist = true) => {
    root.setAttribute("data-theme", theme);
    shaderState.targetInvert = theme === "light" ? 1 : 0;
    if (themeMeta) themeMeta.setAttribute("content", theme === "light" ? "#F1EFE9" : "#060606");
    if (persist) {
      try {
        localStorage.setItem("rsm-mode", theme);
      } catch (_e) {}
    }
  };

  if (modeBtn) {
    modeBtn.addEventListener("click", () => {
      const next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
      applyTheme(next, true);
    });
  }

  /* =========================================================================
     4. REAL-TIME WEBGL GENERATIVE TOPOGRAPHIC SHADER (WITH 2D CANVAS FALLBACK)
     ========================================================================= */
  const canvas = document.getElementById("field-canvas");
  const coordsEl = document.getElementById("field-coords");

  const SHADER_PRESETS = {
    default: { freq: 1.0, warp: 1.0, lines: 26.0 },
    agentvcr: { freq: 1.25, warp: 0.9, lines: 32.0 },
    mcpgate: { freq: 0.85, warp: 0.62, lines: 36.0 },
    agentad: { freq: 1.42, warp: 1.18, lines: 30.0 },
    zerokit: { freq: 1.08, warp: 0.78, lines: 24.0 },
    infinite: { freq: 1.18, warp: 1.35, lines: 28.0 },
    timecapsule: { freq: 0.78, warp: 1.15, lines: 34.0 },
    zenith: { freq: 0.9, warp: 0.55, lines: 20.0 },
  };

  const pageShader = document.body.getAttribute("data-project-shader") || "default";
  const initialPreset = SHADER_PRESETS[pageShader] || SHADER_PRESETS.default;
  shaderState.freq = initialPreset.freq;
  shaderState.targetFreq = initialPreset.freq;
  shaderState.warp = initialPreset.warp;
  shaderState.targetWarp = initialPreset.warp;
  shaderState.lines = initialPreset.lines;
  shaderState.targetLines = initialPreset.lines;

  const setPreset = (name) => {
    const p = SHADER_PRESETS[name] || SHADER_PRESETS[pageShader] || SHADER_PRESETS.default;
    shaderState.targetFreq = p.freq;
    shaderState.targetWarp = p.warp;
    shaderState.targetLines = p.lines;
  };

  if (canvas) {
    const gl =
      canvas.getContext("webgl", { antialias: true, alpha: false, powerPreference: "high-performance" }) ||
      canvas.getContext("experimental-webgl");

    const initWebGL = (ctx) => {
      ctx.getExtension("OES_standard_derivatives");

      const vertSrc = `
        attribute vec2 a_pos;
        void main() {
          gl_Position = vec4(a_pos, 0.0, 1.0);
        }
      `;

      const fragSrc = `
        #ifdef GL_OES_standard_derivatives
        #extension GL_OES_standard_derivatives : enable
        #endif
        precision highp float;

        uniform vec2 u_res;
        uniform float u_time;
        uniform vec2 u_mouse;
        uniform float u_vel;
        uniform float u_scroll;
        uniform float u_freq;
        uniform float u_warp;
        uniform float u_lines;
        uniform float u_invert;

        // 2D Simplex Noise
        vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
        vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
        vec3 permute(vec3 x) { return mod289(((x * 34.0) + 1.0) * x); }

        float snoise(vec2 v) {
          const vec4 C = vec4(0.211324865405187, 0.366025403784439,
                             -0.577350269189626, 0.024390243902439);
          vec2 i  = floor(v + dot(v, C.yy));
          vec2 x0 = v - i + dot(i, C.xx);
          vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
          vec4 x12 = x0.xyxy + C.xxzz;
          x12.xy -= i1;
          i = mod289(i);
          vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
          vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
          m = m * m;
          m = m * m;
          vec3 x = 2.0 * fract(p * C.www) - 1.0;
          vec3 h = abs(x) - 0.5;
          vec3 ox = floor(x + 0.5);
          vec3 a0 = x - ox;
          m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
          vec3 g;
          g.x = a0.x * x0.x + h.x * x0.y;
          g.yz = a0.yz * x12.xz + h.yz * x12.yw;
          return 130.0 * dot(m, g);
        }

        float silkWave(vec2 uv, vec2 m, float t) {
          vec2 p = uv * vec2(0.88, 0.95) * u_freq;
          p.y -= u_scroll * 0.42;

          // Smooth gravitational elevation under cursor
          vec2 d = uv - m;
          float dist2 = dot(d, d);
          float pull = exp(-dist2 * 5.8) * (0.22 + u_vel * 0.36);

          // Low-frequency sculptural silk drapery (2 smooth octaves, zero static)
          float n1 = snoise(vec2(p.x * 0.95 + t * 0.085, p.y * 0.72 - t * 0.055));
          float n2 = snoise(vec2(p.x * 1.85 - t * 0.06 + n1 * 0.45 * u_warp, p.y * 1.35 + t * 0.045));

          float flow = uv.y
            + n1 * 0.28 * u_warp
            + n2 * 0.095 * u_warp
            + sin(uv.x * 1.6 - t * 0.14 + n1 * 1.2) * 0.08
            - pull * 0.36;
          return flow;
        }

        void main() {
          vec2 st = gl_FragCoord.xy / u_res.xy;
          float aspect = u_res.x / max(u_res.y, 1.0);
          vec2 uv = (st - 0.5) * vec2(aspect, 1.0);
          vec2 m = (u_mouse - 0.5) * vec2(aspect, 1.0);

          float f = silkWave(uv, m, u_time);

          // Razor-sharp anti-aliased parallel ribbon contours
          float scaled = f * u_lines;
          float frac = abs(fract(scaled - 0.5) - 0.5);
          #ifdef GL_OES_standard_derivatives
          float fw = max(fwidth(scaled), 0.001);
          #else
          float fw = 0.028;
          #endif
          float fineLine = 1.0 - smoothstep(0.0, fw * 1.25, frac);

          // Every 5th filament slightly brighter for depth hierarchy
          float majorScaled = f * (u_lines * 0.2);
          float majorFrac = abs(fract(majorScaled - 0.5) - 0.5);
          #ifdef GL_OES_standard_derivatives
          float mfw = max(fwidth(majorScaled), 0.001);
          #else
          float mfw = 0.028;
          #endif
          float majorLine = 1.0 - smoothstep(0.0, mfw * 1.45, majorFrac);

          // Sculptural directional slope lighting (silk sheen on ridges)
          float eps = 0.014;
          float fx = silkWave(uv + vec2(eps, 0.0), m, u_time);
          float fy = silkWave(uv + vec2(0.0, eps), m, u_time);
          vec3 n = normalize(vec3((f - fx) * 14.0, (f - fy) * 14.0, 1.0));
          vec3 lightDir = normalize(vec3(0.38, 0.72, 0.58));
          float sheen = pow(clamp(dot(n, lightDir), 0.0, 1.0), 3.0);
          float ridge = clamp(abs(f - fy) * 28.0, 0.0, 1.0);

          // Composition: luminous sculptural field in upper-right stage, calm obsidian behind text
          float scrollCalm = mix(1.0, 0.16, smoothstep(0.06, 0.75, u_scroll));
          float upperStage = smoothstep(-0.32, 0.36, uv.y + uv.x * 0.22);
          float topFade = 1.0 - smoothstep(0.38, 0.52, uv.y);
          float radialSoft = 1.0 - smoothstep(0.45, 1.42, length((uv - vec2(0.18, 0.16)) * vec2(0.85, 1.05)));
          float cursorBloom = exp(-dot(uv - m, uv - m) * 5.0) * 0.42;

          float stageMask = (0.14 + 0.86 * upperStage) * (0.45 + 0.55 * radialSoft) * mix(0.65, 1.0, topFade) * scrollCalm;
          float lineAlpha = (fineLine * (0.20 + ridge * 0.24) + majorLine * 0.34) * (stageMask + cursorBloom * 0.45 * scrollCalm);
          float ambientVolume = sheen * 0.085 * stageMask;

          vec3 darkBg = vec3(0.024, 0.024, 0.024);
          vec3 darkInk = vec3(0.949, 0.941, 0.922);
          vec3 darkCol = mix(darkBg + vec3(ambientVolume), darkInk, clamp(lineAlpha, 0.0, 0.72));

          vec3 lightBg = vec3(0.945, 0.937, 0.914);
          vec3 lightInk = vec3(0.059, 0.059, 0.055);
          vec3 lightCol = mix(lightBg - vec3(ambientVolume * 0.45), lightInk, clamp(lineAlpha * 0.78, 0.0, 0.56));

          vec3 col = mix(darkCol, lightCol, u_invert);

          // Micro dither to prevent 8-bit banding
          float dither = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
          col += dither * (1.0 / 255.0);

          gl_FragColor = vec4(col, 1.0);
        }
      `;

      const compile = (type, src) => {
        const sh = ctx.createShader(type);
        ctx.shaderSource(sh, src);
        ctx.compileShader(sh);
        if (!ctx.getShaderParameter(sh, ctx.COMPILE_STATUS)) {
          ctx.deleteShader(sh);
          return null;
        }
        return sh;
      };

      const vs = compile(ctx.VERTEX_SHADER, vertSrc);
      const fs = compile(ctx.FRAGMENT_SHADER, fragSrc);
      if (!vs || !fs) return false;

      const prog = ctx.createProgram();
      ctx.attachShader(prog, vs);
      ctx.attachShader(prog, fs);
      ctx.linkProgram(prog);
      if (!ctx.getProgramParameter(prog, ctx.LINK_STATUS)) return false;

      ctx.useProgram(prog);
      const buf = ctx.createBuffer();
      ctx.bindBuffer(ctx.ARRAY_BUFFER, buf);
      ctx.bufferData(ctx.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), ctx.STATIC_DRAW);

      const posLoc = ctx.getAttribLocation(prog, "a_pos");
      ctx.enableVertexAttribArray(posLoc);
      ctx.vertexAttribPointer(posLoc, 2, ctx.FLOAT, false, 0, 0);

      const uniforms = {
        res: ctx.getUniformLocation(prog, "u_res"),
        time: ctx.getUniformLocation(prog, "u_time"),
        mouse: ctx.getUniformLocation(prog, "u_mouse"),
        vel: ctx.getUniformLocation(prog, "u_vel"),
        scroll: ctx.getUniformLocation(prog, "u_scroll"),
        freq: ctx.getUniformLocation(prog, "u_freq"),
        warp: ctx.getUniformLocation(prog, "u_warp"),
        lines: ctx.getUniformLocation(prog, "u_lines"),
        invert: ctx.getUniformLocation(prog, "u_invert"),
      };

      const resize = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.floor(window.innerWidth * dpr);
        canvas.height = Math.floor(window.innerHeight * dpr);
        ctx.viewport(0, 0, canvas.width, canvas.height);
      };
      resize();
      window.addEventListener("resize", resize, { passive: true });

      const t0 = performance.now();
      const render = (now) => {
        const t = reduceMotion ? 1.8 : (now - t0) * 0.001;
        const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        const scrollRatio = Math.min(1, Math.max(0, window.scrollY / (window.innerHeight * 1.15)));
        shaderState.scroll += (scrollRatio - shaderState.scroll) * 0.08;
        shaderState.mouseX += (shaderState.targetMouseX - shaderState.mouseX) * 0.07;
        shaderState.mouseY += (shaderState.targetMouseY - shaderState.mouseY) * 0.07;
        shaderState.vel *= 0.92;
        shaderState.freq += (shaderState.targetFreq - shaderState.freq) * 0.05;
        shaderState.warp += (shaderState.targetWarp - shaderState.warp) * 0.05;
        shaderState.lines += (shaderState.targetLines - shaderState.lines) * 0.05;
        shaderState.invert += (shaderState.targetInvert - shaderState.invert) * 0.08;

        ctx.uniform2f(uniforms.res, canvas.width, canvas.height);
        ctx.uniform1f(uniforms.time, t);
        ctx.uniform2f(uniforms.mouse, shaderState.mouseX, 1.0 - shaderState.mouseY);
        ctx.uniform1f(uniforms.vel, shaderState.vel);
        ctx.uniform1f(uniforms.scroll, shaderState.scroll + (window.scrollY / maxScroll) * 0.25);
        ctx.uniform1f(uniforms.freq, shaderState.freq);
        ctx.uniform1f(uniforms.warp, shaderState.warp);
        ctx.uniform1f(uniforms.lines, shaderState.lines);
        ctx.uniform1f(uniforms.invert, shaderState.invert);

        ctx.drawArrays(ctx.TRIANGLE_STRIP, 0, 4);
        requestAnimationFrame(render);
      };
      requestAnimationFrame(render);
      return true;
    };

    const initFallback2D = () => {
      const ctx2d = canvas.getContext("2d");
      if (!ctx2d) return;
      const resize = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.floor(window.innerWidth * dpr);
        canvas.height = Math.floor(window.innerHeight * dpr);
        ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
      };
      resize();
      window.addEventListener("resize", resize, { passive: true });

      const draw = (now) => {
        const w = window.innerWidth;
        const h = window.innerHeight;
        const t = reduceMotion ? 1.5 : now * 0.00045;
        const light = root.getAttribute("data-theme") === "light";
        ctx2d.fillStyle = light ? "#f1efe9" : "#060606";
        ctx2d.fillRect(0, 0, w, h);

        const rows = 44;
        const cols = 72;
        const scrollDim = Math.max(0.28, 1 - window.scrollY / (h * 1.1));
        ctx2d.strokeStyle = light
          ? `rgba(15, 15, 14, ${(0.18 * scrollDim).toFixed(3)})`
          : `rgba(242, 240, 235, ${(0.18 * scrollDim).toFixed(3)})`;
        ctx2d.lineWidth = 1;

        for (let r = 0; r < rows; r++) {
          ctx2d.beginPath();
          const baseY = (r / (rows - 1)) * h * 1.08 - h * 0.04;
          for (let c = 0; c <= cols; c++) {
            const nx = c / cols;
            const x = nx * w;
            const wave =
              Math.sin(nx * 5.2 + t + r * 0.16) * 26 +
              Math.cos(nx * 2.8 - t * 0.7 + r * 0.24) * 18;
            const dx = nx - shaderState.targetMouseX;
            const dy = baseY / h - shaderState.targetMouseY;
            const pull = Math.exp(-(dx * dx + dy * dy) * 14) * 34;
            const y = baseY + wave - pull;
            if (c === 0) ctx2d.moveTo(x, y);
            else ctx2d.lineTo(x, y);
          }
          ctx2d.stroke();
        }
        requestAnimationFrame(draw);
      };
      requestAnimationFrame(draw);
    };

    if (!gl || !initWebGL(gl)) {
      initFallback2D();
    }
  }

  /* =========================================================================
     5. CURSOR TRACKING, TELEMETRY & MAGNETIC RETICLE
     ========================================================================= */
  const cursor = document.getElementById("cursor");
  const cursorLabel = document.getElementById("cursor-label");
  let lastMX = window.innerWidth * 0.5;
  let lastMY = window.innerHeight * 0.5;
  let curX = lastMX;
  let curY = lastMY;

  if (finePointer) {
    window.addEventListener(
      "pointermove",
      (e) => {
        const dx = e.clientX - lastMX;
        const dy = e.clientY - lastMY;
        const speed = Math.min(1.5, Math.hypot(dx, dy) / 36);
        shaderState.vel = Math.max(shaderState.vel, speed);
        lastMX = e.clientX;
        lastMY = e.clientY;

        shaderState.targetMouseX = e.clientX / Math.max(1, window.innerWidth);
        shaderState.targetMouseY = e.clientY / Math.max(1, window.innerHeight);

        if (coordsEl) {
          coordsEl.textContent = `X ${shaderState.targetMouseX.toFixed(2)} · Y ${shaderState.targetMouseY.toFixed(2)}`;
        }
        if (cursor) cursor.classList.add("is-visible");
      },
      { passive: true }
    );

    document.addEventListener("mouseleave", () => {
      if (cursor) cursor.classList.remove("is-visible");
    });

    if (cursor && cursorLabel) {
      const tickCursor = () => {
        curX += (lastMX - curX) * 0.22;
        curY += (lastMY - curY) * 0.22;
        cursor.style.transform = `translate3d(${curX}px, ${curY}px, 0) translate(-50%, -50%)`;
        requestAnimationFrame(tickCursor);
      };
      requestAnimationFrame(tickCursor);

      document.querySelectorAll("[data-cursor]").forEach((el) => {
        el.addEventListener("mouseenter", () => {
          cursorLabel.textContent = el.getAttribute("data-cursor") || "";
          cursor.classList.add("is-active");
        });
        el.addEventListener("mouseleave", () => {
          cursor.classList.remove("is-active");
        });
      });
    }
  }

  /* =========================================================================
     6. SELECTED SYSTEMS: HOVER SHADER MORPH & CATEGORY FILTER
     ========================================================================= */
  const workItems = [...document.querySelectorAll(".work-item")];

  workItems.forEach((item) => {
    const shaderKey = item.getAttribute("data-shader") || "default";
    item.addEventListener("mouseenter", () => setPreset(shaderKey));
    item.addEventListener("mouseleave", () => setPreset(pageShader));
  });

  const filterLinks = [...document.querySelectorAll(".filter-link")];
  filterLinks.forEach((btn) => {
    btn.addEventListener("click", () => {
      const cat = btn.getAttribute("data-filter");
      filterLinks.forEach((b) => b.classList.toggle("is-active", b === btn));
      workItems.forEach((item) => {
        const match = cat === "all" || item.getAttribute("data-category") === cat;
        item.classList.toggle("is-hidden", !match);
      });
    });
  });

  /* =========================================================================
     7. SCROLL-VELOCITY KINETIC MARQUEE
     ========================================================================= */
  const marqueeTrack = document.getElementById("marquee-track");
  if (marqueeTrack && !reduceMotion) {
    let offset = 0;
    let lastScrollY = window.scrollY;
    let scrollBoost = 0;
    let dir = 1;

    window.addEventListener(
      "scroll",
      () => {
        const delta = window.scrollY - lastScrollY;
        lastScrollY = window.scrollY;
        if (Math.abs(delta) > 0.5) {
          dir = delta > 0 ? 1 : -1;
          scrollBoost = Math.min(10, scrollBoost + Math.abs(delta) * 0.08);
        }
      },
      { passive: true }
    );

    const tickMarquee = () => {
      const half = marqueeTrack.scrollWidth * 0.5;
      if (half > 0) {
        offset += dir * (0.55 + scrollBoost);
        scrollBoost *= 0.92;
        if (offset >= half) offset -= half;
        if (offset < 0) offset += half;
        marqueeTrack.style.transform = `translate3d(${-offset.toFixed(2)}px, 0, 0)`;
      }
      requestAnimationFrame(tickMarquee);
    };
    requestAnimationFrame(tickMarquee);
  }

  /* =========================================================================
     8. ONE-CLICK COPY WITH INLINE FEEDBACK
     ========================================================================= */
  async function copyToClipboard(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (_err) {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    }
  }

  document.querySelectorAll("[data-copy]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const val = btn.getAttribute("data-copy");
      if (!val) return;
      const ok = await copyToClipboard(val);
      const label = btn.querySelector("[data-copy-text]");
      if (ok && label) {
        const orig = label.textContent;
        label.textContent = "COPIED TO CLIPBOARD";
        window.setTimeout(() => {
          label.textContent = orig;
        }, 1600);
      }
    });
  });

  /* =========================================================================
     9. SCROLL REVEAL & NAV SPY
     ========================================================================= */
  const revealEls = [...document.querySelectorAll(".reveal-up")];
  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  } else {
    const revObs = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          obs.unobserve(entry.target);
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -40px 0px" }
    );
    revealEls.forEach((el) => revObs.observe(el));
    window.setTimeout(() => {
      revealEls.forEach((el) => el.classList.add("is-visible"));
    }, 1200);
  }

  const navLinks = [...document.querySelectorAll(".chrome-nav a")];
  const sections = [...document.querySelectorAll("main section[id]")];
  if (sections.length && "IntersectionObserver" in window) {
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          navLinks.forEach((a) => {
            const active = a.getAttribute("href") === `#${entry.target.id}`;
            if (active) a.setAttribute("aria-current", "true");
            else a.removeAttribute("aria-current");
          });
        });
      },
      { rootMargin: "-42% 0px -48% 0px", threshold: 0.01 }
    );
    sections.forEach((s) => spy.observe(s));
  }

  /* =========================================================================
     10. SINGLE BATCHED LIVE GITHUB STAR REFRESH (30-MIN SESSION CACHE)
     ========================================================================= */
  const starNodes = [...document.querySelectorAll("[data-stars-repo]")];
  if (starNodes.length) {
    const CACHE_KEY = "rsm-gh-stars-v2";
    const applyStars = (map) => {
      starNodes.forEach((node) => {
        const key = (node.getAttribute("data-stars-repo") || "").toLowerCase();
        if (typeof map[key] === "number") {
          node.textContent = `★ ${map[key]}`;
        }
      });
    };

    let cached = null;
    try {
      const raw = sessionStorage.getItem(CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Date.now() - parsed.ts < 30 * 60 * 1000 && parsed.stars) {
          cached = parsed.stars;
        }
      }
    } catch (_e) {}

    if (cached) {
      applyStars(cached);
    } else {
      fetch("https://api.github.com/users/Noooblien/repos?per_page=100", {
        headers: { Accept: "application/vnd.github+json" },
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((repos) => {
          if (!Array.isArray(repos)) return;
          const map = {};
          repos.forEach((r) => {
            if (r && r.full_name && typeof r.stargazers_count === "number") {
              map[r.full_name.toLowerCase()] = r.stargazers_count;
            }
          });
          applyStars(map);
          try {
            sessionStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), stars: map }));
          } catch (_e) {}
        })
        .catch(() => {});
    }
  }
})();
