// Eventos para GoatCounter (visitas anónimas, sin cookies). Si no hay cuenta configurada en el generador, no hace nada
const cola = [], pag = location.pathname.replace(/^\/|\/$/g, '') || 'inicio';
const enviar = (n, t) => { if (window.goatcounter?.count) window.goatcounter.count({ path: n, title: t, event: true }); else if (document.querySelector('[data-goatcounter]')) cola.push([n, t]); };
document.querySelector('[data-goatcounter]')?.addEventListener('load', () => cola.splice(0).forEach(c => enviar(...c)));
addEventListener('vigia:medir', e => enviar(...e.detail));
document.addEventListener('click', e => {
  const a = e.target.closest('a,button'); if (!a) return; const h = a.getAttribute('href') || '';
  if (h.includes('wa.me')) enviar('whatsapp-' + (a.classList.contains('wa') ? 'flotante' : a.id === 'q-wa' ? 'prueba' : 'texto') + '-' + pag, 'WhatsApp desde ' + pag);
  else if (h.startsWith('tel:')) enviar('telefono', 'Llamar'); else if (h.startsWith('mailto:')) enviar('correo', 'Correo');
  else if (h.endsWith('#contacto')) enviar('cotizar-' + pag, 'Cotizar desde ' + pag);
  else if (a.matches('.agregar[aria-pressed=true]')) enviar('servicio-agregado', a.dataset.servicio);
  else if (a.matches('.elegir[aria-pressed=true]')) enviar('plan-elegido', a.dataset.plan);
});
document.addEventListener('play', e => enviar('video-visto', 'Video'), { capture: true, once: true });
// Hasta dónde llega la gente
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); enviar('llega-' + e.target.id, 'Llega a ' + e.target.id); } }), { rootMargin: '-45% 0px -45% 0px' });
document.querySelectorAll('main section[id]').forEach(s => io.observe(s));
