(() => {
  const $ = (id) => document.getElementById(id);

  const els = {
    name: $('name'),
    fav: $('fav'),
    role: $('role'),
    vibe: $('vibe'),
    seed: $('seed'),
    vibeLabel: $('vibeLabel'),

    outName: $('outName'),
    outSubtitle: $('outSubtitle'),
    chips: $('chips'),
    quote: $('quote'),
    charm: $('charm'),
    chaos: $('chaos'),
    wholesome: $('wholesome'),

    generate: $('generate'),
    randomize: $('randomize'),
    copy: $('copy'),
    download: $('download'),

    bg: $('bg'),
    avatar: $('avatar'),
    repoLink: $('repoLink'),
  };

  // Set repo link if hosted on GitHub Pages.
  try {
    const parts = window.location.pathname.split('/').filter(Boolean);
    const repo = parts.length ? parts[0] : '';
    const owner = window.location.hostname.split('.')[0];
    if (owner && repo) {
      els.repoLink.href = `https://github.com/${owner}/${repo}`;
      els.repoLink.textContent = 'repo';
    } else {
      els.repoLink.href = '#';
    }
  } catch (_) {}

  const labelVibe = (v) => {
    if (v < 18) return 'sleepy zen';
    if (v < 36) return 'chill';
    if (v < 55) return 'balanced';
    if (v < 74) return 'energetic';
    if (v < 90) return 'unhinged (friendly)';
    return 'cosmic gremlin';
  };

  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

  // Tiny deterministic RNG from string.
  function xmur3(str) {
    let h = 1779033703 ^ str.length;
    for (let i = 0; i < str.length; i++) {
      h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
      h = (h << 13) | (h >>> 19);
    }
    return function () {
      h = Math.imul(h ^ (h >>> 16), 2246822507);
      h = Math.imul(h ^ (h >>> 13), 3266489909);
      return (h ^= h >>> 16) >>> 0;
    };
  }
  function mulberry32(a) {
    return function () {
      let t = (a += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const palette = [
    ['#7c5cff', '#34d399', '#fb7185'],
    ['#60a5fa', '#f59e0b', '#a78bfa'],
    ['#22c55e', '#06b6d4', '#f97316'],
    ['#f472b6', '#38bdf8', '#facc15'],
  ];

  function hashColor(rng) {
    const set = palette[Math.floor(rng() * palette.length)];
    const a = set[Math.floor(rng() * set.length)];
    const b = set[Math.floor(rng() * set.length)];
    const c = set[Math.floor(rng() * set.length)];
    return [a, b, c];
  }

  function drawBackground(seedStr, vibe) {
    const ctx = els.bg.getContext('2d');
    const seedFn = xmur3(seedStr);
    const rng = mulberry32(seedFn());
    const [a, b, c] = hashColor(rng);

    const w = els.bg.width;
    const h = els.bg.height;

    // Base gradient
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, a + 'cc');
    grad.addColorStop(0.5, b + 'aa');
    grad.addColorStop(1, c + 'cc');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Floating blobs
    const blobs = 9 + Math.floor((vibe / 100) * 8);
    for (let i = 0; i < blobs; i++) {
      const x = rng() * w;
      const y = rng() * h;
      const r = (rng() * 140 + 60) * (0.7 + vibe / 180);
      const alpha = 0.10 + rng() * 0.12;
      ctx.beginPath();
      ctx.fillStyle = `rgba(0,0,0,${alpha})`;
      ctx.ellipse(x, y, r, r * (0.7 + rng() * 0.6), rng() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle scanlines
    ctx.fillStyle = 'rgba(0,0,0,0.06)';
    for (let y = 0; y < h; y += 6) {
      ctx.fillRect(0, y, w, 1);
    }

    return { a, b, c };
  }

  function makeAvatar(name, colors, vibe, rng) {
    const initial = (name || '🙂').trim().slice(0, 1).toUpperCase();
    const hue = Math.floor(rng() * 360);
    const sat = 60 + Math.floor(rng() * 20);
    const light = 55 + Math.floor((vibe - 50) * 0.15);

    els.avatar.textContent = initial;
    els.avatar.style.background = `linear-gradient(135deg, ${colors.a}55, hsl(${hue} ${sat}% ${clamp(light, 38, 72)}%))`;
  }

  function synthCatchphrase(seedStr, rng, vibe) {
    const openers = ['Behold,', 'Listen,', 'Okay but like,', 'PSA:', 'Breaking:', 'Confession:', 'Important:', 'Tiny update:'];
    const verbs = ['embrace', 'optimize', 'befriend', 'challenge', 'protect', 'summon', 'investigate', 'tidy'];
    const nouns = ['snacks', 'destiny', 'the vibes', 'friendship', 'side quests', 'mystery soup', 'joy', 'chaos'];
    const tails = ['today.', 'right now.', 'gently.', 'with confidence.', 'for science.', 'for the plot.', 'respectfully.', 'because why not.'];

    const spice = vibe < 35 ? 0 : vibe < 70 ? 1 : 2;
    const seedWord = seedStr ? seedStr.trim().slice(0, 12) : '';

    const pick = (arr) => arr[Math.floor(rng() * arr.length)];

    if (seedWord && spice >= 1) {
      return `${pick(openers)} ${pick(verbs)} ${seedWord} ${pick(tails)}`;
    }
    if (seedWord && spice === 0) {
      return `Today I will ${pick(verbs)} ${seedWord}.`;
    }
    return `${pick(openers)} ${pick(verbs)} ${pick(nouns)} ${pick(tails)}`;
  }

  function computeStats(rng, vibe) {
    const base = (min, max) => Math.floor(min + rng() * (max - min));
    const charm = clamp(Math.round(base(25, 92) + (vibe - 50) * 0.15), 1, 99);
    const chaos = clamp(Math.round(base(10, 95) + (vibe - 50) * 0.75), 1, 99);
    const wholesome = clamp(Math.round(base(18, 98) - (vibe - 50) * 0.25), 1, 99);
    return { charm, chaos, wholesome };
  }

  function setChips(items) {
    els.chips.innerHTML = '';
    for (const t of items) {
      const s = document.createElement('span');
      s.className = 'chip';
      s.textContent = t;
      els.chips.appendChild(s);
    }
  }

  function generate() {
    const name = (els.name.value || '').trim() || 'Unnamed Mii';
    const fav = els.fav.value;
    const role = els.role.value;
    const vibe = parseInt(els.vibe.value, 10);
    const seed = (els.seed.value || '').trim();

    const seedStr = `${name}|${fav}|${role}|${vibe}|${seed}`;
    const seedFn = xmur3(seedStr);
    const rng = mulberry32(seedFn());

    const colors = drawBackground(seedStr, vibe);
    makeAvatar(name, colors, vibe, rng);

    els.outName.textContent = name;
    els.outSubtitle.textContent = `${role} • favorite: ${fav}`;

    const mood = labelVibe(vibe);
    setChips([
      `mood: ${mood}`,
      `island alignment: ${rng() < 0.5 ? 'lawful silly' : 'chaotic kind'}`,
      `side quest: ${rng() < 0.5 ? 'find a lost sock' : 'teach a crab to dance'}`,
    ]);

    const quote = synthCatchphrase(seed, rng, vibe);
    els.quote.textContent = `“${quote}”`;

    const stats = computeStats(rng, vibe);
    els.charm.textContent = stats.charm;
    els.chaos.textContent = stats.chaos;
    els.wholesome.textContent = stats.wholesome;

    // Expose for copy/download.
    window.__card = { name, fav, role, vibe, seed, quote, stats };
  }

  function randomize() {
    const names = ['Mina', 'Dex', 'Arlo', 'Sasha', 'Jun', 'Nico', 'Priya', 'Rory', 'Nova', 'Kai'];
    els.name.value = names[Math.floor(Math.random() * names.length)];
    els.fav.selectedIndex = Math.floor(Math.random() * els.fav.options.length);
    els.role.selectedIndex = Math.floor(Math.random() * els.role.options.length);
    els.vibe.value = Math.floor(Math.random() * 101);
    els.seed.value = Math.random() < 0.6 ? ['banana', 'beep', 'moon', 'noodle', 'spark', 'meme'][Math.floor(Math.random() * 6)] : '';
    updateVibeLabel();
    generate();
  }

  function updateVibeLabel() {
    const vibe = parseInt(els.vibe.value, 10);
    els.vibeLabel.textContent = labelVibe(vibe);
  }

  async function copyShareText() {
    if (!window.__card) generate();
    const c = window.__card;
    const text = `Tomodachi Life Mii Vibe Generator\n\n${c.name} — ${c.role}\nFavorite: ${c.fav}\nVibe: ${labelVibe(c.vibe)}\nCatchphrase: “${c.quote}”\n\nMade a card: ${window.location.href}`;
    try {
      await navigator.clipboard.writeText(text);
      els.copy.textContent = 'Copied!';
      setTimeout(() => (els.copy.textContent = 'Copy share text'), 1200);
    } catch (_) {
      // Fallback: prompt.
      window.prompt('Copy this:', text);
    }
  }

  async function downloadCard() {
    // Render a clean card to an offscreen canvas.
    if (!window.__card) generate();
    const c = window.__card;

    const W = 1200;
    const H = 720;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    // Background (reuse main bg scaled)
    ctx.drawImage(els.bg, 0, 0, W, H);

    // Glass panel
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    roundRect(ctx, 60, 60, W - 120, H - 120, 34);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Avatar
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    roundRect(ctx, 110, 110, 140, 140, 30);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = '900 72px ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial';
    ctx.textBaseline = 'middle';
    ctx.fillText((c.name || '?').trim().slice(0, 1).toUpperCase(), 160, 180);

    // Text
    ctx.fillStyle = 'rgba(255,255,255,0.98)';
    ctx.font = '900 56px ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(c.name, 280, 165);

    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.font = '600 26px ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial';
    ctx.fillText(`${c.role} • favorite: ${c.fav}`, 280, 210);

    // Quote box
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    roundRect(ctx, 110, 290, W - 220, 140, 26);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,0.96)';
    ctx.font = '700 30px ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial';
    wrapText(ctx, `“${c.quote}”`, 140, 340, W - 280, 40);

    // Stats
    const statY = 470;
    const statW = (W - 220 - 20) / 3;
    const labels = [
      ['Charm', c.stats.charm],
      ['Chaos', c.stats.chaos],
      ['Wholesome', c.stats.wholesome],
    ];
    labels.forEach(([k, v], i) => {
      const x = 110 + i * (statW + 10);
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      roundRect(ctx, x, statY, statW, 120, 24);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.10)';
      ctx.stroke();

      ctx.fillStyle = 'rgba(255,255,255,0.72)';
      ctx.font = '700 20px ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial';
      ctx.fillText(k, x + 22, statY + 40);

      ctx.fillStyle = 'rgba(255,255,255,0.98)';
      ctx.font = '900 46px ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial';
      ctx.fillText(String(v), x + 22, statY + 90);
    });

    // Footer
    ctx.fillStyle = 'rgba(255,255,255,0.70)';
    ctx.font = '600 18px ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial';
    ctx.fillText('Tomodachi Life — Mii Vibe Generator', 110, H - 90);
    ctx.fillText(window.location.host + window.location.pathname, 110, H - 62);

    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `mii-vibe-${slugify(c.name)}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  function roundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
    const words = text.split(/\s+/);
    let line = '';
    for (let n = 0; n < words.length; n++) {
      const testLine = line + words[n] + ' ';
      const metrics = ctx.measureText(testLine);
      if (metrics.width > maxWidth && n > 0) {
        ctx.fillText(line.trim(), x, y);
        line = words[n] + ' ';
        y += lineHeight;
      } else {
        line = testLine;
      }
    }
    ctx.fillText(line.trim(), x, y);
  }

  function slugify(s) {
    return (s || 'card')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 32);
  }

  // Wire up.
  els.vibe.addEventListener('input', updateVibeLabel);
  els.generate.addEventListener('click', generate);
  els.randomize.addEventListener('click', randomize);
  els.copy.addEventListener('click', copyShareText);
  els.download.addEventListener('click', downloadCard);

  // Kick off.
  updateVibeLabel();
  randomize();
})();
