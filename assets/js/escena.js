// Escena 3D de VIGÍA: 360 láminas (una por grado) que se reordenan según el scroll.
// Cada función de FORMAS describe dónde va cada lámina; pagina.js decide cuál mostrar.
import * as T from '../vendor/three.min.js';

export const N = 360;
const { PI, sin, cos, abs, min, max, floor, ceil, round, sqrt } = Math;
const lim = (x, a = 0, b = 1) => min(b, max(a, x));
const suave = x => { x = lim(x); return x * x * (3 - 2 * x); };
const mez = (a, b, k) => a + (b - a) * k;

// Azar fijo: la composición es igual en cada visita
let semilla = 8348;
const azar = () => { semilla = (semilla * 16807) % 2147483647; return semilla / 2147483647; };
const R = Array.from({ length: 6 }, () => Float32Array.from({ length: N }, azar));

const GRAFITO = [.055, .055, .08], PLATA = [.60, .61, .66], MORADO = [.25, .03, 1];

// Matriz IPER: cada celda tiene tantas láminas como probabilidad x consecuencia (suman 225)
const celda = new Int16Array(N).fill(-1), nivel = new Int16Array(N), alto = [];
{ let i = 0;
  for (let p = 0; p < 5; p++) for (let c = 0; c < 5; c++) {
    const h = (p + 1) * (c + 1); alto.push(h);
    for (let n = 0; n < h; n++, i++) { celda[i] = p * 5 + c; nivel[i] = n; }
  } }
const desorden = [...Array(25).keys()];
for (let i = 24; i > 0; i--) { const j = floor(azar() * (i + 1)); [desorden[i], desorden[j]] = [desorden[j], desorden[i]]; }

// Ley Karin: 30 + 2 + 30 + 15 días = 77 láminas
const dia = i => i < 30 ? [i % 10, floor(i / 10), 0] : i < 32 ? [i - 30, 3.45, 1] : i < 62 ? [(i - 32) % 10, 4.9 + floor((i - 32) / 10), 2] : [(i - 62) % 10, 8.35 + floor((i - 62) / 10), 3];

