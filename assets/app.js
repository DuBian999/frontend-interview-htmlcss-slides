(function () {
  'use strict';

  const slides = Array.from(document.querySelectorAll('.slide'));
  const total = slides.length;
  const counter = document.getElementById('counter');
  const progress = document.getElementById('progress');
  const dotsWrap = document.getElementById('dots');
  const prevBtn = document.getElementById('prev');
  const nextBtn = document.getElementById('next');

  let current = 0;
  let locked = false;

  // 把每页内容包进 slide-inner，便于整体缩放适配
  slides.forEach(s => {
    const inner = document.createElement('div');
    inner.className = 'slide-inner';
    while (s.firstChild) inner.appendChild(s.firstChild);
    s.appendChild(inner);
  });

  // 计算每页缩放比：内容高度超出可用高度时等比缩小，避免溢出/滚动
  function fitSlides() {
    slides.forEach(s => {
      const inner = s.firstElementChild;
      if (!inner) return;
      inner.style.setProperty('--fit', '1');
      const cs = getComputedStyle(s);
      const avail = s.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      const needed = inner.scrollHeight;
      if (needed > avail && needed > 0) {
        const f = Math.max(0.5, avail / needed);
        inner.style.setProperty('--fit', f.toFixed(4));
        // 缩放后补偿宽度，保持水平铺满
        inner.style.width = (100 / f) + '%';
      } else {
        inner.style.width = '100%';
      }
    });
  }

  // 页码点导航（dots 容器可选，缺失时跳过，避免脚本中断）
  const dots = slides.map((_, i) => {
    const d = document.createElement('i');
    d.title = slides[i].dataset.title || ('第 ' + (i + 1) + ' 页');
    d.addEventListener('click', () => go(i));
    if (dotsWrap) dotsWrap.appendChild(d);
    return d;
  });

  function pad(n) { return String(n).padStart(2, '0'); }

  function render() {
    slides.forEach((s, i) => {
      s.classList.toggle('active', i === current);
      s.classList.toggle('prev', i < current);
      s.setAttribute('aria-hidden', i === current ? 'false' : 'true');
      // 重置滚动位置
      if (i !== current) s.scrollTop = 0;
    });
    dots.forEach((d, i) => d.classList.toggle('on', i === current));
    counter.textContent = pad(current + 1) + ' / ' + pad(total);
    progress.style.width = ((current + 1) / total * 100) + '%';
    prevBtn.style.opacity = current === 0 ? '.35' : '1';
    nextBtn.style.opacity = current === total - 1 ? '.35' : '1';
    // URL hash 同步，便于分享定位
    if (history.replaceState) history.replaceState(null, '', '#' + (current + 1));
  }

  function go(index) {
    const next = Math.max(0, Math.min(total - 1, index));
    if (next === current) return;
    locked = true;
    current = next;
    render();
    window.setTimeout(() => { locked = false; }, 420);
  }

  const next = () => go(current + 1);
  const prev = () => go(current - 1);

  prevBtn.addEventListener('click', prev);
  nextBtn.addEventListener('click', next);

  // 目录跳转（同页）
  document.querySelectorAll('[data-goto]').forEach(el => {
    el.addEventListener('click', () => go(parseInt(el.dataset.goto, 10) - 1));
  });

  // 跨页跳转（首页 -> 子页）
  document.querySelectorAll('[data-href]').forEach(el => {
    el.style.cursor = 'pointer';
    el.addEventListener('click', () => { location.href = el.dataset.href; });
  });

  // 键盘
  document.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    switch (e.key) {
      case 'ArrowRight': case 'PageDown': case ' ': case 'Enter':
        e.preventDefault(); next(); break;
      case 'ArrowLeft': case 'PageUp': case 'Backspace':
        e.preventDefault(); prev(); break;
      case 'Home': e.preventDefault(); go(0); break;
      case 'End': e.preventDefault(); go(total - 1); break;
      default: break;
    }
  });

  // 触摸滑动
  let touchY = null, touchX = null;
  document.addEventListener('touchstart', e => {
    touchY = e.changedTouches[0].clientY;
    touchX = e.changedTouches[0].clientX;
  }, { passive: true });
  document.addEventListener('touchend', e => {
    if (touchY === null) return;
    const dy = e.changedTouches[0].clientY - touchY;
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dy) > 60 && Math.abs(dy) > Math.abs(dx)) {
      dy < 0 ? next() : prev();
    }
    touchY = touchX = null;
  }, { passive: true });

  // 鼠标滚轮（节流）
  let wheelLock = false;
  window.addEventListener('wheel', e => {
    if (wheelLock || locked) return;
    if (Math.abs(e.deltaY) < 18) return;
    wheelLock = true;
    e.deltaY > 0 ? next() : prev();
    window.setTimeout(() => { wheelLock = false; }, 550);
  }, { passive: true });

  // 视口变化时重新计算适配
  let resizeTimer;
  window.addEventListener('resize', () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(fitSlides, 150);
  });

  // 初始定位：支持 #12 直接跳到第 12 页
  const hash = parseInt(location.hash.replace('#', ''), 10);
  if (hash >= 1 && hash <= total) current = hash - 1;
  fitSlides();
  // 字体加载完成后再算一次（字体变化会影响文本高度）
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitSlides);
  render();

  // 暴露给控制台便于调试
  window.__slides = { go, next, prev, total, fitSlides };
})();
