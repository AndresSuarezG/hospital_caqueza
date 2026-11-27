# 🗄️ Tablas de Supabase - Esquema Completo

## Resumen
La base de datos Hospital Cáqueza utiliza **9 tablas principales** en Supabase (PostgreSQL) para gestionar:
- Autenticación de usuarios
- Contenido de módulos
- Quiz y respuestas
- Archivos (imágenes, presentaciones, firmas)
- Configuración de certificados

---

## 1. `usuarios`
**Propósito:** Registrar perfil de cada usuario + progreso.

| Campo | Tipo | Nulo | Descripción |
|-------|------|------|-------------|
| `id` | UUID | No | PK. Ref. a `auth.users` |
| `email` | TEXT | No | Email único del usuario |
| `nombre` | TEXT | No | Nombre completo |
| `documento` | TEXT | Sí | Cédula/documento |
| `cargo` | TEXT | Sí | Puesto en el hospital |
| `area` | TEXT | Sí | Área/departamento |
| `sede` | TEXT | Sí | Ubicación |
| `vinculacion` | TEXT | Sí | Tipo (Planta, Contrato, etc.) |
| `formacion` | TEXT | Sí | Estudios previos |
| `estado` | TEXT | No (default: 'sin_iniciar') | sin_iniciar \| en_progreso \| completado |
| `fecha_registro` | TIMESTAMP | No (default: now()) | Cuando se creó el usuario |
| `fecha_ultima_actividad` | TIMESTAMP | Sí | Último acceso |

**Índices:**
- PK: `id`
- Único: `email`

**Notas:**
- Si usuario falla login: se crea aquí automáticamente
- Estado se actualiza conforme completa módulos

---

## 2. `modulos`
**Propósito:** Contenido educativo (capítulos de la inducción).

| Campo | Tipo | Nulo | Descripción |
|-------|------|------|-------------|
| `id` | UUID | No | PK |
| `titulo` | TEXT | No | Ej: "Conoce nuestro SG-SST" |
| `descripcion` | TEXT | Sí | Resumen del módulo |
| `icono` | TEXT | Sí | Emoji (🏢, 📚, 🛡️, etc.) |
| `color` | TEXT | No (default: '#1565C0') | Hex color para UI |
| `orden` | INTEGER | No | 1, 2, 3... (secuencia) |
| `activo` | BOOLEAN | No (default: true) | Si está visible |
| `pantallas` | JSONB | No (default: []) | Array de secciones/apartados |
| `fecha_creacion` | TIMESTAMP | No (default: now()) | Metadato |
| `fecha_actualizacion` | TIMESTAMP | No (default: now()) | Metadato |

**Estructura de `pantallas` (JSONB):**
```json
[
  {
    "titulo": "¿Qué es el SG-SST?",
    "contenido": "<p>El SG-SST es...</p>",
    "icono": "📋"
  },
  {
    "titulo": "¿Para qué sirve?",
    "contenido": "<p>Sirve para...</p>",
    "icono": "🎯"
  }
]
```

**Índices:**
- PK: `id`
- Regular: `orden` (para ordenar en UI)

**Notas:**
- `pantallas` es JSONB: permite queries con operadores JSON
- Se actualizan desde panel admin
- Se cargan en caché en `database.js` al inicio

---

## 3. `pantallas` (DEPRECATED)
**Notas:** Ya NO se usa. Las pantallas están en `modulos.pantallas` como JSONB.

---

## 4. `preguntas`
**Propósito:** Quiz de cada módulo.

| Campo | Tipo | Nulo | Descripción |
|-------|------|------|-------------|
| `id` | UUID | No | PK |
| `modulo_id` | UUID | No | FK a `modulos.id` |
| `numero` | INTEGER | No | 1, 2, 3... orden |
| `enunciado` | TEXT | No | Texto de la pregunta |
| `opciones` | JSONB | No | Array [A, B, C, D] |
| `respuesta_correcta` | TEXT | No | A, B, C o D |
| `explicacion` | TEXT | Sí | Por qué es correcta |
| `activa` | BOOLEAN | No (default: true) | Si participa en el quiz |
| `fecha_creacion` | TIMESTAMP | No (default: now()) | Metadato |

**Estructura de `opciones` (JSONB):**
```json
[
  "Es la gestión de riesgos laborales",
  "Es solo capacitación",
  "Es un documento",
  "Ninguna de las anteriores"
]
```

