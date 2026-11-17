/**
 * supabase-api.js
 * API REST directa a Supabase sin usar el SDK (para evitar problemas de serialización)
 * Permite insertar datos directamente en Supabase
 */

const SupabaseAPI = {
  BASE_URL: 'https://sduydfdorcmuhmloxksy.supabase.co/rest/v1',
  ANON_KEY: 'sb_publishable_1oxxnjq3g9Cfl44EZjbWkg_EtoqOTay',

  /**
   * Inserta un usuario en la tabla usuarios
   * @param {Object} usuario - Objeto usuario con todos los campos
   * @returns {Promise}
   */
  async insertUsuario(usuario) {
    try {
      // Enviar SOLO los campos que existen en la tabla
      const payload = {
        id: usuario.id,
        nombre: usuario.nombre,
        documento: usuario.documento,
        cargo: usuario.cargo || '',
        area: usuario.area || '',
        vinculacion: usuario.vinculacion || '',
        sede: usuario.sede || '',
        correo: usuario.correo || '',
        tipo_formacion: usuario.tipoFormacion || '',
        username: usuario.username,
        password: usuario.password,
        rol: usuario.rol || 'invitado',
        fecha_registro: usuario.fechaRegistro,
        activo: usuario.activo !== undefined ? usuario.activo : true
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
        throw new Error(err.message || `Error ${response.status}`);
      }

      const data = await response.json();
      console.log('[SupabaseAPI] Usuario insertado exitosamente:', usuario.id);
      return { ok: true, data };
    } catch (e) {
      console.error('[SupabaseAPI] Error al insertar usuario:', e.message);
      return { ok: false, error: e.message };
    }
  },

  /**
   * Actualiza el progreso de un usuario en un módulo
   * @param {Object} progreso - Objeto progreso
   * @returns {Promise}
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
        console.warn('[SupabaseAPI] Error:', err);
        return { ok: false, error: err.message };
      }

      console.log('[SupabaseAPI] Progreso actualizado:', progreso.userId, progreso.moduloId);
      return { ok: true };
    } catch (e) {
      console.warn('[SupabaseAPI] Error al actualizar progreso:', e.message);
      return { ok: false, error: e.message };
    }
  }
};

window.SupabaseAPI = SupabaseAPI;
