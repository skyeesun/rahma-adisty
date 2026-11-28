document.addEventListener("DOMContentLoaded", () => {
  const toggle = document.querySelector(".nav-toggle");
  const links = document.querySelector(".nav-links");

  if (toggle && links) {
    toggle.addEventListener("click", () => {
      const isOpen = links.classList.toggle("is-open");
      toggle.classList.toggle("is-open", isOpen);
      toggle.setAttribute("aria-expanded", String(isOpen));
    });

    links.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        links.classList.remove("is-open");
        toggle.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  const lightbox = initLightbox();
  initLanguageToggle();
  initScrollSpy();
  initRoleFilters();
  initMarqueeCarousel(lightbox);
  initCertCoverflow(lightbox);
  initFeedCarousels();
});

function initScrollSpy() {
  const spyLinks = Array.from(document.querySelectorAll(".nav-links a[data-spy-section]"));
  if (!spyLinks.length) return;

  const sectionMap = {
    home: "home",
    about: "home",
    skills: "skills",
    experience: "experience",
    project: "project",
    certificates: "certificates",
    contact: "contact",
  };

  const sections = Object.keys(sectionMap)
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  if (!sections.length) return;

  function setActive(navKey) {
    spyLinks.forEach((link) => {
      link.classList.toggle("active", link.dataset.spySection === navKey);
    });
  }

  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((e) => e.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
      if (visible.length) {
        const key = sectionMap[visible[0].target.id];
        if (key) setActive(key);
      }
    },
    { rootMargin: "-30% 0px -55% 0px", threshold: [0, 0.25, 0.5] }
  );

  sections.forEach((sec) => observer.observe(sec));

  // Ensure top and bottom edge states stay accurate
  window.addEventListener(
    "scroll",
    () => {
      if (window.scrollY < 80) {
        setActive("home");
      } else if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 40) {
        setActive("contact");
      }
    },
    { passive: true }
  );
}

function initRoleFilters() {
  document.querySelectorAll("[data-role-filter]").forEach((bar) => {
    const targetSel = bar.getAttribute("data-filter-target");
    const container = targetSel ? document.querySelector(targetSel) : null;
    if (!container) return;

    const buttons = Array.from(bar.querySelectorAll(".filter-pill[data-filter]"));
    const items = Array.from(container.querySelectorAll("[data-role]"));

    function applyFilter(role) {
      buttons.forEach((btn) => {
        const active = btn.dataset.filter === role;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });

      items.forEach((item) => {
        const roles = (item.dataset.role || "").split(/\s+/).filter(Boolean);
        item.hidden = role !== "all" && !roles.includes(role);
      });
    }

    buttons.forEach((btn) => {
      btn.addEventListener("click", () => applyFilter(btn.dataset.filter || "all"));
    });
  });
}

function initMarqueeCarousel(lightbox) {
  document.querySelectorAll("[data-marquee-carousel]").forEach((carousel) => {
    const btn = carousel.querySelector(".carousel-toggle");
    if (btn) {
      btn.addEventListener("click", () => {
        const paused = carousel.classList.toggle("is-paused");
        btn.textContent = paused ? "Play" : "Pause";
        btn.setAttribute("aria-pressed", String(paused));
        btn.setAttribute(
          "aria-label",
          paused ? "Play project screenshots carousel" : "Pause project screenshots carousel"
        );
      });
    }

    if (lightbox) {
      const uniqueImgs = Array.from(
        carousel.querySelectorAll('.carousel-track img:not([aria-hidden="true"])')
      );
      uniqueImgs.forEach((img, idx) => {
        img.tabIndex = 0;
        img.setAttribute("role", "button");
        img.addEventListener("click", () => lightbox.openGroup(uniqueImgs, idx));
        img.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            lightbox.openGroup(uniqueImgs, idx);
          }
        });
      });
    }
  });
}

