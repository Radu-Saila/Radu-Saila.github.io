(() => {
  const html = document.documentElement;

  // 1. Thème clair p3re.jp / Dark Hour
  const themeToggle = document.getElementById('themeToggle');
  const savedTheme = localStorage.getItem('portfolio-p3re-theme');
  if (savedTheme === 'light' || savedTheme === 'dark') {
    html.setAttribute('data-theme', savedTheme);
  }

  themeToggle?.addEventListener('click', () => {
    const next = html.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    html.setAttribute('data-theme', next);
    localStorage.setItem('portfolio-p3re-theme', next);
  });

  // 2. Menu mobile
  const navBurger = document.getElementById('navBurger');
  const navLinks = document.getElementById('navLinks');

  navBurger?.addEventListener('click', () => {
    const open = navLinks.classList.toggle('open');
    navBurger.setAttribute('aria-expanded', String(open));
  });

  navLinks?.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      navLinks.classList.remove('open');
      navBurger?.setAttribute('aria-expanded', 'false');
    });
  });

  // 3. Barre de progression, fond navbar au scroll & lien actif
  const progressBar = document.getElementById('scrollProgress');
  const navbar = document.getElementById('navbar');
  const sections = [...document.querySelectorAll('main section[id]')];
  const navAnchors = [...document.querySelectorAll('.nav-links a')];

  const onScroll = () => {
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? Math.min(100, (window.scrollY / docHeight) * 100) : 0;
    if (progressBar) progressBar.style.width = `${pct}%`;
    navbar?.classList.toggle('scrolled', window.scrollY > 36);

    const scrollPos = window.scrollY + 130;
    let currentId = '';
    for (const sec of sections) {
      if (sec.offsetTop <= scrollPos) currentId = sec.id;
    }
    navAnchors.forEach((a) => {
      a.classList.toggle('active', a.getAttribute('href') === `#${currentId}`);
    });
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // 4. Gestion des onglets par groupe
  document.querySelectorAll('[data-tab-group]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const group = btn.dataset.tabGroup;
      const target = btn.dataset.tab;

      document.querySelectorAll(`[data-tab-group="${group}"]`).forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', String(active));
      });

      document.querySelectorAll(`[data-panel-group="${group}"]`).forEach((panel) => {
        panel.classList.toggle('active', panel.dataset.panel === target);
      });
    });
  });

  // 5. Boutons Copier (blocs de code & lettre)
  const copyTextWithFeedback = async (button, text, originalLabel) => {
    try {
      await navigator.clipboard.writeText(text);
      button.textContent = 'Copié !';
      setTimeout(() => {
        button.textContent = originalLabel;
      }, 1600);
    } catch {
      button.textContent = 'Erreur';
      setTimeout(() => {
        button.textContent = originalLabel;
      }, 1600);
    }
  };

  document.querySelectorAll('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const code = btn.closest('.code-block')?.querySelector('pre')?.innerText || '';
      copyTextWithFeedback(btn, code, 'Copier');
    });
  });

  const copyLetterBtn = document.getElementById('copyLetterBtn');
  const letterBody = document.getElementById('letterBody');
  copyLetterBtn?.addEventListener('click', () => {
    copyTextWithFeedback(copyLetterBtn, letterBody?.innerText || '', 'Copier le texte');
  });

  // 6. Recherche temps réel dans le glossaire
  const glossarySearch = document.getElementById('glossarySearch');
  const glossaryCards = [...document.querySelectorAll('.glossary-card')];
  const glossaryCount = document.getElementById('glossaryCount');
  const glossaryEmpty = document.getElementById('glossaryEmpty');

  const normalize = (str) =>
    str
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

  glossarySearch?.addEventListener('input', (e) => {
    const query = normalize(e.target.value.trim());
    let visible = 0;

    glossaryCards.forEach((card) => {
      const haystack = normalize(`${card.dataset.term || ''} ${card.innerText}`);
      const match = !query || haystack.includes(query);
      card.classList.toggle('hidden', !match);
      if (match) visible += 1;
    });

    if (glossaryCount) {
      glossaryCount.textContent = `${visible} définition${visible > 1 ? 's' : ''}`;
    }
    glossaryEmpty?.classList.toggle('hidden', visible > 0);
  });

  // 7. Lightbox pour images
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxCaption = document.getElementById('lightboxCaption');
  const lightboxClose = document.getElementById('lightboxClose');

  const openLightbox = (src, caption) => {
    if (!lightbox || !lightboxImg) return;
    lightboxImg.src = src;
    lightboxImg.alt = caption || '';
    if (lightboxCaption) lightboxCaption.textContent = caption || '';
    lightbox.classList.add('open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  };

  const closeLightbox = () => {
    if (!lightbox) return;
    lightbox.classList.remove('open');
    lightbox.setAttribute('aria-hidden', 'true');
    if (lightboxImg) lightboxImg.src = '';
    document.body.style.overflow = '';
  };

  document.querySelectorAll('[data-lightbox]').forEach((el) => {
    el.addEventListener('click', () => {
      openLightbox(el.dataset.lightbox, el.dataset.caption);
    });
  });

  lightboxClose?.addEventListener('click', closeLightbox);
  lightbox?.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && lightbox?.classList.contains('open')) {
      closeLightbox();
    }
  });
})();
