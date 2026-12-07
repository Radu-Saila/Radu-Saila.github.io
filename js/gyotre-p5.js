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
  const sortBtns = [...document.querySelectorAll('.p5-filter-btn[data-sort]')];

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
  let currentSort = 'recent';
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

  const loadVideoInPlayer = ({ id, title, meta, badge, autoplay = true }) => {
    if (!id || !activeIframe) return;
    currentVideoId = id;

    if (activeBadge) activeBadge.textContent = badge;
    if (activeTitle) activeTitle.textContent = title;
    if (activeMeta) activeMeta.textContent = meta;

    activeIframe.src = `https://www.youtube.com/embed/${id}?rel=0${autoplay ? '&autoplay=1' : ''}`;
    activeIframe.title = `${title} — Gyotre`;
    if (activeUrlText) activeUrlText.textContent = `youtube.com/watch?v=${id}`;
    if (activeWatchLink) activeWatchLink.href = `https://www.youtube.com/watch?v=${id}`;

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

  const buildVideoCard = (video, index) => {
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

    const tag = document.createElement('span');
    tag.className = 'p5-cat-tag';
    tag.textContent = index === 0 ? 'DERNIÈRE SORTIE' : `#${index + 1}`;
    thumbWrap.appendChild(tag);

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
    ytLink.href = `https://www.youtube.com/watch?v=${video.id}`;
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
        badge: index === 0 ? '★ DERNIÈRE VIDÉO ★' : '★ VIDÉO RÉCENTE ★',
        autoplay: true,
      });
      playerSection?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    playBtn.addEventListener('click', onSelect);
    thumbWrap.addEventListener('click', onSelect);
    return card;
  };

  const renderGallery = () => {
    if (!videosGrid || latestVideos.length === 0) return;
    const list = currentSort === 'views'
      ? [...latestVideos].sort((a, b) => (b.views || 0) - (a.views || 0))
      : latestVideos;

    videosGrid.innerHTML = '';
    list.slice(0, 9).forEach((video, idx) => {
      const originalIndex = latestVideos.findIndex((v) => v.id === video.id);
      videosGrid.appendChild(buildVideoCard(video, originalIndex >= 0 ? originalIndex : idx));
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

      if (Array.isArray(data.latestVideos) && data.latestVideos.length > 0) {
        latestVideos = data.latestVideos;
        renderGallery();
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

      const uploadsId = ch.contentDetails?.relatedPlaylists?.uploads;
      if (uploadsId) {
        const plRes = await fetch(
          `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&maxResults=15&playlistId=${uploadsId}&key=${YOUTUBE_API_KEY}`
        );
        if (plRes.ok) {
          const plJson = await plRes.json();
          const ids = (plJson.items || []).map((i) => i.snippet?.resourceId?.videoId).filter(Boolean).join(',');
          if (ids) {
            const vRes = await fetch(
              `https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics,contentDetails&id=${ids}&key=${YOUTUBE_API_KEY}`
            );
            if (vRes.ok) {
              const vJson = await vRes.json();
              latestVideos = (vJson.items || []).slice(0, 9).map((item) => {
                const vc = Number(item.statistics?.viewCount || 0);
                const d = new Date(item.snippet?.publishedAt || '');
                return {
                  id: item.id,
                  title: item.snippet?.title || '',
                  dateLabel: Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('fr-FR'),
                  views: vc,
                  viewsLabel: formatCompactViews(vc),
                  duration: '',
                };
              });
              renderGallery();
            }
          }
        }
      }

      updateSyncBadge(new Date().toISOString(), 'LIVE API YOUTUBE');
      return true;
    } catch {
      return false;
    }
  };

  sortBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      currentSort = btn.dataset.sort || 'recent';
      sortBtns.forEach((b) => b.classList.toggle('active', b === btn));
      renderGallery();
    });
  });

  resetPinnedBtn?.addEventListener('click', () => loadPinnedVideo(false, true));
  pinnedJumpBtn?.addEventListener('click', () => loadPinnedVideo(true, true));

  (async () => {
    const usedApi = await loadLiveFromYouTubeApi();
    if (!usedApi) {
      await loadFromJson();
    }
  })();
})();
