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
    .rte-single{min-height:70px}`;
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
    `
    <label class="form-label">${etiqueta}</label>
    
    <div class="rte-toolbar">
        ${botones(botonesLista)}
    
        ${id === 'edit-pant-contenido'
          ? `<button
                type="button"
                class="rte-btn"
                onclick="insertarImagenModulo()">
                🖼 Imagen
             </button>`
          : ''}
    </div>
    
    <div id="${id}"
         class="rte-editor${simple ? ' rte-single' : ''}"
         contenteditable="true"></div>
    
    <small class="text-muted">${ayuda}</small>
    `;
  }

  function iniciarEditores() {
    convertir('edit-pant-contenido', 'Contenido',
      ['bold', 'italic', 'insertUnorderedList', 'insertOrderedList', 'removeFormat'],
      'Escribe normalmente. Selecciona un texto y usa los botones para negrita, cursiva o listas.', false);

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
      ed.addEventListener('paste', async (e) => {
      
          const items = e.clipboardData?.items;
      
          if (!items) return;
      
          for (const item of items) {
      
              if (item.type.startsWith('image/')) {
      
                  e.preventDefault();
      
                  const file = item.getAsFile();
      
                  try {
      
                      const resultado =
                          await FileUploadManager.cargarArchivo(
                              file,
                              'imagen',
                              { cargadoPor: 'admin' }
                          );
      
                      if (!resultado.ok) {
                          alert('Error cargando imagen');
                          return;
                      }
      
                      document.execCommand(
                          'insertHTML',
                          false,
                          `<p><img src="${resultado.url}"
                           style="max-width:100%;border-radius:8px"></p>`
                      );
      
                  } catch (err) {
      
                      console.error(err);
                      alert('Error cargando imagen');
      
                  }
      
                  return;
              }
          }
      
          e.preventDefault();
      
          const texto =
              e.clipboardData.getData('text/plain');
      
          document.execCommand(
              'insertText',
              false,
              texto
          );
      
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
    const modId = document.getElementById('edit-mod-id').value;
    const pantIdx = parseInt(document.getElementById('edit-pant-idx').value);
    const mod = DB.getModuloById(modId);
    const pantallas = [...mod.pantallas];
    pantallas[pantIdx] = {
      ...pantallas[pantIdx],
      titulo: document.getElementById('edit-pant-titulo').value.trim(),
      contenido: limpiarHTML(document.getElementById('edit-pant-contenido').innerHTML),
      icono: document.getElementById('edit-pant-icono').value.trim()
    };
    DB.actualizarModulo(modId, { pantallas });   // guarda también en Supabase
    closeModal('modal-editar-pantalla');
    renderModulosEdit();
    showToast('<i class="fas fa-circle-check"></i> Pantalla actualizada correctamente.');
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
    renderCertPreview(cfg);
  };

  window.guardarCertConfig = function () {
    const v = id => document.getElementById(id).value.trim();
    const cfg = {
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
window.insertarImagenModulo = async function () {

    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';

    input.onchange = async (e) => {

        const file = e.target.files[0];

        if (!file) return;

        try {

            const resultado = await FileUploadManager.cargarArchivo(
                file,
                'imagen',
                {
                    cargadoPor: 'admin'
                }
            );

            if (!resultado.ok) {
                alert('Error cargando imagen');
                return;
            }

            const editor =
            document.getElementById('edit-pant-contenido');

            editor.innerHTML += `
            <p>
                <img
                    src="${resultado.url}"
                    style="max-width:100%;border-radius:10px;margin:15px 0;"
                >
            </p>
            `;

        } catch (error) {

            console.error(error);
            alert('Error cargando imagen');

        }
    };

    input.click();
};
})();
