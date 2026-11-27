# 🔧 Funciones JavaScript - Referencia Completa

## Archivo: `auth.js`

Gestiona autenticación, login/logout y sesión de usuario.

### `Auth.login(email, contraseña)`
**Propósito:** Autenticar usuario en Supabase Auth.

```javascript
async function login(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email, password
  });
  
  if (error) {
    // Mostrar error
    return { ok: false, error: error.message };
  }
  
  // Crear perfil en table 'usuarios' si no existe
  const usuario = data.user;
  await crearOActualizarUsuario(usuario);
  
  // Guardar sesión en localStorage
  localStorage.setItem('usuario_actual', JSON.stringify(usuario));
  
  return { ok: true, usuario };
}
```

**Parámetros:**
- `email` (string): Email del usuario
- `contraseña` (string): Contraseña

**Retorna:**
```javascript
{ ok: true, usuario: {...} }  // Éxito
{ ok: false, error: "mensaje" }  // Error
```

---

### `Auth.logout()`
**Propósito:** Cerrar sesión y limpiar localStorage.

```javascript
async function logout() {
  await supabase.auth.signOut();
  localStorage.removeItem('usuario_actual');
  window.location.href = 'index.html';
}
```

---

### `Auth.usuarioActual()`
**Propósito:** Obtener datos del usuario logueado.

```javascript
function usuarioActual() {
  const json = localStorage.getItem('usuario_actual');
  return json ? JSON.parse(json) : null;
}
```

**Retorna:**
```javascript
{ id: "uuid", email: "user@hospital.com", ... }  // Usuario logueado
null  // Sin usuario
```

---

### `Auth.esAdmin()`
**Propósito:** Validar si usuario es administrador.

```javascript
function esAdmin() {
  const usuario = usuarioActual();
  return usuario && usuario.email === 'admin@hospital.com';  // O tu email admin
}
```

**Retorna:** `true` si es admin, `false` si no.

---

## Archivo: `database.js`

Gestiona caché local de la BD (localStorage) y sincronización.

### `DB.getModulos()`
**Propósito:** Obtener lista de módulos desde caché.

```javascript
function getModulos() {
  const json = localStorage.getItem(MODULES_KEY);
  return json ? JSON.parse(json) : [];
}
```

**Retorna:**
```javascript
[
  {
    id: "uuid-1",
    titulo: "Conoce nuestro SG-SST",
    descripcion: "...",
    pantallas: [ {...}, {...} ],
    ...
  },
  { ... }
]
```

**Notas:**
- Datos en caché local (rápido)
- Se actualiza al entrar a dashboard
- Si está vacío, se sincroniza desde Supabase

---

### `DB.getModuloById(id)`
**Propósito:** Obtener módulo específico por ID.

```javascript
function getModuloById(id) {
  const modulos = getModulos();
  return modulos.find(m => m.id === id);
}
```

**Parámetros:**
- `id` (string): UUID del módulo

**Retorna:** Objeto módulo o `undefined` si no existe.

---

### `DB.actualizarModulo(id, cambios)`
**Propósito:** Modificar módulo en caché Y en Supabase.

```javascript
function actualizarModulo(id, cambios) {
  const modulos = getModulos();
  const idx = modulos.findIndex(m => m.id === id);
  
  if (idx === -1) return;
  
  modulos[idx] = { ...modulos[idx], ...cambios };
  localStorage.setItem(MODULES_KEY, JSON.stringify(modulos));
  
  // Sincronizar a Supabase (asincrónico)
  if (typeof SupabaseAPI !== 'undefined') {
    SupabaseAPI.updateModulo(modulos[idx]);
  }
}
```

**Parámetros:**
- `id` (string): UUID del módulo
- `cambios` (object): Campos a actualizar

**Ejemplo:**
```javascript
DB.actualizarModulo('mod-1', {
  titulo: 'Nuevo título',
  pantallas: [...]
});
```

---

### `DB.getPreguntas(moduloId)`
**Propósito:** Obtener preguntas de un módulo.

```javascript
function getPreguntas(moduloId) {
  const json = localStorage.getItem(QUESTIONS_KEY);
  const todas = json ? JSON.parse(json) : [];
  return todas.filter(p => p.modulo_id === moduloId);
}
```

**Parámetros:**
- `moduloId` (string): UUID del módulo