**Índices:**
- PK: `id`
- FK: `modulo_id`
- Compuesto: `(modulo_id, numero)` único

**Notas:**
- Creadas/editadas desde panel admin
- Almacenan opción correcta (`respuesta_correcta`)
- Explicación opcional (buena práctica pedagógica)

---

## 5. `respuestas`
**Propósito:** Registrar qué contestó cada usuario en cada pregunta.

| Campo | Tipo | Nulo | Descripción |
|-------|------|------|-------------|
| `id` | UUID | No | PK |
| `usuario_id` | UUID | No | FK a `usuarios.id` |
| `modulo_id` | UUID | No | FK a `modulos.id` |
| `pregunta_id` | UUID | No | FK a `preguntas.id` |
| `respuesta_usuario` | TEXT | No | A, B, C o D (lo que contestó) |
| `es_correcta` | BOOLEAN | Sí | true/false (calculado) |
| `fecha_respuesta` | TIMESTAMP | No (default: now()) | Cuándo respondió |

**Índices:**
- PK: `id`
- FK: `usuario_id`, `modulo_id`, `pregunta_id`
- Único: `(usuario_id, pregunta_id)` - una respuesta por pregunta

**Notas:**
- Se inserta/actualiza cuando usuario responde en modulo.html
- Se usa para calcular progreso y validar aprobación
- Se sincronizan desde navegador vía `supabase-api.js`

---

## 6. `archivos`
**Propósito:** Metadatos de archivos (imágenes, presentaciones, firmas).

| Campo | Tipo | Nulo | Descripción |
|-------|------|------|-------------|
| `id` | UUID | No | PK |
| `archivo_id` | UUID | No | UUID único para el archivo |
| `tipo` | TEXT | No | 'imagen' \| 'presentacion' \| 'firma' |
| `modulo_id` | UUID | No | FK a `modulos.id` |
| `sesion_num` | INTEGER | Sí | Número de sección/pantalla (nullable) |
| `nombre_original` | TEXT | No | Nombre con que lo subió |
| `nombre_guardado` | TEXT | No | Nombre único en Storage (UUID) |
| `url_publica` | TEXT | No | URL en Supabase Storage |
| `tamano_bytes` | INTEGER | No | Tamaño del archivo |
| `mime_type` | TEXT | No | image/png, application/pdf, etc. |
| `cargado_por` | UUID | Sí | FK a `usuarios.id` (admin que lo subió) |
| `fecha_carga` | TIMESTAMP | No (default: now()) | Cuándo se subió |
| `descripcion` | TEXT | Sí | Notas adicionales |
| `activo` | BOOLEAN | No (default: true) | Soft delete (marcado inactivo) |

**Índices:**
- PK: `id`
- FK: `modulo_id`, `cargado_por`
- Único: `archivo_id`
- Regular: `(modulo_id, sesion_num, tipo)` - para queries rápidas

**Notas:**
- Los archivos se guardan en Supabase Storage bucket `hospital-caqueza-files`
- Esta tabla solo guarda **metadatos**
- `url_publica` permite acceso directo desde navegador
- Soft delete: `activo = false` sin eliminar realmente

---

## 7. `certificado_config`
**Propósito:** Configuración global del certificado.

| Campo | Tipo | Nulo | Descripción |
|-------|------|------|-------------|
| `id` | SERIAL | No | PK (siempre = 1) |
| `titulo` | TEXT | No | Ej: "Inducción SG-SST" |
| `subtitulo` | TEXT | No | "Certificado de Aprobación" |
| `institucion` | TEXT | No | "ESE Hospital San Rafael" |
| `textoCuerpo` | TEXT | No | "Se certifica que [nombre]..." |
| `vigencia` | TEXT | No | "Un (1) año" |
| `horas` | TEXT | No | "4 horas" |
| `firmaNombre` | TEXT | No | "Profesional SST" |
| `firmaCargo` | TEXT | No | "Área de SG-SST" |
| `firmaEntidad` | TEXT | No | "ESE Hospital..." |
| `prefijoCodigo` | TEXT | No | "CERT-HSR-" |
| `firmaImagenUrl` | TEXT | Sí | URL de imagen de firma en Storage |
| `fecha_actualizacion` | TIMESTAMP | No (default: now()) | Metadato |

**Notas:**
- Una única fila (ID = 1)
- Se actualiza desde panel admin → Certificado
- `firmaImagenUrl` apunta a Supabase Storage
- Se carga en certificado.html para renderizar el PDF

