(() => {
  const activeBadge = document.getElementById('activeVideoBadge');
  const activeTitle = document.getElementById('activeVideoTitle');
  const activeMeta = document.getElementById('activeVideoMeta');
  const activeIframe = document.getElementById('activeVideoIframe');
  const activeUrlText = document.getElementById('activeVideoUrlText');
  const activeWatchLink = document.getElementById('activeVideoWatchLink');
  const playerSection = document.getElementById('playerSection');

  const statSubs = document.getElementById('statSubs');
  const statVideos = document.getElementById('statVideos');
  const statViews = document.getElementById('statViews');
  const statsSyncLabel = document.getElementById('statsSyncLabel');

  const videoCards = [...document.querySelectorAll('.p5-video-card')];
  const filterBtns = [...document.querySelectorAll('.p5-filter-btn')];

  // Optionnel : coller une cle YouTube Data API v3 restreinte au domaine pour un rafraichissement a la seconde
  const YOUTUBE_API_KEY = '';
  const CHANNEL_ID = 'UC33TmmevhnoiMb5TJlRsEhg';

  const formatInt = (num) => Number(num).toLocaleString('fr-FR').replace(/\u202f|\u00a0/g, ' ');

  const updateSyncBadge = (isoStr, modeLabel = 'SYNC AUTO YOUTUBE') => {
    if (!statsSyncLabel) return;
    const textSpan = statsSyncLabel.querySelector('span:last-child');
    if (!textSpan) return;
    if (!isoStr) {
      textSpan.textContent = modeLabel;
      return;
    }
    const d = new Date(isoStr);
    const formatted = Number.isNaN(d.getTime())
      ? isoStr
      : d.toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' });
    textSpan.textContent = `${modeLabel} // ${formatted}`;
  };

  const applyVideoViewLabel = (card, label) => {
    if (!card || !label) return;
    const statsEl = card.querySelector('.p5-video-stats');
    if (statsEl) {
      const parts = statsEl.textContent.split('•');
      const rest = parts.slice(1).join('•').trim();
      statsEl.textContent = rest ? `${label} • ${rest}` : label;
    }
    if (card.dataset.meta) {
      const metaParts = card.dataset.meta.split('•');
      const restMeta = metaParts.slice(1).join('•').trim();
      card.dataset.meta = restMeta ? `${label} • ${restMeta}` : label;
      if (card.classList.contains('is-playing') && activeMeta) {
        activeMeta.textContent = card.dataset.meta;
      }
    }
  };

  const loadStatsFromJson = async () => {
    try {
      const res = await fetch(`assets/data/gyotre-stats.json?ts=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();

      if (statSubs && data.subscribers) statSubs.textContent = data.subscribers;
      if (statVideos && data.videos) statVideos.textContent = data.videos;
      if (statViews && data.views) statViews.textContent = data.views;

      if (data.videoViews) {
        videoCards.forEach((card) => {
          const entry = data.videoViews[card.dataset.id];
          if (entry?.label) applyVideoViewLabel(card, entry.label);
        });
      }

      updateSyncBadge(data.updatedAt, 'SYNC AUTO GITHUB');
    } catch {
      updateSyncBadge(null, 'STATS HORS LIGNE');
    }
  };

  const loadLiveFromYouTubeApi = async () => {
    if (!YOUTUBE_API_KEY) return false;
    try {
      const chRes = await fetch(
        `https://www.googleapis.com/youtube/v3/channels?part=statistics&id=${CHANNEL_ID}&key=${YOUTUBE_API_KEY}`
      );
      if (!chRes.ok) return false;
      const chJson = await chRes.json();
      const s = chJson.items?.[0]?.statistics;
      if (!s) return false;

      if (statSubs && s.subscriberCount) statSubs.textContent = formatInt(s.subscriberCount);
      if (statVideos && s.videoCount) statVideos.textContent = formatInt(s.videoCount);
      if (statViews && s.viewCount) statViews.textContent = formatInt(s.viewCount);

      const ids = videoCards.map((c) => c.dataset.id).filter(Boolean).join(',');
      if (ids) {
        const vRes = await fetch(
          `https://www.googleapis.com/youtube/v3/videos?part=statistics&id=${ids}&key=${YOUTUBE_API_KEY}`
        );
        if (vRes.ok) {
          const vJson = await vRes.json();
          (vJson.items || []).forEach((item) => {
            const count = Number(item.statistics?.viewCount);
            if (!Number.isFinite(count)) return;
            const label = count >= 1000
              ? `${(count / 1000).toFixed(1).replace('.0', '').replace('.', ',')} k vues`
              : `${count} vues`;
            const card = videoCards.find((c) => c.dataset.id === item.id);
            applyVideoViewLabel(card, label);
          });
        }
      }

      updateSyncBadge(new Date().toISOString(), 'LIVE API YOUTUBE');
      return true;
    } catch {
      return false;
    }
  };

  (async () => {
    const usedApi = await loadLiveFromYouTubeApi();
    if (!usedApi) {
      await loadStatsFromJson();
    }
  })();

  // Sélection d'une vidéo dans le lecteur principal
  videoCards.forEach((card) => {
    const playBtn = card.querySelector('.p5-play-btn');
    const selectVideo = () => {
      const { id, title, meta, badge } = card.dataset;
      if (!id || !activeIframe) return;

      videoCards.forEach((c) => c.classList.remove('is-playing'));
      card.classList.add('is-playing');

      if (activeBadge) activeBadge.textContent = badge || '★ EXTRAIT ★';
      if (activeTitle) activeTitle.textContent = title || '';
      if (activeMeta) activeMeta.textContent = meta || '';
      activeIframe.src = `https://www.youtube.com/embed/${id}?rel=0&autoplay=1`;
      activeIframe.title = `${title || 'Vidéo'} — Gyotre`;
      if (activeUrlText) activeUrlText.textContent = `youtube.com/watch?v=${id}`;
      if (activeWatchLink) activeWatchLink.href = `https://www.youtube.com/watch?v=${id}`;

      playerSection?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    playBtn?.addEventListener('click', selectVideo);
    card.querySelector('.p5-thumb-wrap')?.addEventListener('click', selectVideo);
  });

  // Filtre par catégorie
  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const filter = btn.dataset.filter;
      filterBtns.forEach((b) => b.classList.toggle('active', b === btn));

      videoCards.forEach((card) => {
        const match = filter === 'all' || card.dataset.cat === filter;
        card.classList.toggle('hidden', !match);
      });
    });
  });
})();
