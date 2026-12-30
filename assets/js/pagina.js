// Scroll, textos, tarifario y solicitud de cotización de VIGÍA
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const raiz = document.documentElement, lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const suave = x => { x = lim(x); return x * x * (3 - 2 * x); };
const calma = matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- Solicitud ---------- */
const TEL = '56953766691', CORREO = 'e.galvezureta@gmail.com';
const pesos = n => '$' + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const servicios = new Map(); let plan = null;

function pintarSolicitud() {
  const n = servicios.size + (plan ? 1 : 0), c = $('#cuenta');
  c.hidden = !n; c.textContent = n; $('#sel').hidden = !n;
  $$('.agregar').forEach(b => { const si = servicios.has(b.dataset.servicio); b.setAttribute('aria-pressed', si); $('.ag-txt', b).textContent = si ? 'Agregado' : 'Agregar'; b.closest('.ficha').classList.toggle('puesta', si); });
  $$('.elegir').forEach(b => { const si = plan?.nombre === b.dataset.plan; b.setAttribute('aria-pressed', si); b.textContent = (si ? 'Elegido: ' : 'Elegir ') + b.dataset.plan.replace('VIGÍA ', ''); });
  const ul = $('#sel-l'); ul.replaceChildren();
  const fila = (t, v, quitar) => { const li = document.createElement('li'), a = document.createElement('span'), b = document.createElement('span'), x = document.createElement('button');
    a.textContent = t; b.textContent = v; x.type = 'button'; x.textContent = '×'; x.setAttribute('aria-label', 'Quitar ' + t); x.onclick = () => { quitar(); pintarSolicitud(); $('#sel-l button, #form input')?.focus({ preventScroll: true }); }; li.append(a, b, x); ul.append(li); };
  if (plan) fila(plan.nombre, 'desde ' + pesos(plan.valor) + ' / mes', () => plan = null);
  servicios.forEach((v, k) => fila(k, 'desde ' + pesos(v), () => servicios.delete(k)));
  const suma = [...servicios.values()].reduce((a, b) => a + b, 0);
  $('#sel-t').textContent = (suma ? `Servicios desde ${pesos(suma)}. ` : '') + 'Valores referenciales netos, sujetos a evaluación.';
}
$$('.agregar').forEach(b => b.onclick = () => { const k = b.dataset.servicio; servicios.has(k) ? servicios.delete(k) : servicios.set(k, +b.dataset.valor); pintarSolicitud(); });
$$('.elegir').forEach(b => b.onclick = () => { plan = plan?.nombre === b.dataset.plan ? null : { nombre: b.dataset.plan, valor: +b.dataset.valor }; pintarSolicitud(); });

/* Tarifario mensual oficial: dotación x visitas */
const MENSUAL = [[230, 320, 480], [250, 350, 520], [320, 400, 580], [360, 470, 720], [550, 750, 1000]];
const VIS = ['1 visita', '2 visitas', '4 visitas'], DOT = ['1 a 10', '11 a 30', '31 a 60', '61 a 99', '100 o más'];
const elegido = n => +$(`input[name=${n}]:checked`).value;
let torre = 35;
function calcular() { const d = elegido('dot'), v = elegido('vis'), p = MENSUAL[d][v] * 1000; torre = p / 10000; $('#calc-v').textContent = pesos(p); $('#calc-pre').textContent = d === 4 ? 'Desde' : 'Referencia'; return { d, v, p }; }
$$('.calc input').forEach(i => i.onchange = calcular);
$('#calc-b').onclick = () => { const { d, v, p } = calcular(); plan = { nombre: `Asesoría mensual, ${DOT[d]} trabajadores, ${VIS[v]}`, valor: p }; pintarSolicitud(); irA('#contacto'); };
calcular();