---

## 8. `sesiones` (OPTIONAL)
**Propósito:** Registrar sesiones de usuario (login/logout).

| Campo | Tipo | Nulo | Descripción |
|-------|------|------|-------------|
| `id` | UUID | No | PK |
| `usuario_id` | UUID | No | FK a `usuarios.id` |
| `token_sesion` | TEXT | No | Hash de sesión |
| `ip_origen` | TEXT | Sí | IP del navegador |
| `fecha_inicio` | TIMESTAMP | No (default: now()) | Inicio de sesión |
| `fecha_cierre` | TIMESTAMP | Sí | Fin de sesión |

**Notas:**
- Opcional (no es crítica para funcionamiento)
- Útil para auditoría y seguridad
- Puede agregarse para análisis futuro

---

## 9. `audit_log` (OPTIONAL)
**Propósito:** Log de cambios realizados por admin.

| Campo | Tipo | Nulo | Descripción |
|-------|------|------|-------------|
| `id` | UUID | No | PK |
| `admin_id` | UUID | No | FK a `usuarios.id` |
| `accion` | TEXT | No | 'crear', 'editar', 'eliminar', 'subir_archivo' |
| `tabla_afectada` | TEXT | No | Nombre de tabla modificada |
| `registro_id` | UUID | Sí | ID del registro modificado |
| `cambios_json` | JSONB | Sí | Antes y después del cambio |
| `fecha_accion` | TIMESTAMP | No (default: now()) | Cuándo sucedió |

**Notas:**
- Opcional (buena práctica pero no es crítica)
- Facilita rastreo de cambios
- Puede agregarse para compliance/auditoría

---

## Relaciones (ER Diagram)

```
usuarios (1) ──────────────── (N) respuestas
     │
     └─────── (1:N) ──────── preguntas
                │
                └─── modulos (1) ─── pantallas (JSONB inside)

usuarios (1) ──────────────── (N) archivos
modulos (1) ──────────────── (N) archivos

certificado_config (1) ──── Global (singleton)

usuarios (1) ──────────────── (N) sesiones (optional)
usuarios (1) ──────────────── (N) audit_log (optional)
```

---

## Supabase Storage

### Bucket: `hospital-caqueza-files`
**Configuración:**
- Acceso: **Público** (read-only)
- Ruta: `gs://hospital-caqueza-files/{tipo}/{timestamp}_{random}.{ext}`

**Estructura de carpetas:**
```
hospital-caqueza-files/
├── imagen/
│   ├── imagen_1732699200_a1b2c.png
│   ├── imagen_1732699201_d4e5f.jpg
│   └── ...
├── presentacion/
│   ├── presentacion_1732699202_g6h7i.pdf
│   ├── presentacion_1732699203_j8k9l.pptx
│   └── ...
└── firma/
    ├── firma_1732699204_m0n1o.png
    └── firma_1732699205_p2q3r.jpg
```

**Notas:**
- Los nombres son únicos (UUID + timestamp)
- URLs públicas: `https://[PROJECT].supabase.co/storage/v1/object/public/hospital-caqueza-files/...`
- Fallback: si falla Storage, se guarda en localStorage (Base64, máx 10 MB)

---

## Consultas SQL Comunes

### Obtener progreso de un usuario
```sql
SELECT 
  u.nombre,
  u.estado,
  COUNT(DISTINCT r.modulo_id) as modulos_respondidos,
  ROUND(100.0 * SUM(CASE WHEN r.es_correcta THEN 1 ELSE 0 END) 
        / COUNT(r.id), 2) as porcentaje_aciertos
FROM usuarios u
LEFT JOIN respuestas r ON u.id = r.usuario_id
WHERE u.id = $1
GROUP BY u.id;
```

### Listar archivos de un módulo
```sql
SELECT archivo_id, nombre_original, url_publica, tipo, sesion_num
FROM archivos
WHERE modulo_id = $1 AND activo = true
ORDER BY sesion_num, tipo, fecha_carga DESC;
```

### Obtener certificado config
```sql
SELECT * FROM certificado_config WHERE id = 1;
```

---

## Backups Recomendados

1. **Diario:** Backup automático de Supabase
2. **Manual:** Descargar SQL con `supabase db pull`
3. **Archivo:** Guardar `supabase_schema.sql` en Git

---

**Última actualización:** 27 de noviembre de 2026
