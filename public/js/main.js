'use strict';

document.documentElement.classList.add('js');

const menuButton = document.querySelector('.menu-toggle');
const nav = document.querySelector('#primary-nav');
const mobile = matchMedia('(max-width: 650px)');
const motion = matchMedia('(prefers-reduced-motion: reduce)');

function setMenu(open) {
  menuButton.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('is-open', open);
  nav.inert = mobile.matches && !open;
}
setMenu(false);
menuButton.addEventListener('click', () => setMenu(menuButton.getAttribute('aria-expanded') === 'false'));
mobile.addEventListener('change', () => setMenu(false));
nav.addEventListener('click', event => {
  const link = event.target.closest('a');
  if (!link || !mobile.matches) return;
  setMenu(false);
  const target = document.querySelector(link.hash);
  target.setAttribute('tabindex', '-1');
  target.focus({ preventScroll: true });
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menuButton.focus();
  }
});
document.addEventListener('pointerdown', event => {
  if (!event.target.closest('.header')) setMenu(false);
});

const productDialog = document.querySelector('#product-dialog');
productDialog.addEventListener('click', event => {
  if (event.target !== productDialog) return;
  const { left, right, top, bottom } = productDialog.getBoundingClientRect();
  if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) productDialog.close();
});

const products = document.querySelector('#products');
const filters = document.querySelector('.filters');
const status = document.querySelector('.catalog-status');
status.hidden = false;
const rubles = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 });

function showProduct(product) {
  const photo = productDialog.querySelector('img');
  photo.src = product.image;
  photo.alt = product.alt;
  productDialog.querySelector('#product-name').textContent = product.name;
  for (const field of productDialog.querySelectorAll('[data-field]')) {
    const key = field.dataset.field;
    field.textContent = key === 'price' ? rubles.format(product.price) : product[key];
  }
  productDialog.showModal();
}

function createCard(product) {
  const card = document.createElement('button');
  card.className = 'product';
  card.type = 'button';
  card.dataset.category = product.category;
  card.setAttribute('aria-haspopup', 'dialog');
  card.innerHTML = '<span class="product-image"><img width="627" height="627" loading="lazy" decoding="async" alt=""><span class="arrow" aria-hidden="true">↗</span></span><span class="product-meta"><strong></strong><span class="price"></span><small></small></span>';
  card.querySelector('img').src = product.image;
  card.querySelector('strong').textContent = product.name;
  card.querySelector('.price').textContent = rubles.format(product.price);
  card.querySelector('small').textContent = product.label;
  card.addEventListener('click', () => showProduct(product));
  return card;
}

async function loadCollection() {
  try {
    const response = await fetch('/api/collection');
    if (!response.ok) throw new Error('Collection request failed');
    const collection = await response.json();
    if (!collection.length) {
      status.textContent = 'Коллекция пока пуста.';
      return;
    }
    const cards = collection.map(createCard);
    products.replaceChildren(...cards);
    filters.hidden = false;
    status.classList.add('visually-hidden');
    status.textContent = 'Моделей в коллекции: ' + cards.length;
    filters.addEventListener('click', event => {
      const current = event.target.closest('button');
      if (!current) return;
      for (const button of filters.querySelectorAll('button')) button.setAttribute('aria-pressed', String(current === button));
      const category = current.dataset.category;
      for (const card of cards) card.hidden = category !== 'all' && card.dataset.category !== category;
      status.textContent = 'Показано моделей: ' + cards.filter(card => !card.hidden).length;
      window.ScrollTrigger?.refresh();
    });
    window.ScrollTrigger?.refresh();
  } catch {
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.textContent = 'Повторить';
    retry.addEventListener('click', () => {
      status.textContent = 'Загружаем коллекцию…';
      loadCollection();
    });
    status.replaceChildren('Не удалось загрузить коллекцию. ', retry);
  }
}
loadCollection();

function loadScript(path) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = path;
    script.onload = resolve;
    script.onerror = reject;
    document.head.append(script);
  });
}

