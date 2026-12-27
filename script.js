const reduced = matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- Árbol progresivo ---------- */
const tree = document.getElementById('tree');
const startBtn = document.getElementById('start');

function add(tag, attrs, delay) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
  if (delay !== undefined) el.style.animationDelay = delay;
  tree.appendChild(el);
  return el;
}

function branch(d, color, width, delay) {
  add('path', { d, class: 'branch', pathLength: 1, stroke: color, 'stroke-width': width }, `${delay}s`);
}

function buildTree() {
  branch('M160 385 L160 65', '#6b4b32', 9, 0);
  const greens = ['#1f6b52', '#2b8466', '#175541'];
  const levels = 17;

  // Ramas de abajo hacia arriba
  for (let i = 0; i < levels; i++) {
    const y = 350 - i * 17;
    const reach = 132 - i * 7;
    const delay = 0.4 + i * 0.18;
    for (const side of [-1, 1]) {
      [1, 0.74, 0.45].forEach((f, j) => {
        const x = 160 + side * reach * f;
        const end = y + 20 - j * 9;
        branch(`M160 ${y - 14} Q${160 + side * reach * f * 0.45} ${y + 6 - j * 5} ${x} ${end}`,
          greens[(i + j) % 3], 6 - j, delay + j * 0.07);
      });
    }
  }

  // Luces con halo (sin filtros, para no frenar el móvil)
  const colors = ['#ffe29a', '#ffffff', '#ffc45c'];
  for (let i = 0; i < 46; i++) {
    const t = i / 46;
    const y = 355 - t * 270;
    const half = 118 * (1 - t) + 8;
    const x = 160 + Math.sin(i * 2.4) * half;
    const color = colors[i % 3];
    const delay = `${4 + t * 1.6}s, ${6 + Math.random() * 2}s`;
    add('circle', { cx: x, cy: y, r: 7, fill: color, class: 'light halo' }, delay);
    add('circle', { cx: x, cy: y, r: 2.6, fill: color, class: 'light' }, delay);
  }

  add('path', {
    d: 'M160 14 L167 34 L188 34 L171 47 L178 68 L160 55 L142 68 L149 47 L132 34 L153 34 Z',
    class: 'star'
  }, '5.6s');

  // Guirnalda dorada en espiral
  branch('M55 338 Q160 385 250 312 M82 280 Q165 318 232 250 M102 220 Q165 250 212 186 M126 155 Q162 178 192 128', '#ffdf8a', 2.5, 4.2);

  // El botón aparece al terminar la estrella
  const show = () => { startBtn.hidden = false; };
  reduced.matches ? show() : setTimeout(show, 6600);
}

/* ---------- Magia: polvo de estrellas en espiral y destellos ---------- */
let sparks = [], magicStart = performance.now() + 5600, burstDone = false;

// Convierte un punto del árbol a coordenadas de pantalla
function toScreen(x, y) {
  return new DOMPoint(x, y).matrixTransform(tree.getScreenCTM());
}

function burst(x, y, n = 70) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.28, v = 40 + Math.random() * 180;
    sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1 });
  }
}

function sparkle(x, y, r) {
  ctx.fillRect(x - r, y - 0.6, r * 2, 1.2);
  ctx.fillRect(x - 0.6, y - r, 1.2, r * 2);
}

function magic(time, dt) {
  drawSparks(dt);
  if (time < magicStart || !document.getElementById('s1').classList.contains('active')) return;
  if (!burstDone) {
    const star = toScreen(160, 42);
    burst(star.x, star.y, 110);
    burstDone = true;
  }
  const scale = tree.getScreenCTM().a;
  ctx.fillStyle = '#ffe09a';
  // Dos cintas de luz que giran y suben alrededor del árbol
  for (let i = 0; i < 70; i++) {
    const t = (i / 70 + time / 14000) % 1;
    const a = t * 25 + time / 900 + (i % 2) * 3.14;
    const p = toScreen(160 + Math.cos(a) * (150 * (1 - t) + 8), 365 - t * 315);
    ctx.globalAlpha = Math.sin(a) > 0 ? 0.95 : 0.25; // delante o detrás
    sparkle(p.x, p.y, (2 + (i % 4)) * scale);
  }
}

