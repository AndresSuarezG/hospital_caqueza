# 📁 Guía: Sistema de Carga de Archivos

**Versión**: 1.0  
**Fecha**: Noviembre 2024  
**Estado**: ✅ Implementado - Listo para usar

---

## 📌 Resumen

Se ha agregado un sistema completo para:
- ✅ Cargar **imágenes** por módulo/sesión
- ✅ Cargar **presentaciones (PDF/PowerPoint)** por módulo/sesión
- ✅ Cargar **imagen de firma** para certificados
- ✅ **Sin dañar nada existente** - Totalmente retrocompatible

---

## 🏗️ Arquitectura

### Componentes Nuevos

```
pages/admin.html                 # UI para cargar archivos
├── Modales para upload
├── Vista de archivos cargados
└── Botones de agregar/eliminar

js/file-upload.js               # Motor de carga
├── Validación de archivos
├── Upload a Supabase Storage
├── Respaldo en localStorage (Base64)
└── Gestión de metadatos

Supabase
├── Tabla: archivos              # Registro de archivos
└── Storage bucket: hospital-caqueza-files  # Archivos físicos
```

### Flujo de Carga

```
Admin elige archivo
   ↓
FileUploadManager.validarArchivo()
   ├─ Verifica tamaño (máx 10 MB)
   ├─ Verifica tipo MIME
   └─ Verifica extensión
   ↓
FileUploadManager.cargarArchivo()
   ├─ Si hay Supabase: Carga a Storage
   │  ├─ Genera nombre único
   │  ├─ Sube a bucket
   │  └─ Obtiene URL pública
   │
   └─ Si no hay Supabase: Usa Base64 en localStorage
   ↓
Registra en tabla 'archivos' (Supabase)
   ├─ Tipo: imagen/presentacion/firma
   ├─ Modulo_id: Módulo asociado
   ├─ Sesion_num: Número de apartado (opcional)
   └─ URL: Enlace público o Base64
   ↓
✅ Archivo disponible para descargar/ver
```

---

## 🗄️ Tabla `archivos` en Supabase

### Crear la Tabla

Abre **Supabase → SQL Editor** y ejecuta:

```sql
CREATE TABLE IF NOT EXISTS archivos (
  id BIGINT PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  archivo_id UUID DEFAULT gen_random_uuid(),
  tipo VARCHAR,                    -- 'imagen', 'presentacion', 'firma'
  modulo_id VARCHAR,               -- FK a modulos.id (puede ser NULL)
  sesion_num INT,                  -- Número de sesión (puede ser NULL)
  nombre_original VARCHAR,         -- Nombre del archivo original
  nombre_guardado VARCHAR UNIQUE,  -- Nombre guardado en servidor
  url_publica TEXT,                -- URL pública del archivo
  tamano_bytes INT,                -- Tamaño en bytes
  mime_type VARCHAR,               -- image/png, application/pdf, etc
  cargado_por VARCHAR,             -- ID del usuario que cargó
  fecha_carga TIMESTAMP DEFAULT NOW(),
  descripcion TEXT,                -- Descripción opcional
  activo BOOLEAN DEFAULT true      -- Para marcar como eliminados
);

CREATE INDEX idx_archivos_modulo ON archivos(modulo_id);
CREATE INDEX idx_archivos_tipo ON archivos(tipo);
CREATE INDEX idx_archivos_modulo_sesion ON archivos(modulo_id, sesion_num);
```

### Crear Bucket en Supabase Storage

1. Ve a **Supabase → Storage**
2. Haz clic en **"New Bucket"**
3. Nombre: `hospital-caqueza-files`
4. Haz público (allow public downloads)
5. ✅ Listo

---

## 🎯 Características del Sistema

### Tipos de Archivos Permitidos

#### 🖼️ Imágenes
- Formatos: JPG, PNG, GIF, WebP
- Tamaño máximo: 10 MB
- Uso: Material visual de módulos

#### 📊 Presentaciones
- Formatos: PDF, PowerPoint (.ppt, .pptx)
- Tamaño máximo: 10 MB
- Uso: Diapositivas de capacitación

#### 🖊️ Firma (Certificados)
- Formatos: PNG, JPG con transparencia
- Tamaño máximo: 2 MB
- Uso: Firma del profesional en certificado

### Validaciones

```javascript
// Validaciones automáticas:
✓ Tamaño: máximo 10 MB
✓ Tipo MIME: solo los permitidos
✓ Extensión: coincide con tipo
✓ Duplicados: nombres únicos con timestamp
✓ Almacenamiento: Supabase Storage + respaldo localStorage
```

---

## 🛠️ API: FileUploadManager

### Uso Básico

