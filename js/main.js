(function () {
  const svg = document.getElementById('highway-svg');
  const canvas = document.getElementById('highway-canvas');
  const roadShoulder = document.getElementById('road-shoulder');
  const roadAsphalt = document.getElementById('road-asphalt');
  const roadCenter = document.getElementById('road-centerline');
  const truck = document.getElementById('road-truck');
  const pitStop = document.getElementById('pit-stop-marker');
  const checkpoints = Array.from(document.querySelectorAll('[data-checkpoint]'));
  const stopCards = Array.from(document.querySelectorAll('[data-stop-card]'));
  const jumpPills = Array.from(document.querySelectorAll('[data-jump-stop]'));

  let totalLength = 0;
  let targetProgress = 0;
  let currentProgress = 0;
  let rafId = null;

  function buildZigzagPath() {
    if (!canvas || !svg || checkpoints.length === 0) return;

    const cRect = canvas.getBoundingClientRect();
    if (cRect.height < 50 || cRect.width < 50) return;
    const isDesktop = window.innerWidth >= 768;

    // Responsive road widths so mobile cards have clear breathing room
    roadShoulder.setAttribute('stroke-width', isDesktop ? '58' : '38');
    roadAsphalt.setAttribute('stroke-width', isDesktop ? '50' : '32');
    roadCenter.setAttribute('stroke-width', isDesktop ? '3' : '2.2');
    if (truck) {
      truck.dataset.scale = isDesktop ? '1' : '0.78';
    }

    // Gather exact center points of each checkpoint relative to #highway-canvas
    const pts = [];
    const firstRect = checkpoints[0].getBoundingClientRect();
    const firstMobileX = firstRect.left - cRect.left + firstRect.width / 2;
    const firstCenterX = isDesktop ? cRect.width * 0.5 : firstMobileX;
    pts.push({ x: firstCenterX, y: 0 });

    checkpoints.forEach((el, idx) => {
      const r = el.getBoundingClientRect();
      const cx = r.left - cRect.left + r.width / 2;
      const cy = r.top - cRect.top + r.height / 2;
      const sway = isDesktop ? (idx % 2 === 0 ? -70 : 70) : 0;
      pts.push({ x: cx + sway, y: cy });
    });

    if (pitStop) {
      const pr = pitStop.getBoundingClientRect();
      pts.push({
        x: pr.left - cRect.left + pr.width / 2,
        y: pr.top - cRect.top + pr.height / 2
      });
    }

    // Construct smooth cubic Bezier S-curve through all points
    let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const midY = (p0.y + p1.y) / 2;
      d += ` C ${p0.x.toFixed(1)} ${midY.toFixed(1)}, ${p1.x.toFixed(1)} ${midY.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
    }

    roadShoulder.setAttribute('d', d);
    roadAsphalt.setAttribute('d', d);
    roadCenter.setAttribute('d', d);

    totalLength = roadCenter.getTotalLength();
    positionTruckAt(currentProgress);
  }

  function positionTruckAt(progress) {
    if (!totalLength || !roadCenter || !truck) return;
    const clamped = Math.max(0, Math.min(1, progress));
    const dist = clamped * totalLength;
    const pt = roadCenter.getPointAtLength(dist);
    const ahead = roadCenter.getPointAtLength(Math.min(totalLength, dist + 6));
    const behind = roadCenter.getPointAtLength(Math.max(0, dist - 6));
    const angle = Math.atan2(ahead.y - behind.y, ahead.x - behind.x) * (180 / Math.PI);
    const scale = truck.dataset.scale || '1';

    truck.setAttribute('transform', `translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)}) rotate(${angle.toFixed(1)}) scale(${scale})`);
  }

  const jumpBarScroll = document.getElementById('jump-bar-scroll');

  function setActiveStop(stopNum) {
    checkpoints.forEach((el) => {
      el.classList.toggle('is-active', Number(el.dataset.checkpoint) === stopNum);
    });
    stopCards.forEach((el) => {
      el.classList.toggle('is-active', Number(el.dataset.stopCard) === stopNum);
    });
    jumpPills.forEach((el) => {
      const active = Number(el.dataset.jumpStop) === stopNum;
      el.classList.toggle('bg-primary', active);
      el.classList.toggle('text-on-primary', active);
      el.classList.toggle('border-primary', active);
      el.classList.toggle('bg-surface-container-high', !active);
      el.classList.toggle('text-on-surface', !active);
      if (active && jumpBarScroll) {
        const targetLeft = el.offsetLeft - (jumpBarScroll.clientWidth - el.offsetWidth) / 2;
        jumpBarScroll.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
      }
    });
  }

  function findProgressForY(targetY) {
    if (!totalLength || !roadCenter) return 0;
    const startPt = roadCenter.getPointAtLength(0);
    const endPt = roadCenter.getPointAtLength(totalLength);
    if (targetY <= startPt.y) return 0;
    if (targetY >= endPt.y) return 1;

    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 12; i++) {
      const mid = (lo + hi) * 0.5;
      const pt = roadCenter.getPointAtLength(mid * totalLength);
      if (pt.y < targetY) {
        lo = mid;
      } else {
        hi = mid;
      }
    }
    return (lo + hi) * 0.5;
  }

  function computeScrollProgress() {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const vh = window.innerHeight || 800;
    const focusY = vh * 0.48;
    const targetYInCanvas = focusY - rect.top;
    targetProgress = findProgressForY(targetYInCanvas);

    // Activate closest checkpoint to viewport center
    let closestStop = 1;
    let minDist = Infinity;
    checkpoints.forEach((el) => {
      const r = el.getBoundingClientRect();
      const d = Math.abs(r.top + r.height / 2 - focusY);
      if (d < minDist) {
        minDist = d;
        closestStop = Number(el.dataset.checkpoint);
      }
    });
    setActiveStop(closestStop);

    // Reveal any stop card that has entered the viewport
    stopCards.forEach((card) => {
      const cr = card.getBoundingClientRect();
      if (cr.top < vh * 0.94) {
        card.classList.remove('is-hidden-reveal');
      }
    });
  }

  const highwaySection = document.getElementById('menu-highway');

  function isWithinMenuHighway() {
    if (!highwaySection) return false;
    if (document.body.classList.contains('overflow-hidden')) return false;
    const r = highwaySection.getBoundingClientRect();
    const vh = window.innerHeight || 800;
    return r.top < vh * 0.85 && r.bottom > vh * 0.15;
  }

  function tickTruck() {
    const diff = targetProgress - currentProgress;
    if (Math.abs(diff) > 0.0005) {
      currentProgress += diff * 0.22;
      positionTruckAt(currentProgress);
      if (window.HungryRoadsterAudio) {
        if (isWithinMenuHighway() && typeof window.HungryRoadsterAudio.updateTruckDrive === 'function') {
          const speedNorm = Math.min(1, Math.abs(diff) * 35);
          window.HungryRoadsterAudio.updateTruckDrive(diff, speedNorm);
        } else if (typeof window.HungryRoadsterAudio.stopTruckDrive === 'function') {
          window.HungryRoadsterAudio.stopTruckDrive();
        }
      }
      rafId = requestAnimationFrame(tickTruck);
    } else {
      currentProgress = targetProgress;
      positionTruckAt(currentProgress);
      if (window.HungryRoadsterAudio && typeof window.HungryRoadsterAudio.stopTruckDrive === 'function') {
        window.HungryRoadsterAudio.stopTruckDrive();
      }
      rafId = null;
    }
  }

  let scrollReadRafId = null;

  function applyScrollCalculations() {
    scrollReadRafId = null;
    computeScrollProgress();
    if (!rafId) {
      rafId = requestAnimationFrame(tickTruck);
    }
  }

  function onScrollUpdate() {
    if (!scrollReadRafId) {
      scrollReadRafId = requestAnimationFrame(applyScrollCalculations);
    }
  }

  function initScrollEngine() {
    buildZigzagPath();
    setActiveStop(1);
    computeScrollProgress();
    currentProgress = targetProgress;
    positionTruckAt(currentProgress);

    // Guaranteed native scroll listener (works with or without GSAP CDN)
    window.addEventListener('scroll', onScrollUpdate, { passive: true });
    document.addEventListener('scroll', onScrollUpdate, { passive: true, capture: true });

    jumpPills.forEach((pill) => {
      pill.addEventListener('click', () => {
        setActiveStop(Number(pill.dataset.jumpStop));
        setTimeout(onScrollUpdate, 80);
      });
    });

    // IntersectionObserver for smooth card reveals on scroll
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reducedMotion && 'IntersectionObserver' in window) {
      stopCards.forEach((card) => {
        const rect = card.getBoundingClientRect();
        if (rect.top > window.innerHeight * 0.92) {
          card.classList.add('is-hidden-reveal');
        }
      });
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.remove('is-hidden-reveal');
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.08, rootMargin: '0px 0px -30px 0px' }
      );
      stopCards.forEach((card) => observer.observe(card));
    }

    // Sync GSAP ScrollTrigger if loaded
    if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
      gsap.registerPlugin(ScrollTrigger);
      ScrollTrigger.create({
        trigger: '#highway-canvas',
        start: 'top 60%',
        end: 'bottom 40%',
        onUpdate: () => onScrollUpdate()
      });
      ScrollTrigger.refresh();
    }
  }

  function initGpsAndHours() {
    // Google Review Interactive Star Hover
    const stars = Array.from(document.querySelectorAll('.google-star-btn'));
    const ratePrompt = document.getElementById('google-rate-prompt');
    const starMessages = {
      1: '1 star — Tell us how we can improve on Google',
      2: '2 stars — Share your feedback on Google',
      3: '3 stars — Rate your experience on Google',
      4: '4 stars — Thanks! Tap to post on Google',
      5: '5 stars — Awesome! Tap to post on Google'
    };

    function paintStars(count) {
      stars.forEach((s) => {
        const val = Number(s.dataset.star);
        s.classList.toggle('text-amber-led', val <= count);
        s.classList.toggle('text-outline', val > count);
      });
    }

    paintStars(5);
    stars.forEach((star) => {
      star.addEventListener('mouseenter', () => {
        const val = Number(star.dataset.star);
        paintStars(val);
        if (ratePrompt && starMessages[val]) ratePrompt.textContent = starMessages[val];
      });
      star.addEventListener('mouseleave', () => {
        paintStars(5);
        if (ratePrompt) ratePrompt.textContent = 'Tap a star to rate your Hungry Roadster stop:';
      });
    });

    // Operating Hours Day Selector & Live Kitchen Status
    const schedule = {
      0: { name: 'Sunday', hours: '6:00 PM – 10:00 PM', closeHour: 22 },
      1: { name: 'Monday', hours: '6:00 PM – 10:00 PM', closeHour: 22 },
      2: { name: 'Tuesday', hours: '6:00 PM – 10:00 PM', closeHour: 22 },
      3: { name: 'Wednesday', hours: '6:00 PM – 10:00 PM', closeHour: 22 },
      4: { name: 'Thursday', hours: '6:00 PM – 10:00 PM', closeHour: 22 },
      5: { name: 'Friday', hours: '6:00 PM – 10:00 PM', closeHour: 22 },
      6: { name: 'Saturday', hours: '6:00 PM – 10:00 PM', closeHour: 22 }
    };

    const dayPills = Array.from(document.querySelectorAll('[data-day]'));
    const dayLabel = document.getElementById('selected-day-label');
    const dayHours = document.getElementById('selected-day-hours');
    const liveText = document.getElementById('live-kitchen-text');

    function selectDay(dayIdx) {
      const info = schedule[dayIdx] || schedule[3];
      if (dayLabel) dayLabel.textContent = `${info.name} Hours`;
      if (dayHours) dayHours.textContent = info.hours;
      dayPills.forEach((pill) => {
        const on = Number(pill.dataset.day) === dayIdx;
        pill.classList.toggle('bg-primary', on);
        pill.classList.toggle('text-on-primary', on);
        pill.classList.toggle('border-primary', on);
        pill.classList.toggle('bg-surface-container-high', !on);
        pill.classList.toggle('text-on-surface', !on);
        pill.classList.toggle('border-outline-variant', !on);
      });
    }

    const now = new Date();
    const today = now.getDay();
    const h = now.getHours() + now.getMinutes() / 60;
    const isOpen = h >= 18 && h < 22;
    if (liveText) {
      liveText.textContent = isOpen ? 'Open Now • Till 10:00 PM' : 'Prep Mode • Opens 6:00 PM';
    }
    selectDay(today);
    dayPills.forEach((pill) => pill.addEventListener('click', () => selectDay(Number(pill.dataset.day))));
  }

  function initGallery() {
    const shots = [
      {
        src: 'assets/truck-night-setup.jpg',
        alt: 'Hungry Roadster truck lit up at night with ice-blue neon roof sign',
        caption: 'Ice-blue neon roof sign & warm Edison serving hatch',
        badge: 'Shot 01 / 05 • Night Setup'
      },
      {
        src: 'assets/led-serving-window.jpg',
        alt: 'LED serving window and digital menus on Hungry Roadster',
        caption: 'Amber LED frame around the digital menu boards & kitchen',
        badge: 'Shot 02 / 05 • LED Trim'
      },
      {
        src: 'assets/signature-cold-coffee.jpg',
        alt: 'Signature Hungry Roadster iced coffee cups with chocolate drizzle',
        caption: 'Signature 500 ml Frappuccinos & iced cold coffees',
        badge: 'Shot 03 / 05 • Stop 1 Pour'
      },
      {
        src: 'assets/graffiti-wrap.jpg',
        alt: 'Full graffiti wrap on Hungry Roadster truck',
        caption: 'Custom street-art burger wrap & "WHAT YOU EAT" badge',
        badge: 'Shot 04 / 05 • Street Art'
      },
      {
        src: 'assets/open-kitchen-hatch.jpg',
        alt: 'Open serving hatch and warm interior bulbs on Hungry Roadster',
        caption: 'Open hatch ready for the evening rush',
        badge: 'Shot 05 / 05 • Open Hatch'
      }
    ];

    const mainImg = document.getElementById('gallery-main-img');
    const captionEl = document.getElementById('gallery-caption');
    const badgeEl = document.getElementById('gallery-badge');
    const thumbs = Array.from(document.querySelectorAll('[data-gallery-idx]'));

    thumbs.forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.galleryIdx);
        const shot = shots[idx];
        if (!shot) return;
        if (mainImg) {
          mainImg.src = shot.src;
          mainImg.alt = shot.alt;
        }
        if (captionEl) captionEl.textContent = shot.caption;
        if (badgeEl) badgeEl.textContent = shot.badge;

        thumbs.forEach((t, i) => {
          const active = i === idx;
          t.classList.toggle('border-2', active);
          t.classList.toggle('border-amber-led', active);
          t.classList.toggle('border', !active);
          t.classList.toggle('border-outline-variant', !active);
        });
      });
    });
  }

  function initVideoReviews() {
    const playBtns = Array.from(document.querySelectorAll('[data-video-play]'));
    let activeIdx = null;
    let progressTimer = null;
    let progressPct = 0;

    // Full-Frame Cinema Modal + Perimeter Road Van Elements
    const cinemaModal = document.getElementById('video-cinema-modal');
    const cinemaFrame = document.getElementById('video-cinema-frame');
    const cinemaVideo = document.getElementById('cinema-video');
    const cinemaImage = document.getElementById('cinema-image');
    const cinemaShoulder = document.getElementById('cinema-road-shoulder');
    const cinemaAsphalt = document.getElementById('cinema-road-asphalt');
    const cinemaCenter = document.getElementById('cinema-road-centerline');
    const cinemaProgress = document.getElementById('cinema-road-progress');
    const cinemaTruck = document.getElementById('cinema-road-truck');
    const cinemaPlayBtn = document.getElementById('cinema-play-btn');
    const cinemaPlayIcon = document.getElementById('cinema-play-icon');
    const cinemaPlayLabel = document.getElementById('cinema-play-label');
    const cinemaMuteBtn = document.getElementById('cinema-mute-btn');
    const cinemaMuteIcon = document.getElementById('cinema-mute-icon');
    const cinemaMuteLabel = document.getElementById('cinema-mute-label');
    const cinemaTimeLabel = document.getElementById('cinema-time-label');
    const cinemaTitle = document.getElementById('cinema-title');
    const cinemaCloseBtn = document.getElementById('cinema-close-btn');

    let cinemaRoadLength = 0;
    let cinemaRafId = null;
    let activeSourceVideo = null;
    let cinemaMode = 'video'; // 'video' | 'reel'
    let reelDurationSec = 20;
    let reelElapsedSec = 0;
    let reelPlaying = false;
    let reelLastTick = 0;

    function formatTime(secs) {
      if (!Number.isFinite(secs) || secs <= 0) return '0:00';
      const m = Math.floor(secs / 60);
      const s = Math.floor(secs % 60);
      return `${m}:${String(s).padStart(2, '0')}`;
    }

    function parseDurationText(txt) {
      const m = String(txt || '').trim().match(/^(\d+):(\d{2})$/);
      if (!m) return 20;
      return Math.max(1, Number(m[1]) * 60 + Number(m[2]));
    }

    function buildCinemaRoadPath() {
      if (!cinemaFrame || !cinemaCenter || !cinemaAsphalt || !cinemaShoulder || !cinemaProgress) return;
      const w = cinemaFrame.clientWidth;
      const h = cinemaFrame.clientHeight;
      if (w < 80 || h < 80) return;

      const isSmUp = window.innerWidth >= 640;
      const pad = isSmUp ? 20 : 10;
      const r = isSmUp ? 24 : 16;
      const x1 = pad;
      const y1 = pad;
      const x2 = w - pad;
      const y2 = h - pad;

      cinemaShoulder.setAttribute('stroke-width', isSmUp ? '34' : '22');
      cinemaAsphalt.setAttribute('stroke-width', isSmUp ? '26' : '16');
      cinemaCenter.setAttribute('stroke-width', isSmUp ? '2' : '1.5');
      cinemaProgress.setAttribute('stroke-width', isSmUp ? '3.2' : '2.4');
      if (cinemaTruck) {
        cinemaTruck.dataset.scale = isSmUp ? '1' : '0.72';
      }

      // Closed clockwise rounded-rectangle circuit around the video frame
      const d = [
        `M ${x1 + r} ${y1}`,
        `L ${x2 - r} ${y1}`,
        `A ${r} ${r} 0 0 1 ${x2} ${y1 + r}`,
        `L ${x2} ${y2 - r}`,
        `A ${r} ${r} 0 0 1 ${x2 - r} ${y2}`,
        `L ${x1 + r} ${y2}`,
        `A ${r} ${r} 0 0 1 ${x1} ${y2 - r}`,
        `L ${x1} ${y1 + r}`,
        `A ${r} ${r} 0 0 1 ${x1 + r} ${y1}`,
        'Z'
      ].join(' ');

      cinemaShoulder.setAttribute('d', d);
      cinemaAsphalt.setAttribute('d', d);
      cinemaCenter.setAttribute('d', d);
      cinemaProgress.setAttribute('d', d);

      cinemaRoadLength = cinemaCenter.getTotalLength();
      cinemaProgress.style.strokeDasharray = `${cinemaRoadLength}`;
      updateCinemaTruck();
    }

    function updateCinemaTruck() {
      if (!cinemaCenter || !cinemaTruck || !cinemaRoadLength) return;
      const dur = cinemaMode === 'video' ? (cinemaVideo ? cinemaVideo.duration || 0 : 0) : reelDurationSec;
      const cur = cinemaMode === 'video' ? (cinemaVideo ? cinemaVideo.currentTime || 0 : 0) : reelElapsedSec;
      const progress = dur > 0 ? Math.max(0, Math.min(1, cur / dur)) : 0;
      const dist = progress * cinemaRoadLength;

      const pt = cinemaCenter.getPointAtLength(dist);
      const ahead = cinemaCenter.getPointAtLength(dist + 4 <= cinemaRoadLength ? dist + 4 : dist + 4 - cinemaRoadLength);
      const behind = cinemaCenter.getPointAtLength(dist - 4 >= 0 ? dist - 4 : cinemaRoadLength + (dist - 4));
      const angle = Math.atan2(ahead.y - behind.y, ahead.x - behind.x) * (180 / Math.PI);
      const scale = cinemaTruck.dataset.scale || '1';

      cinemaTruck.setAttribute('transform', `translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)}) rotate(${angle.toFixed(1)}) scale(${scale})`);
      if (cinemaProgress) {
        cinemaProgress.style.strokeDashoffset = `${(cinemaRoadLength * (1 - progress)).toFixed(1)}`;
      }
      if (cinemaTimeLabel) {
        const pct = Math.round(progress * 100);
        cinemaTimeLabel.textContent = `${formatTime(cur)} / ${formatTime(dur)} • ${pct}% Lap`;
      }
    }

    function tickCinema(now) {
      if (!cinemaModal || !cinemaModal.classList.contains('is-open')) {
        cinemaRafId = null;
        return;
      }

      if (cinemaMode === 'reel') {
        if (reelPlaying) {
          if (reelLastTick) {
            reelElapsedSec += (now - reelLastTick) / 1000;
            if (reelElapsedSec >= reelDurationSec) {
              reelElapsedSec = reelDurationSec;
              reelPlaying = false;
              if (cinemaImage) cinemaImage.classList.remove('is-playing');
              syncCinemaButtons();
            }
          }
          reelLastTick = now;
        }
        updateCinemaTruck();
        if (reelPlaying) {
          cinemaRafId = requestAnimationFrame(tickCinema);
        } else {
          cinemaRafId = null;
        }
        return;
      }

      updateCinemaTruck();
      if (cinemaVideo && !cinemaVideo.paused && !cinemaVideo.ended) {
        cinemaRafId = requestAnimationFrame(tickCinema);
      } else {
        cinemaRafId = null;
      }
    }

    function syncCinemaButtons() {
      const paused = cinemaMode === 'video'
        ? (!cinemaVideo || cinemaVideo.paused || cinemaVideo.ended)
        : !reelPlaying;
      if (cinemaPlayIcon) cinemaPlayIcon.textContent = paused ? 'play_arrow' : 'pause';
      if (cinemaPlayLabel) cinemaPlayLabel.textContent = paused ? 'Play' : 'Pause';
      if (cinemaMuteBtn) cinemaMuteBtn.classList.toggle('hidden', cinemaMode !== 'video');
      if (cinemaVideo) {
        if (cinemaMuteIcon) cinemaMuteIcon.textContent = cinemaVideo.muted ? 'volume_off' : 'volume_up';
        if (cinemaMuteLabel) cinemaMuteLabel.textContent = cinemaVideo.muted ? 'Muted' : 'Sound On';
      }
    }

    function toggleCinemaPlayback() {
      if (cinemaMode === 'reel') {
        if (!reelPlaying && reelElapsedSec >= reelDurationSec) {
          reelElapsedSec = 0;
        }
        reelPlaying = !reelPlaying;
        reelLastTick = performance.now();
        if (cinemaImage) cinemaImage.classList.toggle('is-playing', reelPlaying);
        syncCinemaButtons();
        if (reelPlaying && !cinemaRafId) {
          cinemaRafId = requestAnimationFrame(tickCinema);
        }
        return;
      }

      if (!cinemaVideo) return;
      if (cinemaVideo.paused || cinemaVideo.ended) {
        if (cinemaVideo.ended) cinemaVideo.currentTime = 0;
        cinemaVideo.play().catch(() => {});
      } else {
        cinemaVideo.pause();
      }
    }

    function openCinemaModal(card, reviewerName) {
      if (!cinemaModal || !card) return;
      const sourceVideo = card.querySelector('.video-reel-media');
      const sourceImg = card.querySelector('.video-reel-img');
      const durationEl = card.querySelector('.video-duration-pill');

      // Pause inline card playback while full-frame modal is open
      clearInterval(progressTimer);
      activeIdx = null;
      updateState();

      if (cinemaTitle) cinemaTitle.textContent = reviewerName || 'Hungry Roadster';
      cancelAnimationFrame(cinemaRafId);
      cinemaRafId = null;

      if (sourceVideo) {
        const srcEl = sourceVideo.querySelector('source');
        const src = srcEl ? srcEl.getAttribute('src') : sourceVideo.currentSrc;
        if (!src || !cinemaVideo) return;

        cinemaMode = 'video';
        activeSourceVideo = sourceVideo;
        const resumeTime = sourceVideo.currentTime || 0;
        const wasMuted = sourceVideo.muted;

        cinemaVideo.classList.remove('hidden');
        if (cinemaImage) {
          cinemaImage.classList.add('hidden');
          cinemaImage.classList.remove('is-playing');
        }

        if (cinemaVideo.getAttribute('src') !== src) {
          cinemaVideo.setAttribute('src', src);
        }
        cinemaVideo.muted = wasMuted;

        cinemaModal.classList.add('is-open');
        document.body.classList.add('overflow-hidden');

        const startPlayback = () => {
          if (resumeTime > 0 && resumeTime < (cinemaVideo.duration || Infinity)) {
            cinemaVideo.currentTime = resumeTime;
          }
          buildCinemaRoadPath();
          cinemaVideo.play().then(() => {
            syncCinemaButtons();
            if (!cinemaRafId) cinemaRafId = requestAnimationFrame(tickCinema);
          }).catch(() => {
            syncCinemaButtons();
          });
        };

        requestAnimationFrame(() => {
          buildCinemaRoadPath();
          if (cinemaVideo.readyState >= 1) {
            startPlayback();
          } else {
            cinemaVideo.addEventListener('loadedmetadata', startPlayback, { once: true });
          }
        });
      } else if (sourceImg && cinemaImage) {
        cinemaMode = 'reel';
        activeSourceVideo = null;
        if (cinemaVideo) {
          cinemaVideo.pause();
          cinemaVideo.classList.add('hidden');
        }

        cinemaImage.src = sourceImg.getAttribute('src') || '';
        cinemaImage.alt = sourceImg.getAttribute('alt') || reviewerName || 'Hungry Roadster reel';
        cinemaImage.classList.remove('hidden');
        cinemaImage.classList.add('is-playing');

        reelDurationSec = parseDurationText(durationEl ? durationEl.textContent : '0:20');
        reelElapsedSec = 0;
        reelPlaying = true;
        reelLastTick = performance.now();

        cinemaModal.classList.add('is-open');
        document.body.classList.add('overflow-hidden');
        syncCinemaButtons();

        requestAnimationFrame(() => {
          buildCinemaRoadPath();
          if (!cinemaRafId) cinemaRafId = requestAnimationFrame(tickCinema);
        });
      }
    }

    function closeCinemaModal() {
      if (!cinemaModal) return;
      cancelAnimationFrame(cinemaRafId);
      cinemaRafId = null;
      reelPlaying = false;
      if (cinemaImage) cinemaImage.classList.remove('is-playing');

      if (cinemaVideo) {
        cinemaVideo.pause();
        if (activeSourceVideo) {
          activeSourceVideo.currentTime = cinemaVideo.currentTime || 0;
          activeSourceVideo.muted = cinemaVideo.muted;
        }
      }

      cinemaModal.classList.remove('is-open');
      document.body.classList.remove('overflow-hidden');
      activeSourceVideo = null;
    }

    if (cinemaVideo) {
      cinemaVideo.addEventListener('click', toggleCinemaPlayback);
      cinemaVideo.addEventListener('dblclick', closeCinemaModal);
      cinemaVideo.addEventListener('play', () => {
        syncCinemaButtons();
        if (!cinemaRafId) cinemaRafId = requestAnimationFrame(tickCinema);
      });
      cinemaVideo.addEventListener('pause', () => {
        syncCinemaButtons();
        updateCinemaTruck();
      });
      cinemaVideo.addEventListener('ended', () => {
        syncCinemaButtons();
        updateCinemaTruck();
      });
      cinemaVideo.addEventListener('loadedmetadata', () => {
        buildCinemaRoadPath();
        updateCinemaTruck();
      });
      cinemaVideo.addEventListener('timeupdate', updateCinemaTruck);
    }

    if (cinemaImage) {
      cinemaImage.addEventListener('click', toggleCinemaPlayback);
      cinemaImage.addEventListener('dblclick', closeCinemaModal);
    }

    if (cinemaPlayBtn) {
      cinemaPlayBtn.addEventListener('click', toggleCinemaPlayback);
    }

    if (cinemaMuteBtn && cinemaVideo) {
      cinemaMuteBtn.addEventListener('click', () => {
        cinemaVideo.muted = !cinemaVideo.muted;
        syncCinemaButtons();
      });
    }

    if (cinemaCloseBtn) {
      cinemaCloseBtn.addEventListener('click', closeCinemaModal);
    }

    if (cinemaModal) {
      cinemaModal.addEventListener('click', (e) => {
        if (e.target === cinemaModal) closeCinemaModal();
      });
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && cinemaModal && cinemaModal.classList.contains('is-open')) {
        closeCinemaModal();
      }
    });

    if ('ResizeObserver' in window && cinemaFrame) {
      const cinemaRo = new ResizeObserver(() => {
        if (cinemaModal && cinemaModal.classList.contains('is-open')) {
          buildCinemaRoadPath();
        }
      });
      cinemaRo.observe(cinemaFrame);
    }

    function updateState() {
      playBtns.forEach((btn, idx) => {
        const card = btn.closest('article');
        const icon = btn.querySelector('.video-play-icon');
        const video = card ? card.querySelector('.video-reel-media') : null;
        const img = card ? card.querySelector('.video-reel-img') : null;
        const overlay = card ? card.querySelector('.video-overlay') : null;
        const muteBtn = card ? card.querySelector('[data-video-mute]') : null;
        const pill = card ? card.querySelector('.video-status-pill') : null;
        const fill = card ? card.querySelector('.video-progress-fill') : null;
        const playing = idx === activeIdx;

        if (icon) icon.textContent = playing ? 'pause' : 'play_arrow';
        if (img) img.classList.toggle('is-playing', playing);
        if (video) {
          if (playing) {
            video.play().catch(() => {});
          } else {
            video.pause();
          }
          if (overlay) {
            overlay.classList.toggle('bg-scrim/35', !playing);
            overlay.classList.toggle('opacity-0', playing);
            overlay.classList.toggle('group-hover:opacity-100', playing);
          }
          if (muteBtn) {
            muteBtn.classList.toggle('hidden', !playing);
          }
        }
        if (pill) {
          pill.textContent = playing ? 'Playing Reel' : 'Double-click Full';
          pill.classList.toggle('border-amber-led', playing);
          pill.classList.toggle('text-amber-led', playing);
        }
        if (fill && !playing && !video) {
          fill.style.width = '0%';
        }
      });
    }

    playBtns.forEach((btn, idx) => {
      const card = btn.closest('article');
      const stage = card ? card.querySelector('.video-card-stage') : null;
      const video = card ? card.querySelector('.video-reel-media') : null;
      const durationPill = card ? card.querySelector('.video-duration-pill') : null;
      const fill = card ? card.querySelector('.video-progress-fill') : null;
      const muteBtn = card ? card.querySelector('[data-video-mute]') : null;
      const muteIcon = muteBtn ? muteBtn.querySelector('.video-mute-icon') : null;
      const expandBtn = card ? card.querySelector('[data-video-expand]') : null;
      const reviewerEl = card ? card.querySelector('span[data-design-text-token="title-md"]') : null;
      const reviewerName = reviewerEl ? reviewerEl.textContent.trim() : 'Hungry Roadster';

      if (stage) {
        stage.addEventListener('dblclick', (e) => {
          e.preventDefault();
          openCinemaModal(card, reviewerName);
        });
      }
      if (expandBtn) {
        expandBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          openCinemaModal(card, reviewerName);
        });
      }

      if (video) {
        const updateDuration = () => {
          if (durationPill && Number.isFinite(video.duration)) {
            durationPill.textContent = formatTime(video.duration);
          }
        };
        if (video.readyState >= 1) updateDuration();
        video.addEventListener('loadedmetadata', updateDuration);
        video.addEventListener('timeupdate', () => {
          if (fill && video.duration) {
            fill.style.width = `${(video.currentTime / video.duration) * 100}%`;
          }
        });
        video.addEventListener('ended', () => {
          activeIdx = null;
          if (fill) fill.style.width = '0%';
          updateState();
        });
        video.addEventListener('click', () => btn.click());
      }

      if (muteBtn && video) {
        muteBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          video.muted = !video.muted;
          if (muteIcon) muteIcon.textContent = video.muted ? 'volume_off' : 'volume_up';
        });
      }

      btn.addEventListener('click', () => {
        clearInterval(progressTimer);
        activeIdx = activeIdx === idx ? null : idx;
        progressPct = 0;
        updateState();

        if (activeIdx !== null && !video) {
          const activeCard = playBtns[activeIdx].closest('article');
          const activeFill = activeCard ? activeCard.querySelector('.video-progress-fill') : null;
          progressTimer = setInterval(() => {
            progressPct += 2;
            if (progressPct > 100) progressPct = 0;
            if (activeFill) activeFill.style.width = `${progressPct}%`;
          }, 140);
        }
      });
    });
  }

  function initHeroTruckLights() {
    const truckStage = document.getElementById('hero-truck-svg');
    const truckCard = document.getElementById('hero-truck-card');
    const launchBtn = document.getElementById('hero-game-launch-btn');
    const lightsText = document.getElementById('hero-lights-text');
    const lightsIcon = document.getElementById('hero-lights-icon');
    const lightsBtn = document.getElementById('hero-lights-toggle-btn');
    const arcadeLinks = Array.from(document.querySelectorAll('[data-arcade-link]'));
    const hotspotTriggers = Array.from(document.querySelectorAll('.hero-light-trigger[data-truck-light-toggle]'));
    if (!truckStage) return;

    const LIGHTS_KEY = 'hungryRoadsterLights';
    let lightsOn = true;
    try {
      if (localStorage.getItem(LIGHTS_KEY) === 'off') lightsOn = false;
    } catch (e) { }

    // Pre-decode both exact hero truck layers so toggling lights has zero flash/seam
    ['assets/hero-truck-off.jpg', 'assets/hero-truck-on.jpg'].forEach((src) => {
      const preloadImg = new Image();
      preloadImg.src = src;
      if (typeof preloadImg.decode === 'function') {
        preloadImg.decode().catch(() => { });
      }
    });

    function buildHubQuery() {
      const sfxState = (window.HungryRoadsterAudio && typeof window.HungryRoadsterAudio.isEnabled === 'function')
        ? (window.HungryRoadsterAudio.isEnabled() ? 'on' : 'off')
        : 'on';
      const lightState = lightsOn ? 'on' : 'off';
      return `lights=${lightState}&sfx=${sfxState}`;
    }

    function syncLightsUI() {
      truckStage.classList.toggle('is-lights-off', !lightsOn);
      if (truckCard) truckCard.classList.toggle('is-lights-off', !lightsOn);
      if (lightsText) lightsText.textContent = lightsOn ? 'Lights ON' : 'Lights OFF';
      if (lightsIcon) lightsIcon.textContent = lightsOn ? 'lightbulb' : 'lightbulb_outline';
      if (lightsBtn) {
        lightsBtn.classList.toggle('text-amber-led', lightsOn);
        lightsBtn.classList.toggle('border-amber-led/70', lightsOn);
        lightsBtn.classList.toggle('text-on-surface-variant', !lightsOn);
        lightsBtn.classList.toggle('border-outline-variant', !lightsOn);
      }
      hotspotTriggers.forEach((el) => {
        el.setAttribute('aria-pressed', String(lightsOn));
      });
      try {
        localStorage.setItem(LIGHTS_KEY, lightsOn ? 'on' : 'off');
      } catch (e) { }
    }

    function toggleLights() {
      lightsOn = !lightsOn;
      syncLightsUI();
    }

    let navInFlight = false;
    function navigateToGamesHub(targetPage) {
      if (navInFlight) return;
      navInFlight = true;
      const q = buildHubQuery();
      try {
        localStorage.setItem(LIGHTS_KEY, lightsOn ? 'on' : 'off');
      } catch (e) { }
      const base = targetPage || 'games.html';
      const joiner = base.indexOf('?') === -1 ? '?' : '&';
      window.location.href = base + joiner + q;
    }

    syncLightsUI();

    // Dedicated Lights ON/OFF button works instantaneously on single click/tap
    if (lightsBtn) {
      lightsBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleLights();
      });
      lightsBtn.addEventListener('dblclick', (e) => {
        e.preventDefault();
        e.stopPropagation();
      });
    }

    // 2x Click to Race button opens games.html immediately on single tap/click
    if (launchBtn) {
      launchBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        navigateToGamesHub('games.html');
      });
    }

    // Propagate current light + SFX state on Wait-Time Arcade links
    arcadeLinks.forEach((link) => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        navigateToGamesHub(link.getAttribute('href') || 'games.html');
      });
    });

    // Unified Mobile + Desktop Double-Tap / Click handler on the truck photo stage:
    // - 2 taps within 340ms anywhere on the truck (even on a light hotspot!) opens games.html
    // - 1 single tap on a light hotspot toggles the truck lights after waiting the double-tap window
    let lastTapAt = 0;
    let lastTapX = 0;
    let lastTapY = 0;
    let singleTapTimer = null;

    function handleStagePointerDown(e) {
      if (e.target && e.target.closest && (e.target.closest('#hero-lights-toggle-btn') || e.target.closest('#hero-game-launch-btn'))) {
        return;
      }
      // Record touch/mouse coordinates for double-tap detection
      if (e.type === 'dblclick') {
        clearTimeout(singleTapTimer);
        e.preventDefault();
        navigateToGamesHub('games.html');
        return;
      }

      const now = performance.now();
      const x = e.clientX || 0;
      const y = e.clientY || 0;
      const isSecondTap = (now - lastTapAt) <= 360 && Math.hypot(x - lastTapX, y - lastTapY) < 48;

      if (isSecondTap) {
        clearTimeout(singleTapTimer);
        lastTapAt = 0;
        e.preventDefault();
        navigateToGamesHub('games.html');
        return;
      }

      lastTapAt = now;
      lastTapX = x;
      lastTapY = y;

      const hitHotspot = e.target && e.target.closest && e.target.closest('[data-truck-light-toggle]');
      if (hitHotspot && e.target !== lightsBtn) {
        clearTimeout(singleTapTimer);
        singleTapTimer = setTimeout(() => {
          toggleLights();
        }, 260);
      }
    }

    if (truckCard) {
      // Use pointerup for instant mobile touch reliability + dblclick for desktop mouse
      truckCard.addEventListener('pointerup', (e) => {
        if (e.pointerType === 'touch' || e.pointerType === 'pen') {
          handleStagePointerDown(e);
        }
      });
      truckCard.addEventListener('click', (e) => {
        // Mouse clicks also support single-tap light toggle on hotspots
        if (e.detail === 1 && !(window.matchMedia && window.matchMedia('(pointer: coarse)').matches)) {
          handleStagePointerDown(e);
        }
      });
      truckCard.addEventListener('dblclick', (e) => {
        if (e.target && e.target.closest && (e.target.closest('#hero-lights-toggle-btn') || e.target.closest('#hero-game-launch-btn'))) {
          return;
        }
        clearTimeout(singleTapTimer);
        e.preventDefault();
        navigateToGamesHub('games.html');
      });
    }

    hotspotTriggers.forEach((el) => {
      if (el === lightsBtn) return;
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          toggleLights();
        }
      });
    });
  }

  let booted = false;
  function boot() {
    if (booted) return;
    booted = true;
    initHeroTruckLights();
    initScrollEngine();
    initGpsAndHours();
    initGallery();
    initVideoReviews();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  window.addEventListener('load', () => {
    boot();
    buildZigzagPath();
    onScrollUpdate();
    if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh();
  });

  if ('ResizeObserver' in window && canvas) {
    const ro = new ResizeObserver(() => {
      buildZigzagPath();
      onScrollUpdate();
    });
    ro.observe(canvas);
  }

  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      buildZigzagPath();
      onScrollUpdate();
      if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh();
    }, 120);
  });
})();