export function crearEscena(canvas) {
  const gl = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  gl.toneMapping = T.NeutralToneMapping;
  gl.toneMappingExposure = 1;
  gl.setClearColor(0, 0);
  const escena = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .1, 120);

  // Estudio de luz: paneles blancos y un filo morado que se reflejan en el metal
  { const est = new T.Scene(), caja = new T.BoxGeometry(1, 1, 1);
    const panel = (color, f, p, s) => { const m = new T.Mesh(caja, new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(f) })); m.position.set(...p); m.scale.set(...s); est.add(m); };
    est.add(new T.Mesh(new T.BoxGeometry(40, 40, 40), new T.MeshBasicMaterial({ color: 0x15151d, side: T.BackSide })));
    panel(0xffffff, 9, [0, 15, 4], [16, .3, 7]);
    panel(0xffffff, 5, [-15, 5, 7], [.3, 12, 4]);
    panel(0xe6e9ff, 3.2, [9, 3, 17], [7, 9, .3]);
    panel(0xffffff, 1.6, [-6, -3, 18], [5, 14, .3]);
    panel(0x9040ff, 6, [16, -1, 1], [.3, 14, 5]);
    panel(0x9040ff, 3.5, [-9, -15, 4], [12, .3, 4]);
    const pm = new T.PMREMGenerator(gl); escena.environment = pm.fromScene(est, .03).texture; pm.dispose(); }

  const luz = new T.DirectionalLight(0xffffff, 1.6); luz.position.set(-5, 9, 8); escena.add(luz);

  // Grano de metal cepillado
  const grano = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    x.fillStyle = '#a0a0a0'; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++) { const v = 120 + azar() * 110; x.fillStyle = `rgba(${v},${v},${v},.22)`; x.fillRect(azar() * 256, azar() * 256, 8 + azar() * 46, 1); }
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; return t; })();

  // Lámina
  const rect = new T.Shape(); { const w = .5, h = .7, r = .035;
    rect.moveTo(-w + r, -h); rect.lineTo(w - r, -h); rect.quadraticCurveTo(w, -h, w, -h + r); rect.lineTo(w, h - r); rect.quadraticCurveTo(w, h, w - r, h);
    rect.lineTo(-w + r, h); rect.quadraticCurveTo(-w, h, -w, h - r); rect.lineTo(-w, -h + r); rect.quadraticCurveTo(-w, -h, -w + r, -h); }
  const geo = new T.ExtrudeGeometry(rect, { depth: .04, bevelEnabled: true, bevelSize: .008, bevelThickness: .01, bevelSegments: 1, curveSegments: 3 }); geo.translate(0, 0, -.02);
  const laminas = new T.InstancedMesh(geo, new T.MeshStandardMaterial({ metalness: .72, roughness: .5, roughnessMap: grano }), N);
  laminas.frustumCulled = false; laminas.instanceMatrix.setUsage(T.DynamicDrawUsage);
  laminas.setColorAt(0, new T.Color(1, 1, 1)); laminas.instanceColor.setUsage(T.DynamicDrawUsage);
  escena.add(laminas);

  // Isotipo, con la geometría exacta del manual de marca
  const logo = new T.Group(); escena.add(logo);
  { const K = 290, X = x => (x - 928) / K, Y = y => (670 - y) / K;
    const forma = d => { const s = new T.Shape(); for (const [c, ...a] of d) { const v = a.map((n, i) => i % 2 ? Y(n) : X(n)); c === 'M' ? s.moveTo(...v) : c === 'L' ? s.lineTo(...v) : c === 'Q' ? s.quadraticCurveTo(...v) : s.bezierCurveTo(...v); } return s; };
    const arco = new T.Shape(), a0 = Math.atan2(495, -320), a1 = Math.atan2(405, 440);
    arco.absarc(X(880), Y(645), 598 / K, a0, a1, true); arco.absarc(X(880), Y(645), 560 / K, a1, a0, false);
    const plata = new T.MeshStandardMaterial({ color: 0xd4d6de, metalness: .95, roughness: .52, roughnessMap: grano });
    const morado = new T.MeshStandardMaterial({ color: 0x8230ff, metalness: .5, roughness: .42, emissive: 0x5a10d0, emissiveIntensity: .55 });
    const pieza = (s, m, g, z = 0) => { const k = new T.Mesh(new T.ExtrudeGeometry(s, { depth: g, bevelEnabled: true, bevelSize: .022, bevelThickness: .03, bevelSegments: 3, curveSegments: 40 }), m); k.position.z = z - g / 2; logo.add(k); };
    pieza(forma([['M', 47, 66], ['L', 435, 66], ['Q', 458, 66, 472, 88], ['L', 1111, 1155], ['L', 1037, 1273], ['L', 814, 1273], ['L', 47, 66]]), plata, .5);
    pieza(forma([['M', 1452, 66], ['L', 1808, 66], ['L', 1666, 280], ['Q', 1440, 310, 1228, 390], ['L', 1420, 88], ['Q', 1433, 66, 1452, 66]]), morado, .5);
    pieza(forma([['M', 870, 656], ['C', 980, 520, 1120, 430, 1228, 392], ['C', 1340, 350, 1450, 325, 1560, 303], ['C', 1330, 370, 1110, 520, 938, 775], ['L', 870, 656]]), plata, .3, .04);
    pieza(forma([['M', 1640, 320], ['L', 1133, 1120], ['L', 1000, 880], ['C', 1150, 600, 1350, 400, 1640, 320]]), plata, .5);
    pieza(arco, morado, .1, -.12); }

  // Estado
  let W = 1, H = 1, asp = 1, movil = false, medioH = 1, medioW = 1, cols = 30, filas = 12;
  const est = { t: 0, px: 0, py: 0, ficha: 0, plazo: 0, plan: 0, torre: 35, sube: 0, marco: null, libre: 0 };
  const DIST = 15;

  const o = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, sx: 1, sy: 1, sz: 1, c: GRAFITO, c2: GRAFITO, m: 0, l: 1 };
  const pon = (x, y, z, rx, ry, rz, sx, sy, sz, c, l = 1, c2 = c, m = 0) => { o.x = x; o.y = y; o.z = z; o.rx = rx; o.ry = ry; o.rz = rz; o.sx = sx; o.sy = sy; o.sz = sz; o.c = c; o.l = l; o.c2 = c2; o.m = m; };
  const fuera = i => pon((R[0][i] - .5) * 9, -9 - R[1][i] * 3, (R[2][i] - .5) * 9, 0, R[3][i] * 6, 0, .001, .001, .001, GRAFITO);

  // Peligros ocultos en el piso de láminas: columna y fila de cada uno
  const PEL = () => movil ? [[14, 1], [15, 5], [13, 8]] : [[10, 4], [14, 8], [14, 2], [17, 10], [18, 4]];
  const barrido = q => mez(-16, 17, suave(q / .72));       // la mirada del vigía recorre el piso

  const matriz = (i, orden, altura, color) => {
    if (celda[i] < 0) return fuera(i);
    const c = orden ? celda[i] : desorden[celda[i]], a = 1.28;
    pon((c % 5 - 2) * a, nivel[i] * .165 * altura, (floor(c / 5) - 2) * -a, -PI / 2, 0, 0, 1.1, .786, 2.1, color, .75 + .25 * (nivel[i] % 2));
  };
  const critica = i => alto[celda[i]] >= 12;

  const FORMAS = {
    logo(i, q) {
      if (i > 55) return fuera(i);
      const z = -20 + R[2][i] * 26; let x = (R[0][i] - .5) * 30, y = (R[1][i] - .5) * 17;
      if (z > -2) x += x < 0 ? -4.5 : 4.5;
      if (x < -2 && y < 0 && z > -9) y += 8;               // despejar titular y botón
      const t = est.t * .08;
      pon(x * (movil ? .5 : 1), y, z + q * 9, R[3][i] * 6 + t * (R[4][i] - .5) * 3, R[4][i] * 6 + t, R[5][i] * 3, .8, .8, .8, GRAFITO, .7 + R[3][i] * .8);
    },
    // La operación diaria es un piso en orden; al pasar la mirada, los peligros se levantan
    caos(i, q) {
      const c = i % 30, f = floor(i / 30), x = (c - 14.5) * 1.12, z = 5 - f * 1.52, b = barrido(q), d = (x - b) / 2.6, luzB = Math.exp(-d * d);
      const j = PEL().findIndex(p => p[0] === c && p[1] === f), k = j < 0 ? 0 : suave((b - x + .6) / 2.2), lejos = 1 - .55 * f / 11;
      pon(x, k * 1.15 + luzB * .1, z, mez(-PI / 2, -.12, k), 0, 0, 1.03 + k * .25, 1.03 + k * .25, 1, GRAFITO, (1.5 + luzB * 2.2) * lejos + k, MORADO, k); if (k) o.l = mez(o.l, 1.7, k);
    },
    muro(i, q) {
      const n = cols * filas; if (i >= n) return fuera(i);
      const c = i % cols, f = floor(i / cols), w = medioW * 2.08 / cols, h = medioH * 2.08 / filas;
      const k = suave((q - .3 - (c / cols * .6 + (1 - f / filas) * .4) * .26) / .16);
      pon((c - (cols - 1) / 2) * w, (f - (filas - 1) / 2) * h, sin(k * PI) * 1.3, 0, k * PI, 0, w * .972, h / 1.4 * .985, 1, k > .5 ? MORADO : GRAFITO, k > .5 ? 1.5 : .8 + R[0][i] * .45);
    },
    // Retrato: un panel en V detrás de la foto y un marco de láminas que lo recorre. est.marco es el recuadro de la foto en pantalla
    marco(i, q) {
      const r = est.marco; if (!r) return fuera(i);
      const u = medioH * 2 / H, w = r[2] * u, h = r[3] * u, cx = (r[0] + r[2] / 2 - W / 2) * u, y0 = (H / 2 - r[1]) * u, v = w * .12, C = 12, F = 12;
      if (i < C * F) {
        const c = i % C, f = floor(i / C), a = w / C, b = (h - v) / F, x = (c - (C - 1) / 2) * a, k = suave((q - .24 - (c / C * .5 + (1 - f / F) * .5) * .16) / .13);
        const baja = v * (1 - abs(x) / (w / 2)), brillo = Math.exp(-(((x / w + .5 + f / F * .5) - (est.t * .16 % 2.6 - .5)) ** 2) / .03);
        return pon(cx + x, y0 - baja - (F - f - .5) * b, sin(k * PI) * .8, 0, k * PI, 0, a * .965, b / 1.4 * .965, 1, k > .5 ? MORADO : GRAFITO, k > .5 ? .8 + .3 * (1 - f / F) * .5 + brillo * .7 : 1.1 + R[0][i] * .4);
      }
      // contorno: dos lados rectos y dos quiebres en V
      const n = N - C * F, g = w * .045, X = w / 2 + g, T = y0 + g * 1.15, V = v * (1 + 2 * g / w), P = h - v + g * 2.3, L = Math.hypot(X, V), total = 2 * P + 4 * L;
      const j = i - C * F; let s = j / n * total, x, y, an; const pend = Math.atan2(V, X);
      if (s < L) { x = -X + s / L * X; y = T - s / L * V; an = PI / 2 - pend; } else if ((s -= L) < L) { x = s / L * X; y = T - V + s / L * V; an = PI / 2 + pend; }
      else if ((s -= L) < P) { x = X; y = T - s; an = 0; } else if ((s -= P) < L) { x = X - s / L * X; y = T - P - s / L * V; an = -PI / 2 - pend; }
      else if ((s -= L) < L) { x = -s / L * X; y = T - P - V + s / L * V; an = -PI / 2 + pend; } else { s -= L; x = -X; y = T - P + s; an = PI; }
      const nace = suave((q - .1 - j / n * .3) / .1), luzM = ((j / n - est.t * .06) % 1 + 1) % 1, b = suave(1 - luzM * 6), t = w * .034;
      pon(cx + x, y, 0, 0, 1.0, an, t * 1.5 * nace + .001, total / n * .5 * nace + .001, .8, PLATA, .95 + b * .5, MORADO, b);
    },
    previa(i, q) { matriz(i, false, .12 + .88 * suave(q * 1.6), GRAFITO); o.l *= 1.5 + R[0][i] * .5; },
    diagnostico(i, q) {
      matriz(i, false, 1, GRAFITO); if (celda[i] < 0) return;
      const pasa = suave((q * 9.5 - 4 - o.x) / .7); o.c2 = critica(i) ? MORADO : PLATA; o.m = pasa; o.l = mez(1.6, critica(i) ? 1.5 : .9, pasa) * (.8 + .2 * (nivel[i] % 2));
    },
    propuesta(i) { matriz(i, true, 1, PLATA); if (celda[i] >= 0 && critica(i)) { o.c = o.c2 = MORADO; o.l *= 1.6; } },
    implementacion(i, q) {
      matriz(i, true, 1, PLATA); if (celda[i] < 0) return;
      const h = alto[celda[i]], queda = ceil(h * .22), k = suave((q * 1.5 - .1 - (1 - nivel[i] / 25) * .75) / .3);
      if (critica(i)) { o.c = MORADO; o.c2 = PLATA; o.m = suave(q * 1.6 - .6); o.l *= mez(1.6, 1, o.m); }
      if (nivel[i] >= queda) { o.y += k * 4.5; o.x += k * (R[0][i] - .5) * 3; o.z += k * (R[1][i] - .5) * 3; o.ry = k * 2; const s = 1 - suave((k - .35) / .65); o.sx *= s; o.sy *= s; o.sz *= s; }
    },
    mejora(i, q) {
      const m = i % 40 === 39;
      pon((R[0][i] - .5) * .05 + (m ? .12 : 0), -1.4 + i * .0118, (R[1][i] - .5) * .05, -PI / 2, 0, (R[2][i] - .5) * .025, 3.1, 3.1, .17, m ? MORADO : PLATA, m ? 1.6 : .8 + R[3][i] * .25);
    },
    archivo(i) {
      const rel = i - (est.ficha * 12 + 6), k = (i - 6) / 12, titular = Number.isInteger(k), sube = titular ? suave(1 - abs(est.ficha - k) * 1.5) : 0;
      const s = rel < -17 ? .001 : 1, abre = Math.sign(rel) * suave(abs(rel) / 7) * .6;
      pon((R[0][i] - .5) * .03, -.6 + (titular ? .2 : 0) + sube * 1.35 - (rel < 0 ? suave((-rel - 7) / 10) * 9 : 0), -rel * .085 - abre, rel < 0 ? .34 : -.13, 0, 0, 2.5 * s + .001, 2.5 * s + .001, .8, titular ? PLATA : GRAFITO, titular ? .85 : 1.1 + R[1][i] * .8, MORADO, sube);
      if (sube) o.l = mez(o.l, 1.7, sube);
    },
    dias(i) {
      if (i > 76) return fuera(i);
      const [c, f, g] = dia(i), a = est.plazo;
      const tramo = g === 0 ? (i < 1 ? 0 : i < 3 ? 1 : 2) : g + 2;                  // a qué plazo pertenece este día
      const listo = suave(a - tramo + 1 - (g ? 0 : i / 30 * .25)), sobre = suave(1 - max(0, a - (g === 0 ? 2 : g + 2)) * 1.4) * listo;
      pon((c - 4.5) * .74, 3.75 - f * .74, sobre * .55 + sin(listo * PI) * .5, 0, listo * PI, 0, .65, .464, 1.2, GRAFITO, mez(1.7, 1, listo), listo < .5 ? GRAFITO : PLATA, listo);
      if (sobre > 0) { const r = sobre; o.c = [mez(o.c2[0], MORADO[0], r), mez(o.c2[1], MORADO[1], r), mez(o.c2[2], MORADO[2], r)]; o.c2 = o.c; o.l = mez(o.l, 1.6, r); }
    },
    torres(i, q, neutro) {
      const g = i < 25 ? 0 : i < 60 ? 1 : i < 110 ? 2 : -1; if (g < 0) return fuera(i);
      const n = i - [0, 25, 60][g], act = neutro ? 0 : suave(1 - abs(est.plan - g) * 1.3);
      pon((g - 1) * 2.75, -3 + n * .128, act * .7, -PI / 2, 0, n * .012 * act, 2, 1.43, 1.55, PLATA, .62 + .3 * (n % 2), MORADO, act); o.l += act * .7;
    },
    cotiza(i) {
      const v = suave(est.torre - i); if (v <= 0 && i > 105) return fuera(i);
      pon(0, -3.4 + i * .076 + (1 - v) * 2.5, 0, -PI / 2, 0, i * .012, 2.7 * v + .001, 1.93 * v + .001, .92, PLATA, .62 + .3 * (i % 2), MORADO, i % 10 === 9 ? 1 : 0); if (i % 10 === 9) o.l = 1.7;
    },
    cierre(i, q) {
      // 360 láminas, 360 grados
      const a = i * PI / 180, k = suave(q * 1.7), r = mez(.4, 3.25, k), e = movil ? .36 : 1, giro = a + (1 - k) * 1.4;
      const barr = ((i / 360 - est.t * .05) % 1 + 1) % 1, b = suave(1 - barr * 5);
      pon(cos(giro) * r * e, sin(giro) * r * e, -.6 + sin(a * 3) * .12, 0, 1.15, giro, .8 * e, .42 * e, .8, GRAFITO, 1.5 + b * .4, i % 90 === 0 ? PLATA : MORADO, i % 90 === 0 ? 1 : b);
    },
  };
  FORMAS.archivo0 = FORMAS.archivo; FORMAS.dias0 = FORMAS.dias; FORMAS.torres0 = (i, q) => FORMAS.torres(i, q, true);

  // Encuadre por forma: ángulo, elevación, distancia, altura de mira, desplazamiento en pantalla
  const orb = (a, e, d, y = 0, ox = .23, extra = {}) => ({ a, e, d: movil ? d * 1.75 : d, y, ox: movil ? 0 : ox, oy: movil ? .23 : 0, logo: null, ...extra });
  // En teléfono: cuánto se aleja (z) y se sube (s) cada figura para caber entre la barra y el texto
  const tel = (v, z, s = 0) => { if (movil) { v.d *= z; v.oy += s; } return v; };
  const VISTA = {
    logo(q) { if (movil) q = lim((q - .24) / .76);      // quieto mientras se lee el título
      const k = q * q * (3 - 2 * q), hueco = (est.libre - 76) / H, e = movil ? lim(.56 * hueco / .33, .26, .62) : 1;      // en teléfono cabe entre la barra y el título
      return orb(0, 0, movil ? DIST / 1.75 : DIST, 0, mez(.24, 0, suave(q * 1.4)), { oy: movil ? mez(.5 - (est.libre + 60) / 2 / H, 0, suave(q * 1.4)) : 0, logo: { x: k * .1 * e, y: -k * 1.35 * e, z: k * 16.5, ry: (1 - k) * (-.36 + est.px * .22), rx: (1 - k) * (.04 + est.py * .12), s: e * .92 } }); },
    caos: q => orb(-.16 + q * .32, .36, movil ? 9.5 : 15.5, 0, 0, { oy: movil ? -.1 : -.17 }),
    muro: () => orb(0, 0, movil ? DIST / 1.75 : DIST, 0, 0, { oy: 0 }),
    marco: () => orb(0, 0, movil ? DIST / 1.75 : DIST, 0, 0, { oy: 0 }),
    previa: q => tel(orb(.5 + q * .15, .5, 18.5, 1.2), 1.24),
    diagnostico: q => tel(orb(.65 + q * .1, .44, 18, 1.4), 1.24),
    propuesta: q => tel(orb(.72 + q * .12, .4, 19, 1.3, .22), 1.1, .012),
    implementacion: q => tel(orb(.84 + q * .25, .42, 18.5, 1.2, .22), 1.13, .005),
    mejora: q => tel(orb(.5 + q * .35, .3, 13.5, .5), 1.32),
    archivo0: q => tel(orb(.62 - q * .1, .34, 16, .2, .22), 1.18),
    archivo: () => tel(orb(.5, .26, 12.5, .55, .25), 1.3, .01),
    dias0: q => tel(orb(-.62 + q * .2, .08, movil ? 21 : 19.5, .25, .23), 1.18),
    dias: () => tel(orb(-.36 + est.plazo * .03, .05, movil ? 20.5 : 18.5, .3, .245), 1.2),
    torres0: q => tel(orb(-.3 - q * .2, .22, 19, .2, .24), 1.24, .02),
    torres: () => tel(orb(mez(-.55, .25, est.plan / 2), .2, 18.5, .3, .265), 1.27, .028),
    cotiza: () => tel(orb(.6, .22, mez(12.5, 17, est.torre / 100), mez(-2.6, .3, est.torre / 100), .24), 1.08, .018),
    cierre(q) { const e = movil ? .23 : .6; return orb(0, 0, movil ? DIST / 1.75 : DIST, 0, .262, { oy: movil ? .23 + est.sube : .035, logo: { x: 0, y: -.05, z: mez(-22, 0, suave(q * 1.7)), ry: est.px * .25 + sin(est.t * .4) * .06, rx: est.py * .12, s: e } }); },
  };

  function medir() {
    W = canvas.clientWidth; H = canvas.clientHeight; asp = W / H; movil = W <= 820;
    gl.setPixelRatio(min(devicePixelRatio || 1, movil ? 2 : 1.75)); gl.setSize(W, H, false);
    medioH = DIST * Math.tan(16 * PI / 180); medioW = medioH * asp;
    filas = floor(sqrt(.72 * N / asp)); cols = ceil(asp * filas / .72);
    while (cols * filas > N) cols--;
  }

  const A = { p: new T.Vector3, q: new T.Quaternion, s: new T.Vector3 }, B = { p: new T.Vector3, q: new T.Quaternion, s: new T.Vector3 };
  // Formas que son la misma figura: entre ellas nada se desarma
  const FAMILIA = { previa: 'matriz', diagnostico: 'matriz', propuesta: 'orden', implementacion: 'orden' }, fam = n => FAMILIA[n] || n.replace('0', '');
  const eu = new T.Euler, M = new T.Matrix4, v3 = new T.Vector3, ca = [0, 0, 0], cb = [0, 0, 0];
  const toma = (d, c) => { d.p.set(o.x, o.y, o.z); d.q.setFromEuler(eu.set(o.rx, o.ry, o.rz)); d.s.set(o.sx, o.sy, o.sz); for (let j = 0; j < 3; j++) c[j] = mez(o.c[j], o.c2[j], o.m) * o.l; };

  // a, b: nombres de forma; qa, qb: avance dentro de cada una; k: transición entre ambas
  function pintar(a, qa, b, qb, k) {
    const col = laminas.instanceColor.array, igual = fam(a) === fam(b);
    for (let i = 0; i < N; i++) {
      const ki = k <= 0 ? 0 : k >= 1 ? 1 : igual ? suave(k) : suave(k * 1.5 - i / N * .5);       // relevo en fila, no al azar
      if (ki < 1) { FORMAS[a](i, qa); toma(A, ca); }
      if (ki > 0) { FORMAS[b](i, qb); toma(B, cb); }
      const F = ki >= 1 ? B : A;
      if (ki > 0 && ki < 1) { const arco = igual ? 0 : sin(ki * PI);
        // Las que sobran se recogen en su sitio y las nuevas nacen en el suyo: solo viaja lo que se transforma
        if (B.s.x < .01) A.s.multiplyScalar(1 - suave(ki * 2.2));
        else if (A.s.x < .01) { A.p.copy(B.p); A.q.copy(B.q); A.s.copy(B.s).multiplyScalar(suave(ki * 2.2 - 1.2)); }
        else { A.p.lerp(B.p, ki); A.p.y += .9 * arco; A.p.z += 1.1 * arco; A.q.slerp(B.q, ki); A.s.lerp(B.s, ki); }
        for (let j = 0; j < 3; j++) ca[j] = mez(ca[j], cb[j], ki); }
      M.compose(F.p, F.q, F.s); laminas.setMatrixAt(i, M);
      const c = F === B ? cb : ca; col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2];
    }
    laminas.instanceMatrix.needsUpdate = laminas.instanceColor.needsUpdate = true;

    const va = VISTA[a](qa), vb = VISTA[b](qb), s = suave(k), m = n => mez(va[n], vb[n], s);
    const an = m('a') + est.px * .05, el = m('e') + est.py * .03, d = m('d'), y = m('y');
    cam.position.set(sin(an) * cos(el) * d, y + sin(el) * d, cos(an) * cos(el) * d); cam.lookAt(0, y, 0);
    cam.aspect = asp; cam.setViewOffset(W, H, -m('ox') * W, m('oy') * H, W, H);

    const L = va.logo && k < 1 ? va.logo : vb.logo && k >= 1 ? vb.logo : null;
    logo.visible = !!L && L.z < DIST - .3;
    if (L) { const salida = va.logo ? s * 6 : -(1 - s) * 30; logo.position.set(L.x, L.y, L.z + (va.logo && vb.logo ? 0 : salida)); logo.rotation.set(L.rx, L.ry, 0); logo.scale.setScalar(L.s); if (logo.position.z > DIST - .3) logo.visible = false; }

    gl.render(escena, cam);
  }

  // Posición en pantalla de los peligros ya descubiertos
  function peligros(q) {
    return PEL().map(([c, f]) => { FORMAS.caos(f * 30 + c, q); const m = o.m; v3.set(o.x + (movil ? 0 : .7), o.y + (movil ? 1 : .3), o.z).project(cam); return [(v3.x * .5 + .5) * W, (-v3.y * .5 + .5) * H, suave((m - .6) / .4) * (1 - suave((q - .9) / .08))]; });
  }
  medir();
  return { est, medir, pintar, peligros };
}