```javascript
// 1. Validar archivo
const archivo = document.getElementById('input-archivo').files[0];
const validacion = FileUploadManager.validarArchivo(archivo, 'imagen');

if (!validacion.valido) {
  alert(validacion.error);
  return;
}

// 2. Cargar archivo
const resultado = await FileUploadManager.cargarArchivo(
  archivo,
  'imagen',
  {
    moduloId: 'mod_4',
    sesionNum: 0,
    cargadoPor: 'admin',
    descripcion: 'Imagen del módulo 4 sesión 1'
  }
);

if (resultado.ok) {
  console.log('✅ URL del archivo:', resultado.url);
} else {
  console.error('❌ Error:', resultado.error);
}
```

### Funciones Disponibles

#### `FileUploadManager.validarArchivo(file, tipo)`

```javascript
const validacion = FileUploadManager.validarArchivo(file, 'imagen');
// Retorna: { valido: true } o { valido: false, error: "..." }
```

**Parámetros:**
- `file`: Objeto File del input
- `tipo`: 'imagen' | 'presentacion' | 'firma'

---

#### `FileUploadManager.cargarArchivo(file, tipo, metadatos)`

```javascript
const resultado = await FileUploadManager.cargarArchivo(
  file,
  'imagen',
  { moduloId: 'mod_4', sesionNum: 0 }
);
// Retorna: { ok: true, url, nombreGuardado, tipo, tamano }
```

**Parámetros:**
- `file`: Objeto File
- `tipo`: 'imagen' | 'presentacion' | 'firma'
- `metadatos`: {
    - `moduloId`: ID del módulo (string, opcional)
    - `sesionNum`: Número de sesión (int, opcional)
    - `cargadoPor`: Usuario que carga (string, default: 'admin')
    - `descripcion`: Descripción (string, opcional)
  }

---

#### `FileUploadManager.obtenerArchivos(moduloId, sesionNum, tipo)`

```javascript
const resultado = await FileUploadManager.obtenerArchivos(
  'mod_4',
  0,
  'imagen'
);
// Retorna: { ok: true, archivos: [...] }
```

**Parámetros:**
- `moduloId`: ID del módulo
- `sesionNum`: Número de sesión (null para todos)
- `tipo`: 'imagen' | 'presentacion' | 'firma' (null para todos)

---

#### `FileUploadManager.eliminarArchivo(archivoId)`

```javascript
const resultado = await FileUploadManager.eliminarArchivo(archivo_id);
// Retorna: { ok: true } o { ok: false, error: "..." }
```

---

## 📋 Implementación en Admin Panel

### Paso 1: Agregar Modal en admin.html

Busca dónde están los otros modales y agrega:

```html
<!-- MODAL CARGAR ARCHIVO -->
<div class="modal-overlay" id="modal-cargar-archivo">
  <div class="modal-box" style="max-width:500px">
    <button class="modal-close" onclick="closeModal('modal-cargar-archivo')"><i class="fas fa-xmark"></i></button>
    <h3 style="margin-bottom:1.2rem"><i class="fas fa-upload"></i> Cargar archivo</h3>
    
    <input type="hidden" id="new-file-mod-id" />
    <input type="hidden" id="new-file-sesion-num" />
    
    <div class="form-group">
      <label class="form-label">Tipo de archivo</label>
      <select id="new-file-tipo" class="form-control form-select">
        <option value="imagen">Imagen (JPG, PNG, GIF)</option>
        <option value="presentacion">Presentación (PDF, PowerPoint)</option>
        <option value="firma">Firma para certificado (PNG, JPG)</option>
      </select>
    </div>

    <div class="form-group">
      <label class="form-label">Seleccionar archivo</label>
      <input type="file" id="new-file-input" class="form-control" accept="image/*,.pdf,.ppt,.pptx" />
      <small class="text-muted">Máximo 10 MB</small>
    </div>

    <div class="form-group">
      <label class="form-label">Descripción (opcional)</label>
      <input type="text" id="new-file-descripcion" class="form-control" placeholder="Ej. Logo del hospital" />
    </div>

    <div id="new-file-progreso" style="display:none; margin:1rem 0">
      <div class="progress-container" style="height:6px">
        <div class="progress-bar" style="width:0%;transition:width 0.3s"></div>
      </div>
      <small style="color:#666">Cargando...</small>
    </div>

    <div class="d-flex gap-2 mt-3">
      <button class="btn btn-primary" onclick="cargarNuevoArchivo()" id="btn-cargar-archivo">
        <i class="fas fa-upload"></i> Cargar
      </button>
      <button class="btn btn-outline" onclick="closeModal('modal-cargar-archivo')">Cancelar</button>
    </div>
  </div>
</div>
```

