/**
 * file-upload.js
 * Sistema de carga de archivos (imágenes, presentaciones, firmas)
 * Maneja upload a servidor + registro en BD
 */

const FileUploadManager = {
  
  // Configuración
  CONFIG: {
    MAX_SIZE_MB: 10,                           // Máximo 10 MB
    MAX_SIZE_BYTES: 10 * 1024 * 1024,
    ALLOWED_TYPES: {
      imagen: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
      presentacion: ['application/pdf', 'application/vnd.ms-powerpoint', 
                     'application/vnd.openxmlformats-officedocument.presentationml.presentation'],
      firma: ['image/jpeg', 'image/png', 'image/gif']
    },
    UPLOAD_ENDPOINT: '/api/upload',  // Endpoint backend (si existe)
    SUPABASE_BUCKET: 'hospital-caqueza-files'  // Bucket en Supabase Storage
  },

  /**
   * Valida un archivo antes de cargar
   * @param {File} file - Archivo a validar
   * @param {string} tipoEsperado - 'imagen', 'presentacion', 'firma'
   * @returns {Object} { valido: boolean, error?: string }
   */
  validarArchivo(file, tipoEsperado) {
    if (!file) {
      return { valido: false, error: 'No se seleccionó archivo' };
    }

    // Validar tamaño
    if (file.size > this.CONFIG.MAX_SIZE_BYTES) {
      return { 
        valido: false, 
        error: `Archivo muy grande. Máximo ${this.CONFIG.MAX_SIZE_MB}MB` 
      };
    }

    // Validar tipo MIME
    const tiposPermitidos = this.CONFIG.ALLOWED_TYPES[tipoEsperado];
    if (!tiposPermitidos || !tiposPermitidos.includes(file.type)) {
      return { 
        valido: false, 
        error: `Tipo de archivo no permitido. Tipos válidos: ${tiposPermitidos?.join(', ')}` 
      };
    }

    // Validar extensión
    const extension = file.name.split('.').pop().toLowerCase();
    const extensionesPermitidas = this._getExtensiones(tipoEsperado);
    if (!extensionesPermitidas.includes(extension)) {
      return { 
        valido: false, 
        error: `Extensión no permitida: .${extension}` 
      };
    }

    return { valido: true };
  },

  /**
   * Obtiene extensiones permitidas para un tipo
   */
  _getExtensiones(tipo) {
    const extensiones = {
      imagen: ['jpg', 'jpeg', 'png', 'gif', 'webp'],
      presentacion: ['pdf', 'ppt', 'pptx'],
      firma: ['jpg', 'jpeg', 'png', 'gif']
    };
    return extensiones[tipo] || [];
  },

  /**
   * Genera nombre único para guardar el archivo
   * @param {string} nombreOriginal - Nombre del archivo original
   * @param {string} tipo - Tipo de archivo
   * @returns {string} Nombre único
   */
  generarNombreUnico(nombreOriginal, tipo) {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 8);
    const extension = nombreOriginal.split('.').pop();
    return `${tipo}_${timestamp}_${random}.${extension}`;
  },

  /**
   * Carga archivo a Supabase Storage (si disponible)
   * @param {File} file - Archivo a cargar
   * @param {string} tipo - 'imagen', 'presentacion', 'firma'
   * @param {Object} metadatos - { moduloId, sesionNum, etc }
   * @returns {Promise} Resultado de carga
   */
  async cargarArchivo(file, tipo, metadatos = {}) {
    try {
      // Validar archivo
      const validacion = this.validarArchivo(file, tipo);
      if (!validacion.valido) {
        return { 
          ok: false, 
          error: validacion.error 
        };
      }

      // Generar nombre único
      const nombreGuardado = this.generarNombreUnico(file.name, tipo);
      const ruta = `${tipo}/${nombreGuardado}`;

      // Intentar cargar a Supabase Storage
      if (typeof window.supabase !== 'undefined' && window.supabase) {
        return await this._cargarSupabaseStorage(
          file, 
          ruta, 
          tipo, 
          file.name, 
          nombreGuardado,
          metadatos
        );
      }

      // Si no hay Supabase, usar Base64 (respaldo)
      return await this._cargarBase64(file, tipo, file.name, metadatos);

    } catch (error) {
      console.error('[FileUploadManager] Error cargando archivo:', error);
      return { 
        ok: false, 
        error: error.message 
      };
    }
  },

  /**
   * Carga a Supabase Storage
   */
  async _cargarSupabaseStorage(file, ruta, tipo, nombreOriginal, nombreGuardado, metadatos) {
    try {
      // Subir a bucket de Supabase Storage
      const { data: datosStorage, error: errorStorage } = 
        await window.supabase.storage
          .from(this.CONFIG.SUPABASE_BUCKET)
          .upload(ruta, file, {
            cacheControl: '3600',
            upsert: false
          });

      if (errorStorage) {
        throw new Error(`Error Supabase Storage: ${errorStorage.message}`);
      }

      // Obtener URL pública
      const { data: { publicUrl } } = window.supabase.storage
        .from(this.CONFIG.SUPABASE_BUCKET)
        .getPublicUrl(ruta);

      // Registrar en tabla 'archivos'
      const registroArchivo = {
        tipo,
        modulo_id: metadatos.moduloId || null,
        sesion_num: metadatos.sesionNum || null,
        nombre_original: nombreOriginal,
        nombre_guardado: nombreGuardado,
        url_publica: publicUrl,
        tamano_bytes: file.size,
        mime_type: file.type,
        cargado_por: metadatos.cargadoPor || 'admin',
        descripcion: metadatos.descripcion || null
      };

      console.log('[FileUploadManager] Registrando archivo en BD:', registroArchivo);

      // Usar SupabaseAPI para registrar en BD
      if (typeof window.SupabaseAPI !== 'undefined') {
        const resultadoDB = await this._registrarEnBD(registroArchivo);
        if (!resultadoDB.ok) {
          console.warn('[FileUploadManager] Archivo cargado pero no registrado en BD:', resultadoDB.error);
        }
      }

      console.log('[FileUploadManager] ✅ Archivo cargado a Supabase:', publicUrl);
      return {
        ok: true,
        url: publicUrl,
        nombreGuardado,
        tipo,
        tamano: file.size
      };

    } catch (error) {
      console.error('[FileUploadManager] Error en Supabase Storage:', error.message);
      // Intentar respaldo Base64
      return await this._cargarBase64(file, tipo, nombreOriginal, metadatos);
    }
  },

  /**
   * Carga usando Base64 (respaldo local)
   */
  async _cargarBase64(file, tipo, nombreOriginal, metadatos) {
    try {
      const reader = new FileReader();
      
      return new Promise((resolve) => {
        reader.onload = (event) => {
          const base64 = event.target.result;
          
          // Guardar en localStorage con límite
          const tamanoMax = 5 * 1024 * 1024; // 5 MB máximo en localStorage
          if (base64.length > tamanoMax) {
            console.warn('[FileUploadManager] Archivo muy grande para localStorage');
            resolve({
              ok: false,
              error: 'Archivo demasiado grande para almacenamiento local'
            });
            return;
          }

          const nombreGuardado = this.generarNombreUnico(nombreOriginal, tipo);
          const registroLocal = {
            id: nombreGuardado,
            tipo,
            nombre: nombreOriginal,
            base64,
            fecha: new Date().toISOString(),
            moduloId: metadatos.moduloId || null,
            sesionNum: metadatos.sesionNum || null
          };

          // Guardar en localStorage
          const archivosLocales = JSON.parse(
            localStorage.getItem('sgsstdb_archivos') || '[]'
          );
          archivosLocales.push(registroLocal);
          localStorage.setItem('sgsstdb_archivos', JSON.stringify(archivosLocales));

          console.log('[FileUploadManager] ✅ Archivo guardado en localStorage:', nombreGuardado);
          resolve({
            ok: true,
            url: base64,
            nombreGuardado,
            tipo,
            tamano: file.size,
            almacenamiento: 'local'
          });
        };

        reader.onerror = () => {
          resolve({
            ok: false,
            error: 'Error leyendo archivo'
          });
        };

        reader.readAsDataURL(file);
      });
    } catch (error) {
      console.error('[FileUploadManager] Error en Base64:', error.message);
      return {
        ok: false,
        error: error.message
      };
    }
  },

  /**
   * Registra archivo en tabla 'archivos' de Supabase
   */
  async _registrarEnBD(registroArchivo) {
    try {
      console.log('[FileUploadManager] POST a Supabase con:', registroArchivo);
      
      const response = await fetch(
        'https://sduydfdorcmuhmloxksy.supabase.co/rest/v1/archivos',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'apikey': 'sb_publishable_1oxxnjq3g9Cfl44EZjbWkg_EtoqOTay',
            'Authorization': 'Bearer sb_publishable_1oxxnjq3g9Cfl44EZjbWkg_EtoqOTay'
          },
          body: JSON.stringify(registroArchivo)
        }
      );

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.message || `HTTP ${response.status}`);
      }

      console.log('[FileUploadManager] ✅ Archivo registrado en BD');
      return { ok: true };
    } catch (error) {
      console.error('[FileUploadManager] Error registrando en BD:', error.message);
      return { ok: false, error: error.message };
    }
  },

  /**
   * Obtiene archivos de un módulo/sesión
   */
  async obtenerArchivos(moduloId, sesionNum = null, tipo = null) {
    try {
      // Intentar desde Supabase
      if (typeof window.supabase !== 'undefined' && window.supabase) {
        let query = window.supabase
          .from('archivos')
          .select('*')
          .eq('modulo_id', moduloId)
          .eq('activo', true);

        if (sesionNum !== null) {
          query = query.eq('sesion_num', sesionNum);
        }

        if (tipo) {
          query = query.eq('tipo', tipo);
        }

        const { data, error } = await query;

        if (error) throw error;
        return { ok: true, archivos: data || [] };
      }

      // Respaldo: buscar en localStorage
      const archivosLocales = JSON.parse(
        localStorage.getItem('sgsstdb_archivos') || '[]'
      );

      let resultado = archivosLocales.filter(a => a.moduloId === moduloId);
      if (sesionNum !== null) {
        resultado = resultado.filter(a => a.sesionNum === sesionNum);
      }
      if (tipo) {
        resultado = resultado.filter(a => a.tipo === tipo);
      }

      return { ok: true, archivos: resultado };

    } catch (error) {
      console.error('[FileUploadManager] Error obteniendo archivos:', error.message);
      return { ok: false, error: error.message, archivos: [] };
    }
  },

  /**
   * Elimina un archivo (marca como inactivo)
   */
  async eliminarArchivo(archivoId) {
    try {
      // Si está en Supabase
      if (typeof window.supabase !== 'undefined' && window.supabase) {
        const { error } = await window.supabase
          .from('archivos')
          .update({ activo: false })
          .eq('archivo_id', archivoId);

        if (error) throw error;
        console.log('[FileUploadManager] ✅ Archivo marcado como inactivo');
        return { ok: true };
      }

      // Si está en localStorage
      const archivosLocales = JSON.parse(
        localStorage.getItem('sgsstdb_archivos') || '[]'
      );
      const index = archivosLocales.findIndex(a => a.id === archivoId);
      if (index !== -1) {
        archivosLocales.splice(index, 1);
        localStorage.setItem('sgsstdb_archivos', JSON.stringify(archivosLocales));
      }

      return { ok: true };
    } catch (error) {
      console.error('[FileUploadManager] Error eliminando archivo:', error.message);
      return { ok: false, error: error.message };
    }
  }
};

// Exportar para uso global
window.FileUploadManager = FileUploadManager;
