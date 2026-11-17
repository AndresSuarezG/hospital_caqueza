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
   */
  async insertUsuario(usuario) {
    try {
      // Intentar con solo los campos absolutamente necesarios
      const payload = {
        id: usuario.id,
        nombre: usuario.nombre,
        username: usuario.username,
        password: usuario.password,
        rol: usuario.rol || 'invitado'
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
        console.error('[SupabaseAPI] Response error:', err);
        throw new Error(err.message || `Error ${response.status}`);
      }

      console.log('[SupabaseAPI] Usuario insertado exitosamente:', usuario.id);
      return { ok: true };
    } catch (e) {
      console.error('[SupabaseAPI] Error completo:', e);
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
  }
};

window.SupabaseAPI = SupabaseAPI;