function initCertCoverflow(lightbox) {
  const root = document.querySelector("[data-cert-carousel]");
  if (!root) return;

  const track = root.querySelector(".cert-track");
  const slides = Array.from(track.querySelectorAll(".cert-slide"));
  const caption = document.querySelector("[data-cert-caption]");
  const dotsWrap = document.querySelector("[data-cert-dots]");
  const prevBtn = root.querySelector(".cert-nav.prev");
  const nextBtn = root.querySelector(".cert-nav.next");
  const total = slides.length;
  let active = 0;
  let timer = null;

  // Build dots
  const dots = slides.map((_, i) => {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.setAttribute("aria-label", `Show certificate ${i + 1}`);
    dot.addEventListener("click", () => goTo(i));
    dotsWrap.appendChild(dot);
    return dot;
  });

  function shortestDiff(i) {
    let diff = i - active;
    if (diff > total / 2) diff -= total;
    if (diff < -total / 2) diff += total;
    return diff;
  }

  function render() {
    slides.forEach((slide, i) => {
      const diff = shortestDiff(i);
      const dist = Math.abs(diff);
      slide.style.setProperty("--pos", diff);
      slide.style.setProperty("--scale", dist === 0 ? 1.22 : dist === 1 ? 0.68 : 0.5);
      slide.style.setProperty("--blur", dist === 0 ? "0px" : dist === 1 ? "2px" : "5px");
      slide.style.setProperty("--opacity", dist === 0 ? 1 : dist === 1 ? 0.55 : 0.18);
      slide.style.setProperty("--z", total - dist);
      slide.classList.toggle("is-active", dist === 0);
      slide.setAttribute(
        "aria-label",
        dist === 0
          ? `Zoom certificate: ${slide.dataset.title || ""}`
          : `Select certificate: ${slide.dataset.title || ""}`
      );
    });
    dots.forEach((dot, i) => dot.classList.toggle("is-active", i === active));
    if (caption) caption.textContent = slides[active].dataset.title || "";
  }

  function goTo(i) {
    active = ((i % total) + total) % total;
    render();
    restartAutoplay();
  }

  function next() { goTo(active + 1); }
  function prev() { goTo(active - 1); }

  function restartAutoplay() {
    clearInterval(timer);
    timer = setInterval(next, 3800);
  }

  const certImages = slides.map((slide) => slide.querySelector("img")).filter(Boolean);

  function handleSlideActivate(i) {
    if (i !== active) {
      goTo(i);
    } else if (lightbox) {
      clearInterval(timer);
      lightbox.openGroup(certImages, i, {
        getCaption: (img) => {
          const fig = img.closest(".cert-slide");
          return (fig && fig.dataset.title) || img.alt;
        },
        onClose: restartAutoplay,
      });
    }
  }

  slides.forEach((slide, i) => {
    slide.tabIndex = 0;
    slide.setAttribute("role", "button");
    slide.addEventListener("click", () => handleSlideActivate(i));
    slide.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        handleSlideActivate(i);
      }
    });
  });

  if (prevBtn) prevBtn.addEventListener("click", prev);
  if (nextBtn) nextBtn.addEventListener("click", next);
  root.addEventListener("mouseenter", () => clearInterval(timer));
  root.addEventListener("mouseleave", restartAutoplay);

  render();
  restartAutoplay();
}

function initFeedCarousels() {
  document.querySelectorAll("[data-feed-carousel]").forEach((root) => {
    const track = root.querySelector(".feed-track");
    const prev = root.querySelector(".feed-nav.prev");
    const next = root.querySelector(".feed-nav.next");

    const step = () => track.clientWidth * 0.9;
    const update = () => {
      const max = track.scrollWidth - track.clientWidth - 2;
      prev.classList.toggle("is-disabled", track.scrollLeft <= 2);
      next.classList.toggle("is-disabled", track.scrollLeft >= max);
    };

    prev.addEventListener("click", () => track.scrollBy({ left: -step(), behavior: "smooth" }));
    next.addEventListener("click", () => track.scrollBy({ left: step(), behavior: "smooth" }));
    track.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    window.addEventListener("load", update);
    track.querySelectorAll("img").forEach((img) => {
      if (!img.complete) img.addEventListener("load", update, { once: true });
    });
    update();
  });
}