**Retorna:** Array de preguntas del módulo.

---

### `DB.guardarRespuesta(usuarioId, moduloId, preguntaId, respuesta)`
**Propósito:** Registrar respuesta de usuario.

```javascript
function guardarRespuesta(usuarioId, moduloId, preguntaId, respuesta) {
  const json = localStorage.getItem(ANSWERS_KEY) || '[]';
  const respuestas = JSON.parse(json);
  
  const idx = respuestas.findIndex(r => 
    r.usuario_id === usuarioId && r.pregunta_id === preguntaId
  );
  
  const ahora = new Date().toISOString();
  const nueva = {
    id: 'temp-' + Date.now(),
    usuario_id: usuarioId,
    modulo_id: moduloId,
    pregunta_id: preguntaId,
    respuesta_usuario: respuesta,
    fecha_respuesta: ahora
  };
  
  if (idx === -1) {
    respuestas.push(nueva);
  } else {
    respuestas[idx] = { ...respuestas[idx], ...nueva };
  }
  
  localStorage.setItem(ANSWERS_KEY, JSON.stringify(respuestas));
  
  // Sincronizar a Supabase
  if (typeof SupabaseAPI !== 'undefined') {
    SupabaseAPI.saveRespuesta(nueva);
  }
}
```

**Parámetros:**
- `usuarioId` (string): UUID del usuario
- `moduloId` (string): UUID del módulo
- `preguntaId` (string): UUID de la pregunta
- `respuesta` (string): 'A', 'B', 'C' o 'D'

---

## Archivo: `supabase-api.js`

Sincroniza datos entre navegador y Supabase.

### `SupabaseAPI.fetchModulos()`
**Propósito:** Descargar módulos desde Supabase.

```javascript
async function fetchModulos() {
  const { data, error } = await supabase
    .from('modulos')
    .select('*')
    .eq('activo', true)
    .order('orden', { ascending: true });
  
  if (error) return { ok: false, error };
  
  localStorage.setItem(MODULES_KEY, JSON.stringify(data));
  return { ok: true, modulos: data };
}
```

**Retorna:**
```javascript
{ ok: true, modulos: [...] }  // Éxito
{ ok: false, error: "..." }  // Error Supabase
```

---

### `SupabaseAPI.updateModulo(modulo)`
**Propósito:** Actualizar módulo en Supabase.

```javascript
async function updateModulo(modulo) {
  const { data, error } = await supabase
    .from('modulos')
    .update(modulo)
    .eq('id', modulo.id)
    .select();
  
  if (error) return { ok: false, error };
  
  return { ok: true, modulo: data[0] };
}
```

**Parámetros:**
- `modulo` (object): Objeto módulo actualizado

**Notas:**
- Se llama automáticamente desde `DB.actualizarModulo()`
- Espera a que termine antes de refrescar UI

---

### `SupabaseAPI.fetchPreguntas(moduloId)`
**Propósito:** Descargar preguntas de un módulo.

```javascript
async function fetchPreguntas(moduloId) {
  const { data, error } = await supabase
    .from('preguntas')
    .select('*')
    .eq('modulo_id', moduloId)
    .eq('activa', true)
    .order('numero', { ascending: true });
  
  if (error) return { ok: false, error };
  
  localStorage.setItem(QUESTIONS_KEY, JSON.stringify(data));
  return { ok: true, preguntas: data };
}
```

**Parámetros:**
- `moduloId` (string): UUID del módulo

---

### `SupabaseAPI.saveRespuesta(respuesta)`
**Propósito:** Guardar respuesta en Supabase.

```javascript
async function saveRespuesta(respuesta) {
  const { data, error } = await supabase
    .from('respuestas')
    .upsert(respuesta, { onConflict: 'usuario_id,pregunta_id' });
  
  if (error) return { ok: false, error };
  
  return { ok: true, respuesta: data[0] };
}
```

**Notas:**
- Usa `upsert`: inserta si no existe, actualiza si ya existe
- Se llama cada vez que usuario responde una pregunta

---

### `SupabaseAPI.fetchUsuarios()`
**Propósito:** Listar todos los usuarios (solo admin).

```javascript
async function fetchUsuarios() {
  const { data, error } = await supabase
    .from('usuarios')
    .select('*')
    .order('fecha_registro', { ascending: false });
  
  if (error) return { ok: false, error };
  
  return { ok: true, usuarios: data };
}
```

