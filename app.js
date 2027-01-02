const state = { data: null, view: 'grid', rendered: false, lastFocus: null };

const CONTENT_KEY = 'ems-docs-catalog-v1';
const B64_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function xorBytes(data) {
  const keyBytes = new TextEncoder().encode(CONTENT_KEY);
  const out = new Uint8Array(data.length);
  for (let i = 0; i < data.length; i++) out[i] = data[i] ^ keyBytes[i % keyBytes.length];
  return out;
}

function base64ToBytes(encoded) {
  const clean = encoded.replace(/=+$/, '');
  const out = [];
  for (let i = 0; i < clean.length; i += 4) {
    const c0 = B64_ALPHABET.indexOf(clean[i]);
    const c1 = B64_ALPHABET.indexOf(clean[i + 1] ?? 'A');
    const c2 = B64_ALPHABET.indexOf(clean[i + 2] ?? 'A');
    const c3 = B64_ALPHABET.indexOf(clean[i + 3] ?? 'A');
    out.push((c0 << 2) | (c1 >> 4));
    if (i + 2 < clean.length) out.push(((c1 & 15) << 4) | (c2 >> 2));
    if (i + 3 < clean.length) out.push(((c2 & 3) << 6) | c3);
  }
  return Uint8Array.from(out);
}

function decodeContent(encoded) {
  return new TextDecoder('utf-8').decode(xorBytes(base64ToBytes(encoded)));
}

const $ = (id) => document.getElementById(id);

