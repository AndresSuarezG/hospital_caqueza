/**
 * auth.js
 * Gestión de sesión y autenticación para la plataforma SG-SST
 * ESE Hospital San Rafael de Cáqueza
 *
 * La validación de usuario/contraseña se hace en Supabase (función sg_login).
 * La contraseña nunca se descarga al navegador.
 * IMPORTANTE: login() ahora es ASÍNCRONO → usar:  const r = await Auth.login(u, p);
 */

const Auth = {

  /** Claves de sesión en sessionStorage */
  SESSION_KEY: 'https://sduydfdorcmuhmloxksy.supabase.co/rest/v1/',
  TOKEN_KEY: 'sb_publishable_1oxxnjq3g9Cfl44EZjbWkg_EtoqOTay',

  /** Inicia sesión de un usuario (valida contra Supabase) */
  async login(username, password) {
    let r;
    try {
      r = await SB.rpc('sg_login', {
        p_username: String(username || '').trim(),
        p_password: String(password || '')
      });
    } catch (e) {
      return { ok: false, msg: 'No se pudo conectar con la base de datos: ' + e.message };
    }
    if (!r || !r.ok) return { ok: false, msg: (r && r.msg) || 'No fue posible iniciar sesión.' };

    const usuario = r.usuario;
    sessionStorage.setItem(this.TOKEN_KEY, r.token);
    sessionStorage.setItem(this.SESSION_KEY, JSON.stringify({
      id: usuario.id,
      username: usuario.username,
      nombre: usuario.nombre,
      rol: usuario.rol,
      sede: usuario.sede
    }));

    // Cargar en memoria los datos de esta sesión (progreso, y todos los usuarios si es admin)
    try { await DB.cargarDatosSesion(); } catch (e) { console.error('[Auth] cargarDatosSesion:', e); }

    return { ok: true, usuario };
  },

  /** Cierra la sesión actual */
  logout() {
    const token = sessionStorage.getItem(this.TOKEN_KEY);
    if (token) { SB.rpc('sg_cerrar_sesion', { p_token: token }).catch(() => {}); }
    sessionStorage.removeItem(this.SESSION_KEY);
    sessionStorage.removeItem(this.TOKEN_KEY);
    // Detectar si estamos en /pages/ o en la raíz para apuntar al login correctamente
    const enSubcarpeta = window.location.pathname.includes('/pages/');
    window.location.href = enSubcarpeta ? '../index.html' : 'index.html';
  },

  /** Retorna el usuario de sesión actual o null */
  getUsuarioActual() {
    const raw = sessionStorage.getItem(this.SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  },

  /** Verifica si hay una sesión activa */
  estaAutenticado() {
    return this.getUsuarioActual() !== null && !!sessionStorage.getItem(this.TOKEN_KEY);
  },

  /** Verifica si el usuario actual es admin */
  esAdmin() {
    const u = this.getUsuarioActual();
    return !!(u && u.rol === 'admin');
  },

  /** Redirige al login si no está autenticado */
  requerirAuth() {
    if (!this.estaAutenticado()) {
      const enSubcarpeta = window.location.pathname.includes('/pages/');
      window.location.href = enSubcarpeta ? '../index.html' : 'index.html';
      return false;
    }
    return true;
  },

  /** Redirige si no es admin */
  requerirAdmin() {
    if (!this.esAdmin()) {
      window.location.href = 'dashboard.html';
      return false;
    }
    return true;
  }
};

window.Auth = Auth;