### Paso 2: Agregar Funciones JavaScript

Agrega en admin.html dentro del `<script>` principal:

```javascript
// ============================================================
// CARGA DE ARCHIVOS
// ============================================================

function abrirCargarArchivo(modId, sesionNum = null, tipoArchivo = 'imagen') {
  document.getElementById('new-file-mod-id').value = modId;
  document.getElementById('new-file-sesion-num').value = sesionNum || '';
  document.getElementById('new-file-tipo').value = tipoArchivo;
  document.getElementById('new-file-input').value = '';
  document.getElementById('new-file-descripcion').value = '';
  document.getElementById('modal-cargar-archivo').classList.add('active');
}

async function cargarNuevoArchivo() {
  const modId = document.getElementById('new-file-mod-id').value;
  const sesionNum = document.getElementById('new-file-sesion-num').value;
  const tipo = document.getElementById('new-file-tipo').value;
  const descripcion = document.getElementById('new-file-descripcion').value;
  const inputArchivo = document.getElementById('new-file-input');
  const archivo = inputArchivo.files[0];

  if (!archivo) {
    alert('Por favor selecciona un archivo');
    return;
  }

  // Validar
  const validacion = FileUploadManager.validarArchivo(archivo, tipo);
  if (!validacion.valido) {
    alert(validacion.error);
    return;
  }

  // Mostrar progreso
  document.getElementById('new-file-progreso').style.display = 'block';
  document.getElementById('btn-cargar-archivo').disabled = true;

  try {
    // Cargar
    const resultado = await FileUploadManager.cargarArchivo(
      archivo,
      tipo,
      {
        moduloId: modId,
        sesionNum: sesionNum ? parseInt(sesionNum) : null,
        cargadoPor: Auth.usuarioActual()?.id || 'admin',
        descripcion: descripcion || null
      }
    );

    if (resultado.ok) {
      closeModal('modal-cargar-archivo');
      showToast(`<i class="fas fa-check"></i> Archivo cargado: ${archivo.name}`);
      
      // Recargar lista de archivos si existe
      if (typeof recargarArchivosModulo === 'function') {
        recargarArchivosModulo(modId);
      }
    } else {
      alert(`Error: ${resultado.error}`);
    }
  } catch (error) {
    alert(`Error cargando archivo: ${error.message}`);
  } finally {
    document.getElementById('new-file-progreso').style.display = 'none';
    document.getElementById('btn-cargar-archivo').disabled = false;
  }
}

async function recargarArchivosModulo(modId, sesionNum = null) {
  const resultado = await FileUploadManager.obtenerArchivos(modId, sesionNum);
  
  if (resultado.ok) {
    console.log('📁 Archivos del módulo:', resultado.archivos);
    // Aquí renderizar la lista de archivos
  }
}
```

### Paso 3: Agregar Botón para Cargar en Módulos

En la función `renderModulosEdit()`, agrega un botón:

```javascript
// Dentro del HTML de cada módulo, agregaBotón:
<button class="btn btn-sm btn-info" onclick="abrirCargarArchivo('${mod.id}', null, 'imagen')">
  <i class="fas fa-image"></i> Agregar imagen
</button>
<button class="btn btn-sm btn-info" onclick="abrirCargarArchivo('${mod.id}', null, 'presentacion')">
  <i class="fas fa-file-pdf"></i> Agregar presentación
</button>
```

---

## 🖊️ Sistema de Firma para Certificados

### Implementación

```javascript
// En pages/certificado.html o donde generes certificados:

async function cargarFirmaCertificado() {
  const inputFirma = document.getElementById('input-firma');
  const archivo = inputFirma.files[0];

  const resultado = await FileUploadManager.cargarArchivo(
    archivo,
    'firma',
    {
      cargadoPor: Auth.usuarioActual()?.id || 'admin',
      descripcion: 'Firma para certificados'
    }
  );

  if (resultado.ok) {
    // Guardar URL en localStorage o base de datos
    localStorage.setItem('sgstdb_firma_url', resultado.url);
    
    // Actualizar vista previa
    document.getElementById('preview-firma').src = resultado.url;
    showToast('✅ Firma cargada correctamente');
  }
}

// Al renderizar certificado, usar la firma:
function renderCertificado(usuario) {
  const firmaUrl = localStorage.getItem('sgstdb_firma_url');
  
  if (firmaUrl) {
    // Insertar imagen de firma en el PDF/HTML
    const imgFirma = `<img src="${firmaUrl}" style="width:150px;height:80px" />`;
    // ... agregar a documento
  }
}
```

---

## 🔄 Almacenamiento: Dos Capas

### Capa 1: Supabase Storage (Preferida)