const SVG = (inner) => `<svg class="bi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;

const ICONS = {
  bolt: SVG('<path d="M13.5 2.5 5 13.5h4.6L9 21.5l9-11.6h-4.9z" fill="currentColor" stroke="none"/>'),
  power: SVG('<path d="M12 3.2v8.6"/><path d="M7.2 6.2a7 7 0 1 0 9.6 0"/>'),
  battery: SVG('<rect x="2.2" y="7.4" width="16" height="9.6" rx="2.2"/><path d="M20.8 10.4v3.6"/><path d="M6.4 10v4.8M10 10v4.8"/>'),
  wave: SVG('<path d="M2.6 12c2.4-6.4 4.8-6.4 7.2 0s4.8 6.4 7.2 0"/><path d="M2.6 12h1.2M19.4 12h2"/>'),
  grid: SVG('<path d="M12 2.6 5.4 21M12 2.6 18.6 21"/><path d="M8 15h8M9.2 9.6h5.6"/>'),
  tower: SVG('<circle cx="12" cy="4.6" r="1.9"/><path d="M12 6.6v3"/><path d="M8.4 20.4 12 9.6l3.6 10.8"/><path d="M9.6 16.4h4.8"/>'),
  nodes: SVG('<circle cx="5.6" cy="6.4" r="2.1"/><circle cx="18.4" cy="8.4" r="2.1"/><circle cx="9.4" cy="18" r="2.1"/><path d="M7.4 7.4 16.4 8.4M6.4 8.4l2.4 7.6"/>'),
  chart: SVG('<path d="M3.4 3.2v17.6h17.2"/><path d="M7 15.6l4-6.2 3.2 3.2 5.4-7.4"/>'),
  sliders: SVG('<path d="M3.6 7.6h16.8M3.6 16.4h16.8"/><circle cx="9" cy="7.6" r="2.1" fill="currentColor" stroke="none"/><circle cx="15" cy="16.4" r="2.1" fill="currentColor" stroke="none"/>'),
  sync: SVG('<path d="M4 12a8 8 0 0 1 13.6-5.4"/><path d="M20 12a8 8 0 0 1-13.6 5.4"/><path d="M18.4 3v3.8h-3.8M5.6 21v-3.8h3.8"/>'),
  plug: SVG('<path d="M9 2.4v5.2M15 2.4v5.2"/><path d="M6.2 7.6h11.6v3.8a5.8 5.8 0 0 1-11.6 0z"/><path d="M12 17.2v4.4"/>'),
  sun: SVG('<circle cx="12" cy="12" r="4.2"/><path d="M12 2.4v2.6M12 19v2.6M2.4 12h2.6M19 12h2.6M5.2 5.2 7 7M17 17l1.8 1.8M18.8 5.2 17 7M7 17 5.2 18.8"/>'),
  turbine: SVG('<circle cx="12" cy="4.6" r="1.6"/><path d="M12 6.2v4"/><path d="M6.2 22 12 10.2 17.8 22"/><path d="M9 17h6"/><path d="M8.4 10.2 4.6 6.6M15.6 10.2 19.4 6.6"/>'),
};

const ICON_RULES = [
  [/导读|首页|概览|导引/i, 'power'],
  [/SOC|SOE|SOP|电池|BMS|电量|充放/i, 'battery'],
  [/构网|跟网|同步|惯量|振荡/i, 'sync'],
  [/微网|孤岛|离网|并网|拓扑/i, 'nodes'],
  [/AVC|电压|无功|谐波|故障|保护/i, 'sliders'],
  [/预测|辐照|风速|气象|NWP|功率/i, 'sun'],
  [/交易|结算|电价|收益|经济|调度|优化|能量管理/i, 'chart'],
  [/调频|频率|FFR|AGC|考核/i, 'wave'],
  [/电网|输电|变电|场站|电站|接入|通信|继电/i, 'grid'],
  [/附录|术语|索引|清单/i, 'plug'],
];

const COURSE_ICON_RULES = [
  [/入门|基础|从0|从零/i, 'power'],
  [/SOC|SOE|SOP|电池|BMS/i, 'battery'],
  [/构网|跟网|同步/i, 'sync'],
  [/微网|离网|孤岛/i, 'nodes'],
  [/AVC|电压|无功/i, 'sliders'],
  [/预测|辐照|风速|气象/i, 'turbine'],
  [/调频|频率|AGC|FFR/i, 'wave'],
  [/能量管理|经济|调度|电价|交易|收益/i, 'chart'],
  [/电网|电站|场站|接入/i, 'grid'],
];

function iconFor(title) {
  for (const [re, key] of ICON_RULES) {
    if (re.test(title)) return ICONS[key];
  }
  return ICONS.bolt;
}

function courseIconFor(course) {
  for (const [re, key] of COURSE_ICON_RULES) {
    if (re.test(course.name)) return ICONS[key];
  }
  const text = `${course.name} ${course.description || ''}`;
  for (const [re, key] of COURSE_ICON_RULES) {
    if (re.test(text)) return ICONS[key];
  }
  return ICONS.bolt;
}

function badgeNode(doc) {
  const wrap = el('span', 'b');
  wrap.innerHTML = iconFor(`${doc.title} ${doc.badge}`);
  wrap.appendChild(el('span', 'num', doc.badge));
  return wrap;
}

function iconNode(cls, svg) {
  const wrap = el('span', cls);
  wrap.innerHTML = svg;
  return wrap;
}

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}

function easeOut(t) {
  return 1 - Math.pow(1 - t, 3);
}

function countUp(node, target, suffix = '') {
  const start = performance.now();
  const dur = 950;
  const step = (now) => {
    const p = Math.min(1, (now - start) / dur);
    node.textContent = Math.round(target * easeOut(p)) + suffix;
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function renderTitle(text) {
  const node = $('title');
  node.textContent = '';
  const segs = (text || '').match(/[A-Za-z0-9]+|[^A-Za-z0-9]+/g) || [];
  segs.forEach((seg, i) => {
    if (i) node.appendChild(document.createTextNode('\u200b'));
    node.appendChild(el('span', 'nb', seg));
  });
}

function renderHero(data) {
  const site = data.site || {};
  renderTitle(site.title || '');

  const subtitleNode = $('subtitle');
  if (subtitleNode) {
    const subtitle = site.subtitle || '';
    subtitleNode.textContent = subtitle;
    subtitleNode.classList.toggle('hidden', !subtitle);
  }

  $('brandName').textContent = site.brand || 'EMS Docs';
  if (site.avatar) {
    $('brandAvatar').src = site.avatar;
    $('brandAvatar').alt = `${site.brand || 'EMS Docs'} 头像`;
  }

  const cta = site.cta || {};
  const ctaLabel = cta.label || '完整课程';
  const hasCta = Boolean(cta.href);
  const ctaNode = $('cta');
  const drawerCta = $('drawerCta');
  ctaNode.querySelector('span').textContent = ctaLabel;
  $('drawerCtaLabel').textContent = ctaLabel;
  if (hasCta) {
    ctaNode.href = cta.href;
    ctaNode.target = '_blank';
    ctaNode.rel = 'noopener noreferrer';
    drawerCta.href = cta.href;
    drawerCta.target = '_blank';
    drawerCta.rel = 'noopener noreferrer';
    const xhs = $('xhsLink');
    if (xhs) {
      xhs.href = cta.href;
      xhs.target = '_blank';
      xhs.rel = 'noopener noreferrer';
    }
  } else {
    const xhs = $('xhsLink');
    if (xhs) (xhs.closest('.xhs-wrap') || xhs).classList.add('hidden');
  }
  ctaNode.classList.toggle('hidden', !hasCta);
  drawerCta.classList.toggle('hidden', !hasCta);

  renderSales(site.sales);

  const gen = data.generatedAt;
  const stamp = $('updatedAt');
  if (gen && stamp) {
    const d = new Date(gen);
    if (!Number.isNaN(d.getTime())) {
      stamp.textContent = `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
      stamp.setAttribute('datetime', d.toISOString().slice(0, 10));
    }
  }
  const footStats = $('footStats');
  if (footStats) footStats.textContent = `${data.stats.collections} 门课程 · ${data.stats.docs} 篇章节`;

  countUp($('stats').querySelector('[data-stat="collections"]'), data.stats.collections);
  countUp($('stats').querySelector('[data-stat="docs"]'), data.stats.docs);
}

