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

  // 8. Recherche globale fonctionnelle + Easter Egg "Gyotre" -> Page Persona 5
  const searchTrigger = document.getElementById('searchTrigger');
  const searchModal = document.getElementById('searchModal');
  const searchClose = document.getElementById('searchClose');
  const siteSearchForm = document.getElementById('siteSearchForm');
  const siteSearchInput = document.getElementById('siteSearchInput');
  const siteSearchResults = document.getElementById('siteSearchResults');
  const p5BamOverlay = document.getElementById('p5BamOverlay');

  const searchIndex = [
    {
      title: 'Curriculum Vitae (CV complet)',
      desc: 'CV à jour de Radu-Mihail SAILA (20 ans, Aurillac & Rodez, téléchargement PDF)',
      badge: 'CV',
      href: '#cv',
      keywords: 'cv curriculum vitae radu saila pdf 20 ans aurillac rodez coordonnees'
    },
    {
      title: 'Parcours & 7 Stages en entreprise',
      desc: 'ENILV G. Pompidou, AID Informatique, SIA 12, Mairie de Rodez, ILLAM, MSA, CMS',
      badge: 'Parcours',
      href: '#profil',
      tabGroup: 'profil',
      tab: 'parcours',
      keywords: 'parcours experiences stages enilv aid sia 12 mairie rodez illam msa cms diplome bac pro sn risc brevet'
    },
    {
      title: 'Lettre de Motivation (Stage 2027)',
      desc: 'Demande de stage 6 semaines du 11 janvier au 19 février 2027',
      badge: 'Candidature',
      href: '#profil',
      tabGroup: 'profil',
      tab: 'lettre',
      keywords: 'lettre motivation candidature stage 2027 janvier fevrier cisco glpi pfsense opnsense'
    },
    {
      title: 'Compétences Techniques SISR',
      desc: 'Cisco, Huawei, VLAN, ACL, QoS, STP, Stormshield, Wazuh, AD, Debian, Docker',
      badge: 'Compétences',
      href: '#competences',
      keywords: 'competences reseaux cisco huawei vlan acl qos stp stormshield pfsense opnsense wazuh suricata docker portainer'
    },
    {
      title: 'Stage ENILV — Apache Guacamole & Docker',
      desc: 'Déploiement Docker Compose, MySQL 8.4, Portainer et switch Huawei port 48 trunk',
      badge: 'Stage ENILV',
      href: '#stage',
      tabGroup: 'stage',
      tab: 'guacamole',
      keywords: 'stage enilv pompidou apache guacamole docker compose portainer mysql huawei trunk'
    },
    {
      title: 'Stage ENILV — TOTP, LDAP, DMZ & Incident Squid',
      desc: 'Double authentification, filtre AD GG_Supervision, WebSocket Squid Reverse Proxy',
      badge: 'Stage ENILV',
      href: '#stage',
      tabGroup: 'stage',
      tab: 'dmz-ldap',
      keywords: 'totp ldap dmz squid websocket reverse proxy gg_supervision recording logs'
    },
    {
      title: 'Stage ENILV — Tiering AD & HardenAD',
      desc: 'Cloisonnement T0/T1/T2, script HardenAD.ps1, maquette gsb.local et 4 partitions AD',
      badge: 'Stage ENILV',
      href: '#stage',
      tabGroup: 'stage',
      tab: 'tiering',
      keywords: 'tiering active directory ad hardenad powershell gpo partitions schema configuration domaine gsb.local'
    },
    {
      title: 'Référentiel Commandes Cisco IOS ↔ Huawei VRP',
      desc: 'Tableau d’équivalence des 25 commandes réseau Cisco et Huawei',
      badge: 'Référentiel',
      href: '#stage',
      tabGroup: 'stage',
      tab: 'cisco-huawei',
      keywords: 'cisco huawei commandes tableau equivalence system-view display trunk vlan'
    },
    {
      title: 'Fiches Protocoles & Outils',
      desc: '802.1X, RADIUS, Wazuh, SIEM, XDR, Suricata IDS/IPS, Virtual Host, WDS, RSAT, NTP',
      badge: 'Protocoles',
      href: '#stage',
      tabGroup: 'stage',
      tab: 'protocoles',
      keywords: 'protocoles 802.1x radius wazuh siem xdr ids ips suricata virtualhost certificat wds rsat ntp'
    },
    {
      title: 'Schéma Logique & Mission Linux GSB (SRVLINB / SRVLINA)',
      desc: 'BIND9 DNS, isc-dhcp-server, SSH, Apache2 HTTPS, /secret (.htaccess) et Samba',
      badge: 'Missions',
      href: '#missions',
      keywords: 'schema logique reseau gsb mission linux debian srvlinb srvlina kali bind9 dns dhcp ssh apache https secret htaccess samba'
    },
    {
      title: 'Tutoriel — WordPress en DMZ derrière Stormshield',
      desc: 'vCenter, Kali Linux, 3 cartes réseau Stormshield (192.168.90.63) et WordPress',
      badge: 'Tutoriel',
      href: '#tutoriel',
      keywords: 'tutoriel wordpress dmz stormshield vcenter kali linux pare-feu 192.168.90.63 rsaila'
    },
    {
      title: 'Glossaire Cybersécurité (17 définitions)',
      desc: 'Botnet, Cheval de Troie, DDoS, Exploit, Keylogger, Malware, Ransomware, Spyware…',
      badge: 'Glossaire',
      href: '#glossaire',
      keywords: 'glossaire cybersecurite botnet cheval troie cyberattaque ddos exploit gestion risques intrusion keylogger malware politique securite ransomware spyware vulnerabilite virus ver worm'
    },
    {
      title: 'Contact & Coordonnées',
      desc: '07 81 63 20 03 • radusailapro@gmail.com • Aurillac & Rodez',
      badge: 'Contact',
      href: '#contact',
      keywords: 'contact telephone email mail adresse aurillac rodez stage 2027'
    }
  ];

  const activateTab = (group, tab) => {
    if (!group || !tab) return;
    const btn = document.querySelector(`[data-tab-group="${group}"][data-tab="${tab}"]`);
    btn?.click();
  };

  const openSearchModal = () => {
    if (!searchModal) return;
    searchModal.classList.add('open');
    searchModal.setAttribute('aria-hidden', 'false');
    renderSearchResults(siteSearchInput?.value || '');
    setTimeout(() => siteSearchInput?.focus(), 40);
  };

  const closeSearchModal = () => {
    if (!searchModal) return;
    searchModal.classList.remove('open');
    searchModal.setAttribute('aria-hidden', 'true');
  };

  const triggerGyotrePage = () => {
    closeSearchModal();
    if (p5BamOverlay) {
      p5BamOverlay.classList.add('active');
      p5BamOverlay.setAttribute('aria-hidden', 'false');
      setTimeout(() => {
        window.location.href = 'gyotre.html';
      }, 1050);
    } else {
      window.location.href = 'gyotre.html';
    }
  };

  const isGyotreQuery = (val) => {
    const q = normalize(val.trim()).replace(/^@/, '');
    return q === 'gyotre';
  };

  const renderSearchResults = (rawQuery) => {
    if (!siteSearchResults) return;
    const q = normalize(rawQuery.trim());
    siteSearchResults.innerHTML = '';

    const matches = q
      ? searchIndex.filter((item) =>
          normalize(`${item.title} ${item.desc} ${item.keywords}`).includes(q)
        )
      : searchIndex.slice(0, 6);

    if (matches.length === 0) {
      const p = document.createElement('p');
      p.className = 'search-empty';
      p.textContent = isGyotreQuery(rawQuery)
        ? 'Cible détectée ! Appuyez sur Entrée ou cliquez sur Rechercher pour lancer la page Gyotre.'
        : 'Aucun résultat trouvé sur le portfolio.';
      siteSearchResults.appendChild(p);
      return;
    }

    matches.forEach((item) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'search-result-item';
      btn.innerHTML = `
        <div>
          <strong>${item.title}</strong>
          <span>${item.desc}</span>
        </div>
        <span class="search-result-badge">${item.badge}</span>
      `;
      btn.addEventListener('click', () => {
        closeSearchModal();
        activateTab(item.tabGroup, item.tab);
        if (item.href === '#glossaire' && glossarySearch && q) {
          glossarySearch.value = rawQuery.trim();
          glossarySearch.dispatchEvent(new Event('input'));
        }
        document.querySelector(item.href)?.scrollIntoView({ behavior: 'smooth' });
      });
      siteSearchResults.appendChild(btn);
    });
  };

  searchTrigger?.addEventListener('click', openSearchModal);
  searchClose?.addEventListener('click', closeSearchModal);
  searchModal?.addEventListener('click', (e) => {
    if (e.target === searchModal) closeSearchModal();
  });

  siteSearchInput?.addEventListener('input', (e) => {
    renderSearchResults(e.target.value);
  });

  siteSearchForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const raw = siteSearchInput?.value || '';
    if (isGyotreQuery(raw)) {
      triggerGyotrePage();
      return;
    }
    const firstBtn = siteSearchResults?.querySelector('.search-result-item');
    firstBtn?.click();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && searchModal?.classList.contains('open')) {
      closeSearchModal();
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openSearchModal();
    }
  });
})();