// Destellos sueltos: se dibujan en cualquier pantalla
function drawSparks(dt) {
  ctx.fillStyle = '#ffe09a';
  sparks = sparks.filter(s => (s.life -= dt * 0.7) > 0);
  for (const s of sparks) {
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vy += 60 * dt;
    ctx.globalAlpha = s.life;
    sparkle(s.x, s.y, 4 * s.life + 1);
  }
}

tree.addEventListener('pointerdown', e => burst(e.clientX, e.clientY, 45));

/* ---------- Nieve ---------- */
const canvas = document.getElementById('snow');
const ctx = canvas.getContext('2d');
let flakes = [], width = 0, height = 0, last = 0, frame;

function resizeSnow() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  width = innerWidth;
  height = innerHeight;
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const count = Math.min(Math.round(width * height / 4500), 160);
  flakes = Array.from({ length: count }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    r: Math.random() ** 2 * 2.6 + 0.6,
    phase: Math.random() * 6.28
  }));
}

function snow(time) {
  const dt = Math.min((time - last) / 1000, 0.05);
  last = time;
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#fff';
  for (const f of flakes) {
    f.y += (14 + f.r * 18) * dt;          // los copos grandes caen más rápido
    f.x += Math.sin(time / 1200 + f.phase) * 12 * dt;
    if (f.y > height + 4) { f.y = -4; f.x = Math.random() * width; }
    ctx.globalAlpha = 0.3 + f.r / 5;
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.r, 0, 6.29);
    ctx.fill();
  }
  magic(time, dt);
  frame = requestAnimationFrame(snow);
}

function toggleSnow() {
  cancelAnimationFrame(frame);
  if (!reduced.matches && !document.hidden) {
    last = performance.now();
    frame = requestAnimationFrame(snow);
  }
}

/* ---------- Navegación ---------- */
const screens = document.querySelectorAll('.screen');

document.querySelectorAll('[data-go]').forEach(btn => {
  btn.addEventListener('click', () => {
    screens.forEach(s => {
      const active = s.id === btn.dataset.go;
      s.classList.toggle('active', active);
      s.inert = !active;
      if (active) s.scrollTop = 0;
    });
  });
});

const notice = document.getElementById('notice');
document.querySelectorAll('.card:not([data-go])').forEach(card => {
  card.addEventListener('click', () => {
    card.classList.add('tapped');
    setTimeout(() => card.classList.remove('tapped'), 250);
    notice.textContent = `«${card.querySelector('b').textContent.slice(4)}» estará disponible muy pronto.`;
  });
});

addEventListener('resize', () => { resizeSnow(); });
document.addEventListener('visibilitychange', toggleSnow);
reduced.addEventListener('change', toggleSnow);

buildTree();
resizeSnow();
toggleSnow();

/* ---------- Entre líneas: regalos ---------- */
const gifts = [
  ['Tu esencia', 'Hay personas que tienen una forma muy especial de ser, y tú eres una de ellas. Quizás no siempre te das cuenta, pero tu manera de expresarte, tus ocurrencias y esa personalidad tan tuya hacen que seas alguien difícil de olvidar.'],
  ['Tu sonrisa', 'Ojalá nunca te falten motivos para sonreír. Porque, aunque a veces los días no sean tan buenos, siempre mereces encontrar algo que te devuelva esa sonrisa tan bonita.'],
  ['Pequeños detalles', 'A veces son las cosas más sencillas las que terminan convirtiéndose en recuerdos especiales. Una conversación, una risa inesperada o un momento cualquiera pueden quedarse guardados mucho más de lo que imaginamos.'],
  ['Lo que significas', 'Me alegra haber coincidido contigo. Gracias por formar parte de momentos que hoy recuerdo con mucho cariño. Hay personas que dejan algo bonito en nuestro camino sin siquiera proponérselo.'],
  ['Unas palabras para ti', 'Nunca olvides lo mucho que vales. Sigue persiguiendo tus sueños, disfrutando de las pequeñas cosas y siendo esa persona tan especial que eres. Deseo de corazón que la vida te sorprenda con momentos maravillosos y razones infinitas para sonreír.']
];
const letter = document.getElementById('letter');
const section = document.getElementById('s4');
let opening = null;