const AVATAR_PALETTE = [
  ['#45d6ff', '#7b5cff'],
  ['#ff5c8a', '#ffb26b'],
  ['#4affc4', '#45d6ff'],
  ['#7b5cff', '#ff5c8a'],
  ['#ffc26b', '#4affc4'],
  ['#6ba8ff', '#9b7bff'],
  ['#ff8f5c', '#ff5c8a'],
  ['#4affe0', '#4a8aff'],
  ['#c85cff', '#45d6ff'],
  ['#ffd76b', '#ff8f5c'],
];

function hashText(text) {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) >>> 0;
  return h;
}

function makeSaleChip(sale) {
  const chip = el('div', 'sale-chip');
  const av = el('i', 'sale-av');
  av.setAttribute('aria-hidden', 'true');
  const pair = AVATAR_PALETTE[hashText(`${sale.id}|${sale.product}`) % AVATAR_PALETTE.length];
  av.style.background = `linear-gradient(135deg, ${pair[0]}, ${pair[1]})`;
  av.style.boxShadow = `inset 0 0 0 1px rgba(255, 255, 255, 0.22), 0 0 10px -3px ${pair[0]}`;
  chip.appendChild(av);
  chip.appendChild(el('span', 'sale-id', `${sale.id}***`));
  chip.appendChild(el('span', 'sale-product', sale.product));
  chip.appendChild(el('span', 'sale-price', sale.price));
  const st = el('span', 'sale-st', sale.status);
  st.dataset.kind = sale.status === '交易成功' ? 'done' : 'wait';
  chip.appendChild(st);
  return chip;
}