$('#form').addEventListener('submit', ev => {
  ev.preventDefault(); const f = ev.target, d = new FormData(f), nombre = (d.get('nombre') || '').trim();
  const malo = !nombre; f.nombre.setAttribute('aria-invalid', malo); $('#error').textContent = malo ? 'Escribe tu nombre para saber a quién responder.' : '';
  if (malo) return f.nombre.focus();
  const l = [`Hola Esteban, soy ${nombre}${d.get('empresa') ? ' de ' + d.get('empresa') : ''}. Quiero cotizar con VIGÍA.`];
  if (d.get('rubro')) l.push('Rubro: ' + d.get('rubro'));
  if (d.get('dotacion')) l.push('Trabajadores: ' + d.get('dotacion'));
  if (plan) l.push(`Plan: ${plan.nombre} (desde ${pesos(plan.valor)} / mes)`);
  if (servicios.size) l.push('Servicios:', ...[...servicios.keys()].map(s => '- ' + s));
  if (d.get('mensaje')) l.push('', d.get('mensaje'));
  const t = encodeURIComponent(l.join('\n'));
  if (ev.submitter?.value === 'mail') location.href = `mailto:${CORREO}?subject=${encodeURIComponent('Solicitud de cotización VIGÍA')}&body=${t}`;
  else window.open(`https://wa.me/${TEL}?text=${t}`, '_blank', 'noopener');
  avisa('solicitud-enviada', 'Solicitud enviada');
});

/* ---------- Pliegues: en teléfono los bloques largos parten cerrados ---------- */
const pliegues = $$('.pliega'), chico = matchMedia('(max-width:820px)');
const plegar = (b, si) => { b.setAttribute('aria-expanded', si); document.getElementById(b.getAttribute('aria-controls')).classList.toggle('cerrado', !si); };
const acomodar = () => pliegues.forEach(b => { b.disabled = !chico.matches; plegar(b, !chico.matches); });
pliegues.forEach(b => b.onclick = () => {
  const si = b.getAttribute('aria-expanded') !== 'true', y0 = b.getBoundingClientRect().top;
  if (si && b.dataset.grupo) pliegues.forEach(o => o !== b && o.dataset.grupo === b.dataset.grupo && plegar(o, false));
  plegar(b, si); scrollBy({ top: b.getBoundingClientRect().top - y0, behavior: 'instant' });       // lo que se tocó no se mueve de su lugar
});
chico.addEventListener('change', () => { acomodar(); medir(); }); acomodar();

/* ---------- Prueba de fiscalización ---------- */
const avisa = (n, t) => dispatchEvent(new CustomEvent('vigia:medir', { detail: [n, t] }));
const BASE = {
  miper: ['Matriz de riesgos vigente', 'DS 44, art. 7', 'Matriz IPER / MIPER'],
  programa: ['Programa de trabajo preventivo', 'DS 44, art. 8', 'Programa anual de prevención'],
  irl: ['Información de riesgos a cada persona', 'DS 44, art. 15', 'IRL / ODI personalizada'],
  karin: ['Protocolo Ley Karin conocido por el equipo', 'Ley 21.643', 'Implementación Ley Karin'] };
