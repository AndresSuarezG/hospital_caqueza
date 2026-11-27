/**
 * supabase-api.js
 * API REST directa a Supabase sin usar el SDK
 */

// Función para generar UUIDs v4
function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    var r = Math.random() * 16 | 0,
        v = c == 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

const SupabaseAPI = {
  BASE_URL: 'https://sduydfdorcmuhmloxksy.supabase.co/rest/v1',
  ANON_KEY: 'sb_publishable_1oxxnjq3g9Cfl44EZjbWkg_EtoqOTay',

  /**
   * Inserta un usuario en la tabla usuarios
   * Usa SOLO las columnas que existen en Supabase
   */
  async insertUsuario(usuario) {
    try {
      // Generar UUID válido si el ID no es un UUID
      let userId = usuario.id;
      if (!userId || !usuario.id.includes('-')) {
        userId = generateUUID();
      }

      const payload = {
        id: userId,
        nombre: usuario.nombre,
        documento: usuario.documento,
        cargo: usuario.cargo,
        area: usuario.area,
        vinculacion: usuario.vinculacion,
        sede: usuario.sede,
        correo: usuario.correo || usuario.email || 'user@hospital.com',
        tipo_formacion: usuario.tipoFormacion,
        acepta_privacidad: usuario.aceptaPrivacidad || false,
        username: usuario.username,
        password: usuario.password,
        rol: usuario.rol || 'invitado',
        activo: usuario.activo !== undefined ? usuario.activo : true,
        fecha_registro: new Date().toISOString()
      };

      const response = await fetch(`${this.BASE_URL}/usuarios`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': this.ANON_KEY,
          'Authorization': `Bearer ${this.ANON_KEY}`
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const err = await response.json();
        console.error('[SupabaseAPI] Error response:', err);
        throw new Error(err.message || `Error ${response.status}`);
      }

      console.log('[SupabaseAPI] ✅ Usuario insertado exitosamente:', userId);
      return { ok: true };
    } catch (e) {
      console.error('[SupabaseAPI] ❌ Error insertUsuario:', e.message);
      return { ok: false, error: e.message };
    }
  },

  /**
   * Inserta un módulo en la tabla modulos
   */
  async insertModulo(modulo) {
    try {
      const payload = {
        id: modulo.id,
        numero: modulo.numero,
        titulo: modulo.titulo,
        descripcion: modulo.descripcion || '',
        icono: modulo.icono || '',
        color: modulo.color || '',
        pantallas: JSON.stringify(modulo.pantallas || []),
        preguntas: JSON.stringify(modulo.preguntas || [])
      };

      const response = await fetch(`${this.BASE_URL}/modulos`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': this.ANON_KEY,
          'Authorization': `Bearer ${this.ANON_KEY}`
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.message || `Error ${response.status}`);
      }

      console.log('[SupabaseAPI] Módulo insertado:', modulo.id);
      return { ok: true };
    } catch (e) {
      console.warn('[SupabaseAPI] Error insertModulo:', e.message);
      return { ok: false, error: e.message };
    }
  },

  /**
   * Actualiza el progreso de un usuario en un módulo
   */
  async upsertProgreso(progreso) {
    try {
      const payload = {
        user_id: progreso.userId,
        modulo_id: progreso.moduloId,
        pantallas_vistas: JSON.stringify(progreso.pantallasVistas || []),
        aprobado: progreso.aprobado || false,
        intentos: JSON.stringify(progreso.intentos || []),
        fecha_aprobacion: progreso.fechaAprobacion || null
      };

      const response = await fetch(`${this.BASE_URL}/progreso`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': this.ANON_KEY,
          'Authorization': `Bearer ${this.ANON_KEY}`,
          'Prefer': 'resolution=merge-duplicates'
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const err = await response.json();
        console.warn('[SupabaseAPI] Error progreso:', err);
        return { ok: false };
      }

      console.log('[SupabaseAPI] Progreso actualizado:', progreso.userId);
      return { ok: true };
    } catch (e) {
      console.warn('[SupabaseAPI] Error upsertProgreso:', e.message);
      return { ok: false };
    }
  },

  /**
   * Actualiza un módulo (contenido, pantallas, preguntas)
   */
  async updateModulo(modulo) {
    try {
      const payload = {
        numero: modulo.numero,
        titulo: modulo.titulo,
        descripcion: modulo.descripcion || '',
        icono: modulo.icono || '',
        color: modulo.color || '',
        pantallas: JSON.stringify(modulo.pantallas || []),
        preguntas: JSON.stringify(modulo.preguntas || [])
      };

      const response = await fetch(`${this.BASE_URL}/modulos?id=eq.${modulo.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'apikey': this.ANON_KEY,
          'Authorization': `Bearer ${this.ANON_KEY}`
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const err = await response.json();
        console.error('[SupabaseAPI] Error updateModulo:', err);
        throw new Error(err.message || `Error ${response.status}`);
      }

      console.log('[SupabaseAPI] ✅ Módulo actualizado:', modulo.id);
      return { ok: true };
    } catch (e) {
      console.error('[SupabaseAPI] ❌ Error updateModulo:', e.message);
      return { ok: false, error: e.message };
    }
  },

  /**
   * Elimina un usuario (admin only)
   */
  async deleteUsuario(userId) {
    try {
      const response = await fetch(`${this.BASE_URL}/usuarios?id=eq.${userId}`, {
        method: 'DELETE',
        headers: {
          'apikey': this.ANON_KEY,
          'Authorization': `Bearer ${this.ANON_KEY}`
        }
      });

      if (!response.ok) {
        const err = await response.json();
        console.error('[SupabaseAPI] Error deleteUsuario:', err);
        throw new Error(err.message || `Error ${response.status}`);
      }

      console.log('[SupabaseAPI] ✅ Usuario eliminado:', userId);
      return { ok: true };
    } catch (e) {
      console.error('[SupabaseAPI] ❌ Error deleteUsuario:', e.message);
      return { ok: false, error: e.message };
    }
  },

  /**
   * Guarda la configuración del certificado
   */
  async saveCertConfig(config) {
    try {
      const payload = {
        config: JSON.stringify(config)
      };

      // Intenta actualizar; si no existe, inserta
      const response = await fetch(`${this.BASE_URL}/cert_config?id=eq.1`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'apikey': this.ANON_KEY,
          'Authorization': `Bearer ${this.ANON_KEY}`,
          'Prefer': 'resolution=merge-duplicates'
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        // Si falla el PATCH, intenta INSERT
        const insertResponse = await fetch(`${this.BASE_URL}/cert_config`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'apikey': this.ANON_KEY,
            'Authorization': `Bearer ${this.ANON_KEY}`
          },
          body: JSON.stringify({ id: 1, ...payload })
        });

        if (!insertResponse.ok) {
          const err = await insertResponse.json();
          throw new Error(err.message || `Error ${insertResponse.status}`);
        }
      }

      console.log('[SupabaseAPI] ✅ Configuración de certificado guardada');
      return { ok: true };
    } catch (e) {
      console.error('[SupabaseAPI] ❌ Error saveCertConfig:', e.message);
      return { ok: false, error: e.message };
    }
  },

  /**
   * Obtiene archivos de un módulo/sección
   */
  async fetchArchivos(moduloId, sesionNum = null, tipo = null) {
    try {
      let url = `${this.BASE_URL}/archivos?modulo_id=eq.${moduloId}&activo=eq.true`;
      
      if (sesionNum !== null && sesionNum !== undefined) {
        url += `&sesion_num=eq.${sesionNum}`;
      }
      
      if (tipo) {
        url += `&tipo=eq.${tipo}`;
      }

      console.log('[SupabaseAPI] fetchArchivos URL:', url);

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'apikey': this.ANON_KEY,
          'Authorization': `Bearer ${this.ANON_KEY}`
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();
      console.log('[SupabaseAPI] fetchArchivos result:', data);
      return { ok: true, archivos: data };
    } catch (e) {
      console.error('[SupabaseAPI] Error fetchArchivos:', e.message);
      return { ok: false, error: e.message, archivos: [] };
    }
  }
};

window.SupabaseAPI = SupabaseAPI;