// @AI_GENERATED
function renderSales(sales) {
  const box = $('sales');
  const lanes = $('salesLanes');
  const total = $('salesTotal');
  if (!box || !lanes) return;
  if (new URLSearchParams(location.search).get('hideSales') === '1') {
    box.classList.add('hidden');
    lanes.textContent = '';
    if (total) total.textContent = '';
    return;
  }
  const items = (sales && sales.items) || [];
  if (!items.length) {
    box.classList.add('hidden');
    return;
  }

  if (total) {
    total.textContent = '';
    total.appendChild(el('i', 'live-dot'));
    total.appendChild(el('span', 'live-txt', '学员真实订单'));
    total.appendChild(el('span', 'live-tag', 'LIVE'));
  }

  const LANES = Math.min(2, items.length);
  const SPEEDS = [36, 46];

  for (let i = 0; i < LANES; i++) {
    const lane = el('div', 'sales-lane');
    const track = el('div', 'sales-lane-track');
    track.style.setProperty('--dur', `${SPEEDS[i]}s`);

    const group = el('div', 'sales-group');
    items.filter((_, idx) => idx % LANES === i).forEach((s) => group.appendChild(makeSaleChip(s)));
    track.appendChild(group);

    const clone = group.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    track.appendChild(clone);

    lane.appendChild(track);
    lanes.appendChild(lane);
  }

  box.classList.remove('hidden');
}
// @AI_GENERATED: end

function coverImg(course, cls, alt, lazy) {
  const img = el('img', cls);
  img.src = course.cover;
  img.alt = alt;
  if (lazy) {
    img.loading = 'lazy';
    img.decoding = 'async';
  }
  return img;
}