async function prepareAnimations() {
  if (motion.matches) return;
  const cdn = 'https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/';
  const loader = document.querySelector('.loader');
  loader.hidden = Boolean(location.hash || scrollY > 10);

  const deadline = setTimeout(() => { loader.hidden = true; }, 1350);
  try {
    await loadScript(cdn + 'gsap.min.js');
    if (motion.matches) return;
    const { gsap } = window;
    if (!loader.hidden) {
      clearTimeout(deadline);
      gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
        gsap.timeline({ onComplete: () => { loader.hidden = true; } })
          .fromTo('.loader i', { scaleX: 0 }, { scaleX: 1, duration: .46, ease: 'power2.inOut' })
          .to(loader, { yPercent: -105, duration: .63, ease: 'power3.inOut' })
          .from('.hero h1 b', { yPercent: 112, stagger: .11, duration: .8, ease: 'power4.out', clearProps: 'transform' }, '-=.25')
          .from('.hero-reveal:not(b)', { opacity: 0, y: 12, duration: .42, clearProps: 'all' }, '-=.36');
        return () => { loader.hidden = true; };
      });
    }
    try {
      await loadScript(cdn + 'ScrollTrigger.min.js');
      gsap.registerPlugin(window.ScrollTrigger);
      initScrollMotion(gsap);
    } catch {
      // ScrollTrigger необязателен для анимаций указателя.
    }
    initPointerMotion(gsap);
  } catch {
    clearTimeout(deadline);
    loader.hidden = true;
  }
}

function initScrollMotion(gsap) {
  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    for (const heading of document.querySelectorAll('[data-reveal]')) {
      gsap.from(heading, {
        opacity: 0, y: 24, duration: .72, ease: 'power3.out',
        scrollTrigger: { trigger: heading, start: 'top 91%', once: true }
      });
    }
    for (const frame of document.querySelectorAll('[data-image]')) {
      gsap.fromTo(frame, { clipPath: 'inset(12% 0 12% 0)' }, {
        clipPath: 'inset(0% 0 0% 0)', duration: .9, ease: 'power3.out',
        scrollTrigger: { trigger: frame, start: 'top 93%', once: true }
      });
      gsap.fromTo(frame.querySelector('img'), { scale: 1.16, yPercent: -5 }, {
        yPercent: 5, ease: 'none',
        scrollTrigger: { trigger: frame, start: 'top bottom', end: 'bottom top', scrub: true }
      });
    }
    gsap.to('.hero-photo img', {
      yPercent: 9, ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
    });
  });
}

function initPointerMotion(gsap) {
  gsap.matchMedia().add('(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)', () => {
    const cursor = document.querySelector('.cursor');
    const abort = new AbortController();
    const options = { signal: abort.signal };
    const positionX = gsap.quickTo(cursor, 'x', { duration: .22, ease: 'power2.out' });
    const positionY = gsap.quickTo(cursor, 'y', { duration: .22, ease: 'power2.out' });
    cursor.hidden = false;
    window.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse') return;
      positionX(event.clientX);
      positionY(event.clientY);
      cursor.classList.add('active');
      cursor.classList.toggle('over-control', Boolean(event.target.closest('a, button')));
    }, options);
    document.documentElement.addEventListener('pointerleave', () => cursor.classList.remove('active'), options);
    for (const button of document.querySelectorAll('.magnetic')) {
      const x = gsap.quickTo(button, 'x', { duration: .34, ease: 'power3.out' });
      const y = gsap.quickTo(button, 'y', { duration: .34, ease: 'power3.out' });
      button.addEventListener('pointermove', event => {
        if (event.pointerType !== 'mouse') return;
        const rect = button.getBoundingClientRect();
        x((event.clientX - rect.left - rect.width / 2) * .17);
        y((event.clientY - rect.top - rect.height / 2) * .23);
      }, options);
      button.addEventListener('pointerleave', () => { x(0); y(0); }, options);
    }
    return () => {
      abort.abort();
      cursor.hidden = true;
      cursor.classList.remove('active');
    };
  });
}
prepareAnimations();
