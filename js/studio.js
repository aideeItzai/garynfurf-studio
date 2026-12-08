(function () {
  const CFG = window.GF_CONFIG || {};
  let ALL_DATES = [];
  let ACTIVE_MONTH = '';

  // Fallback local sanitizado (solo se usa si aún no configuras API_URL en config.js)
  const FALLBACK_PUBLIC = {
    ok: true,
    reglas: [
      { id: 'REG-01', parametro: 'Duración máxima por sesión', valor: '6 horas continuas', detalle: 'Si el tatuaje dura menos de 6 hrs NO aplica reembolso de tiempo. Si excede 6 hrs, el tiempo adicional se cobra proporcional a otra sesión (el precio final puede variar).' },
      { id: 'REG-04', parametro: 'Anticipo obligatorio', valor: '30% no reembolsable', detalle: 'Requisito obligatorio para bloquear fecha e iniciar diseño personalizado. El 70% restante se liquida el día de la sesión.' },
      { id: 'REG-05', parametro: 'Reprogramaciones', valor: 'Mínimo 48 horas de aviso', detalle: 'Máximo 1 reprogramación sujeta a disponibilidad. Cancelaciones o cambios fuera de plazo pierden el anticipo.' },
      { id: 'REG-06', parametro: 'Tolerancia de retraso', valor: '20 minutos', detalle: 'Retrasos mayores afectan el bloque de 6 horas o requieren reprogramación.' },
      { id: 'REG-10', parametro: 'Traslados a domicilio', valor: 'Cliente cubre Didi ida y vuelta', detalle: 'En sesiones en domicilio del cliente, el cliente cubre el transporte ida y vuelta y condiciones limpias de trabajo.' },
      { id: 'REG-11', parametro: 'Insumos incluidos', valor: 'Anestesia, parche y pomada', detalle: 'Todas las sesiones incluyen anestesia tópica (si aplica), parche dérmico curativo y pomada post-cuidado.' },
      { id: 'REG-12', parametro: 'Expediente previo sanitario', valor: 'INE + Consentimiento + Salud', detalle: 'Obligatorio firmar consentimiento informado, declaración de estado de salud y anexo de servicio a domicilio (si aplica) antes de tatuar.' }
    ],
    tarifas: [
      { id: 'TAR-03', vertical: 'Tatuaje', modalidad: 'Sesión Estándar — Negro (6 hrs)', costoMXN: 1200, anticipoMXN: 360, saldoMXN: 840, incluye: 'Anestesia, parche, pomada', condiciones: 'Negro / Blackwork / Línea. Máx. 6 hrs; sin reembolso si dura menos; excedente proporcional.' },
      { id: 'TAR-04', vertical: 'Tatuaje', modalidad: 'Sesión Estándar — Color (6 hrs)', costoMXN: 2500, anticipoMXN: 750, saldoMXN: 1750, incluye: 'Anestesia, parche, pomada', condiciones: 'Color / Realismo Color. Máx. 6 hrs; sin reembolso si dura menos; excedente proporcional.' },
      { id: 'TAR-07', vertical: 'Arte Visual / Ilustración', modalidad: 'Ilustración Digital & 国画', costoMXN: 0, anticipoMXN: 0, saldoMXN: 0, incluye: 'Archivo alta resolución + boceto', condiciones: 'Cotización personalizada según complejidad y licencia de uso (50% anticipo).' }
    ],
    fechas: [
      { mes: '2026-12', fecha: '2026-12-12', dia: 'Sábado', horario: 'Después de 2:00 p.m. · Sesión máx. 6 hrs', disponible: true, etiqueta: 'DISPONIBLE' },
      { mes: '2026-12', fecha: '2026-12-13', dia: 'Domingo', horario: '8:00 a.m. a 7:00 p.m. · Sesión máx. 6 hrs', disponible: true, etiqueta: 'DISPONIBLE' },
      { mes: '2027-01', fecha: '2027-01-02', dia: 'Sábado', horario: 'Después de 2:00 p.m. · Sesión máx. 6 hrs', disponible: false, etiqueta: 'OCUPADO' },
      { mes: '2027-01', fecha: '2027-01-09', dia: 'Sábado', horario: 'Después de 2:00 p.m. · Sesión máx. 6 hrs', disponible: true, etiqueta: 'DISPONIBLE' },
      { mes: '2027-01', fecha: '2027-01-10', dia: 'Domingo', horario: '8:00 a.m. a 7:00 p.m. · Sesión máx. 6 hrs', disponible: true, etiqueta: 'DISPONIBLE' }
    ]
  };

  function esc(str) {
    return String(str ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function waUrl(msg) {
    const phone = String(CFG.WHATSAPP_PHONE || '').replace(/\D/g, '');
    return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
  }

  function fmtMXN(n) {
    return '$' + Number(n || 0).toLocaleString('es-MX') + ' MXN';
  }

  function monthLabel(ym) {
    const names = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
    const parts = String(ym || '').split('-');
    const idx = Number(parts[1]) - 1;
    return (names[idx] || ym) + ' ' + (parts[0] || '');
  }

  // ── 1. Galería ────────────────────────────────────────────────────────────
  function renderGallery(cat) {
    const grid = document.getElementById('galleryGrid');
    const items = (CFG.GALERIA || []).filter(g => cat === 'todos' || g.categoria === cat);
    if (!items.length) {
      grid.innerHTML = '<div class="chamfer-card">Próximamente nuevas piezas en esta categoría.</div>';
      return;
    }
    grid.innerHTML = items.map(g => `
      <article class="art-card">
        <div class="art-thumb">
          ${g.imagen
            ? `<img src="${esc(g.imagen)}" alt="${esc(g.titulo)}" loading="lazy" />`
            : `<span class="art-thumb-kanji">${esc(g.kanji || '艺')}</span>`}
          <span class="art-thumb-badge">${esc(g.etiqueta)}</span>
        </div>
        <div class="art-body">
          <h3>${esc(g.titulo)}</h3>
          <p>${esc(g.detalle)}</p>
        </div>
      </article>
    `).join('');
  }

  document.querySelectorAll('#galleryFilters .filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#galleryFilters .filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderGallery(btn.dataset.cat);
    });
  });

  // ── 2. Tarifas y Reglas ───────────────────────────────────────────────────
  function renderPricingAndRules(data) {
    const pGrid = document.getElementById('pricingGrid');
    const tarifas = (data.tarifas || []).filter(t => t.modalidad);

    pGrid.innerHTML = tarifas.map(t => {
      const hasPrice = Number(t.costoMXN) > 0;
      const featured = String(t.id) === 'TAR-04' || String(t.id) === 'TAR-03';
      const msg = hasPrice
        ? `Hola GarynFurf, me interesa cotizar "${t.modalidad}" (${fmtMXN(t.costoMXN)} por sesión de hasta 6 hrs). Ya leí las reglas de anticipo del 30% no reembolsable y excedente proporcional.`
        : `Hola GarynFurf, quiero cotizar el servicio "${t.modalidad}".`;

      return `
        <div class="price-card ${featured ? 'featured' : ''}">
          <div>
            <div class="price-vertical">${esc(t.vertical)}</div>
            <h3 class="price-title">${esc(t.modalidad)}</h3>
            <div class="price-amount">
              ${hasPrice ? `${fmtMXN(t.costoMXN)} <small>/ sesión máx. 6 hrs</small>` : `A cotizar <small>· proyecto custom</small>`}
            </div>
            <div class="price-split">
              ${hasPrice
                ? `<strong>Anticipo obligatorio (30%):</strong> ${fmtMXN(t.anticipoMXN)} (no reembolsable) · <strong>Saldo día cita (70%):</strong> ${fmtMXN(t.saldoMXN)}`
                : `<strong>Anticipo requerido:</strong> ${Math.round((Number(t.anticipoPorcentaje) || 0.5) * 100)}% al aprobar cotización.`}
            </div>
            <p class="price-meta">
              <strong>Incluye:</strong> ${esc(t.incluye || 'Según cotización')}<br/>
              ${esc(t.condiciones || '')}
            </p>
          </div>
          <a href="${waUrl(msg)}" target="_blank" rel="noopener" class="btn ${featured ? 'btn-scarlett' : 'btn-ghost'}" style="width:100%;">
            💬 Cotizar esta modalidad
          </a>
        </div>
      `;
    }).join('');

    const rGrid = document.getElementById('rulesGrid');
    const reglas = data.reglas || [];
    rGrid.innerHTML = reglas.map(r => `
      <div class="rule-item">
        <strong>${esc(r.parametro)}</strong>
        <span>${esc(r.valor)}</span>
        <p>${esc(r.detalle)}</p>
      </div>
    `).join('');
  }

  // ── 3. Agenda de Fines de Semana ──────────────────────────────────────────
  function renderDates() {
    const grid = document.getElementById('datesGrid');
    const filtered = ALL_DATES.filter(d => d.mes === ACTIVE_MONTH);
    if (!filtered.length) {
      grid.innerHTML = '<div class="chamfer-card">No hay fechas publicadas para este mes.</div>';
      return;
    }

    grid.innerHTML = filtered.map(d => {
      const cleanDate = String(d.fecha || '').slice(0, 10);
      const dayNum = cleanDate.split('-')[2] || '--';
      const isSab = String(d.dia || '').toLowerCase().includes('sáb') || String(d.dia || '').toLowerCase().includes('sab');
      const cnDay = isSab ? '六' : '日';
      const msg = `Hola GarynFurf, quiero apartar/cotizar para el ${d.dia} ${cleanDate} (${d.horario}). Ya leí las reglas: sesión máx. 6 hrs, anticipo 30% no reembolsable para iniciar diseño y aviso de 48 hrs para reprogramar.`;

      return `
        <div class="date-card ${d.disponible ? 'available' : 'occupied'}">
          <div class="date-top">
            <div style="display:flex;align-items:center;gap:14px;">
              <div class="date-num">${esc(dayNum)}</div>
              <div>
                <div class="date-day">${esc(d.dia)} <span style="font-family:var(--font-cn);color:var(--arcane-gold);font-size:18px;margin-left:4px;">${cnDay}</span></div>
                <div class="date-hours">${esc(d.horario)}</div>
              </div>
            </div>
            ${d.disponible
              ? '<span class="badge badge-ok">DISPONIBLE</span>'
              : '<span class="cn-seal" title="Ocupado / 满">满</span>'}
          </div>
          ${d.disponible
            ? `<a href="${waUrl(msg)}" target="_blank" rel="noopener" class="btn btn-scarlett btn-sm" style="width:100%;">🔥 Apartar ${esc(cleanDate)}</a>`
            : `<div style="font-size:11px;color:#fda4af;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;">Fecha ocupada o bloqueada</div>`}
        </div>
      `;
    }).join('');
  }

  function initAgenda(fechas) {
    ALL_DATES = (fechas || []).map(f => ({
      ...f,
      fecha: String(f.fecha || '').slice(0, 10),
      mes: String(f.mes || String(f.fecha || '').slice(0, 7)).slice(0, 7)
    }));

    const months = [...new Set(ALL_DATES.map(d => d.mes))].filter(Boolean);
    const tabs = document.getElementById('monthTabs');
    if (!months.length) {
      tabs.innerHTML = '';
      document.getElementById('datesGrid').innerHTML = '<div class="chamfer-card">Próximamente apertura de agenda.</div>';
      return;
    }

    ACTIVE_MONTH = months[0];
    tabs.innerHTML = months.map((m, idx) => `
      <button class="filter-btn ${idx === 0 ? 'active' : ''}" data-month="${esc(m)}">${esc(monthLabel(m))}</button>
    `).join('');

    tabs.querySelectorAll('button').forEach(btn => {
      btn.addEventListener('click', () => {
        tabs.querySelectorAll('button').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        ACTIVE_MONTH = btn.dataset.month;
        renderDates();
      });
    });

    renderDates();
  }

  // ── 4. Dinámicas, Redes & CTAs ────────────────────────────────────────────
  function initStaticContent() {
    renderGallery('todos');
    document.getElementById('heroWaBtn').href = waUrl('Hola GarynFurf, quiero cotizar un tatuaje / pieza de arte. Ya vi tus tarifas y reglas de sesión de hasta 6 hrs.');
    document.getElementById('b2bWaBtn').href = waUrl('Hola GarynFurf, me interesa tu asesoría B2B de Sitio Web + Sistema UCA para mi estudio de tatuajes.');

    const din = CFG.DINAMICA_ACTIVA || {};
    if (din.habilitada) {
      document.getElementById('dinEtiqueta').textContent = din.etiqueta || 'DINÁMICA';
      document.getElementById('dinTitulo').textContent = din.titulo || '';
      document.getElementById('dinDesc').textContent = din.descripcion || '';
      const dBtn = document.getElementById('dinBtn');
      dBtn.textContent = '🔥 ' + (din.ctaTexto || 'Participar');
      dBtn.href = waUrl(din.ctaMensaje || 'Hola GarynFurf, quiero información sobre la dinámica vigente.');
    } else {
      document.getElementById('dinamicaCard').classList.add('hidden');
    }

    const socialEl = document.getElementById('socialLinks');
    const soc = CFG.SOCIAL || {};
    const links = [];
    if (soc.instagram) links.push(`<a href="${esc(soc.instagram)}" target="_blank" rel="noopener" style="color:var(--bone);text-decoration:none;font-weight:700;">Instagram</a>`);
    if (soc.tiktok) links.push(`<a href="${esc(soc.tiktok)}" target="_blank" rel="noopener" style="color:var(--bone);text-decoration:none;font-weight:700;">TikTok</a>`);
    if (soc.behance) links.push(`<a href="${esc(soc.behance)}" target="_blank" rel="noopener" style="color:var(--bone);text-decoration:none;font-weight:700;">Behance</a>`);
    links.push(`<a href="${waUrl('Hola GarynFurf!')}" target="_blank" rel="noopener" style="color:var(--scarlett-bright);text-decoration:none;font-weight:700;">WhatsApp</a>`);
    socialEl.innerHTML = links.join(' · ');
  }

  // ── 5. Carga desde Apps Script JSON API ───────────────────────────────────
  async function loadPublicData() {
    const api = String(CFG.API_URL || '').trim();
    if (!api) {
      document.getElementById('localPreviewBar').classList.remove('hidden');
      renderPricingAndRules(FALLBACK_PUBLIC);
      initAgenda(FALLBACK_PUBLIC.fechas);
      return;
    }

    try {
      const res = await fetch(api + (api.includes('?') ? '&' : '?') + 'action=public', { method: 'GET' });
      const data = await res.json();
      if (!data || !data.ok) throw new Error((data && data.error) || 'Respuesta inválida de UCA');
      renderPricingAndRules(data);
      initAgenda(data.fechas);
    } catch (err) {
      console.error('Error cargando API pública:', err);
      document.getElementById('localPreviewBar').classList.remove('hidden');
      document.getElementById('localPreviewBar').innerHTML = '⚠️ No se pudo conectar en vivo con la API (' + esc(err.message) + '). Mostrando vista de respaldo.';
      renderPricingAndRules(FALLBACK_PUBLIC);
      initAgenda(FALLBACK_PUBLIC.fechas);
    }
  }

  initStaticContent();
  loadPublicData();
})();
