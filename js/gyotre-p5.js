(() => {
  const activeBadge = document.getElementById('activeVideoBadge');
  const activeTitle = document.getElementById('activeVideoTitle');
  const activeMeta = document.getElementById('activeVideoMeta');
  const activeIframe = document.getElementById('activeVideoIframe');
  const activeUrlText = document.getElementById('activeVideoUrlText');
  const activeWatchLink = document.getElementById('activeVideoWatchLink');
  const playerSection = document.getElementById('playerSection');

  const videoCards = [...document.querySelectorAll('.p5-video-card')];
  const filterBtns = [...document.querySelectorAll('.p5-filter-btn')];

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