---

### `SupabaseAPI.saveCertConfig(config)`
**Propósito:** Guardar configuración de certificado.

```javascript
async function saveCertConfig(config) {
  const { data, error } = await supabase
    .from('certificado_config')
    .upsert(config, { onConflict: 'id' });
  
  if (error) return { ok: false, error };
  
  localStorage.setItem(CERT_CONFIG_KEY, JSON.stringify(config));
  return { ok: true, config: data[0] };
}
```

---

## Archivo: `file-upload.js`

Gestiona carga y descarga de archivos.

### `FileUploadManager.validarArchivo(archivo, tipo)`
**Propósito:** Validar archivo antes de subirlo.

```javascript
function validarArchivo(archivo, tipo) {
  // Validaciones según tipo
  const validaciones = {
    imagen: {
      maxSize: 10 * 1024 * 1024,  // 10 MB
      mimes: ['image/png', 'image/jpeg', 'image/gif', 'image/webp'],
      exts: ['.jpg', '.jpeg', '.png', '.gif', '.webp']
    },
    presentacion: {
      maxSize: 10 * 1024 * 1024,  // 10 MB
      mimes: ['application/pdf', 'application/vnd.ms-powerpoint', 
              'application/vnd.openxmlformats-officedocument.presentationml.presentation'],
      exts: ['.pdf', '.ppt', '.pptx']
    },
    firma: {
      maxSize: 2 * 1024 * 1024,   // 2 MB
      mimes: ['image/png', 'image/jpeg'],
      exts: ['.png', '.jpg', '.jpeg']
    }
  };
  
  const val = validaciones[tipo];
  
  // Validar tamaño
  if (archivo.size > val.maxSize) {
    return {
      valido: false,
      error: `Archivo muy grande (máx ${val.maxSize / 1024 / 1024} MB)`
    };
  }
  
  // Validar MIME type
  if (!val.mimes.includes(archivo.type)) {
    return {
      valido: false,
      error: `Tipo de archivo no permitido`
    };
  }
  
  return { valido: true };
}
```

**Parámetros:**
- `archivo` (File): Objeto File del input
- `tipo` (string): 'imagen', 'presentacion' o 'firma'

**Retorna:**
```javascript
{ valido: true }                    // OK
{ valido: false, error: "..." }     // No válido
```

---

### `FileUploadManager.cargarArchivo(archivo, tipo, metadatos)`
**Propósito:** Subir archivo a Supabase Storage.

```javascript
async function cargarArchivo(archivo, tipo, metadatos) {
  // Generar nombre único
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(7);
  const ext = archivo.name.split('.').pop();
  const nombreGuardado = `${tipo}_${timestamp}_${random}.${ext}`;
  const ruta = `${tipo}/${nombreGuardado}`;
  
  try {
    // 1. Subir a Supabase Storage
    const { data, error } = await supabase.storage
      .from('hospital-caqueza-files')
      .upload(ruta, archivo, {
        cacheControl: '3600',
        upsert: false
      });
    
    if (error) throw new Error(error.message);
    
    // 2. Generar URL pública
    const { data: url_data } = supabase.storage
      .from('hospital-caqueza-files')
      .getPublicUrl(ruta);
    
    const url_publica = url_data.publicUrl;
    
    // 3. Guardar metadatos en tabla 'archivos'
    const archivo_id = crypto.randomUUID();
    const { error: db_error } = await supabase
      .from('archivos')
      .insert({
        archivo_id,
        tipo,
        modulo_id: metadatos.moduloId || 'sistema',
        sesion_num: metadatos.sesionNum || null,
        nombre_original: archivo.name,
        nombre_guardado: nombreGuardado,
        url_publica,
        tamano_bytes: archivo.size,
        mime_type: archivo.type,
        cargado_por: metadatos.cargadoPor,
        descripcion: metadatos.descripcion || null
      });
    
    if (db_error) throw new Error(db_error.message);
    
    return {
      ok: true,
      url: url_publica,
      archivoId: archivo_id
    };
    
  } catch (error) {
    // Fallback a localStorage
    if (typeof error === 'object' && error.message.includes('network')) {
      return cargarArchivoLocal(archivo, tipo, metadatos);
    }
    
    return {
      ok: false,
      error: error.message
    };
  }
}
```