gifts.forEach(([title, text], i) => {
  const gift = document.createElement('button');
  const last = i === gifts.length - 1;
  gift.className = last ? 'gift final' : 'gift';
  gift.innerHTML = `<span class="box" aria-hidden="true"><i class="lid"></i><i class="base"></i></span>
    <b>0${i + 1}</b><span>${title}</span>`;
  gift.addEventListener('click', () => {
    if (opening) return;
    gift.classList.add('open');
    const r = gift.querySelector('.box').getBoundingClientRect();
    burst(r.x + r.width / 2, r.y + r.height / 3, last ? 130 : 28);
    opening = setTimeout(() => {
      opening = null;
      if (!section.classList.contains('active')) return gift.classList.remove('open');
      letter.querySelector('h3').textContent = title;
      letter.querySelector('p').textContent = text;
      letter.classList.toggle('final', last);
      letter.showModal();
    }, reduced.matches ? 0 : last ? 1500 : 800);
  });
  document.querySelector('.gifts').appendChild(gift);
});

letter.querySelector('button').addEventListener('click', () => letter.close());
letter.addEventListener('close', () => {
  document.querySelectorAll('.gift.open').forEach(g => g.classList.remove('open'));
});

/* ---------- Momentos que guardo ---------- */
// EDITA AQUÍ los textos que van debajo de cada foto
const albums = {
  cole: {
    path: 'Momentos_Que_Guardo/01_Momentos_del_Cole/', name: 'Recuerdo_Colegio',
    texts: ['Ese dia llegabas con tu funda no se por que te tome la foto', 'estamos en el programa de navidad en el colr', 'la mas atenta a clases', 'La mas pro en concentrarse', 'Ya deja el cel, hija de dios jajajaj xd']
  },
  detalles: {
    path: 'Momentos_Que_Guardo/02_Detalles_Especiales/', name: 'Detalle',
    texts: ['Aqui te presumia con todos', 'lo hice con mucho amor for you', 'me acuerdo ese dia todos morian de nvidia de la suerte que tienes que alguien te haga eso jsjsj xd']
  }
};
const photo = document.getElementById('photo');

Object.entries(albums).forEach(([id, { path, name, texts }]) => {
  texts.forEach((text, i) => {
    const src = `${path}0${i + 1}_${name}.jpeg`;
    const stamp = document.createElement('button');
    stamp.className = 'stamp';
    stamp.innerHTML = `<img src="${src}" alt="Foto ${i + 1}" loading="lazy" decoding="async"><span></span>`;
    stamp.querySelector('span').textContent = text;
    // Si falta el archivo, se indica cuál es
    stamp.querySelector('img').addEventListener('error', e => {
      e.target.alt = `Falta la foto: ${src}`;
      stamp.classList.add('missing');
    });
    stamp.addEventListener('click', () => {
      const big = photo.querySelector('img');
      big.src = src;
      big.alt = stamp.querySelector('img').alt;
      photo.querySelector('figcaption').textContent = text;
      photo.showModal();
    });
    document.getElementById(id).appendChild(stamp);
  });
});

photo.querySelector('.btn').addEventListener('click', () => photo.close());