function initLightbox() {
  const ITEM = ".feed-item, .gallery-item, .cs-shot";
  const GROUP = ".feed-track, .gallery-grid, .cs-methods, .qg-gallery, .ab-shots";
  const items = document.querySelectorAll(ITEM);
  const hasCerts = document.querySelector("[data-cert-carousel]");
  const hasMarquee = document.querySelector("[data-marquee-carousel]");
  if (!items.length && !hasCerts && !hasMarquee) return null;

  const box = document.createElement("div");
  box.className = "lightbox";
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-modal", "true");
  box.setAttribute("aria-label", "Image viewer");
  box.setAttribute("aria-hidden", "true");
  box.innerHTML =
    '<button class="lb-close" aria-label="Close">\u00d7</button>' +
    '<button class="lb-nav lb-prev" aria-label="Previous image">\u2039</button>' +
    '<figure class="lb-figure"><img class="lb-img" alt=""><figcaption class="lb-caption"></figcaption></figure>' +
    '<button class="lb-nav lb-next" aria-label="Next image">\u203a</button>';
  document.body.appendChild(box);

  const lbImg = box.querySelector(".lb-img");
  const lbCap = box.querySelector(".lb-caption");
  const prevBtn = box.querySelector(".lb-prev");
  const nextBtn = box.querySelector(".lb-next");
  let group = [];
  let index = 0;
  let lastFocus = null;
  let customCaptionFn = null;
  let onCloseCallback = null;

  function show(i) {
    index = (i + group.length) % group.length;
    const img = group[index];
    lbImg.src = img.dataset.full || img.currentSrc || img.src;
    lbImg.alt = img.alt;
    if (customCaptionFn) {
      lbCap.textContent = customCaptionFn(img);
    } else {
      const figcap = img.closest("figure") && img.closest("figure").querySelector("figcaption");
      lbCap.textContent = figcap ? figcap.textContent : img.alt;
    }
    const single = group.length < 2;
    prevBtn.hidden = single;
    nextBtn.hidden = single;
  }

  function openGroup(imgs, startIdx, opts = {}) {
    if (!imgs.length) return;
    group = imgs;
    customCaptionFn = opts.getCaption || null;
    onCloseCallback = opts.onClose || null;
    lastFocus = document.activeElement;
    show(Math.max(startIdx, 0));
    box.classList.add("is-open");
    box.setAttribute("aria-hidden", "false");
    document.body.classList.add("lb-open");
    box.querySelector(".lb-close").focus();
  }

  function open(figure) {
    const container = figure.closest(GROUP);
    const imgs = Array.from((container || figure).querySelectorAll("img"));
    const img = figure.querySelector("img");
    openGroup(imgs, imgs.indexOf(img));
  }

  function close() {
    box.classList.remove("is-open");
    box.setAttribute("aria-hidden", "true");
    document.body.classList.remove("lb-open");
    if (lastFocus && lastFocus.focus) lastFocus.focus();
    if (onCloseCallback) {
      const cb = onCloseCallback;
      onCloseCallback = null;
      cb();
    }
  }

  items.forEach((figure) => {
    figure.tabIndex = 0;
    figure.setAttribute("role", "button");
    figure.addEventListener("click", () => open(figure));
    figure.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        open(figure);
      }
    });
  });

  box.querySelector(".lb-close").addEventListener("click", close);
  box.addEventListener("click", (e) => {
    if (e.target === box || e.target.classList.contains("lb-figure")) close();
  });
  prevBtn.addEventListener("click", () => show(index - 1));
  nextBtn.addEventListener("click", () => show(index + 1));

  document.addEventListener("keydown", (e) => {
    if (!box.classList.contains("is-open")) return;
    if (e.key === "Escape") close();
    if (e.key === "ArrowLeft") show(index - 1);
    if (e.key === "ArrowRight") show(index + 1);
  });

  let touchX = null;
  box.addEventListener("touchstart", (e) => { touchX = e.changedTouches[0].clientX; }, { passive: true });
  box.addEventListener("touchend", (e) => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 50) show(index + (dx < 0 ? 1 : -1));
    touchX = null;
  }, { passive: true });

  return { openGroup };
}

