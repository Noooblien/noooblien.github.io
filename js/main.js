(() => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const year = document.querySelector("[data-year]");
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.querySelector(".nav-panel");
  const navLinks = [...document.querySelectorAll(".nav-links a")];

  if (year) year.textContent = String(new Date().getFullYear());

  if (toggle && nav) {
    const setOpen = (open) => {
      nav.classList.toggle("is-open", open);
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    };

    toggle.addEventListener("click", () => setOpen(!nav.classList.contains("is-open")));
    navLinks.forEach((link) => link.addEventListener("click", () => setOpen(false)));
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") setOpen(false);
    });
  }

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
    sections.forEach((section) => spy.observe(section));
  }

  const setBeat = (index) => {
    document.querySelectorAll("[data-beat]").forEach((beat) => {
      beat.classList.toggle("is-active", beat.getAttribute("data-beat") === String(index));
    });
    document.querySelectorAll("[data-visual]").forEach((visual) => {
      visual.classList.toggle("is-active", visual.getAttribute("data-visual") === String(index));
    });
  };

  if (reduceMotion || typeof gsap === "undefined" || typeof ScrollTrigger === "undefined") {
    document.querySelectorAll(".beat").forEach((beat) => {
      beat.style.opacity = "1";
    });
    return;
  }

  gsap.registerPlugin(ScrollTrigger);

  let lenis = null;
  if (typeof Lenis !== "undefined") {
    lenis = new Lenis({
      duration: 1.1,
      smoothWheel: true,
    });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((time) => {
      lenis.raf(time * 1000);
    });
    gsap.ticker.lagSmoothing(0);

    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener("click", (event) => {
        const id = anchor.getAttribute("href");
        if (!id || id === "#") return;
        const target = document.querySelector(id);
        if (!target) return;
        event.preventDefault();
        lenis.scrollTo(target, { offset: -48 });
      });
    });
  }

  gsap.from(".hero .reveal-up", {
    y: 36,
    opacity: 0,
    scale: 0.98,
    duration: 1.05,
    stagger: 0.08,
    ease: "power3.out",
  });

  gsap.to(".hero-copy", {
    y: 80,
    opacity: 0.15,
    scale: 0.94,
    ease: "none",
    scrollTrigger: {
      trigger: ".hero",
      start: "top top",
      end: "bottom top",
      scrub: true,
    },
  });

  gsap.to("[data-parallax]", {
    y: 120,
    ease: "none",
    scrollTrigger: {
      trigger: ".hero",
      start: "top top",
      end: "bottom top",
      scrub: true,
    },
  });

  gsap.utils.toArray(".reveal-up").forEach((el) => {
    if (el.closest(".hero")) return;
    gsap.from(el, {
      y: 48,
      opacity: 0,
      duration: 0.9,
      ease: "power3.out",
      scrollTrigger: {
        trigger: el,
        start: "top 86%",
      },
    });
  });

  gsap.to(".grad", {
    backgroundPosition: "100% 50%",
    ease: "none",
    scrollTrigger: {
      trigger: ".grad",
      start: "top 85%",
      end: "top 40%",
      scrub: true,
    },
  });

  const counter = document.querySelector("[data-count]");
  if (counter) {
    const state = { value: 0 };
    gsap.to(state, {
      value: Number(counter.getAttribute("data-count")),
      duration: 1.4,
      ease: "power2.out",
      scrollTrigger: {
        trigger: counter,
        start: "top 80%",
      },
      onUpdate: () => {
        counter.textContent = `${Math.round(state.value)}+`;
      },
    });
  }

  const pin = document.querySelector(".pin-section");
  if (pin && window.innerWidth > 860) {
    ScrollTrigger.create({
      trigger: pin,
      start: "top top",
      end: "+=180%",
      pin: true,
      scrub: true,
      onUpdate: (self) => {
        const index = Math.min(2, Math.floor(self.progress * 3));
        setBeat(index);
      },
    });
  } else {
    document.querySelectorAll(".beat").forEach((beat) => {
      beat.style.opacity = "1";
    });
  }
})();