/* ---------- Un deseo para ti ---------- */
(() => {
  const root = document.getElementById('s6');
  const $ = q => root.querySelector(q);
  const steps = root.querySelectorAll('.w-step');
  const nav = $('.w-nav');
  const names = ['', 'El poema', 'La carta', 'El video'];
  const video = $('video'), cover = $('.w-cover'), end = $('.w-end');
  let current = 0, missing = false;

  function show(n) {
    current = n;
    steps.forEach((s, i) => { s.hidden = i !== n; });
    nav.hidden = n === 0;
    nav.querySelector('span').textContent = `${names[n]} · ${n} de 3`;
    $('.w-next').disabled = n === 3;
    video.pause();
    root.scrollTop = 0;
  }
  $('[data-step]').addEventListener('click', () => show(1));
  $('.w-prev').addEventListener('click', () => show(current - 1));
  $('.w-next').addEventListener('click', () => show(current + 1));
  document.querySelector('.card[data-go="s6"]').addEventListener('click', () => show(0));
  root.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => video.pause()));

  // Sobre: se rompe el sello, se abre la solapa y sale la carta
  const envelope = $('.w-envelope');
  envelope.addEventListener('click', () => {
    envelope.classList.add('open');
    envelope.disabled = true;
    const r = envelope.getBoundingClientRect();
    burst(r.x + r.width / 2, r.y + r.height / 2, 40);
    setTimeout(() => {
      envelope.hidden = $('.w-hint').hidden = true;
      $('.w-letter').hidden = false;
      $('.w-letter').focus({ preventScroll: true });
    }, reduced.matches ? 0 : 1500);
  });

  // Video: si no existe el archivo, queda la portada con un aviso
  video.addEventListener('error', () => {
    missing = true;
    cover.hidden = false;
    cover.querySelector('span').textContent = 'Esta sorpresa llegará muy pronto';
    root.querySelectorAll('.w-controls > *, .w-play').forEach(el => { el.disabled = true; });
  });
  video.src = 'assets/video/sorpresa.mp4';

  const toggle = () => {
    if (missing) return;
    video.paused ? video.play().catch(() => {}) : video.pause();
  };
  $('.w-play').addEventListener('click', toggle);
  $('.w-toggle').addEventListener('click', toggle);
  video.addEventListener('click', toggle);
  video.addEventListener('play', () => { cover.hidden = true; $('.w-toggle').textContent = 'Pausar'; });
  video.addEventListener('pause', () => { $('.w-toggle').textContent = 'Reproducir'; });
  $('.w-volume').addEventListener('input', e => { video.volume = e.target.value; video.muted = false; });
  $('.w-mute').addEventListener('click', () => { video.muted = !video.muted; });
  video.addEventListener('volumechange', () => { $('.w-mute').textContent = video.muted ? 'Activar sonido' : 'Silenciar'; });

  function finish() {
    end.hidden = false;
    end.scrollIntoView({ behavior: reduced.matches ? 'auto' : 'smooth', block: 'center' });
    burst(innerWidth / 2, innerHeight / 2, 60);
  }
  $('.w-finish').addEventListener('click', finish);
  video.addEventListener('ended', () => { cover.hidden = false; finish(); });
})();

/* ---------- Una sorpresa especial ---------- */
(() => {
  const root = document.getElementById('s7');
  const intro = root.querySelector('.z-intro');
  const list = root.querySelector('.z-list');
  const people = [['Leslie', 'leslie'], ['Rafa', 'rafa'], ['Karen', 'karen'], ['Daddy Yankee', 'daddy-yankee']];
  const audios = [];
  const time = s => Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00';
  const pauseAll = except => audios.forEach(a => { if (a !== except) a.pause(); });

  people.forEach(([name, file], i) => {
    const card = document.createElement('article');
    card.className = 'z-card';
    card.style.animationDelay = `${i * 0.15}s`;
    card.innerHTML = `<img src="fotos/${file}.jpg" alt="Foto de ${name}">
      <h3>${name}</h3>
      <div class="z-player">
        <button aria-label="Reproducir audio de ${name}">▶</button>
        <input type="range" min="0" max="100" step="0.1" value="0" aria-label="Progreso del audio de ${name}">
        <small>0:00</small>
      </div>
      <audio src="audios/audio-${file}.mp3" preload="metadata"></audio>`;
    const audio = card.querySelector('audio');
    const btn = card.querySelector('button');
    const bar = card.querySelector('input');
    const label = card.querySelector('small');
    const icon = playing => {
      btn.textContent = playing ? '❚❚' : '▶';
      btn.setAttribute('aria-label', `${playing ? 'Pausar' : 'Reproducir'} audio de ${name}`);
      card.classList.toggle('playing', playing);
    };
    btn.addEventListener('click', () => {
      if (!audio.paused) return audio.pause();
      pauseAll(audio);
      audio.play().catch(() => {});
    });
    audio.addEventListener('play', () => { pauseAll(audio); icon(true); });
    audio.addEventListener('pause', () => icon(false));
    audio.addEventListener('timeupdate', () => {
      bar.value = audio.duration ? audio.currentTime / audio.duration * 100 : 0;
      label.textContent = time(audio.currentTime);
    });
    audio.addEventListener('ended', () => { audio.currentTime = 0; });
    audio.addEventListener('error', () => {
      btn.disabled = bar.disabled = true;
      label.textContent = 'Sin audio';
    });
    bar.addEventListener('input', () => {
      if (audio.duration) audio.currentTime = bar.value / 100 * audio.duration;
    });
    audios.push(audio);
    list.appendChild(card);
  });

  root.querySelector('.z-discover').addEventListener('click', () => {
    intro.hidden = true;
    list.hidden = false;
    root.scrollTop = 0;
    burst(innerWidth / 2, innerHeight / 3, 60);
  });
  document.querySelector('.card[data-go="s7"]').addEventListener('click', () => {
    intro.hidden = false;
    list.hidden = true;
  });
  root.querySelector('.back').addEventListener('click', () => pauseAll());
})();