function makeCard(course, index) {
  const card = el('article', 'card');
  card.tabIndex = 0;
  card.setAttribute('role', 'button');
  card.setAttribute('aria-label', course.name);

  const media = el('div', 'card-media');
  if (course.cover) {
    media.appendChild(coverImg(course, 'blur', '', true));
    media.appendChild(coverImg(course, 'poster', `${course.name} 课程封面`, true));
  }

  const body = el('div', 'card-body');

  const top = el('div', 'card-top');
  const tag = el('span', 'card-tag');
  tag.innerHTML = courseIconFor(course);
  tag.appendChild(el('span', 'num', course.level));
  top.appendChild(tag);
  top.appendChild(el('span', 'card-no', String(index + 1).padStart(2, '0')));

  body.appendChild(top);
  body.appendChild(el('h3', 'card-name', course.name));
  if (course.description) body.appendChild(el('p', 'card-desc', course.description));

  const foot = el('div', 'card-foot');
  const count = el('div', 'card-count');
  count.appendChild(el('b', '', String(course.docCount)));
  count.appendChild(document.createTextNode(' 篇章节'));
  foot.appendChild(count);
  foot.appendChild(el('span', 'card-go', '查看章节 →'));
  body.appendChild(foot);

  card.appendChild(media);
  card.appendChild(body);

  card.addEventListener('click', () => openDrawer(course));
  card.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openDrawer(course);
    }
  });

  card.addEventListener('mousemove', (e) => {
    const r = card.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    card.style.setProperty('--mx', `${x}px`);
    card.style.setProperty('--my', `${y}px`);
    const rx = ((y / r.height) - 0.5) * -5;
    const ry = ((x / r.width) - 0.5) * 6;
    card.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-4px)`;
  });

  card.addEventListener('mouseleave', () => {
    card.style.transform = '';
  });

  return card;
}

function renderGrid(data) {
  const grid = $('grid');
  grid.textContent = '';
  const visible = data.collections;
  visible.forEach((course, i) => {
    const card = makeCard(course, i);
    if (!state.rendered) {
      card.classList.add('enter');
      card.style.setProperty('--d', `${Math.min(i * 60, 480)}ms`);
    }
    grid.appendChild(card);
  });
  return visible.length;
}

function makeRow(doc) {
  const li = el('li', 'row');
  li.appendChild(badgeNode(doc));
  li.appendChild(el('span', 't', doc.title));
  return li;
}

function renderList(data) {
  const box = $('list');
  box.textContent = '';
  const visible = data.collections;

  for (const course of visible) {
    const docs = course.docs;

    const acc = el('div', 'acc');
    const head = el('div', 'acc-head');
    head.appendChild(iconNode('acc-icon', courseIconFor(course)));
    head.appendChild(el('span', 'acc-name', course.name));
    head.appendChild(el('span', 'acc-meta', `${docs.length} 篇 · ${course.level}`));
    head.appendChild(el('span', 'acc-caret', '›'));
    head.addEventListener('click', () => acc.classList.toggle('open'));

    const body = el('div', 'acc-body');
    const inner = el('div', 'acc-inner');
    const list = el('ol', 'acc-list');
    for (const doc of docs) list.appendChild(makeRow(doc));
    inner.appendChild(list);
    body.appendChild(inner);

    acc.appendChild(head);
    acc.appendChild(body);
    box.appendChild(acc);
  }
  return visible.length;
}

function renderAll() {
  const data = state.data;
  if (!data) return;
  if (state.view === 'grid') renderGrid(data); else renderList(data);
  state.rendered = true;
  $('grid').classList.toggle('hidden', state.view !== 'grid');
  $('list').classList.toggle('hidden', state.view !== 'list');
  $('expandAll').classList.toggle('hidden', state.view !== 'list');
}

function openDrawer(course) {
  const cover = $('drawerCover');
  cover.textContent = '';
  if (course.cover) {
    cover.appendChild(coverImg(course, 'blur', '', false));
    cover.appendChild(coverImg(course, 'poster', `${course.name} 课程封面`, false));
  }
  const drawerIcon = $('drawerIcon');
  drawerIcon.innerHTML = courseIconFor(course);
  $('drawerTitle').textContent = course.name;
  $('drawerMeta').textContent = `${course.docCount} 篇章节 · ${course.level}`;
  $('drawerDesc').textContent = course.description || '';

  const list = $('chapters');
  list.textContent = '';
  course.docs.forEach((doc, i) => {
    const li = el('li');
    li.style.animationDelay = `${Math.min(i * 26, 460)}ms`;
    li.appendChild(badgeNode(doc));
    li.appendChild(el('span', 't', doc.title));
    list.appendChild(li);
  });

  const drawer = $('drawer');
  const backdrop = $('backdrop');
  state.lastFocus = document.activeElement;
  drawer.removeAttribute('inert');
  backdrop.hidden = false;
  requestAnimationFrame(() => {
    backdrop.classList.add('on');
    drawer.classList.add('on');
  });
  drawer.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  $('drawerClose').focus();
  if (course.id) history.replaceState(null, '', `#${encodeURIComponent(course.id)}`);
}

function closeDrawer() {
  const drawer = $('drawer');
  const backdrop = $('backdrop');
  drawer.classList.remove('on');
  backdrop.classList.remove('on');
  drawer.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
  drawer.setAttribute('inert', '');
  const back = state.lastFocus;
  state.lastFocus = null;
  if (back && typeof back.focus === 'function' && document.contains(back)) back.focus();
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  setTimeout(() => {
    backdrop.hidden = true;
    $('drawerCover').textContent = '';
  }, 420);
}

function bindUI() {
  $('drawerClose').addEventListener('click', closeDrawer);
  $('backdrop').addEventListener('click', closeDrawer);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeDrawer();
  });

  for (const btn of $('switch').children) {
    btn.addEventListener('click', () => {
      state.view = btn.dataset.view;
      for (const b of $('switch').children) {
        const on = b === btn;
        b.classList.toggle('on', on);
        b.setAttribute('aria-selected', on ? 'true' : 'false');
      }
      renderAll();
    });
  }

  const expandAll = $('expandAll');
  expandAll.addEventListener('click', () => {
    const accs = $('list').querySelectorAll('.acc');
    const allOpen = Array.from(accs).every((a) => a.classList.contains('open'));
    accs.forEach((a) => a.classList.toggle('open', !allOpen));
    expandAll.textContent = allOpen ? '展开全部章节' : '收起全部章节';
  });

  bindShare();
  bindXhsPop();
}

