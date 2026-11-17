/**
 * supabase-config.js
 * Configuración de Supabase para la plataforma SG-SST
 * ESE Hospital San Rafael de Cáqueza
 *
 * INSTRUCCIONES:
 * 1. Crea un proyecto en https://supabase.com
 * 2. Ve a Project Settings > API
 * 3. Copia la "Project URL" y la "anon public key" aquí abajo
 * 4. Ejecuta el archivo supabase_schema.sql en el SQL Editor de Supabase
 * 5. Recarga la aplicación — se conectará automáticamente a Supabase
 *
 * Mientras los valores sean los predeterminados, la app usará localStorage
 * como respaldo, así que no se rompe ningún funcionamiento existente.
 */

const SUPABASE_CONFIG = {
  url: 'https://sduydfdorcmuhmloxksy.supabase.co/rest/v1/',      // ← Reemplaza con tu URL
  anonKey: 'sb_publishable_1oxxnjq3g9Cfl44EZjbWkg_EtoqOTay'                   // ← Reemplaza con tu anon key
};

let supabaseClient = null;

/**
 * Inicializa el cliente de Supabase.
 * Retorna el cliente o null si no está configurado/disponible.
 */
function initSupabase() {
  if (typeof supabase === 'undefined') {
    console.warn('[Supabase] Librería no cargada. Usando localStorage.');
    return null;
  }
  if (!SUPABASE_CONFIG.url || SUPABASE_CONFIG.url === 'https://tu-proyecto.supabase.co') {
    console.warn('[Supabase] URL no configurada. Usando localStorage.');
    return null;
  }
  if (!SUPABASE_CONFIG.anonKey || SUPABASE_CONFIG.anonKey === 'tu-anon-key-aqui') {
    console.warn('[Supabase] Anon key no configurada. Usando localStorage.');
    return null;
  }
  try {
    supabaseClient = supabase.createClient(SUPABASE_CONFIG.url, SUPABASE_CONFIG.anonKey);
    console.log('[Supabase] Cliente inicializado correctamente.');
    return supabaseClient;
  } catch (e) {
    console.error('[Supabase] Error al inicializar:', e);
    return null;
  }
}
