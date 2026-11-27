-- ============================================================
--  Schema SG-SST Hospital Cáqueza para Supabase
--  Ejecutar en el SQL Editor de Supabase (Dashboard > SQL Editor)
-- ============================================================

-- Tabla: usuarios
CREATE TABLE IF NOT EXISTS usuarios (
  id                  TEXT PRIMARY KEY,
  nombre              TEXT NOT NULL,
  documento           TEXT UNIQUE NOT NULL,
  cargo               TEXT,
  area                TEXT,
  vinculacion         TEXT,
  sede                TEXT,
  correo              TEXT,
  tipo_formacion      TEXT,
  acepta_privacidad   BOOLEAN DEFAULT FALSE,
  username            TEXT,
  password            TEXT,
  rol                 TEXT DEFAULT 'invitado',
  fecha_registro      TIMESTAMPTZ DEFAULT NOW(),
  activo              BOOLEAN DEFAULT TRUE
);

-- Tabla: modulos (contenido pedagógico, se carga desde la app)
CREATE TABLE IF NOT EXISTS modulos (
  id          TEXT PRIMARY KEY,
  numero      INTEGER NOT NULL,
  titulo      TEXT NOT NULL,
  descripcion TEXT,
  icono       TEXT,
  color       TEXT,
  pantallas   JSONB DEFAULT '[]'::jsonb,
  preguntas   JSONB DEFAULT '[]'::jsonb
);

-- Tabla: progreso (una fila por usuario + módulo)
CREATE TABLE IF NOT EXISTS progreso (
  id                BIGSERIAL PRIMARY KEY,
  user_id           TEXT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  modulo_id         TEXT NOT NULL,
  pantallas_vistas  JSONB DEFAULT '[]'::jsonb,
  aprobado          BOOLEAN DEFAULT FALSE,
  intentos          JSONB DEFAULT '[]'::jsonb,
  fecha_aprobacion  TIMESTAMPTZ,
  UNIQUE(user_id, modulo_id)
);

-- Tabla: cert_config (configuración del certificado)
CREATE TABLE IF NOT EXISTS cert_config (
  id          INTEGER PRIMARY KEY DEFAULT 1,
  config      JSONB NOT NULL,
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
--  Row Level Security: deshabilitada para acceso con anon key.
--  Para producción, considera habilitar RLS con políticas apropiadas.
-- ============================================================
ALTER TABLE usuarios    DISABLE ROW LEVEL SECURITY;
ALTER TABLE modulos     DISABLE ROW LEVEL SECURITY;
ALTER TABLE progreso    DISABLE ROW LEVEL SECURITY;
ALTER TABLE cert_config DISABLE ROW LEVEL SECURITY;

-- ============================================================
--  Seed: usuario administrador por defecto
--  (Los 10 módulos se insertan automáticamente desde la app
--   en el primer inicio, no es necesario hacerlo aquí.)
-- ============================================================
INSERT INTO usuarios (
  id, nombre, documento, cargo, area, vinculacion, sede,
  correo, tipo_formacion, acepta_privacidad,
  username, password, rol, activo
) VALUES (
  'admin_001',
  'Administrador SG-SST',
  'admin',
  'Profesional SST',
  'Seguridad y Salud en el Trabajo',
  'Planta',
  'Hospital San Rafael de Cáqueza',
  'sst@hospitaldecaqueza.gov.co',
  'Inducción',
  TRUE,
  'admin',
  'admin2026',
  'admin',
  TRUE
) ON CONFLICT (id) DO NOTHING;

-- ============================================================
--  Índices para mejorar el rendimiento
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_progreso_user    ON progreso(user_id);
CREATE INDEX IF NOT EXISTS idx_progreso_modulo  ON progreso(modulo_id);
CREATE INDEX IF NOT EXISTS idx_usuarios_rol     ON usuarios(rol);
CREATE INDEX IF NOT EXISTS idx_modulos_numero   ON modulos(numero);