function bindXhsPop() {
  const link = $('xhsLink');
  const pop = $('xhsPop');
  if (!link || !pop) return;
  const hoverable = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const close = () => pop.classList.remove('on');
  const place = () => {
    const pad = 12;
    const anchor = link.getBoundingClientRect();
    const width = pop.offsetWidth;
    let edge = Math.min(anchor.right, window.innerWidth - pad);
    if (edge - width < pad) edge = pad + width;
    pop.style.right = Math.round(anchor.right - edge) + 'px';
  };
  link.addEventListener('pointerenter', place);
  link.addEventListener('focus', place);
  window.addEventListener('resize', () => {
    if (pop.classList.contains('on')) place();
  });
  link.addEventListener('click', (e) => {
    if (hoverable()) return;
    if (pop.classList.contains('on')) return;
    e.preventDefault();
    place();
    pop.classList.add('on');
  });
  document.addEventListener('click', (e) => {
    if (pop.contains(e.target) || link.contains(e.target)) return;
    close();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && pop.classList.contains('on')) {
      close();
      link.focus();
    }
  });
}

function bindShare() {
  const btn = $('shareBtn');
  const label = $('shareLabel');
  const reset = () => {
    label.textContent = '分享本页';
  };

  btn.addEventListener('click', async () => {
    const url = location.href;
    const data = {
      title: '储能EMS算法体系与实践',
      text: '从状态估算到一次调频、AGC、AVC 与能量管理，按场站真实工况校核的储能 EMS 算法体系。',
      url,
    };
    if (navigator.share) {
      try {
        await navigator.share(data);
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      label.textContent = '链接已复制';
    } catch (err) {
      window.prompt('复制本页链接', url);
      return;
    }
    setTimeout(reset, 2200);
  });
}


const NET_COLORS = ['#58a6ff', '#45d6ff', '#79c0ff', '#4affc4', '#ffffff'];

const motions = new Set();

function schedule(fn) {
  if (document.hidden || fn.pendingFrame) return;
  fn.pendingFrame = true;
  requestAnimationFrame((t) => {
    fn.pendingFrame = false;
    if (document.hidden) return;
    fn(t);
  });
}

function registerMotion(fn) {
  motions.add(fn);
  schedule(fn);
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  for (const fn of motions) schedule(fn);
});

