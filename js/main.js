(() => {
  const root = document.documentElement;
  root.classList.add("js");

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* 1. Year & Live IST Clock */
  const yearEl = document.querySelector("[data-year]");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  const clockEl = document.getElementById("ist-clock");
  if (clockEl) {
    const fmt = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });
    const tick = () => {
      clockEl.textContent = `IST ${fmt.format(new Date())}`;
    };
    tick();
    window.setInterval(tick, 1000);
  }

  /* 2. Reading Progress Bar */
  const progressEl = document.getElementById("scroll-progress");
  if (progressEl) {
    const updateScroll = () => {
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      const pct = max > 0 ? Math.min(100, Math.max(0, (h.scrollTop / max) * 100)) : 0;
      progressEl.style.width = `${pct.toFixed(2)}%`;
    };
    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true });
    window.addEventListener("resize", updateScroll, { passive: true });
  }

  /* 3. Theme Toggle (Dark Obsidian / Light Blueprint Paper) */
  const themeBtn = document.getElementById("theme-toggle");
  const themeMeta = document.querySelector('meta[name="theme-color"]');

  const setTheme = (theme, persist = true) => {
    root.setAttribute("data-theme", theme);
    if (themeMeta) themeMeta.setAttribute("content", theme === "light" ? "#F4F2EC" : "#09090B");
    if (persist) {
      try {
        localStorage.setItem("rsm-theme", theme);
      } catch (_err) {}
    }
  };

  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      const next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
      setTheme(next, true);
      showToast(`Theme switched to ${next === "light" ? "Blueprint Light" : "Obsidian Dark"}`);
    });
  }

  /* 4. Toast Notification */
  const toastEl = document.getElementById("toast");
  let toastTimer = null;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toastEl.hidden = true;
    }, 2200);
  }

  /* 5. Copy Helpers */
  async function copyText(text) {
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

  document.querySelectorAll("[data-copy-email]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const addr = btn.getAttribute("data-copy-email");
      if (!addr) return;
      const ok = await copyText(addr);
      const label = btn.querySelector("[data-copy-label]");
      if (ok && label) {
        const orig = label.textContent;
        label.textContent = "Copied ✓";
        window.setTimeout(() => {
          label.textContent = orig;
        }, 1800);
      }
      showToast(ok ? `Copied ${addr}` : addr);
    });
  });

  /* 6. Mobile Navigation */
  const navToggle = document.querySelector(".nav-toggle");
  const nav = document.getElementById("site-nav");
  const navLinks = [...document.querySelectorAll(".site-nav a")];

  if (navToggle && nav) {
    const setOpen = (open) => {
      nav.classList.toggle("is-open", open);
      navToggle.setAttribute("aria-expanded", String(open));
      navToggle.setAttribute("aria-label", open ? "Close navigation menu" : "Open navigation menu");
    };
    navToggle.addEventListener("click", () => setOpen(!nav.classList.contains("is-open")));
    navLinks.forEach((link) => link.addEventListener("click", () => setOpen(false)));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") setOpen(false);
    });
  }

  /* 7. Scroll Spy */
  const sections = [...document.querySelectorAll("main section[id]")];
  if (sections.length && "IntersectionObserver" in window) {
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          navLinks.forEach((link) => {
            const match = link.getAttribute("href") === `#${entry.target.id}`;
            if (match) link.setAttribute("aria-current", "true");
            else link.removeAttribute("aria-current");
          });
        });
      },
      { rootMargin: "-40% 0px -50% 0px", threshold: 0.01 }
    );
    sections.forEach((s) => spy.observe(s));
  }

  /* 8. Interactive Protocol Blueprint Inspector */
  const BLUEPRINTS = {
    mcpgate: {
      badge: "GO · ZERO-TRUST MCP",
      summary:
        "Five-layer zero-trust security gateway intercepting MCP tool calls with prompt-injection defense, HMAC secret redaction, and tamper-evident SHA-256 audit trails.",
      specs: [
        ["LAYERS", "5-Gate Proxy"],
        ["TRANSPORT", "HTTP / SSE"],
        ["AUDIT", "SHA-256 Chain"],
      ],
      cmd: "mcpgate serve --port 8089 --upstream http://localhost:8080",
      repoLabel: "github.com/Noooblien/mcpgate",
      repoUrl: "https://github.com/Noooblien/mcpgate",
      svg: `
        <svg class="bp-svg" viewBox="0 0 460 176" fill="none" role="img" aria-label="MCPGate five-layer security gateway architecture">
          <defs>
            <marker id="arr-m" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M1 1l6 3-6 3" fill="none" stroke="currentColor" stroke-width="1.4" />
            </marker>
          </defs>
          <g opacity="0.14"><path d="M0 44h460M0 88h460M0 132h460M115 0v176M230 0v176M345 0v176" stroke="currentColor" stroke-dasharray="2 4" /></g>
          <path d="M104 88h36" stroke="currentColor" stroke-width="1.5" marker-end="url(#arr-m)" />
          <path d="M320 88h36" stroke="currentColor" stroke-width="1.5" marker-end="url(#arr-m)" />
          <path class="flow-pulse" d="M104 88h36" stroke="#FF551F" stroke-width="2" />
          <path class="flow-pulse delay-1" d="M320 88h36" stroke="#22C55E" stroke-width="2" />
          <rect x="16" y="56" width="88" height="64" rx="5" class="svg-node" />
          <text x="60" y="83" text-anchor="middle" class="svg-label">AGENT</text>
          <text x="60" y="100" text-anchor="middle" class="svg-sub">JSON-RPC</text>
          <rect x="142" y="20" width="176" height="136" rx="6" class="svg-core" />
          <text x="230" y="40" text-anchor="middle" class="svg-core-title">MCPGATE (:8089)</text>
          <rect x="156" y="50" width="148" height="17" rx="3" class="svg-layer" />
          <text x="230" y="62" text-anchor="middle" class="svg-layer-txt">L1-2 · Rate Limit &amp; RBAC</text>
          <rect x="156" y="73" width="148" height="17" rx="3" class="svg-layer accent" />
          <text x="230" y="85" text-anchor="middle" class="svg-layer-txt">L3 · Injection Firewall</text>
          <rect x="156" y="96" width="148" height="17" rx="3" class="svg-layer" />
          <text x="230" y="108" text-anchor="middle" class="svg-layer-txt">L4 · Secret &amp; PII Redactor</text>
          <rect x="156" y="119" width="148" height="17" rx="3" class="svg-layer" />
          <text x="230" y="131" text-anchor="middle" class="svg-layer-txt">L5 · SHA-256 Audit Chain</text>
          <rect x="358" y="56" width="86" height="64" rx="5" class="svg-node ok" />
          <text x="401" y="83" text-anchor="middle" class="svg-label">MCP HOST</text>
          <text x="401" y="100" text-anchor="middle" class="svg-sub">SANITIZED</text>
        </svg>`,
    },
    agentvcr: {
      badge: "GO · FLIGHT RECORDER",
      summary:
        "Deterministic trajectory recorder and time-travel debugger for multi-step AI agents. Capture every LLM & tool call, verify invariants, and fork execution at any step N.",
      specs: [
        ["INTEGRATION", "Zero Code"],
        ["DEBUGGING", "Step-N Fork"],
        ["VERIFICATION", "TLA+ / Sentry"],
      ],
      cmd: "agentvcr fork -id trace_1760800000 -step 5",
      repoLabel: "github.com/Noooblien/agentvcr",
      repoUrl: "https://github.com/Noooblien/agentvcr",
      svg: `
        <svg class="bp-svg" viewBox="0 0 460 176" fill="none" role="img" aria-label="AgentVCR flight recorder and time-travel forking architecture">
          <defs>
            <marker id="arr-v" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M1 1l6 3-6 3" fill="none" stroke="currentColor" stroke-width="1.4" />
            </marker>
          </defs>
          <g opacity="0.14"><path d="M0 44h460M0 88h460M0 132h460M115 0v176M230 0v176M345 0v176" stroke="currentColor" stroke-dasharray="2 4" /></g>
          <path d="M106 54h38" stroke="currentColor" stroke-width="1.5" marker-end="url(#arr-v)" />
          <path d="M266 54h56" stroke="currentColor" stroke-width="1.5" marker-end="url(#arr-v)" />
          <path d="M205 84v28" stroke="currentColor" stroke-width="1.5" marker-end="url(#arr-v)" />
          <path d="M266 134h56" stroke="currentColor" stroke-width="1.5" marker-end="url(#arr-v)" />
          <path class="flow-pulse" d="M106 54h38" stroke="#FF551F" stroke-width="2" />
          <path class="flow-pulse delay-1" d="M266 134h56" stroke="#FF551F" stroke-width="2" />
          <rect x="16" y="26" width="90" height="56" rx="5" class="svg-node" />
          <text x="61" y="51" text-anchor="middle" class="svg-label">AGENT</text>
          <text x="61" y="67" text-anchor="middle" class="svg-sub">base_url</text>
          <rect x="146" y="22" width="120" height="62" rx="6" class="svg-core" />
          <text x="206" y="47" text-anchor="middle" class="svg-core-title">VCR PROXY</text>
          <text x="206" y="66" text-anchor="middle" class="svg-sub">:8088 · HASH LOG</text>
          <rect x="324" y="26" width="120" height="56" rx="5" class="svg-node ok" />
          <text x="384" y="51" text-anchor="middle" class="svg-label">UPSTREAM</text>
          <text x="384" y="67" text-anchor="middle" class="svg-sub">LLM / TOOLS</text>
          <rect x="146" y="114" width="120" height="44" rx="5" class="svg-node" />
          <text x="206" y="135" text-anchor="middle" class="svg-label">TRACE STORE</text>
          <text x="206" y="149" text-anchor="middle" class="svg-sub">*.vcr.json</text>
          <rect x="324" y="114" width="120" height="44" rx="5" class="svg-node accent" />
          <text x="384" y="135" text-anchor="middle" class="svg-label">FORK STEP N</text>
          <text x="384" y="149" text-anchor="middle" class="svg-sub">REPLAY BRANCH</text>
        </svg>`,
    },
    agentad: {
      badge: "GO · AAP PROTOCOL",
      summary:
        "Zero-jailbreak M2M sponsored discovery protocol for the agentic web: sub-50ms Vickrey RTB auctions, typed factsheets, AST guardrail purifiers, and Ed25519 Proof-of-Impression.",
      specs: [
        ["LATENCY", "<50ms RTB"],
        ["SECURITY", "AST Purifier"],
        ["RECEIPTS", "Ed25519 PoI"],
      ],
      cmd: "agentad pipeline --well-known /.well-known/agent-ads.json",
      repoLabel: "github.com/Noooblien/agentad",
      repoUrl: "https://github.com/Noooblien/agentad",
      svg: `
        <svg class="bp-svg" viewBox="0 0 460 176" fill="none" role="img" aria-label="AgentAd protocol auction and verification pipeline">
          <defs>
            <marker id="arr-a" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M1 1l6 3-6 3" fill="none" stroke="currentColor" stroke-width="1.4" />
            </marker>
          </defs>
          <g opacity="0.14"><path d="M0 44h460M0 88h460M0 132h460M115 0v176M230 0v176M345 0v176" stroke="currentColor" stroke-dasharray="2 4" /></g>
          <path d="M104 88h22" stroke="currentColor" stroke-width="1.5" marker-end="url(#arr-a)" />
          <path d="M218 88h22" stroke="currentColor" stroke-width="1.5" marker-end="url(#arr-a)" />
          <path d="M332 88h22" stroke="currentColor" stroke-width="1.5" marker-end="url(#arr-a)" />
          <path class="flow-pulse" d="M104 88h22" stroke="#FF551F" stroke-width="2" />
          <path class="flow-pulse delay-1" d="M218 88h22" stroke="#FF551F" stroke-width="2" />
          <path class="flow-pulse" d="M332 88h22" stroke="#22C55E" stroke-width="2" />
          <rect x="14" y="54" width="90" height="68" rx="5" class="svg-node" />
          <text x="59" y="83" text-anchor="middle" class="svg-label">INTENT</text>
          <text x="59" y="100" text-anchor="middle" class="svg-sub">ZERO-PII</text>
          <rect x="128" y="48" width="90" height="80" rx="6" class="svg-core" />
          <text x="173" y="79" text-anchor="middle" class="svg-core-title">RTB ENGINE</text>
          <text x="173" y="96" text-anchor="middle" class="svg-sub">&lt;50ms VICKREY</text>
          <text x="173" y="111" text-anchor="middle" class="svg-sub">AQS SCORED</text>
          <rect x="242" y="48" width="90" height="80" rx="5" class="svg-node accent" />
          <text x="287" y="79" text-anchor="middle" class="svg-label">PURIFIER</text>
          <text x="287" y="96" text-anchor="middle" class="svg-sub">TYPED AST</text>
          <text x="287" y="111" text-anchor="middle" class="svg-sub">NO FREE TEXT</text>
          <rect x="356" y="54" width="90" height="68" rx="5" class="svg-node ok" />
          <text x="401" y="83" text-anchor="middle" class="svg-label">ED25519</text>
          <text x="401" y="100" text-anchor="middle" class="svg-sub">PoI RECEIPT</text>
        </svg>`,
    },
    infra: {
      badge: "AI × WEB3 · INFRA",
      summary:
        "Institutional validator, RPC, and sequencer operations paired with cryptographic agent identity, zero-knowledge constraint proofs, and deterministic human-in-the-loop governance.",
      specs: [
        ["ROLE", "Tech Lead"],
        ["ORG", "InfraSingularity"],
        ["CRYPTO", "ZK + Ed25519"],
      ],
      cmd: "conflux --config .conflux/config.yaml --metrics :9090",
      repoLabel: "github.com/Noooblien/conflux",
      repoUrl: "https://github.com/Noooblien/conflux",
      svg: `
        <svg class="bp-svg" viewBox="0 0 460 176" fill="none" role="img" aria-label="Institutional Web3 and AI orchestration mesh">
          <defs>
            <marker id="arr-i" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M1 1l6 3-6 3" fill="none" stroke="currentColor" stroke-width="1.4" />
            </marker>
          </defs>
          <g opacity="0.14"><path d="M0 44h460M0 88h460M0 132h460M115 0v176M230 0v176M345 0v176" stroke="currentColor" stroke-dasharray="2 4" /></g>
          <path d="M134 52h40M134 124h40M286 88h40" stroke="currentColor" stroke-width="1.5" marker-end="url(#arr-i)" />
          <path class="flow-pulse" d="M134 52h40" stroke="#FF551F" stroke-width="2" />
          <path class="flow-pulse delay-1" d="M286 88h40" stroke="#22C55E" stroke-width="2" />
          <rect x="18" y="28" width="116" height="48" rx="5" class="svg-node" />
          <text x="76" y="50" text-anchor="middle" class="svg-label">VALIDATORS</text>
          <text x="76" y="65" text-anchor="middle" class="svg-sub">RPC / NODES</text>
          <rect x="18" y="100" width="116" height="48" rx="5" class="svg-node" />
          <text x="76" y="122" text-anchor="middle" class="svg-label">SEQUENCERS</text>
          <text x="76" y="137" text-anchor="middle" class="svg-sub">EVM / COSMOS</text>
          <rect x="176" y="34" width="110" height="108" rx="6" class="svg-core" />
          <text x="231" y="66" text-anchor="middle" class="svg-core-title">ZK + AUTH</text>
          <text x="231" y="88" text-anchor="middle" class="svg-layer-txt">Intent-Scoped</text>
          <text x="231" y="104" text-anchor="middle" class="svg-layer-txt">Bounded Policy</text>
          <text x="231" y="120" text-anchor="middle" class="svg-sub">zkFHE / SNARK</text>
          <rect x="328" y="52" width="114" height="72" rx="5" class="svg-node ok" />
          <text x="385" y="83" text-anchor="middle" class="svg-label">AGENTS</text>
          <text x="385" y="101" text-anchor="middle" class="svg-sub">HITL GOVERNED</text>
        </svg>`,
    },
  };

  const bpTabs = [...document.querySelectorAll(".bp-tab")];
  const bpStage = document.getElementById("bp-stage");
  const bpSummary = document.getElementById("bp-summary");
  const bpSpecs = document.getElementById("bp-specs");
  const bpCmd = document.getElementById("bp-command");
  const bpLang = document.getElementById("bp-lang");
  const bpRepoName = document.getElementById("bp-repo-name");
  const bpRepoLink = document.getElementById("bp-repo-link");
  const bpCopy = document.getElementById("bp-copy");

  const renderBlueprint = (key) => {
    const bp = BLUEPRINTS[key];
    if (!bp) return;
    bpTabs.forEach((t) => {
      const active = t.getAttribute("data-bp") === key;
      t.classList.toggle("is-active", active);
      t.setAttribute("aria-selected", String(active));
    });
    if (bpStage) bpStage.innerHTML = bp.svg;
    if (bpSummary) bpSummary.textContent = bp.summary;
    if (bpLang) bpLang.textContent = bp.badge;
    if (bpCmd) bpCmd.textContent = bp.cmd;
    if (bpRepoName) bpRepoName.textContent = bp.repoLabel;
    if (bpRepoLink) bpRepoLink.setAttribute("href", bp.repoUrl);
    if (bpSpecs) {
      bpSpecs.innerHTML = bp.specs
        .map(([k, v]) => `<div><span class="mono bp-spec-k">${k}</span><strong>${v}</strong></div>`)
        .join("");
    }
  };

  bpTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      renderBlueprint(tab.getAttribute("data-bp"));
    });
  });

  if (bpCopy && bpCmd) {
    bpCopy.addEventListener("click", async () => {
      const ok = await copyText(bpCmd.textContent || "");
      bpCopy.textContent = ok ? "Copied" : "Copy";
      showToast(ok ? "Command copied to clipboard" : "Copy failed");
      window.setTimeout(() => {
        bpCopy.textContent = "Copy";
      }, 1500);
    });
  }

  /* 9. Systems Category Filter */
  const filterBtns = [...document.querySelectorAll(".filter-btn")];
  const filterItems = [...document.querySelectorAll("[data-category]")];
  const indexHeading = document.querySelector(".index-heading");
  const flagshipGrid = document.getElementById("flagship-grid");

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const cat = btn.getAttribute("data-filter");
      filterBtns.forEach((b) => b.classList.toggle("is-active", b === btn));

      let flagshipVisible = 0;
      let indexVisible = 0;
      filterItems.forEach((el) => {
        const match = cat === "all" || el.getAttribute("data-category") === cat;
        el.classList.toggle("is-hidden", !match);
        if (match) {
          if (el.classList.contains("sys-card")) flagshipVisible++;
          else indexVisible++;
        }
      });

      if (flagshipGrid) flagshipGrid.style.display = flagshipVisible ? "" : "none";
      if (indexHeading) {
        indexHeading.style.display = flagshipVisible && indexVisible ? "" : "none";
      }
    });
  });

  /* 10. Command Palette (Cmd+K / Ctrl+K) */
  const cmdModal = document.getElementById("cmd-modal");
  const cmdOpen = document.getElementById("cmd-open");
  const cmdClose = document.getElementById("cmd-close");
  const cmdInput = document.getElementById("cmd-input");
  const cmdList = document.getElementById("cmd-list");

  const COMMANDS = [
    { label: "Jump to Flagship Systems", tag: "SECTION", run: () => location.assign("#systems") },
    { label: "Jump to Track Record", tag: "SECTION", run: () => location.assign("#experience") },
    { label: "Jump to Technical Stack", tag: "SECTION", run: () => location.assign("#stack") },
    { label: "Jump to Contact", tag: "SECTION", run: () => location.assign("#contact") },
    {
      label: "Copy Email (rsm050501@gmail.com)",
      tag: "ACTION",
      run: async () => {
        await copyText("rsm050501@gmail.com");
        showToast("Copied rsm050501@gmail.com");
      },
    },
    {
      label: "Toggle Dark / Light Theme",
      tag: "ACTION",
      run: () => {
        const next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
        setTheme(next, true);
        showToast(`Theme switched to ${next === "light" ? "Blueprint Light" : "Obsidian Dark"}`);
      },
    },
    { label: "Open AgentVCR on GitHub", tag: "REPO", run: () => window.open("https://github.com/Noooblien/agentvcr", "_blank", "noopener") },
    { label: "Open MCPGate on GitHub", tag: "REPO", run: () => window.open("https://github.com/Noooblien/mcpgate", "_blank", "noopener") },
    { label: "Open AgentAd (AAP) on GitHub", tag: "REPO", run: () => window.open("https://github.com/Noooblien/agentad", "_blank", "noopener") },
    { label: "Open Conflux on GitHub", tag: "REPO", run: () => window.open("https://github.com/Noooblien/conflux", "_blank", "noopener") },
    { label: "Open TimeCapsule on GitHub", tag: "REPO", run: () => window.open("https://github.com/Noooblien/timecapsule", "_blank", "noopener") },
    { label: "Open Veylix Studio", tag: "LINK", run: () => window.open("https://veylix.tech", "_blank", "noopener") },
    { label: "Open LinkedIn Profile", tag: "LINK", run: () => window.open("https://www.linkedin.com/in/rahulsinghmaraskole/", "_blank", "noopener") },
    { label: "Open X / Twitter (@noooblien)", tag: "LINK", run: () => window.open("https://x.com/noooblien", "_blank", "noopener") },
  ];

  let filteredCmds = [...COMMANDS];
  let selectedIdx = 0;

  const renderCommands = (query = "") => {
    if (!cmdList) return;
    const q = query.trim().toLowerCase();
    filteredCmds = q
      ? COMMANDS.filter((c) => c.label.toLowerCase().includes(q) || c.tag.toLowerCase().includes(q))
      : [...COMMANDS];
    selectedIdx = 0;

    if (!filteredCmds.length) {
      cmdList.innerHTML = `<li class="cmd-item"><span>No matching commands</span><span class="cmd-item-tag">EMPTY</span></li>`;
      return;
    }

    cmdList.innerHTML = filteredCmds
      .map(
        (c, idx) =>
          `<li class="cmd-item${idx === 0 ? " is-selected" : ""}" role="option" data-cmd-idx="${idx}">
            <span>${c.label}</span>
            <span class="cmd-item-tag">${c.tag}</span>
          </li>`
      )
      .join("");
  };

  const openCmd = () => {
    if (!cmdModal || !cmdInput) return;
    cmdModal.hidden = false;
    cmdInput.value = "";
    renderCommands("");
    cmdInput.focus();
  };

  const closeCmd = () => {
    if (!cmdModal) return;
    cmdModal.hidden = true;
  };

  const executeSelected = () => {
    const item = filteredCmds[selectedIdx];
    if (!item) return;
    closeCmd();
    item.run();
  };

  if (cmdOpen) cmdOpen.addEventListener("click", openCmd);
  if (cmdClose) cmdClose.addEventListener("click", closeCmd);
  if (cmdModal) {
    cmdModal.addEventListener("click", (e) => {
      if (e.target === cmdModal) closeCmd();
    });
  }
  if (cmdInput) {
    cmdInput.addEventListener("input", () => renderCommands(cmdInput.value));
    cmdInput.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (!filteredCmds.length) return;
        selectedIdx = (selectedIdx + 1) % filteredCmds.length;
        updateCmdSelection();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (!filteredCmds.length) return;
        selectedIdx = (selectedIdx - 1 + filteredCmds.length) % filteredCmds.length;
        updateCmdSelection();
      } else if (e.key === "Enter") {
        e.preventDefault();
        executeSelected();
      } else if (e.key === "Escape") {
        closeCmd();
      }
    });
  }

  function updateCmdSelection() {
    if (!cmdList) return;
    [...cmdList.querySelectorAll(".cmd-item")].forEach((el, idx) => {
      el.classList.toggle("is-selected", idx === selectedIdx);
      if (idx === selectedIdx) el.scrollIntoView({ block: "nearest" });
    });
  }

  if (cmdList) {
    cmdList.addEventListener("click", (e) => {
      const item = e.target.closest("[data-cmd-idx]");
      if (!item) return;
      selectedIdx = Number(item.getAttribute("data-cmd-idx"));
      executeSelected();
    });
  }

  document.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (cmdModal && !cmdModal.hidden) closeCmd();
      else openCmd();
    } else if (e.key === "Escape" && cmdModal && !cmdModal.hidden) {
      closeCmd();
    }
  });

  /* 11. Scroll Reveal */
  const reveals = [...document.querySelectorAll(".reveal")];
  if (reduceMotion || !("IntersectionObserver" in window)) {
    reveals.forEach((el) => el.classList.add("is-visible"));
  } else {
    const revealer = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.08 }
    );
    reveals.forEach((el) => revealer.observe(el));
    window.setTimeout(() => {
      reveals.forEach((el) => el.classList.add("is-visible"));
    }, 900);
  }

  /* 12. Live GitHub Star Refresh (single batched request, 30-min session cache) */
  const starNodes = [...document.querySelectorAll("[data-stars-repo]")];
  if (starNodes.length) {
    const CACHE_KEY = "rsm-gh-stars-v1";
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
    } catch (_err) {}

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
          } catch (_err) {}
        })
        .catch(() => {
          // Keep SSR fallback star counts
        });
    }
  }
})();