**Parámetros:**
- `archivo` (File): Objeto File
- `tipo` (string): 'imagen', 'presentacion' o 'firma'
- `metadatos` (object): `{ moduloId, sesionNum, cargadoPor, descripcion }`

**Retorna:**
```javascript
{ ok: true, url: "https://...", archivoId: "uuid" }  // Éxito
{ ok: false, error: "..." }                          // Error
```

---

### `FileUploadManager.obtenerArchivos(moduloId, sesionNum, tipo)`
**Propósito:** Listar archivos de un módulo/sección.

```javascript
async function obtenerArchivos(moduloId, sesionNum = null, tipo = null) {
  let query = supabase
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
  
  const { data, error } = await query
    .order('fecha_carga', { ascending: false });
  
  if (error) return { ok: false, error };
  
  return { ok: true, archivos: data };
}
```

**Parámetros:**
- `moduloId` (string): UUID del módulo
- `sesionNum` (int): Número de sección (opcional)
- `tipo` (string): 'imagen', 'presentacion', 'firma' (opcional)

---

### `FileUploadManager.eliminarArchivo(archivoId)`
**Propósito:** Marcar archivo como inactivo (soft delete).

```javascript
async function eliminarArchivo(archivoId) {
  const { error } = await supabase
    .from('archivos')
    .update({ activo: false })
    .eq('archivo_id', archivoId);
  
  if (error) return { ok: false, error };
  
  // Opcionalmente: eliminar también de Storage
  // await supabase.storage.from('hospital-caqueza-files').remove([...]);
  
  return { ok: true };
}
```

**Parámetros:**
- `archivoId` (string): UUID del archivo

---

## Archivo: `admin-editor-visual.js`

Funciones específicas del panel admin.

### `renderModulosEdit()`
**Propósito:** Renderizar lista de módulos para edición.

(Ver admin.html para implementación)

**Funciones relacionadas:**
- `abrirEditarPantalla(modId, pantIdx)` - Abrir modal de edición
- `guardarPantalla()` - Guardar cambios de pantalla
- `abrirAgregarApartado(modId)` - Modal de nuevo apartado
- `guardarNuevoApartado()` - Crear nuevo apartado
- `pedirEliminarApartado(modId, apartIdx)` - Confirmar eliminación

---

## Archivo: `certificado.html`

Funciones para generación de certificado.

### `renderCertificado()`
**Propósito:** Renderizar el HTML visual del certificado.

```javascript
function renderCertificado() {
  const cfg = getCertConfig();
  const usuario = Auth.usuarioActual();
  
  // Cargar progreso del usuario
  const respuestas = DB.getRespuestasUsuario(usuario.id);
  const modulos = DB.getModulos();
  
  // ... genera HTML del certificado
  
  document.getElementById('certificado-visual').innerHTML = htmlCert;
}
```

---

### `descargarPDF()`
**Propósito:** Capturar certificado y generar PDF.

```javascript
async function descargarPDF() {
  // 1. Esperar a que carguen fuentes e imágenes
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }
  
  // 2. Capturar certificado con html2canvas
  const canvas = await html2canvas(
    document.getElementById('certificado-visual'),
    { scale: 2, useCORS: true }
  );
  
  // 3. Generar PDF con jsPDF
  const { jsPDF } = window.jspdf;
  const pdf = new jsPDF();
  const imgData = canvas.toDataURL('image/jpeg', 0.95);
  pdf.addImage(imgData, 'JPEG', 10, 10, 190, 277);
  
  // 4. Descargar
  const nombre = `Certificado_${usuario.nombre.replace(/\s+/g, '_')}.pdf`;
  pdf.save(nombre);
}
```

---

## Checklist de Funciones Críticas

- ✅ `Auth.login()` - Autenticación
- ✅ `Auth.logout()` - Cerrar sesión
- ✅ `DB.getModulos()` - Cargar módulos
- ✅ `DB.guardarRespuesta()` - Registrar quiz
- ✅ `SupabaseAPI.updateModulo()` - Sincronizar admin
- ✅ `FileUploadManager.cargarArchivo()` - Subir archivos
- ✅ `FileUploadManager.obtenerArchivos()` - Listar archivos
- ✅ `descargarPDF()` - Generar certificado

---

**Última actualización:** 27 de noviembre de 2026
