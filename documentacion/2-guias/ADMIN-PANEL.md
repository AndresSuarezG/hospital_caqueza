# 👨‍💼 Guía del Panel de Administración

## Acceso al Panel Admin

**URL:** `https://tuapp.vercel.app/pages/admin.html`

**Requisitos:**
- Email: `admin@hospital.com` (configurable en `auth.js`)
- Contraseña: La que estableciste en Supabase

**Validación:**
```javascript
// En auth.js
function esAdmin() {
  const usuario = usuarioActual();
  return usuario && usuario.email === 'admin@hospital.com';
}
```

Si no eres admin, verás error "Acceso denegado".

---

## 1️⃣ Gestión de Usuarios

### Visualizar todos los usuarios
1. Panel Admin → **"Usuarios"** (pestaña)
2. Se muestra tabla con:
   - Nombre, documento, cargo, área
   - Sede, vinculación, formación
   - Módulos completados, estado, fecha registro

### Filtrar usuarios
Usa los 3 campos de búsqueda:
- **"Buscar por nombre o documento"** - Búsqueda en tiempo real
- **"Todas las sedes"** - Filtrar por ubicación
- **"Todos los estados"** - Filtrar por: sin_iniciar, en_progreso, completado

### Exportar a Excel
Botón **"Exportar Excel"** → Descarga tabla con toda la información.

---

## 2️⃣ Gestión de Módulos

### Ver módulos
Panel Admin → **"Módulos"** pestaña

Verás tarjetas de cada módulo con:
- 🏢 Icono (emoji)
- Título y descripción
- Botón **"Editar pantallas"** (azul)
- Botón **"✚ Agregar nuevo apartado"** (verde)

### Editar un módulo

#### A. Editar pantallas existentes
1. Haz clic en **"Editar pantallas"** del módulo
2. Se expande y muestra tabla:

| # | Título | Icono | Acciones | **Archivos** |
|---|--------|-------|----------|-------------|
| 1 | ¿Qué es el SG-SST? | 📋 | [Editar] [Eliminar] | 🖼️ 📄 |

3. Haz clic en **[Editar]** para modificar:
   - Título de la pantalla
   - Contenido (HTML permitido)
   - Icono (emoji)

4. Haz clic en **[Eliminar]** para borrar una pantalla.

#### B. Agregar nuevo apartado
1. Dentro de "Editar pantallas", haz clic en **"✚ Agregar nuevo apartado"** (verde)
2. Modal con campos:
   - Título (requerido)
   - Contenido (requerido, HTML permitido)
   - Icono (opcional, emoji)
3. Haz clic en **"Guardar"**

---

## 3️⃣ Carga de Archivos por Sección

### Cargar imagen/presentación a una sección
1. En la tabla de "Editar pantallas", ve a la columna **"Archivos"**
2. Haz clic en:
   - 🖼️ **Icono imagen** → Selecciona PNG/JPG/GIF/WebP (máx 10 MB)
   - 📄 **Icono PDF** → Selecciona PDF/PPT/PPTX (máx 10 MB)
3. Se abre modal "Cargar archivo"
4. Selecciona archivo + descripción opcional
5. Haz clic en **"Cargar"**

**Resultado:**
- ✅ Archivo sube a Supabase Storage
- ✅ URL pública guardada en tabla `archivos`
- ✅ Visible para TODOS los usuarios (en módulo.html)

### Ver archivos cargados
En `modulo.html`, usuarios verán:
```
📄 Archivos del material de apoyo:
  🖼️ imagen_123.png (Descargar | Eliminar)
  📄 presentacion_456.pdf (Descargar | Eliminar)
```

---

## 4️⃣ Gestión de Firma del Profesional SST

### Cargar firma
Panel Admin → **"Certificado"** pestaña

Busca sección **"Firma (Profesional SST)"**:

1. Campos de texto:
   - Nombre del firmante
   - Cargo
   - Entidad

2. **Nueva:** "Imagen de la firma"
   - Haz clic en selector de archivo
   - Selecciona PNG o JPG (máx 2 MB)
   - Haz clic en botón **"🔼 Subir firma"**

3. **Preview:**
   - Se muestra imagen de firma cargada
   - Botón **"🗑️ Eliminar"** para remover