const DOTA = ['1 a 9', '10 a 25', '26 a 100', 'más de 100'], EXIGE = ['aplica la gestión simplificada del DS 44.', 'aplica la gestión simplificada y se elige un Delegado de Seguridad y Salud, si no funciona un Comité Paritario.', 'también corresponde un Comité Paritario en cada lugar con más de 25.', 'también corresponden un Comité Paritario y un Departamento de Prevención de Riesgos.'];
const qs = $$('.q'), placas = $$('#placas i'), resp = {}; let qi = 0;
const aLaVista = () => { const y = $('#quiz').getBoundingClientRect().top; if (y < 60) scrollBy({ top: y - 84, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth' }); };       // la pregunta nueva siempre se lee completa
function verPregunta(n, foco = true) {
  qi = n; const fin = n >= qs.length;
  qs.forEach((q, i) => q.hidden = i !== n); $('#q-fin').hidden = !fin; const at = $('#q-atras'); at.hidden = !n; at.textContent = fin ? 'Repetir la prueba' : 'Volver';
  placas.forEach((x, i) => { x.className = i < n ? 'lista' : i === n ? 'ahora' : ''; });
  if (!fin) { $('#q-paso').textContent = `Pregunta ${n + 1} de ${qs.length}`; $$('button', qs[n]).forEach(b => b.setAttribute('aria-pressed', resp[qs[n].dataset.q] === b.dataset.v)); if (foco) { $('h3', qs[n]).focus({ preventScroll: true }); aLaVista(); } return; }
  const falta = Object.keys(BASE).filter(k => resp[k] !== 'si'), ok = 4 - falta.length, d = +resp.dotacion;
  $('#q-tit').textContent = !falta.length ? 'Tienes los cuatro básicos. Ahora importa poder demostrarlo.' : ok ? `Tienes ${ok} de 4 básicos. Esto es lo que falta asegurar:` : 'Hay que partir por los cuatro básicos:';
  $('#q-falta').replaceChildren(...falta.map(k => { const li = document.createElement('li'), a = document.createElement('b'), c = document.createElement('span'); a.textContent = BASE[k][0]; c.textContent = BASE[k][1]; li.append(a, c); return li; }));
  $('#q-dot').textContent = `Con ${DOTA[d]} personas, ${EXIGE[d]}`;
  $('#q-suma').hidden = !falta.length; $('#q-paso').textContent = '';
  const l = ['Hola Esteban, hice la prueba de fiscalización en la página de VIGÍA.', 'Trabajadores: ' + DOTA[d], ''];
  Object.keys(BASE).forEach(k => l.push(`- ${BASE[k][0]}: ${{ si: 'sí', no: 'no', nose: 'no estoy seguro' }[resp[k]]}`)); l.push('', 'Quiero que me orientes sobre cómo seguir.');
  $('#q-wa').href = `https://wa.me/${TEL}?text=${encodeURIComponent(l.join('\n'))}`;
  if (foco) { $('#q-tit').focus({ preventScroll: true }); aLaVista(); } avisa('prueba-terminada', `Prueba: ${ok} de 4`);
}
qs.forEach((q, i) => $$('button', q).forEach(b => b.onclick = () => { if (!i && !('dotacion' in resp)) avisa('prueba-iniciada', 'Prueba iniciada'); resp[q.dataset.q] = b.dataset.v; verPregunta(i + 1); }));
$('#q-atras').onclick = () => verPregunta(qi >= qs.length ? 0 : qi - 1);
$('#q-suma').onclick = () => { Object.keys(BASE).filter(k => resp[k] !== 'si').forEach(k => servicios.set(BASE[k][2], +$(`.agregar[data-servicio="${BASE[k][2]}"]`).dataset.valor)); const f = $('#form').dotacion; if (!f.value) f.value = DOTA[+resp.dotacion]; pintarSolicitud(); irA('#contacto'); };
verPregunta(0, false);

/* ---------- Menú ---------- */
const bot = $('.menu-b'), menu = $('#menu');
const abrir = si => { bot.setAttribute('aria-expanded', si); menu.classList.toggle('abierto', si); raiz.style.overflow = si ? 'hidden' : ''; barra(); };
bot.onclick = () => abrir(bot.getAttribute('aria-expanded') !== 'true');
menu.addEventListener('click', e => e.target.closest('a') && abrir(false));
addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('abierto')) { abrir(false); bot.focus(); } });