function startNet() {
  const canvas = $('net');
  const ctx = canvas.getContext('2d');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let w = 0;
  let h = 0;
  let dpr = 1;
  let nodes = [];
  const pointer = { x: -9999, y: -9999 };
  const LINK = 118;

  let pulse = { i: -1, j: -1, t0: 0, dur: 340 };
  let nextPulse = performance.now() + 500;
  let flash = { x: 0, y: 0, t0: 0, dur: 300, active: false };
  let nextFlash = performance.now() + 1400;

  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.min(96, Math.round((w * h) / 19000));
    nodes = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.22,
      vy: (Math.random() - 0.5) * 0.22,
      r: Math.random() * 1.6 + 0.5,
      color: NET_COLORS[Math.floor(Math.random() * NET_COLORS.length)],
      phase: Math.random() * Math.PI * 2,
      speed: 0.02 + Math.random() * 0.035,
    }));
  };

  const triggerPulse = (now) => {
    if (!nodes.length) return;
    const i = Math.floor(Math.random() * nodes.length);
    let bestJ = -1;
    let bestD = Infinity;
    for (let k = 0; k < nodes.length; k++) {
      if (k === i) continue;
      const d = Math.hypot(nodes[i].x - nodes[k].x, nodes[i].y - nodes[k].y);
      if (d < LINK && d < bestD) { bestD = d; bestJ = k; }
    }
    if (bestJ >= 0) pulse = { i, j: bestJ, t0: now, dur: 340 };
    nextPulse = now + 600 + Math.random() * 1100;
  };

  const draw = (now) => {
    ctx.clearRect(0, 0, w, h);

    for (const n of nodes) {
      n.x += n.vx;
      n.y += n.vy;
      n.phase += n.speed;
      if (n.x < -20) n.x = w + 20;
      if (n.x > w + 20) n.x = -20;
      if (n.y < -20) n.y = h + 20;
      if (n.y > h + 20) n.y = -20;

      const dx = n.x - pointer.x;
      const dy = n.y - pointer.y;
      if (dx * dx + dy * dy < 15000) {
        n.x += dx * 0.004;
        n.y += dy * 0.004;
      }
    }

    if (now >= nextPulse) triggerPulse(now);
    if (now >= nextFlash) {
      flash = { x: Math.random() * w, y: Math.random() * h, t0: now, dur: 300, active: true };
      nextFlash = now + 1500 + Math.random() * 1800;
    }

    const pulseOn = pulse.i >= 0 && now - pulse.t0 < pulse.dur;
    const pulseK = pulseOn ? 1 - (now - pulse.t0) / pulse.dur : 0;

    ctx.globalAlpha = 1;
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i];
        const b = nodes[j];
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        if (dist >= LINK) continue;
        const hit = pulseOn && ((i === pulse.i && j === pulse.j) || (i === pulse.j && j === pulse.i));
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        if (hit) {
          ctx.strokeStyle = '#ffffff';
          ctx.globalAlpha = 0.35 + pulseK * 0.65;
          ctx.lineWidth = 1.8;
          ctx.shadowColor = '#58a6ff';
          ctx.shadowBlur = 14;
        } else {
          ctx.strokeStyle = a.color;
          ctx.globalAlpha = (1 - dist / LINK) * 0.26;
          ctx.lineWidth = 0.7;
          ctx.shadowBlur = 0;
        }
        ctx.stroke();
      }
    }
    ctx.shadowBlur = 0;

    ctx.shadowBlur = 9;
    for (const n of nodes) {
      const r = n.r + Math.sin(n.phase) * 0.9;
      ctx.beginPath();
      ctx.arc(n.x, n.y, Math.max(0.35, r), 0, Math.PI * 2);
      ctx.fillStyle = n.color;
      ctx.globalAlpha = 0.45 + Math.sin(n.phase) * 0.3;
      ctx.shadowColor = n.color;
      ctx.fill();
    }
    ctx.shadowBlur = 0;

    if (flash.active) {
      const k = 1 - (now - flash.t0) / flash.dur;
      if (k > 0) {
        const r = 70 + k * 130;
        const grad = ctx.createRadialGradient(flash.x, flash.y, 0, flash.x, flash.y, r);
        grad.addColorStop(0, `rgba(205, 238, 255, ${0.42 * k})`);
        grad.addColorStop(0.42, `rgba(88, 166, 255, ${0.2 * k})`);
        grad.addColorStop(1, 'transparent');
        ctx.fillStyle = grad;
        ctx.globalAlpha = 1;
        ctx.fillRect(flash.x - r, flash.y - r, r * 2, r * 2);
      } else {
        flash.active = false;
      }
    }

    ctx.globalAlpha = 1;
    if (!reduced) schedule(draw);
  };

  window.addEventListener('resize', resize);
  window.addEventListener('mousemove', (e) => {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
  });
  window.addEventListener('mouseout', () => {
    pointer.x = -9999;
    pointer.y = -9999;
  });

  resize();
  if (reduced) draw(performance.now());
  else registerMotion(draw);
}

