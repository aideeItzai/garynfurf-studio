(function () {
  const CFG = window.GF_CONFIG || {};
  const TOKEN_KEY = 'gf_client_token';
  const PHASES = ['Brief', 'Mockup', 'Ajustes', 'Stencil Listo', 'Aprobado'];
  let PORTAL_DATA = null;

  function esc(str) {
    return String(str ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function fmtMXN(n) {
    return '$' + Number(n || 0).toLocaleString('es-MX') + ' MXN';
  }

  async function apiPost(payload) {
    const api = String(CFG.API_URL || '').trim();
    if (!api) {
      throw new Error('Configura tu URL /exec de Apps Script en config.js para activar el Portal de Clientes.');
    }
    const res = await fetch(api, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    });
    return await res.json();
  }

  function showAlert(id, msg, type) {
    const el = document.getElementById(id);
    if (!el) return;
    el.className = 'alert' + (type === 'ok' ? ' alert-ok' : type === 'warn' ? ' alert-warn' : '');
    el.textContent = msg;
    el.classList.remove('hidden');
  }

  function hideAlert(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
  }

  function setLoggedInView(isLoggedIn) {
    document.getElementById('viewLogin').classList.toggle('hidden', isLoggedIn);
    document.getElementById('viewPortal').classList.toggle('hidden', !isLoggedIn);
    document.getElementById('btnLogout').classList.toggle('hidden', !isLoggedIn);
  }

  async function loadPortal() {
    const token = sessionStorage.getItem(TOKEN_KEY);
    if (!token) {
      setLoggedInView(false);
      return;
    }
    try {
      const data = await apiPost({ action: 'get_client_portal', token: token });
      if (!data.ok) {
        if (data.code === 'UNAUTHORIZED') {
          sessionStorage.removeItem(TOKEN_KEY);
          setLoggedInView(false);
          showAlert('loginAlert', data.error || 'Tu sesión expiró. Inicia sesión de nuevo.', 'warn');
          return;
        }
        throw new Error(data.error || 'Error cargando tu portal.');
      }
      PORTAL_DATA = data;
      renderPortal(data);
      setLoggedInView(true);
    } catch (err) {
      showAlert('loginAlert', err.message, 'error');
      setLoggedInView(false);
    }
  }

  function renderPortal(data) {
    const cli = data.cliente || {};
    document.getElementById('cliNombre').textContent = 'Hola, ' + (cli.nombre || 'Cliente');
    document.getElementById('cliMeta').textContent =
      `ID: ${cli.idCliente || '—'} · Relación: ${cli.tipo || '—'} · Zona: ${cli.zona || 'Por definir'}`;

    const expOk = String(cli.expedienteLegalFirmado || '').toLowerCase() === 'sí' || String(cli.expedienteLegalFirmado || '').toLowerCase() === 'si';
    document.getElementById('cliExpedienteBadge').innerHTML = expOk
      ? '<span class="badge badge-ok">✓ Expediente Sanitario y Consentimiento Firmado</span>'
      : '<span class="badge badge-warn">⚠ Expediente de Salud y Consentimiento Pendiente (se firma antes de tatuar)</span>';

    // Proyectos + Tracker de 4 Fases
    const pEl = document.getElementById('cliProyectos');
    const proyectos = data.proyectos || [];
    pEl.innerHTML = proyectos.length ? proyectos.map(p => {
      const curIdx = PHASES.findIndex(ph => ph.toLowerCase() === String(p.faseDiseno || '').toLowerCase());
      const stepsHtml = PHASES.map((ph, idx) => {
        const cls = idx < curIdx ? 'done' : idx === curIdx ? 'current' : '';
        return `<span class="phase-step ${cls}">${esc(ph)}</span>`;
      }).join('');
      return `
        <div class="chamfer-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
            <span class="badge badge-info">${esc(p.idProyecto)} · ${esc(p.vertical)}</span>
            <span class="badge badge-ok">${esc(p.estatus)}</span>
          </div>
          <h3 style="font-family:var(--font-display);font-size:24px;margin-bottom:6px;">${esc(p.concepto)}</h3>
          <p style="font-size:12.5px;color:var(--silver);">
            <strong>Zona:</strong> ${esc(p.zona || 'Por definir')} · <strong>Tamaño:</strong> ${esc(p.tamanoCm || '—')} cm<br/>
            <strong>Estilo:</strong> ${esc(p.estilo || '—')} · <strong>Sesiones est.:</strong> ${esc(p.sesionesRegistradas || 0)} / ${esc(p.sesionesEstimadas || 1)}
          </p>
          <div style="margin-top:12px;">
            <span style="font-size:10px;text-transform:uppercase;letter-spacing:1.2px;color:var(--arcane-gold);font-weight:700;">Progreso del Diseño</span>
            <div class="phase-track">${stepsHtml}</div>
          </div>
        </div>
      `;
    }).join('') : '<div class="chamfer-card">Aún no tienes proyectos registrados.</div>';

    // Sesiones + Pagos + Acciones (Reprogramar / Cancelar)
    const sEl = document.getElementById('cliSesiones');
    const sesiones = data.sesiones || [];
    sEl.innerHTML = sesiones.length ? sesiones.map(s => {
      const pct = s.costoFinalMXN > 0 ? Math.min(100, Math.round((s.totalPagadoMXN / s.costoFinalMXN) * 100)) : 100;
      const closed = ['realizada', 'cancelada'].includes(String(s.estatusCita || '').toLowerCase());
      const fechaClean = String(s.fecha || 'Por definir').slice(0, 10);
      return `
        <div class="chamfer-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;">
            <span style="font-family:var(--font-mono);font-size:12px;color:var(--arcane-gold);font-weight:700;">${esc(s.idSesion)} · Sesión #${esc(s.numSesion)}</span>
            <span class="badge ${closed ? 'badge-occ' : 'badge-ok'}">${esc(s.estatusCita)}</span>
          </div>
          <div style="font-family:var(--font-display);font-size:24px;margin-bottom:4px;">📅 ${esc(fechaClean)}</div>
          <p style="font-size:12.5px;color:var(--silver);margin-bottom:12px;">
            ${esc(s.horario)}<br/>
            <strong>Sede:</strong> ${esc(s.lugar || 'Por definir')} · <strong>Didi:</strong> ${esc(s.didi || '—')}<br/>
            <strong>Modalidad:</strong> ${esc(s.tarifa || '—')}
          </p>

          <div style="padding:10px 12px;background:#09080c;border:1px solid var(--ink-border);margin-bottom:14px;">
            <div style="display:flex;justify-content:space-between;font-size:12px;">
              <span>Total: <strong>${fmtMXN(s.costoFinalMXN)}</strong></span>
              <span>Pagado: <strong style="color:#6ee7b7;">${fmtMXN(s.totalPagadoMXN)}</strong></span>
            </div>
            <div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>
            <div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--silver);">
              <span>Anticipo 30%: ${fmtMXN(s.anticipoRequeridoMXN)}</span>
              <span>Saldo pendiente: <strong style="color:var(--bone);">${fmtMXN(s.saldoPendienteMXN)}</strong></span>
            </div>
            <div style="margin-top:6px;"><span class="badge ${s.estatusPago === 'Liquidado' ? 'badge-ok' : 'badge-warn'}">${esc(s.estatusPago)}</span></div>
          </div>

          ${!closed ? `
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button class="btn btn-ghost btn-sm" onclick="window.openChangeModal('${esc(s.idSesion)}','REPROGRAMAR')">🔄 Reprogramar</button>
              <button class="btn btn-scarlett btn-sm" onclick="window.openChangeModal('${esc(s.idSesion)}','CANCELAR')">✕ Cancelar Cita</button>
            </div>
          ` : `<div style="font-size:11.5px;color:var(--silver-muted);">Esta cita está cerrada y ya no admite cambios.</div>`}
        </div>
      `;
    }).join('') : '<div class="chamfer-card">No tienes sesiones registradas todavía.</div>';

    // Historial de pagos
    const payEl = document.getElementById('cliPagos');
    const pagos = data.pagos || [];
    payEl.innerHTML = pagos.length ? pagos.map(p => `
      <div style="padding:10px 0;border-bottom:1px solid var(--ink-border);display:flex;justify-content:space-between;gap:10px;">
        <div>
          <strong style="color:var(--bone);">${esc(p.concepto || p.categoria)}</strong><br/>
          <small>${esc(String(p.fecha || '').slice(0, 10))} · ${esc(p.metodo || '—')} · ${esc(p.idSesion)}</small>
        </div>
        <strong style="font-family:var(--font-mono);color:#6ee7b7;">${fmtMXN(p.montoMXN)}</strong>
      </div>
    `).join('') : '<p>Aún no hay abonos registrados en tu cuenta.</p>';

    // Promociones disponibles para el cliente
    const prEl = document.getElementById('cliPromos');
    const promos = data.promociones || [];
    prEl.innerHTML = promos.length ? promos.map(t => `
      <div style="padding:10px 0;border-bottom:1px solid var(--ink-border);">
        <div style="display:flex;justify-content:space-between;gap:8px;">
          <strong style="color:var(--bone);">${esc(t.modalidad)}</strong>
          <strong style="font-family:var(--font-mono);color:var(--arcane-gold);">${t.costoMXN > 0 ? fmtMXN(t.costoMXN) : 'A cotizar'}</strong>
        </div>
        <small>${esc(t.condiciones || t.incluye || '')}</small>
      </div>
    `).join('') : '<p>Consulta las tarifas vigentes en el escaparate.</p>';
  }

  // Modal Reprogramar / Cancelar
  window.openChangeModal = function (idSesion, tipo) {
    document.getElementById('chgSesionId').value = idSesion;
    document.getElementById('chgTipo').value = tipo;
    document.getElementById('chgMotivo').value = '';

    const isReprog = tipo === 'REPROGRAMAR';
    document.getElementById('modalTitle').textContent = isReprog ? '🔄 Reprogramar Cita ' + idSesion : '✕ Cancelar Cita ' + idSesion;
    document.getElementById('modalWarn').textContent = isReprog
      ? 'Política RN-03: solo se permite reprogramar con mínimo 48 horas de anticipación (máximo 1 cambio sujeto a disponibilidad).'
      : 'Política RN-02: al cancelar tu cita la fecha se libera de inmediato y el anticipo del 30% NO es reembolsable.';

    const wrap = document.getElementById('chgFechaWrap');
    wrap.classList.toggle('hidden', !isReprog);
    if (isReprog) {
      const sel = document.getElementById('chgNuevaFecha');
      const fechas = (PORTAL_DATA && PORTAL_DATA.fechasDisponibles) || [];
      sel.innerHTML = fechas.length
        ? fechas.map(f => `<option value="${esc(String(f.fecha).slice(0, 10))}">${esc(String(f.fecha).slice(0, 10))} · ${esc(f.dia)} (${esc(f.horario)})</option>`).join('')
        : '<option value="">Sin fechas disponibles por ahora</option>';
    }
    document.getElementById('changeModal').classList.remove('hidden');
  };

  function closeModal() {
    document.getElementById('changeModal').classList.add('hidden');
  }
  document.getElementById('btnCloseModal').addEventListener('click', closeModal);
  document.getElementById('btnCancelModal').addEventListener('click', closeModal);

  document.getElementById('changeForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btnConfirmChange');
    btn.disabled = true;
    btn.textContent = 'Procesando...';
    hideAlert('portalAlert');

    try {
      const res = await apiPost({
        action: 'client_request_change',
        token: sessionStorage.getItem(TOKEN_KEY),
        idSesion: document.getElementById('chgSesionId').value,
        tipoCambio: document.getElementById('chgTipo').value,
        nuevaFecha: document.getElementById('chgNuevaFecha').value,
        motivo: document.getElementById('chgMotivo').value
      });
      closeModal();
      if (!res.ok) {
        showAlert('portalAlert', res.error || 'No se pudo completar el cambio.', 'warn');
      } else {
        showAlert('portalAlert', res.mensaje || 'Cambio registrado correctamente.', 'ok');
        await loadPortal();
      }
    } catch (err) {
      closeModal();
      showAlert('portalAlert', err.message, 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Confirmar';
    }
  });

  // Login Submit
  document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    hideAlert('loginAlert');
    const btn = document.getElementById('btnLoginSubmit');
    btn.disabled = true;
    btn.textContent = 'Verificando...';

    try {
      const res = await apiPost({
        action: 'login',
        usuario: document.getElementById('inpUser').value.trim(),
        password: document.getElementById('inpPass').value.trim(),
        origen: 'Repo1_PortalClientes'
      });
      if (!res.ok) {
        showAlert('loginAlert', res.error || 'Credenciales incorrectas.', 'error');
        return;
      }
      if (res.rol !== 'CLIENTE' && res.rol !== 'ADMIN') {
        showAlert('loginAlert', 'Esta cuenta pertenece a Control Tower / Demo RH, no al Portal de Clientes.', 'warn');
        return;
      }
      sessionStorage.setItem(TOKEN_KEY, res.token);
      await loadPortal();
    } catch (err) {
      showAlert('loginAlert', err.message, 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = '🔑 Ingresar a Mi Espacio';
    }
  });

  // Logout
  document.getElementById('btnLogout').addEventListener('click', async () => {
    const token = sessionStorage.getItem(TOKEN_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    setLoggedInView(false);
    if (token && CFG.API_URL) {
      try { await apiPost({ action: 'logout', token }); } catch (_) {}
    }
  });

  loadPortal();
})();