/* ---------- Saltos: un telón en V cubre el trayecto y deja la sección bien encuadrada ---------- */
const telon = $('#telon'); let saltando = false;
async function irA(id) {
  const d = $(id); if (!d || saltando) return;
  const meta = () => d.getBoundingClientRect().top + scrollY + (d.dataset.tono ? muesca * .8 : 0), y0 = meta(), lejos = Math.abs(y0 - scrollY) > vh * 1.5;
  const llegar = () => { scrollTo({ top: meta(), behavior: lejos ? 'instant' : 'smooth' }); history.replaceState(null, '', id); d.tabIndex = -1; d.focus({ preventScroll: true }); };
  if (!lejos || calma.matches || !telon.animate) return llegar();
  saltando = true; telon.style.visibility = 'visible';
  const V0 = 'polygon(0 100%,50% 130%,100% 100%,100% 130%,50% 160%,0 130%)', V1 = 'polygon(0 -30%,50% 0%,100% -30%,100% 130%,50% 160%,0 130%)', V2 = 'polygon(0 -30%,50% 0%,100% -30%,100% -30%,50% 0%,0 -30%)';
  const op = { easing: 'cubic-bezier(.77,0,.18,1)', fill: 'forwards' };
  await telon.animate([{ clipPath: V0 }, { clipPath: V1 }], { ...op, duration: 380 }).finished;
  llegar(); await new Promise(r => setTimeout(r, 90)); llegar();
  await telon.animate([{ clipPath: V1 }, { clipPath: V2 }], { ...op, duration: 460 }).finished;
  telon.getAnimations().forEach(a => a.cancel()); telon.style.visibility = ''; saltando = false;
}
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a || a.classList.contains('saltar') || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return; e.preventDefault(); irA(a.getAttribute('href')); });

