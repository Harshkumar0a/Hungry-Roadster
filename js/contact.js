(function () {
  const waTopics = document.querySelectorAll('.wa-topic-pill');
  const waPreview = document.getElementById('wa-preview-text');
  const waCtaLink = document.getElementById('wa-cta-link');

  waTopics.forEach((btn) => {
    btn.addEventListener('click', () => {
      const msg = btn.dataset.waTopic || 'Hi Hungry Roadster!';
      waTopics.forEach((b) => {
        b.classList.remove('bg-primary', 'text-on-primary');
        b.classList.add('bg-surface-container-high', 'border', 'border-outline-variant', 'text-on-surface');
      });
      btn.classList.remove('bg-surface-container-high', 'border', 'border-outline-variant', 'text-on-surface');
      btn.classList.add('bg-primary', 'text-on-primary');

      if (waPreview) waPreview.textContent = '"' + msg + '"';
      if (waCtaLink) waCtaLink.href = 'https://wa.me/7827595326?text=' + encodeURIComponent(msg);
    });
  });

  function setupCopy(btnId, labelId, value, defaultText, copiedText) {
    const btn = document.getElementById(btnId);
    const label = document.getElementById(labelId);
    if (!btn || !label) return;
    btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(value);
      } catch (e) { }
      label.textContent = copiedText;
      setTimeout(() => {
        label.textContent = defaultText;
      }, 1800);
    });
  }

  setupCopy('copy-phone-btn', 'copy-phone-label', '+91 7827595326', 'Copy Number', 'Copied!');
  setupCopy('copy-ig-btn', 'copy-ig-label', '@hungryroadster', 'Copy Handle', 'Copied!');

  const liveBadge = document.getElementById('contact-live-badge');
  const liveText = document.getElementById('contact-live-text');
  const h = new Date().getHours();
  const isOpen = h >= 18 && h < 22;
  if (liveBadge && liveText) {
    if (isOpen) {
      liveBadge.className = 'inline-flex items-center gap-gutter-xs px-gutter-md py-0.5 rounded-full bg-whatsapp text-on-whatsapp font-label text-label-sm';
      liveText.textContent = 'Open Now • 6:00 PM – 10:00 PM';
    } else {
      liveBadge.className = 'inline-flex items-center gap-gutter-xs px-gutter-md py-0.5 rounded-full bg-surface-container-high border border-amber-led text-amber-led font-label text-label-sm';
      liveText.textContent = 'Prep Mode • Opens 6:00 PM';
    }
  }
})();
