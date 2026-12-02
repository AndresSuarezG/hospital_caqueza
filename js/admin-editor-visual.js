/**
 * admin-editor-visual.js
 * Reemplaza las cajas de "HTML permitido" del panel admin por un editor visual
 * (negrita, cursiva, listas...). El usuario ya no ve etiquetas como <li> o <strong>.
 *
 * Se carga DESPUÉS del script principal de admin.html:
 *   <script src="../js/admin-editor-visual.js"></script>   (justo antes de </body>)
 */
(function () {

  // ---------- Estilos del editor ----------
  const css = `
    .rte-toolbar{display:flex;gap:4px;margin-bottom:6px;flex-wrap:wrap}
    .rte-btn{border:1px solid #cfd8dc;background:#fff;border-radius:6px;padding:6px 11px;cursor:pointer;font-size:.9rem;color:#37474f}
    .rte-btn:hover{background:#e3f2fd;border-color:#1565C0;color:#1565C0}
    .rte-editor{min-height:170px;max-height:360px;overflow:auto;border:1px solid #cfd8dc;border-radius:8px;
      padding:10px 12px;background:#fff;line-height:1.55;font-size:.95rem;outline:none}
    .rte-editor:focus{border-color:#1565C0;box-shadow:0 0 0 3px rgba(21,101,192,.15)}
    .rte-editor ul,.rte-editor ol{margin:.4rem 0 .4rem 1.4rem}
    .rte-editor p{margin:0 0 .6rem}
    .rte-single{min-height:70px}
    .rte-editor img{max-width:100%;height:auto;border-radius:8px;display:block;margin:.5rem 0}`;
  const st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  // ---------- Utilidades ----------
  function cambiarTag(n, tag) {
    const nuevo = document.createElement(tag);
    while (n.firstChild) nuevo.appendChild(n.firstChild);
    n.replaceWith(nuevo);
  }

  /** Limpia el HTML que genera el navegador para que quede igual al del resto de la plataforma */
  function limpiarHTML(html) {
    const doc = new DOMParser().parseFromString('<div id="r">' + html + '</div>', 'text/html');
    const root = doc.getElementById('r');
    root.querySelectorAll('b').forEach(n => cambiarTag(n, 'strong'));
    root.querySelectorAll('i:not([class])').forEach(n => cambiarTag(n, 'em'));
    root.querySelectorAll('font, span:not([class])').forEach(n => n.replaceWith(...Array.from(n.childNodes)));
    root.querySelectorAll('ul:not([class]), ol:not([class])').forEach(n => { n.className = 'screen-list'; });
    root.querySelectorAll('p:empty').forEach(n => n.remove());
    return root.innerHTML.trim();
  }

  const escHTML = s => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  /** "[b]texto[/b]" -> HTML con <strong> (para mostrar en el editor del certificado) */
  const certAHtml = t => escHTML(t).replace(/\[b\]/g, '<strong>').replace(/\[\/b\]/g, '</strong>');

  /** HTML del editor -> "[b]texto[/b]" (formato que usa certificado.html) */
  function htmlACert(ed) {
    const c = ed.cloneNode(true);
    c.querySelectorAll('strong,b').forEach(n => n.replaceWith('[b]' + n.textContent + '[/b]'));
    return c.textContent.replace(/\s+/g, ' ').trim();
  }


  // ---------- Pegar imágenes (Ctrl+V) → se suben a Supabase Storage ----------
  const BUCKET_IMG = 'modulos-img';
  const IMG_ESTILO = 'max-width:100%;height:auto;border-radius:8px;margin:.5rem 0';

  /** Reduce la imagen (máx. 1100 px de ancho) y la pasa a JPEG para que pese poco */
  async function prepararImagen(file) {
    if (file.type === 'image/gif') return file;
    try {
      const bmp = await createImageBitmap(file);
      const k = Math.min(1, 1100 / bmp.width);
      const c = document.createElement('canvas');
      c.width = Math.round(bmp.width * k);
      c.height = Math.round(bmp.height * k);
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(bmp, 0, 0, c.width, c.height);
      const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.85));
      return blob || file;
    } catch (_) { return file; }
  }

  /** Sube la imagen al bucket público y devuelve su URL */
  async function subirImagen(file, carpeta) {
    const blob = await prepararImagen(file);
    if (blob.size > 2 * 1024 * 1024) throw new Error('La imagen pesa más de 2 MB.');
    const ext = (blob.type.split('/')[1] || 'jpg').replace('jpeg', 'jpg');
    const nombre = (carpeta ? carpeta + '/' : '') + Date.now() + '_' + Math.random().toString(36).slice(2, 8) + '.' + ext;
    const base = SGSST_CFG.url.replace(/\/+$/, '');
    const res = await fetch(base + '/storage/v1/object/' + BUCKET_IMG + '/' + nombre, {
      method: 'POST',
      headers: { apikey: SGSST_CFG.key, 'Content-Type': blob.type, 'x-upsert': 'false' },
      body: blob
    });
    if (!res.ok) {
      let m = '';
      try { const j = await res.json(); m = j.message || j.error || ''; } catch (_) {}
      throw new Error(m || ('HTTP ' + res.status));
    }
    return base + '/storage/v1/object/public/' + BUCKET_IMG + '/' + nombre;
  }

  window.subirImagenSupabase = subirImagen;   // la usa también la firma del certificado

  /** Inserta una imagen pegada en la posición del cursor */
  async function insertarImagenPegada(ed, file) {
    const id = 'up_' + Math.random().toString(36).slice(2, 8);
    document.execCommand('insertHTML', false,
      '<span id="' + id + '" data-subiendo="1" style="color:#78909c">⏳ Subiendo imagen…</span>');
    const marca = ed.querySelector('#' + id);
    try {
      const url = await subirImagen(file);
      const img = document.createElement('img');
      img.src = url;
      img.alt = 'Imagen';
      img.setAttribute('style', IMG_ESTILO);
      if (marca) marca.replaceWith(img);
    } catch (e) {
      if (marca) marca.remove();
      alert('No se pudo subir la imagen: ' + e.message);
    }
  }

  // ---------- Convertir las cajas de texto en editores visuales ----------
  function botones(lista) {
    const defs = {
      bold:                { i: 'fa-bold',      t: 'Negrita' },
      italic:              { i: 'fa-italic',    t: 'Cursiva' },
      insertUnorderedList: { i: 'fa-list-ul',   t: 'Lista con viñetas' },
      insertOrderedList:   { i: 'fa-list-ol',   t: 'Lista numerada' },
      removeFormat:        { i: 'fa-eraser',    t: 'Quitar formato' }
    };
    return lista.map(c =>
      `<button type="button" class="rte-btn" data-cmd="${c}" title="${defs[c].t}"><i class="fas ${defs[c].i}"></i></button>`
    ).join('');
  }

  function convertir(id, etiqueta, botonesLista, ayuda, simple) {
    const ta = document.getElementById(id);
    if (!ta) return;
    const grupo = ta.closest('.form-group');
    grupo.innerHTML =
      `<label class="form-label">${etiqueta}</label>
       <div class="rte-toolbar">${botones(botonesLista)}</div>
       <div id="${id}" class="rte-editor${simple ? ' rte-single' : ''}" contenteditable="true"></div>
       <small class="text-muted">${ayuda}</small>`;
  }

  function iniciarEditores() {
    convertir('edit-pant-contenido', 'Contenido',
      ['bold', 'italic', 'insertUnorderedList', 'insertOrderedList', 'removeFormat'],
      'Escribe normalmente. Selecciona un texto y usa los botones para negrita, cursiva o listas. Puedes pegar imágenes con Ctrl+V.', false);

    convertir('new-apart-contenido', 'Contenido',
      ['bold', 'italic', 'insertUnorderedList', 'insertOrderedList', 'removeFormat'],
      'Escribe normalmente. Selecciona un texto y usa los botones para negrita, cursiva o listas. Puedes pegar imágenes con Ctrl+V.', false);

    convertir('ce-cuerpo', 'Texto del cuerpo',
      ['bold'],
      'Selecciona el texto que quieras resaltar y pulsa el botón <strong>B</strong> para ponerlo en negrita.', true);

    try { document.execCommand('defaultParagraphSeparator', false, 'p'); } catch (_) {}

    document.querySelectorAll('.rte-btn').forEach(b => {
      b.addEventListener('mousedown', e => e.preventDefault());       // no perder la selección
      b.addEventListener('click', () => {
        const ed = b.closest('.form-group').querySelector('.rte-editor');
        ed.focus();
        document.execCommand(b.dataset.cmd, false, null);
      });
    });

    document.querySelectorAll('.rte-editor').forEach(ed => {
      // Pegar siempre como texto simple (evita traer formatos raros de Word o páginas web)
      ed.addEventListener('paste', e => {
        e.preventDefault();
        const cd = e.clipboardData || window.clipboardData;
        const imagenes = Array.from((cd && cd.files) || []).filter(f => f.type.startsWith('image/'));
        if (imagenes.length && !ed.classList.contains('rte-single')) {
          imagenes.forEach(f => insertarImagenPegada(ed, f));      // Ctrl+V con imagen
          return;
        }
        document.execCommand('insertText', false, cd.getData('text/plain'));
      });
      // El texto del certificado es de un solo párrafo
      if (ed.classList.contains('rte-single')) {
        ed.addEventListener('keydown', e => { if (e.key === 'Enter') e.preventDefault(); });
      }
    });
  }

  iniciarEditores();

  // ====================================================================
  //  Funciones del panel que ahora leen/escriben desde el editor visual
  // ====================================================================

  window.abrirEditarPantalla = function (modId, pantIdx) {
    const mod = DB.getModuloById(modId);
    const pant = mod.pantallas[pantIdx];
    document.getElementById('edit-mod-id').value = modId;
    document.getElementById('edit-pant-idx').value = pantIdx;
    document.getElementById('edit-pant-titulo').value = pant.titulo;
    document.getElementById('edit-pant-contenido').innerHTML = pant.contenido || '';
    document.getElementById('edit-pant-icono').value = pant.icono || '';
    document.getElementById('modal-editar-pantalla').classList.add('active');
  };

  window.guardarPantalla = function () {
    if (document.querySelector('#edit-pant-contenido [data-subiendo]')) {
      alert('Espera a que termine de subir la imagen y vuelve a guardar.');
      return;
    }
    const modId = document.getElementById('edit-mod-id').value;
    const pantIdx = parseInt(document.getElementById('edit-pant-idx').value);
    const mod = DB.getModuloById(modId);
    const pantallas = [...mod.pantallas];
    const edCont = document.getElementById('edit-pant-contenido');
    if (!document.getElementById('edit-pant-titulo').value.trim()) { alert('Escribe el título de la pantalla.'); return; }
    if (!edCont.textContent.trim() && !edCont.querySelector('img')) { alert('La pantalla no puede quedar sin contenido.'); return; }
    pantallas[pantIdx] = {
      ...pantallas[pantIdx],
      titulo: document.getElementById('edit-pant-titulo').value.trim(),
      contenido: limpiarHTML(edCont.innerHTML),
      icono: document.getElementById('edit-pant-icono').value.trim()
    };
    DB.actualizarModulo(modId, { pantallas });   // guarda también en Supabase
    closeModal('modal-editar-pantalla');
    renderModulosEdit();
    showToast('<i class="fas fa-circle-check"></i> Pantalla actualizada correctamente.');
  };

  // Agregar nuevo apartado (también con editor visual)
  window.abrirAgregarApartado = function (modId) {
    document.getElementById('new-apart-mod-id').value = modId;
    document.getElementById('new-apart-titulo').value = '';
    document.getElementById('new-apart-contenido').innerHTML = '';
    document.getElementById('new-apart-icono').value = '';
    document.getElementById('modal-agregar-apartado').classList.add('active');
    setTimeout(() => document.getElementById('new-apart-titulo').focus(), 50);
  };

  window.guardarNuevoApartado = function () {
    const ed = document.getElementById('new-apart-contenido');
    if (ed.querySelector('[data-subiendo]')) {
      alert('Espera a que termine de subir la imagen y vuelve a guardar.');
      return;
    }
    const modId = document.getElementById('new-apart-mod-id').value;
    const titulo = document.getElementById('new-apart-titulo').value.trim();
    const contenido = limpiarHTML(ed.innerHTML);
    const icono = document.getElementById('new-apart-icono').value.trim();

    if (!titulo) {
      alert('Por favor ingresa un título para el apartado.');
      document.getElementById('new-apart-titulo').focus();
      return;
    }
    if (!ed.textContent.trim() && !ed.querySelector('img')) {
      alert('Por favor ingresa contenido para el apartado.');
      ed.focus();
      return;
    }

    const mod = DB.getModuloById(modId);
    DB.actualizarModulo(modId, { pantallas: [...mod.pantallas, { titulo, contenido, icono: icono || '📋' }] });   // guarda también en Supabase
    closeModal('modal-agregar-apartado');
    renderModulosEdit();
    showToast('<i class="fas fa-plus"></i> Apartado agregado correctamente.');
  };

  // Preguntas: los textos con comillas ya no rompen los campos
  window.abrirEditarPregunta = function (modId, pregIdx) {
    const mod = DB.getModuloById(modId);
    const preg = mod.preguntas[pregIdx];
    document.getElementById('edit-preg-mod-id').value = modId;
    document.getElementById('edit-preg-idx').value = pregIdx;
    document.getElementById('edit-preg-texto').value = preg.texto;
    document.getElementById('edit-preg-correcta').value = preg.correcta;
    document.getElementById('edit-preg-retro').value = preg.retroalimentacion || '';

    const cont = document.getElementById('edit-opciones-container');
    cont.innerHTML = '';
    for (let oi = 0; oi < 4; oi++) {
      const g = document.createElement('div');
      g.className = 'form-group';
      g.innerHTML = `<label class="form-label">Opción ${String.fromCharCode(65 + oi)}</label>
                     <input type="text" id="edit-op-${oi}" class="form-control" />`;
      cont.appendChild(g);
      g.querySelector('input').value = (preg.opciones && preg.opciones[oi]) || '';
    }
    document.getElementById('modal-editar-pregunta').classList.add('active');
  };

  // Certificado
  window.initCertConfig = function () {
    const cfg = getCertConfig();
    document.getElementById('ce-titulo').value = cfg.titulo;
    document.getElementById('ce-subtitulo').value = cfg.subtitulo;
    document.getElementById('ce-institucion').value = cfg.institucion;
    document.getElementById('ce-cuerpo').innerHTML = certAHtml(cfg.textoCuerpo);
    document.getElementById('ce-vigencia').value = cfg.vigencia;
    document.getElementById('ce-horas').value = cfg.horas;
    document.getElementById('ce-firma-nombre').value = cfg.firmaNombre;
    document.getElementById('ce-firma-cargo').value = cfg.firmaCargo;
    document.getElementById('ce-firma-entidad').value = cfg.firmaEntidad;
    document.getElementById('ce-prefijo').value = cfg.prefijoCodigo;
    if (typeof cargarFirmaExistenteEnAdmin === 'function') cargarFirmaExistenteEnAdmin();
    prepararVistaPreviaCert();
    window.renderCertPreview(cfg);
  };

  window.guardarCertConfig = function () {
    const v = id => document.getElementById(id).value.trim();
    const cfg = {
      ...JSON.parse(localStorage.getItem(CERT_CONFIG_KEY) || '{}'),   // conserva la imagen de la firma
      titulo:        v('ce-titulo')        || CERT_DEFAULTS.titulo,
      subtitulo:     v('ce-subtitulo')     || CERT_DEFAULTS.subtitulo,
      institucion:   v('ce-institucion')   || CERT_DEFAULTS.institucion,
      textoCuerpo:   htmlACert(document.getElementById('ce-cuerpo')) || CERT_DEFAULTS.textoCuerpo,
      vigencia:      v('ce-vigencia')      || CERT_DEFAULTS.vigencia,
      horas:         v('ce-horas')         || CERT_DEFAULTS.horas,
      firmaNombre:   v('ce-firma-nombre')  || CERT_DEFAULTS.firmaNombre,
      firmaCargo:    v('ce-firma-cargo')   || CERT_DEFAULTS.firmaCargo,
      firmaEntidad:  v('ce-firma-entidad') || CERT_DEFAULTS.firmaEntidad,
      prefijoCodigo: v('ce-prefijo')       || CERT_DEFAULTS.prefijoCodigo
    };
    localStorage.setItem(CERT_CONFIG_KEY, JSON.stringify(cfg));
    if (window.SupabaseAPI) window.SupabaseAPI.saveCertConfig(cfg);   // guarda en Supabase
    renderCertPreview(cfg);
    const al = document.getElementById('cert-config-alert');
    al.innerHTML = '<i class="fas fa-circle-check"></i> Configuración guardada. Los nuevos certificados usarán estos datos.';
    al.style.display = 'flex';
    setTimeout(() => { al.style.display = 'none'; }, 4000);
  };


  // ───────────────────────── Vista previa del certificado ─────────────────────────
  // Lee los campos del formulario tal como están ahora (aunque no se hayan guardado)
  function leerCertFormulario() {
    const v = id => (document.getElementById(id) ? document.getElementById(id).value.trim() : '');
    const guardada = JSON.parse(localStorage.getItem(CERT_CONFIG_KEY) || '{}');
    return {
      ...guardada,   // conserva la imagen de la firma
      titulo:        v('ce-titulo')        || CERT_DEFAULTS.titulo,
      subtitulo:     v('ce-subtitulo')     || CERT_DEFAULTS.subtitulo,
      institucion:   v('ce-institucion')   || CERT_DEFAULTS.institucion,
      textoCuerpo:   htmlACert(document.getElementById('ce-cuerpo')) || CERT_DEFAULTS.textoCuerpo,
      vigencia:      v('ce-vigencia')      || CERT_DEFAULTS.vigencia,
      horas:         v('ce-horas')         || CERT_DEFAULTS.horas,
      firmaNombre:   v('ce-firma-nombre')  || CERT_DEFAULTS.firmaNombre,
      firmaCargo:    v('ce-firma-cargo')   || CERT_DEFAULTS.firmaCargo,
      firmaEntidad:  v('ce-firma-entidad') || CERT_DEFAULTS.firmaEntidad,
      prefijoCodigo: v('ce-prefijo')       || CERT_DEFAULTS.prefijoCodigo
    };
  }
  window.leerCertFormulario = leerCertFormulario;

  function tipoVistaPrevia() {
    const sel = document.getElementById('cert-preview-tipo');
    return sel ? sel.value : 'Inducción';
  }
  function aplicarTipoCert(texto, tipo) {
    return String(texto || '').replace(/(?:re)?inducci[oó]n/gi, m =>
      m.charAt(0) === m.charAt(0).toLowerCase() ? tipo.toLowerCase() : tipo);
  }

  // Miniatura del certificado (reemplaza a la de admin.html): usa los campos actuales,
  // muestra la firma subida y permite ver el título como Inducción o Reinducción.
  window.renderCertPreview = function (cfg) {
    const box = document.getElementById('cert-preview-mini');
    if (!box) return;
    cfg = cfg || leerCertFormulario();
    const tipo = tipoVistaPrevia();
    const ano = new Date().getFullYear();
    const e = escHTML;
    let titulo = String(cfg.titulo || '');
    titulo = /(?:re)?inducci[oó]n/i.test(titulo) ? aplicarTipoCert(titulo, tipo) : (tipo + ' ' + titulo).trim();
    const cuerpo = e(aplicarTipoCert(cfg.textoCuerpo, tipo)).replace(/\[b\]/g, '<strong>').replace(/\[\/b\]/g, '</strong>');
    const firmaImg = cfg.firmaImagenUrl
      ? `<img src="${e(cfg.firmaImagenUrl)}" alt="Firma" style="max-width:90px;max-height:38px;object-fit:contain;display:block;margin:0 auto 2px" />` : '';
    box.innerHTML = `
      <div class="cert-mini-box">
        <div class="cert-mini-stripe">
          <img src="../img/logo_sst.jpg" alt="SST" class="cert-mini-logo" />
          <div>
            <div class="cert-mini-inst">${e(cfg.institucion)}</div>
            <div class="cert-mini-sub">Cundinamarca – Colombia</div>
          </div>
        </div>
        <div class="cert-mini-body">
          <div class="cert-mini-label">CERTIFICADO DE APROBACIÓN</div>
          <div class="cert-mini-title">${e(/\b(19|20)\d{2}\b/.test(titulo) ? titulo : titulo + ' ' + ano)}</div>
          <div class="cert-mini-subtitle">${e(cfg.subtitulo)}</div>
          <div class="cert-mini-certifica">La institución certifica que:</div>
          <div class="cert-mini-nombre">[ Nombre del participante ]</div>
          <div class="cert-mini-cuerpo">
            con documento N.° [doc], cargo [cargo], área [área],<br>${cuerpo} <strong>${e(tipo)}</strong>.
          </div>
          <div class="cert-mini-info">
            <span><i class="fas fa-calendar"></i> Fecha de emisión</span>
            <span><i class="fas fa-stopwatch"></i> ${e(cfg.vigencia)}</span>
            <span><i class="fas fa-clock"></i> ${e(cfg.horas)}</span>
          </div>
          <div class="cert-mini-firma">
            ${firmaImg}
            <div class="cert-mini-firma-linea"></div>
            <div class="cert-mini-firma-txt">${e(cfg.firmaNombre)}</div>
            <div class="cert-mini-firma-cargo">${e(cfg.firmaCargo)}</div>
          </div>
          <div class="cert-mini-codigo">${e(cfg.prefijoCodigo)}XXXXXXXX</div>
        </div>
      </div>`;
  };

  function refrescarVistaPrevia() { window.renderCertPreview(leerCertFormulario()); }

  // Abre el certificado completo con datos de ejemplo y lo que hay ahora en el formulario
  window.abrirCertificadoCompleto = function () {
    try {
      localStorage.setItem('sgsstdb_cert_draft', JSON.stringify({ cfg: leerCertFormulario(), tipo: tipoVistaPrevia() }));
    } catch (err) { /* sin almacenamiento: se verá lo ya guardado */ }
    const w = window.open('certificado.html?preview=1', '_blank');   // sin noopener: la nueva pestaña hereda la sesión
    if (!w) window.location.href = 'certificado.html?preview=1';     // ventanas emergentes bloqueadas
  };

  let vistaPreviaLista = false;
  function prepararVistaPreviaCert() {
    if (vistaPreviaLista) return;
    vistaPreviaLista = true;
    // Selector Inducción / Reinducción
    const mini = document.getElementById('cert-preview-mini');
    if (mini && !document.getElementById('cert-preview-tipo')) {
      const fila = document.createElement('div');
      fila.className = 'form-group';
      fila.innerHTML = `<label class="form-label" for="cert-preview-tipo">Ver como</label>
        <select id="cert-preview-tipo" class="form-control">
          <option value="Inducción">Inducción (nuevo ingreso)</option>
          <option value="Reinducción">Reinducción</option>
        </select>`;
      mini.parentNode.insertBefore(fila, mini);
      document.getElementById('cert-preview-tipo').addEventListener('change', refrescarVistaPrevia);
    }
    // El enlace antiguo no funcionaba para el admin: ahora es un botón
    const viejo = document.querySelector('a[href="certificado.html"]');
    if (viejo) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = viejo.className;
      b.innerHTML = '<i class="fas fa-up-right-from-square"></i> Ver certificado completo';
      b.addEventListener('click', window.abrirCertificadoCompleto);
      viejo.replaceWith(b);
    }
    // Vista previa en vivo mientras el admin escribe
    ['ce-titulo','ce-subtitulo','ce-institucion','ce-cuerpo','ce-vigencia','ce-horas',
     'ce-firma-nombre','ce-firma-cargo','ce-firma-entidad','ce-prefijo'].forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      ['input','keyup','change'].forEach(ev => el.addEventListener(ev, refrescarVistaPrevia));
    });
    // Al subir o quitar la firma también se actualiza
    if (typeof window.cargarFirmaExistenteEnAdmin === 'function') {
      const orig = window.cargarFirmaExistenteEnAdmin;
      window.cargarFirmaExistenteEnAdmin = function () { orig.apply(this, arguments); refrescarVistaPrevia(); };
    }
    if (typeof window.eliminarFirmaAdmin === 'function') {
      const origDel = window.eliminarFirmaAdmin;
      window.eliminarFirmaAdmin = async function () { await origDel.apply(this, arguments); refrescarVistaPrevia(); };
    }
  }

})();