function initLanguageToggle() {
  const buttons = Array.from(document.querySelectorAll("[data-lang-btn]"));
  if (!buttons.length) return;

  const dict = {
    en: {
      "nav.home": "Home",
      "nav.skills": "Skills",
      "nav.experience": "Experience",
      "nav.projects": "Projects",
      "nav.certificates": "Certificates",
      "nav.gallery": "Gallery",
      "nav.contact": "Contact",
      "filter.all": "All",
      "filter.analysis": "System Analysis",
      "filter.uiux": "UI/UX & Web",
      "filter.qa": "Manual Testing",
      "filter.others": "Others",
      "btn.caseStudy": "View Case Study →",
      "btn.backHome": "← Back to home",
      "btn.backProjects": "← Back to projects",
      "cta.title": "Interested in working together?",
      "cta.desc": "Open to entry-level, internship, or project roles in Business/System Analysis, UI/UX, and Manual Testing.",
      "footer.copy": "© 2026 Rahma Adisty Muffid Azzahra. Built with HTML & CSS.",
    },
    id: {
      "nav.home": "Beranda",
      "nav.skills": "Keahlian",
      "nav.experience": "Pengalaman",
      "nav.projects": "Proyek",
      "nav.certificates": "Sertifikat",
      "nav.gallery": "Galeri",
      "nav.contact": "Kontak",
      "filter.all": "Semua",
      "filter.analysis": "System Analysis",
      "filter.uiux": "UI/UX & Web",
      "filter.qa": "Manual Testing",
      "filter.others": "Lainnya",
      "btn.caseStudy": "Lihat Case Study →",
      "btn.backHome": "← Kembali ke beranda",
      "btn.backProjects": "← Kembali ke daftar proyek",
      "cta.title": "Tertarik berkolaborasi?",
      "cta.desc": "Terbuka untuk peluang kerja, magang, atau kolaborasi proyek di bidang Business/System Analysis, UI/UX, maupun Manual Testing.",
      "footer.copy": "© 2026 Rahma Adisty Muffid Azzahra. Dibuat dengan HTML & CSS.",
    },
  };

  const i18nNodes = Array.from(document.querySelectorAll("[data-i18n]"));
  const inlineNodes = Array.from(document.querySelectorAll("[data-id]"));
  inlineNodes.forEach((el) => {
    if (!el.dataset.en) el.dataset.en = el.innerHTML;
  });

  function applyLang(lang) {
    const safeLang = lang === "id" ? "id" : "en";
    document.documentElement.lang = safeLang;

    buttons.forEach((btn) => {
      const active = btn.dataset.langBtn === safeLang;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    i18nNodes.forEach((el) => {
      const key = el.dataset.i18n;
      if (dict[safeLang] && dict[safeLang][key]) {
        el.textContent = dict[safeLang][key];
      }
    });

    inlineNodes.forEach((el) => {
      el.innerHTML = safeLang === "id" ? el.dataset.id : el.dataset.en;
    });

    try {
      localStorage.setItem("portfolio_lang", safeLang);
    } catch (_) {}
  }

  buttons.forEach((btn) => {
    btn.addEventListener("click", () => applyLang(btn.dataset.langBtn));
  });

  let saved = "en";
  try {
    saved = localStorage.getItem("portfolio_lang") || "en";
  } catch (_) {}
  if (saved === "id") applyLang("id");
}