/* ---------- Final: árbol majestuoso ---------- */
(() => {
  const list = document.querySelector('.z-list');
  const audios = list.querySelectorAll('audio');
  const heard = new Set();
  const go = document.createElement('button');
  go.className = 'btn f-go';
  go.dataset.go = 's8';
  go.textContent = 'Presióname ✨';
  go.hidden = false; // visible sin escuchar los audios
  list.appendChild(go);

  // El botón aparece cuando ya se escucharon las cuatro y no queda ninguna sonando
  const check = () => {
    if (heard.size < audios.length || !go.hidden) return;
    if ([...audios].some(a => !a.paused)) return;
    go.hidden = false;
    go.scrollIntoView({ behavior: reduced.matches ? 'auto' : 'smooth', block: 'center' });
  };
  audios.forEach(a => {
    a.addEventListener('playing', () => heard.add(a));
    a.addEventListener('pause', check);
    a.addEventListener('ended', check);
    a.addEventListener('error', () => { heard.add(a); check(); });
  });

  const svg = document.getElementById('f-tree');
  function draw(tag, attrs, delay, cls = 'f-pop') {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    el.setAttribute('class', cls);
    el.style.animationDelay = `${delay}s`;
    svg.appendChild(el);
  }

  function build() {
    svg.textContent = '';
    draw('rect', { x: 146, y: 330, width: 28, height: 42, fill: '#6b4b32' }, 0);
    // Cinco pisos de follaje, de abajo hacia arriba
    [[345, 140], [290, 122], [235, 102], [182, 82], [132, 60]].forEach(([y, w], i) => {
      draw('path', {
        d: `M160 ${y - 92} L${160 + w} ${y} Q${160 + w / 2} ${y - 18} 160 ${y + 6} Q${160 - w / 2} ${y - 18} ${160 - w} ${y}Z`,
        fill: i % 2 ? '#24795a' : '#19604a'
      }, 0.2 + i * 0.3);
      draw('path', { d: `M${160 - w * 0.7} ${y - 26} Q160 ${y + 8} ${160 + w * 0.6} ${y - 40}`, fill: 'none', stroke: '#efca78', 'stroke-width': 2.5 }, 2 + i * 0.2);
      // Bombillos
      for (let k = -2; k <= 2; k++) {
        const x = 160 + k * w * 0.34;
        const cy = y - 13 - (2 - Math.abs(k)) * 3;
        const color = ['#e5485d', '#ffd56b', '#6ec6ff'][(i + k + 5) % 3];
        draw('circle', { cx: x, cy, r: 7, fill: color, stroke: '#fff8', 'stroke-width': 1.5 }, 3 + Math.random() * 1.8);
        draw('circle', { cx: x + 12, cy: cy - 22, r: 2.6, fill: '#fff3b8' }, 4 + Math.random() * 1.5, 'f-light');
      }
    });
    // Regalos
    [[52, 352, 48, '#a32d45'], [103, 366, 38, '#35418f'], [182, 362, 42, '#c99a3d'], [227, 350, 50, '#1f6b52']].forEach(([x, y, s, color], i) => {
      const delay = 5 + i * 0.25;
      draw('rect', { x, y, width: s, height: 396 - y, rx: 3, fill: color }, delay);
      draw('path', { d: `M${x + s / 2} ${y}V396 M${x} ${y + 12}H${x + s} M${x + s / 2} ${y}q-16-16-8 0 m8 0q16-16 8 0`, fill: 'none', stroke: '#fbe7b0', 'stroke-width': 3 }, delay);
    });
    draw('path', { d: 'M160 6 L167 27 L190 27 L171 40 L179 62 L160 48 L141 62 L149 40 L130 27 L153 27Z', fill: '#ffe6a3' }, 6.2, 'f-pop f-star');
  }

  let timer;
  go.addEventListener('click', () => {
    build();
    screens.forEach(sc => {
      const active = sc.id === 's8';
      sc.classList.toggle('active', active);
      sc.inert = !active;
    });
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (document.getElementById('s8').classList.contains('active')) burst(innerWidth / 2, innerHeight / 4, 150);
    }, 6400);
  });
  <script data-goatcounter="https://seba.goatcounter.com/count"
        async src="//gc.zgo.at/count.js"></script>
})();