/* ---------- Entradas ---------- */
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('ya'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' });
$$('.rev').forEach(e => io.observe(e));

/* ---------- Medidas y línea de tiempo ---------- */
const fichas = $$('.ficha');
let vh = innerHeight, pasos = [], claros = [], movil = false, fichasY = [], fichasI = [0], plazosY = [], planesY = [], muesca = 0, secs = [];
const abs = e => { const r = e.getBoundingClientRect(); return [r.top + scrollY, r.bottom + scrollY]; };
const centros = s => $$(s).map(e => { const [a, b] = abs(e); return (a + b) / 2; });
let escena = null;
function medir() {
  vh = innerHeight; movil = innerWidth <= 820; muesca = innerWidth * (movil ? .14 : .09);
  pasos = $$('[data-form]').map(e => { const [a, b] = abs(e); if (e.dataset.form === 'cierre') return { f: 'cierre', ini: a, fin: a + vh * .5 };       // completo justo cuando la sección queda en pantalla
    if (e.dataset.form === 'marco') return { f: 'marco', ini: a - vh * .5, fin: b - vh * .5 };
    const m = Math.min(.34 * vh, .28 * (b - a)), baja = movil && e.closest('#metodo,#karin,#servicios,#planes') ? vh * .2 : 0;       // en teléfono se lee en la mitad inferior
    return { f: e.dataset.form, ini: a + m - baja, fin: b - m - baja }; });
  for (let i = 1; i < pasos.length; i++) if (pasos[i].ini <= pasos[i - 1].fin) pasos[i].ini = pasos[i - 1].fin + 1;
  claros = $$('[data-tono]').map(e => [...abs(e), e.dataset.tono]);
  const pts = $$('.familia').flatMap(f => { const l = $$('.ficha', f), i0 = fichas.indexOf(l[0]), h = $('.pliega', f); return $('ul', f).classList.contains('cerrado') ? [[(abs(h)[0] + abs(h)[1]) / 2, i0]] : l.map((e, j) => [(abs(e)[0] + abs(e)[1]) / 2, i0 + j]); });
  fichasY = pts.map(p => p[0]); fichasI = pts.map(p => p[1]); plazosY = centros('.plazo'); planesY = centros('.plan');
  secs = $$('nav a').map(a => [a, abs($(a.getAttribute('href')))]); secs[0][1][1] = secs[1][1][0];       // Nosotros incluye a Esteban
  zona = [abs(metodo)[0], abs(detalle)[0] + vh * .6]; raiz.style.setProperty('--hor', Math.round(canvas.clientHeight * .44) + 'px');
  if (escena) { escena.est.libre = inicioT.offsetTop; escena.medir(); }
}
// Índice continuo del elemento que cruza la línea de lectura
const indice = (ys, y) => { if (y <= ys[0]) return 0; for (let i = 1; i < ys.length; i++) if (y < ys[i]) return i - 1 + (y - ys[i - 1]) / (ys[i] - ys[i - 1]); return ys.length - 1; };
const reposo = x => { const f = Math.floor(x); return f + suave((x - f - .25) / .5); };          // descansa sobre cada elemento

function barra() {
  const y = scrollY + 36, c = claros.find(([a, b, t]) => t !== 'oscuro' && y > a + muesca * .4 && y < b - muesca * .5), b = $('#barra'), abierto = menu.classList.contains('abierto');
  b.classList.toggle('tono-claro', !!c && !abierto); b.classList.toggle('tono-blanco', c?.[2] === 'blanco' && !abierto);
  b.classList.toggle('solida', abierto || scrollY > (claros[0]?.[0] ?? 1e9));
  const m = scrollY + vh * .5; secs.forEach(([a, [t, f]]) => m >= t && m < f ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
}

const lineas = $$('[data-lineas] p'), pr = $$('.promesa span'), inicio = $('.inicio'), inicioT = $('.inicio-t'), caos = $('.caos'), muro = $('.muro'), plazos = $$('.plazo'), haces = $$('.haz');
const avance = e => { const r = e.getBoundingClientRect(); return lim(-r.top / (r.height - vh)); };
const ver = (e, o, y) => { e.style.opacity = o; e.style.transform = calma.matches ? '' : `translate3d(0,${y}px,0)`; e.style.visibility = o < .01 ? 'hidden' : ''; };
const V = [[-1, .88]];
function textos() {
  if (raiz.classList.contains('sin-gl')) return;
  const h = avance(inicio), hs = suave((h - .1) / .22); ver(inicioT, 1 - hs, -hs * 90);
  const p = avance(caos); lineas.forEach((e, i) => { const [a, b] = V[i], en = suave((p - a) / .07), sa = suave((p - b) / .07); ver(e, en * (1 - sa), (1 - en) * 60 - sa * 60); });
  const q = avance(muro), a = suave(q / .08), b = suave((q - .36) / .1), c = suave((q - .5) / .12);
  ver(pr[0], a * (1 - b), (1 - a) * 80 - b * 80); ver(pr[1], c, (1 - c) * 80);
}
function lecturas() {
  const y = scrollY + vh * (movil ? .66 : .5);
  const f = indice(fichasY, y), p = indice(plazosY, y), l = indice(planesY, y);
  const marca = (es, i) => es.forEach((e, j) => e.classList.toggle('activa', j === i));
  marca(fichas, fichasI[Math.round(f)]); marca(plazos, Math.round(p));
  const rf = reposo(f), i0 = Math.floor(rf), a0 = fichasI[i0], a1 = fichasI[i0 + 1] ?? a0;       // con una familia cerrada el archivo salta directo a su primera ficha
  return { f: a0 + (a1 - a0) * (rf - i0), p: reposo(p), l: reposo(l) };
}

// Teléfono: desde el método hasta los planes el 3D va delante y un velo disuelve el texto antes de que lo toque
const cierre = $('#contacto'), retrato = $('.retrato-m'), foto = $('.retrato-m img'), velo = $('#velo'), metodo = $('#metodo'), detalle = $('.detalle');
let zona = [0, 0], v0 = -1;
function velar(k) {          // k: cuánto se ha deshecho ya el retrato
  const o = movil && scrollY < zona[1] ? (scrollY > zona[0] ? 1 : k) : 0;
  if (o !== v0) { v0 = o; raiz.classList.toggle('zona', o > 0); velo.style.opacity = o; }
}

/* ---------- Bucle ---------- */
let sy = scrollY, antes = 0, px = 0, py = 0, mx = 0, my = 0, L = { f: 0, p: 0, l: 0 }, pedir = false;
addEventListener('scroll', () => { if (!pedir) { pedir = true; requestAnimationFrame(() => { pedir = false; textos(); L = lecturas(); barra(); }); } }, { passive: true });
if (matchMedia('(hover:hover) and (pointer:fine)').matches) addEventListener('pointermove', e => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; }, { passive: true });

function cuadro(t) {
  requestAnimationFrame(cuadro);
  const dt = Math.min(.05, (t - antes) / 1000); antes = t;
  const quieto = calma.matches, k9 = quieto ? 1 : 1 - Math.exp(-dt * 8), k3 = 1 - Math.exp(-dt * 3.5), e = escena.est;
  sy += (scrollY - sy) * (Math.abs(scrollY - sy) > vh * 4 ? 1 : k9);
  if (claros.some(([a, b, m]) => scrollY > a + (m !== 'oscuro' ? muesca : 0) && scrollY + vh < b - (m !== 'oscuro' ? muesca : 0)) && Math.abs(scrollY - sy) < vh) { haces.forEach(h => h.style.opacity = 0); return; }
  if (!quieto) { e.t += dt; px += (mx - px) * k3; py += (my - py) * k3; e.px = px; e.py = py; }
  e.ficha += (L.f - e.ficha) * k9; e.plazo += (L.p - e.plazo) * k9; e.plan += (L.l - e.plan) * k9; e.torre += (torre - e.torre) * (quieto ? 1 : 1 - Math.exp(-dt * 5));
  e.sube = movil ? lim(-cierre.getBoundingClientRect().top / vh, 0, 1.5) : 0;
  const c = sy + vh / 2; let i = 0; while (i < pasos.length - 1 && c > pasos[i + 1].ini) i++;
  const A = pasos[i], B = pasos[Math.min(i + 1, pasos.length - 1)], q = lim((c - A.ini) / (A.fin - A.ini));
  let k = A === B ? 0 : lim((c - A.fin) / (B.ini - A.fin));
  if (quieto) { canvas.style.opacity = k > 0 && k < 1 ? Math.abs(k - .5) * 2 : 1; k = k < .5 ? 0 : 1; }
  if (A.f === 'marco' || B.f === 'marco') { const r = retrato.getBoundingClientRect(); e.marco = [r.left, r.top, r.width, r.height];
    foto.classList.toggle('ya', A.f === 'marco' && k < .02 && q > .4); }       // entra y sale completa, nunca queda a medias
  escena.pintar(A.f, quieto && A.f === 'logo' ? 0 : q, B.f, 0, k);
  velar(A.f === 'marco' ? lim(k / .2) : +(A.f !== 'logo' && A.f !== 'caos' && A.f !== 'muro'));
  const enCaos = A.f === 'caos' && k < .02, ps = enCaos ? escena.peligros(q) : null;
  haces.forEach((h, j) => { if (!ps || !ps[j]) { h.style.opacity = 0; return; } const [x, y, o] = ps[j], ancho = h.offsetWidth; if (movil) { h.style.opacity = o; h.style.transform = `translate(${lim(x - ancho / 2, 12, innerWidth - ancho - 12)}px,${y - 16}px)`; return; }
    const der = x + 40 + ancho < innerWidth;
    const sep = 34; h.classList.toggle('izq', !der);
    h.style.opacity = o; h.style.transform = `translate(${der ? x + sep : x - sep - ancho}px,${y}px)`; });
}

const canvas = $('#escena');
async function iniciar() {
  medir(); textos(); L = lecturas(); barra(); pintarSolicitud();
  try { const { crearEscena } = await import('./escena.js?v=8'); escena = crearEscena(canvas); medir(); Object.assign(escena.est, { ficha: L.f, plazo: L.p, plan: L.l }); sy = scrollY; requestAnimationFrame(cuadro); raiz.classList.add('gl'); }
  catch (err) { console.warn('VIGÍA: sin WebGL, se muestra la versión estática.', err); raiz.classList.add('sin-gl'); canvas.remove(); lineas.concat(pr, inicioT).forEach(e => e.removeAttribute('style')); medir(); }
  if (location.hash.length > 1 && $(location.hash)?.matches('main section')) { const d = $(location.hash); scrollTo({ top: d.getBoundingClientRect().top + scrollY + (d.dataset.tono ? muesca * .8 : 0), behavior: 'instant' }); }       // llegada desde las guías
  let r; new ResizeObserver(() => { clearTimeout(r); r = setTimeout(() => { medir(); textos(); L = lecturas(); barra(); }, 120); }).observe(document.body);
  canvas.addEventListener?.('webglcontextlost', e => { e.preventDefault(); location.reload(); }, { once: true });
}
iniciar();