function startBolt() {
  const canvas = $('bolt');
  const ctx = canvas.getContext('2d');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobile = window.matchMedia('(max-width: 768px)').matches;
  let w = 0;
  let h = 0;
  let bolt = null;
  let nextBolt = performance.now() + 900;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const spawn = (now) => {
    const segments = mobile ? 6 : 9;
    const x0 = Math.random() * w;
    const points = [{ x: x0, y: 0 }];
    let x = x0;
    let y = 0;
    for (let i = 0; i < segments; i++) {
      y += h / segments;
      x += (Math.random() - 0.5) * 120;
      points.push({ x, y });
    }
    const branches = [];
    const branchCount = 1 + Math.floor(Math.random() * 2);
    for (let b = 0; b < branchCount; b++) {
      const from = points[Math.floor(segments / 2) + Math.floor(Math.random() * 2)];
      const branch = [{ x: from.x, y: from.y }];
      let bx = from.x;
      let by = from.y;
      for (let i = 0; i < 3; i++) {
        by += h / (segments * 1.5);
        bx += (Math.random() - 0.5) * 80;
        branch.push({ x: bx, y: by });
      }
      branches.push(branch);
    }
    return { points, branches, t0: now, dur: 190 };
  };

  const stroke = (pts, width, color, blur, alpha) => {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.globalAlpha = alpha;
    ctx.shadowColor = color;
    ctx.shadowBlur = blur;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.shadowBlur = 0;
  };

  const draw = (now) => {
    ctx.clearRect(0, 0, w, h);
    if (now >= nextBolt) {
      bolt = spawn(now);
      nextBolt = now + 2200 + Math.random() * 3600;
    }
    if (bolt) {
      const k = 1 - (now - bolt.t0) / bolt.dur;
      if (k <= 0) {
        bolt = null;
      } else {
        stroke(bolt.points, 5, '#45d6ff', 24, k * 0.55);
        stroke(bolt.points, 2.4, '#ffffff', 16, k * 0.85);
        stroke(bolt.points, 1, '#ffffff', 0, k);
        for (const br of bolt.branches) {
          stroke(br, 2.4, '#45d6ff', 14, k * 0.45);
          stroke(br, 1, '#ffffff', 8, k * 0.7);
        }
      }
    }
    ctx.globalAlpha = 1;
    if (!reduced) schedule(draw);
  };

  window.addEventListener('resize', resize);
  resize();
  if (reduced) return;
  registerMotion(draw);
}

function decodeCatalog(data) {
  if (!data) return data;
  if (data.encoding === 'x1' && typeof data.payload === 'string') {
    try {
      return JSON.parse(decodeContent(data.payload));
    } catch (err) {
      return { site: {}, stats: { collections: 0, docs: 0 }, collections: [] };
    }
  }
  return data;
}

async function boot() {
  bindUI();
  startNet();
  startBolt();

  try {
    const res = await fetch('catalog.json', { cache: 'no-store' });
    if (!res.ok) throw new Error(String(res.status));
    state.data = decodeCatalog(await res.json());
  } catch (err) {
    const tip = $('empty');
    tip.textContent = '目录数据加载失败。若在本地直接打开文件，请先运行 node sync.mjs，并用本地服务器访问（例如 npx serve）。';
    tip.classList.remove('hidden');
    return;
  }

  renderHero(state.data);
  renderAll();
  restoreFromHash();
}

function restoreFromHash() {
  const id = decodeURIComponent(location.hash.replace(/^#/, ''));
  if (!id || !state.data || !Array.isArray(state.data.collections)) return;
  const course = state.data.collections.find((c) => c.id === id);
  if (course) openDrawer(course);
}

window.addEventListener('hashchange', () => {
  if (!location.hash) {
    if ($('drawer').classList.contains('on')) closeDrawer();
    return;
  }
  restoreFromHash();
});

boot();