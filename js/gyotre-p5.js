(() => {
  const activeBadge = document.getElementById('activeVideoBadge');
  const activeTitle = document.getElementById('activeVideoTitle');
  const activeMeta = document.getElementById('activeVideoMeta');
  const activeIframe = document.getElementById('activeVideoIframe');
  const activeUrlText = document.getElementById('activeVideoUrlText');
  const activeWatchLink = document.getElementById('activeVideoWatchLink');
  const resetPinnedBtn = document.getElementById('resetPinnedBtn');
  const pinnedJumpBtn = document.getElementById('pinnedJumpBtn');
  const playerSection = document.getElementById('playerSection');

  const statSubs = document.getElementById('statSubs');
  const statVideos = document.getElementById('statVideos');
  const statViews = document.getElementById('statViews');
  const statsSyncLabel = document.getElementById('statsSyncLabel');
  const videosGrid = document.getElementById('p5VideosGrid');
  const filtersBar = document.getElementById('p5Filters');
  const popularTabBtn = document.getElementById('popularTabBtn');

  // Optionnel : coller une cle YouTube Data API v3 restreinte au domaine pour du temps reel a la seconde
  const YOUTUBE_API_KEY = '';
  const CHANNEL_ID = 'UCRhHua5JTh8fxKZVcCOoAgQ';

  let pinnedVideo = {
    id: '83SDJH6YDUc',
    title: 'Comment PERSONA 3 a SAUVÉ Atlus',
    viewsLabel: '5,5 k vues',
    duration: '25:15',
  };

  let latestVideos = [];
  let popularVideos = [];
  let playlists = [];
  let currentView = 'recent';
  let currentVideoId = pinnedVideo.id;

  const formatInt = (num) => Number(num).toLocaleString('fr-FR').replace(/\u202f|\u00a0/g, ' ');

  const formatCompactViews = (count) => {
    if (count >= 1000) {
      return `${(count / 1000).toFixed(1).replace('.0', '').replace('.', ',')} k vues`;
    }
    return `${count} vues`;
  };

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

  const getWatchUrl = (video) =>
    video?.isShort
      ? `https://www.youtube.com/shorts/${video.id}`
      : `https://www.youtube.com/watch?v=${video.id}`;

  const loadVideoInPlayer = ({ id, title, meta, badge, isShort = false, autoplay = true }) => {
    if (!id || !activeIframe) return;
    currentVideoId = id;

    if (activeBadge) activeBadge.textContent = badge;
    if (activeTitle) activeTitle.textContent = title;
    if (activeMeta) activeMeta.textContent = meta;

    activeIframe.src = `https://www.youtube.com/embed/${id}?rel=0${autoplay ? '&autoplay=1' : ''}`;
    activeIframe.title = `${title} — Gyotre`;
    if (activeUrlText) {
      activeUrlText.textContent = isShort ? `youtube.com/shorts/${id}` : `youtube.com/watch?v=${id}`;
    }
    if (activeWatchLink) {
      activeWatchLink.href = isShort ? `https://www.youtube.com/shorts/${id}` : `https://www.youtube.com/watch?v=${id}`;
    }

    const isPinned = id === pinnedVideo.id;
    if (resetPinnedBtn) resetPinnedBtn.style.display = isPinned ? 'none' : 'inline-flex';

    videosGrid?.querySelectorAll('.p5-video-card').forEach((card) => {
      card.classList.toggle('is-playing', card.dataset.id === id);
    });
  };

  const loadPinnedVideo = (scroll = true, autoplay = true) => {
    const meta = [pinnedVideo.viewsLabel, pinnedVideo.duration].filter(Boolean).join(' • ');
    loadVideoInPlayer({
      id: pinnedVideo.id,
      title: pinnedVideo.title,
      meta,
      badge: '★ EXTRAIT VEDETTE ÉPINGLÉ ★',
      autoplay,
    });
    if (scroll) {
      playerSection?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const buildVideoCard = (video, tagLabel) => {
    const card = document.createElement('article');
    card.className = 'p5-video-card';
    card.dataset.id = video.id;
    if (currentVideoId === video.id) card.classList.add('is-playing');

    const thumbWrap = document.createElement('div');
    thumbWrap.className = 'p5-thumb-wrap';

    const img = document.createElement('img');
    img.src = `https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`;
    img.alt = `Miniature ${video.title}`;
    img.loading = 'lazy';
    thumbWrap.appendChild(img);

    if (video.duration) {
      const dur = document.createElement('span');
      dur.className = 'p5-duration';
      dur.textContent = video.duration;
      thumbWrap.appendChild(dur);
    }

    if (tagLabel) {
      const tag = document.createElement('span');
      tag.className = 'p5-cat-tag';
      tag.textContent = tagLabel;
      thumbWrap.appendChild(tag);
    }

    const body = document.createElement('div');
    body.className = 'p5-video-body';

    const h3 = document.createElement('h3');
    h3.textContent = video.title;
    body.appendChild(h3);

    const stats = document.createElement('p');
    stats.className = 'p5-video-stats';
    stats.textContent = [video.viewsLabel, video.dateLabel].filter(Boolean).join(' • ');
    body.appendChild(stats);

    const actions = document.createElement('div');
    actions.className = 'p5-card-actions';

    const playBtn = document.createElement('button');
    playBtn.type = 'button';
    playBtn.className = 'p5-card-btn p5-play-btn';
    playBtn.textContent = 'Lire dans le lecteur';

    const ytLink = document.createElement('a');
    ytLink.href = getWatchUrl(video);
    ytLink.target = '_blank';
    ytLink.rel = 'noopener';
    ytLink.className = 'p5-card-link';
    ytLink.textContent = 'YouTube →';

    actions.appendChild(playBtn);
    actions.appendChild(ytLink);
    body.appendChild(actions);

    card.appendChild(thumbWrap);
    card.appendChild(body);

    const onSelect = () => {
      const meta = [video.viewsLabel, video.duration, video.dateLabel].filter(Boolean).join(' • ');
      loadVideoInPlayer({
        id: video.id,
        title: video.title,
        meta,
        badge: tagLabel ? `★ ${tagLabel} ★` : '★ VIDÉO @GYOTRE ★',
        isShort: Boolean(video.isShort),
        autoplay: true,
      });
      playerSection?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    playBtn.addEventListener('click', onSelect);
    thumbWrap.addEventListener('click', onSelect);
    return card;
  };

  filtersBar?.addEventListener('click', (e) => {
    const btn = e.target.closest('.p5-filter-btn[data-view]');
    if (!btn) return;
    currentView = btn.dataset.view || 'recent';
    filtersBar.querySelectorAll('.p5-filter-btn[data-view]').forEach((b) => {
      b.classList.toggle('active', b === btn);
    });
    renderGallery();
  });

  const renderPlaylistButtons = () => {
    if (!filtersBar || !pinnedJumpBtn) return;
    filtersBar.querySelectorAll('.p5-playlist-tab').forEach((el) => el.remove());

    playlists.forEach((pl) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'p5-filter-btn p5-playlist-tab';
      btn.dataset.view = `playlist:${pl.id}`;
      btn.textContent = `${pl.title} (${pl.videos.length})`;
      filtersBar.insertBefore(btn, pinnedJumpBtn);
    });
  };

  const renderGallery = () => {
    if (!videosGrid) return;
    let list = latestVideos;
    let getTag = (v, idx) => (idx === 0 ? 'DERNIÈRE SORTIE' : `#${idx + 1}`);

    if (currentView === 'popular') {
      list = popularVideos.length ? popularVideos : [...latestVideos].sort((a, b) => (b.views || 0) - (a.views || 0));
      getTag = (v, idx) => `TOP #${idx + 1}`;
    } else if (currentView.startsWith('playlist:')) {
      const pid = currentView.replace('playlist:', '');
      const pl = playlists.find((p) => p.id === pid);
      if (pl) {
        list = pl.videos;
        getTag = () => pl.title.toUpperCase();
      }
    }

    if (!list || list.length === 0) return;
    videosGrid.innerHTML = '';
    list.forEach((video, idx) => {
      videosGrid.appendChild(buildVideoCard(video, getTag(video, idx)));
    });
  };

  const loadFromJson = async () => {
    try {
      const res = await fetch(`assets/data/gyotre-stats.json?ts=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();

      if (statSubs && data.subscribers) statSubs.textContent = data.subscribers;
      if (statVideos && data.videos) statVideos.textContent = data.videos;
      if (statViews && data.views) statViews.textContent = data.views;

      if (data.pinnedVideo) {
        pinnedVideo = { ...pinnedVideo, ...data.pinnedVideo };
        if (currentVideoId === pinnedVideo.id && activeMeta) {
          activeMeta.textContent = [pinnedVideo.viewsLabel, pinnedVideo.duration].filter(Boolean).join(' • ');
        }
      }

      if (Array.isArray(data.latestVideos)) latestVideos = data.latestVideos;
      if (Array.isArray(data.popularVideos)) popularVideos = data.popularVideos;
      if (Array.isArray(data.playlists)) playlists = data.playlists;

      if (popularTabBtn && popularVideos.length) {
        popularTabBtn.textContent = `Les plus vues (${popularVideos.length})`;
      }

      renderPlaylistButtons();
      renderGallery();
      updateSyncBadge(data.updatedAt, 'SYNC AUTO GITHUB');
    } catch {
      updateSyncBadge(null, 'STATS HORS LIGNE');
    }
  };

  const loadLiveFromYouTubeApi = async () => {
    if (!YOUTUBE_API_KEY) return false;
    try {
      const chRes = await fetch(
        `https://www.googleapis.com/youtube/v3/channels?part=statistics,contentDetails&id=${CHANNEL_ID}&key=${YOUTUBE_API_KEY}`
      );
      if (!chRes.ok) return false;
      const chJson = await chRes.json();
      const ch = chJson.items?.[0];
      if (!ch) return false;

      const s = ch.statistics;
      if (statSubs && s?.subscriberCount) statSubs.textContent = formatInt(s.subscriberCount);
      if (statVideos && s?.videoCount) statVideos.textContent = formatInt(s.videoCount);
      if (statViews && s?.viewCount) statViews.textContent = formatInt(s.viewCount);

      updateSyncBadge(new Date().toISOString(), 'LIVE API YOUTUBE');
      return false; // laisse loadFromJson charger aussi les playlists et videos longues
    } catch {
      return false;
    }
  };

  resetPinnedBtn?.addEventListener('click', () => loadPinnedVideo(false, true));
  pinnedJumpBtn?.addEventListener('click', () => loadPinnedVideo(true, true));

  (async () => {
    await loadFromJson();
    await loadLiveFromYouTubeApi();
  })();
})();