### Resultado
La firma aparecerá en TODOS los certificados descargados:
```
[ Imagen de firma del profesional ]
Nombre Firma
Cargo
Entidad
```

---

## 5️⃣ Configuración del Certificado

Panel Admin → **"Certificado"** pestaña

Campos editables:
- **Título principal** → "Inducción SG-SST" (año se agrega auto)
- **Subtítulo** → "Certificado de Aprobación"
- **Institución** → Hospital name
- **Texto del cuerpo** → Párrafo principal del certificado
- **Vigencia** → "Un (1) año"
- **Horas** → "4 horas"
- **Firma (Profesional SST)** → Nombre, cargo, entidad, **imagen**
- **Prefijo código** → "CERT-HSR-" (se genera código único automático)

**Vista previa:** A la derecha ves miniatura del certificado en tiempo real.

**Guardar cambios:** Botón azul **"💾 Guardar cambios"**
- Se guarda en `localStorage` (caché)
- Se sincroniza a Supabase `certificado_config` tabla

---

## 6️⃣ Gestión de Preguntas (Quiz)

Panel Admin → **"Preguntas"** pestaña

### Crear pregunta
1. Selecciona módulo en dropdown
2. Haz clic en **"➕ Nueva pregunta"**
3. Modal con:
   - Enunciado (texto de pregunta)
   - Opción A, B, C, D
   - Respuesta correcta (dropdown)
   - Explicación (opcional)
4. Haz clic **"Guardar pregunta"**

### Editar/eliminar
Tabla de preguntas:
- **Editar** → Abre modal pre-llenado
- **Eliminar** → Pide confirmación

---

## 7️⃣ Reporte de Progreso

Panel Admin → **"Progreso"** pestaña

Muestra tabla:
| Usuario | Sede | Módulos aprobados | % Completado | Estado final |
|---------|------|-------------------|--------------|------------|
| Juan Pérez | Hospital San Rafael | 4/4 | 100% | ✅ Completado |
| María González | CS Guayabetal | 2/4 | 50% | ⏳ En progreso |

**Exportar:** Botón **"Exportar Excel"** con datos de progreso.

---

## Troubleshooting - Panel Admin

### "Acceso denegado"
**Problema:** Intentas entrar pero dice que no eres admin.

**Solución:**
1. Verifica que tu email sea `admin@hospital.com` (o el configurado en `auth.js`)
2. Si cambió, edita `auth.js`:
   ```javascript
   function esAdmin() {
     const usuario = usuarioActual();
     return usuario && usuario.email === 'TU_EMAIL_ADMIN@hospital.com';
   }
   ```

### Los cambios no se guardan
**Problema:** Hago cambios pero no se persisten.

**Solución:**
1. Verifica conexión Supabase: Abre DevTools → Network → checa si hay errores 403/404
2. Verifica que Supabase keys en `supabase-config.js` sean válidas
3. Haz hard refresh: Ctrl+Shift+R

### Los archivos no suben
**Problema:** Error al cargar imagen/presentación/firma.

**Solución:**
1. Verifica tamaño: máx 10 MB (imágenes), 2 MB (firmas)
2. Verifica MIME type: PNG, JPG para imágenes; PDF, PPT para presentaciones
3. Bucket `hospital-caqueza-files` debe existir en Supabase y estar **PÚBLICO**
4. Ver error en DevTools Console

### El certificado no tiene firma
**Problema:** Descargo certificado pero no ve la firma.

**Solución:**
1. Verifica que subiste firma en Panel Admin → Certificado
2. Recarga certificado.html: Ctrl+Shift+R
3. Verifica que `firmaImagenUrl` está en `certificado_config` tabla de Supabase

---

## Checklist de Configuración Inicial

- [ ] Email admin configurado en `auth.js`
- [ ] Tabla `certificado_config` creada en Supabase
- [ ] Bucket `hospital-caqueza-files` creado y PUBLIC
- [ ] Módulos cargados en tabla `modulos`
- [ ] Preguntas creadas en tabla `preguntas`
- [ ] Firma subida en Panel Admin
- [ ] Certificado config guardado

---

**Última actualización:** 27 de noviembre de 2026