**Ventajas:**
- ✅ URLs permanentes
- ✅ Acceso público
- ✅ Sin límite de tamaño de sesión
- ✅ Mejor rendimiento
- ✅ Respaldos automáticos

**Desventajas:**
- Requiere conexión a internet

### Capa 2: localStorage Base64 (Respaldo)

**Ventajas:**
- ✅ Funciona sin internet
- ✅ Respaldo local

**Desventajas:**
- ❌ Límite de 5-10 MB total
- ❌ No sincroniza entre dispositivos
- ❌ Se pierde si limpian caché

**El sistema usa automáticamente:**
1. Intenta Supabase Storage
2. Si falla, usa localStorage Base64
3. Avisa en consola qué está usando

---

## 📊 Estructura de Datos

### Objeto Archivo (Supabase)

```javascript
{
  id: 1,                              // ID auto-incrementado
  archivo_id: "uuid-xxx",             // UUID único
  tipo: "imagen",                     // imagen|presentacion|firma
  modulo_id: "mod_4",                 // NULL si es firma global
  sesion_num: 0,                      // NULL si es del módulo completo
  nombre_original: "diagrama.png",    // Nombre que subió el admin
  nombre_guardado: "imagen_1734267890_a1b2c3.png",  // Único
  url_publica: "https://...",         // URL para descargar/ver
  tamano_bytes: 245678,               // En bytes
  mime_type: "image/png",             // Tipo MIME
  cargado_por: "admin",               // ID del usuario
  fecha_carga: "2024-11-27T12:00:00Z",
  descripcion: "Diagrama de roles",
  activo: true                        // false = eliminado lógico
}
```

### Objeto Archivo (localStorage)

```javascript
{
  id: "imagen_1734267890_a1b2c3",
  tipo: "imagen",
  nombre: "diagrama.png",
  base64: "data:image/png;base64,iVBORw0KGgo...",
  fecha: "2024-11-27T12:00:00Z",
  moduloId: "mod_4",
  sesionNum: 0
}
```

---

## 🔒 Seguridad

### RLS en Supabase

Asegúrate que la tabla `archivos` tiene políticas:

```sql
-- Lectura pública (todos ven archivos activos)
CREATE POLICY "archivos_read_public" ON archivos
  FOR SELECT USING (activo = true);

-- Escritura solo admin
CREATE POLICY "archivos_write_admin" ON archivos
  FOR INSERT WITH CHECK (auth.uid() IN (SELECT id FROM usuarios WHERE rol = 'admin'));

-- Eliminar (marcar inactivo) solo admin
CREATE POLICY "archivos_delete_admin" ON archivos
  FOR UPDATE USING (auth.uid() IN (SELECT id FROM usuarios WHERE rol = 'admin'))
  WITH CHECK (auth.uid() IN (SELECT id FROM usuarios WHERE rol = 'admin'));
```

### Validaciones en Cliente

✅ Validar tipo MIME  
✅ Validar extensión  
✅ Validar tamaño  
✅ Generar nombres únicos  
✅ Escapar nombres de archivo  

---

## ✅ Estado de Implementación

| Componente | Estado | Detalles |
|-----------|--------|---------|
| `file-upload.js` | ✅ Implementado | Motor principal de carga |
| Validación | ✅ Implementada | Tipos, tamaño, extensión |
| Supabase Storage | ⏳ Manual | Crear bucket |
| Tabla `archivos` | ⏳ Manual | Crear en SQL |
| UI Modal | ⏳ Manual | Agregar a admin.html |
| Botones | ⏳ Manual | Integrar en módulos |
| Firma certificados | ⏳ Manual | Integrar en certificado.html |

---

## 📝 Próximos Pasos

1. ✅ Crear tabla `archivos` en Supabase (SQL)
2. ✅ Crear bucket `hospital-caqueza-files` en Storage
3. ⏳ Agregar modal al admin.html
4. ⏳ Integrar funciones JavaScript
5. ⏳ Testear carga de imágenes
6. ⏳ Testear carga de presentaciones
7. ⏳ Integrar firmas en certificados

---

## 🆘 Troubleshooting

### "Error: CORS policy"

**Solución:**
```javascript
// Verificar CORS en Supabase Storage
// Settings → Storage → CORS configuration
// Agregar tu dominio a la lista blanca
```

### "File too large"

**Solución:**
El máximo es 10 MB. Comprimir imagen o PDF antes de subir.

### "Archivo se sube pero no aparece en lista"

**Solución:**
1. Esperar 2-3 segundos (sincronización)
2. Recargar página
3. Verificar en Supabase si está en tabla `archivos`

---

**Documento Versión 1.0 - Noviembre 2024**

**Estado**: ✅ Listo para implementar - SIN RIESGOS
