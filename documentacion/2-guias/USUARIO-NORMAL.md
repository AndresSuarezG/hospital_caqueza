# 👤 Guía del Usuario Normal (Participante)

## Acceso a la Plataforma

**URL:** `https://tuapp.vercel.app/` (página de inicio)

**Pasos para entrar:**
1. Entra a la URL
2. Verás formulario de login con:
   - Email (usuario@hospital.com)
   - Contraseña

3. Haz clic en **"Iniciar sesión"**
4. Si es tu primer acceso, se crea tu perfil automáticamente
5. Te redirige a **Dashboard** (menú principal)

---

## 1️⃣ Dashboard - Menú Principal

### Pantalla de bienvenida
Verás:
- Tu nombre y foto de perfil
- Progreso general (% completado)
- 4 módulos disponibles (tarjetas)

### Información de módulo
Cada tarjeta muestra:
- 🏢 Icono del módulo (emoji)
- Título (ej: "Conoce nuestro SG-SST")
- Breve descripción
- **Progreso:** Barra con % de avance
- **Estado:** "Sin iniciar" / "En progreso" / "Completado" ✅

### Acciones

**Continuar módulo:**
Haz clic en la tarjeta del módulo → Abre `modulo.html` con el contenido.

**Ver certificado:**
Si completas todos los módulos, verás botón:
- 🏆 **"Descargar certificado"** (dorado/verde)

Haz clic → Va a `certificado.html` para descargar PDF.

**Ver progreso:**
Algunos navegadores muestran:
- Módulos aprobados: 3/4
- Porcentaje: 75%
- Fecha última actividad

---

## 2️⃣ Módulo - Contenido Interactivo

### Estructura de un módulo
Cada módulo tiene **secciones (pantallas)**:

**Ejemplo: Módulo 1 - "Conoce nuestro SG-SST"**
- 📋 Sección 1: "¿Qué es el SG-SST?"
- 🎯 Sección 2: "¿Para qué sirve?"
- 👥 Sección 3: "¿Quién participa?"
- ⚖️ Sección 4: "Normatividad esencial"

### Navegar por secciones
1. En la parte superior/lateral verás índice de secciones
2. Haz clic en sección para leer contenido
3. El contenido muestra:
   - Texto educativo (formateado con títulos, listas, etc.)
   - 📸 **Imágenes** (si el admin cargó material de apoyo)
   - 📄 **Presentaciones** (PDF, PowerPoint - abre nueva pestaña)

### Descargar material de apoyo
Si hay archivos cargados en la sección, verás:
```
📄 Material de apoyo:
  🖼️ imagen_123.png [Descargar]
  📄 presentacion_456.pdf [Descargar]
```

Haz clic en **[Descargar]** → Se descarga a tu computadora.

---

## 3️⃣ Quiz - Evaluación

### Responder preguntas
Después de leer cada sección, verás **preguntas de opción múltiple**:

**Ejemplo:**
```
❓ Pregunta 1: "¿Cuál es el objetivo principal del SG-SST?"

○ A) Solo cumplir con la ley
● B) Proteger la salud y seguridad de los trabajadores
○ C) Reducir costos
○ D) Ninguna de las anteriores
```

### Enviar respuesta
1. Selecciona una opción (A, B, C o D)
2. Verás retroalimentación **inmediata**:
   - ✅ **"¡Correcto!"** si acertaste
   - ❌ **"Incorrecto"** + explicación si fallas

3. La respuesta se guarda en Supabase automáticamente

### Cambiar respuesta
Puedes volver a responder la misma pregunta:
1. Deselecciona la opción anterior
2. Selecciona otra
3. Se actualiza automáticamente

---

## 4️⃣ Progreso - Seguimiento de Avance

### Ver tu progreso
- En **Dashboard** ves barra con %
- En cada **módulo** ves cuántas preguntas respondiste
- En **Certificado** verás si cumples requisitos

### Requisitos para certificado
Debes:
- ✅ Completar todos los 4 módulos
- ✅ Responder las preguntas de cada módulo
- ✅ (Opcional) Alcanzar % mínimo de aciertos

Si cumples → Botón "🏆 Descargar certificado" se activa.

---

## 5️⃣ Certificado - Descarga

### Cuando se activa
Después de completar todos los módulos, en **Dashboard** ves:

```
🏆 ¡Felicitaciones!
Has completado todos los módulos.
Ya puedes descargar tu certificado de aprobación.

[Descargar certificado]
```

### Descargar PDF
1. Haz clic en **"Descargar certificado"**
2. Se abre página con vista previa
3. Verás certificado con:
   - Logo Hospital Cáqueza
   - Tu nombre
   - "CERTIFICADO DE APROBACIÓN"
   - Módulos completados
   - Fecha de emisión
   - 🖊️ **Firma del Profesional SST** (imagen escaneada)
   - Código de verificación único

### Opciones
- **Descargar PDF:** Botón azul "⬇️ Descargar PDF" → Se descarga a tu PC
- **Imprimir:** Botón "🖨️ Imprimir" → Abre diálogo de impresión del navegador

### Verificación
Código en certificado (ej: `CERT-HSR-A1B2C3D4E5F6`):
- Único para cada usuario
- Permite verificar autenticidad del certificado
- Formato: Prefijo + código aleatorio

---

## Troubleshooting - Usuario Normal

### No puedo entrar (error login)
**Problema:** Email o contraseña incorrectos.

**Solución:**
1. Verifica que escribiste email correctamente
2. Si olvidaste contraseña, contacta al admin
3. Verifica que tu cuenta está creada en Supabase `usuarios` tabla

### Veo módulos pero sin contenido
**Problema:** Módulo se abre vacío.

**Solución:**
1. Haz refresh: F5 o Ctrl+R
2. Cierra sesión y vuelve a entrar
3. Verifica conexión a internet

### Los archivos no descargan
**Problema:** Hago clic en "Descargar" pero no pasa nada.

**Solución:**
1. Verifica tu navegador bloqueador de pop-ups (desactiva para esta URL)
2. Verifica que el archivo realmente cargó el admin
3. Si error 404: contacta admin para verificar URL de Supabase Storage

### El certificado no muestra firma
**Problema:** Descargo PDF pero firma está en blanco.

**Solución:**
1. Recarga página: Ctrl+Shift+R
2. Contacta admin: firma podría no estar cargada aún

### Pierdo progreso cuando salgo
**Problema:** Cierro navegador y cuando vuelvo, perdí respuestas.

**Solución:**
- **NO debería pasar:** Las respuestas se guardan en Supabase
- Si pasa: Error de red. Verifica DevTools → Console

### Demasiado lento
**Problema:** Página tarda mucho en cargar.

**Solución:**
1. Verifica conexión a internet
2. Limpia caché: Ctrl+Shift+Delete
3. Intenta otra navegador

---

## Consejos para Mejor Experiencia

✅ **Usa navegador moderno:** Chrome, Firefox, Edge, Safari  
✅ **Conexión estable:** WiFi o 4G confiable  
✅ **Lee con atención:** El contenido es importante para el quiz  
✅ **No presiones atrás:** Usa navegación dentro de la app  
✅ **Descarga certificado:** Guárdalo para tu registro  

---

## Privacidad y Datos

**¿Qué datos se recopilan?**
- Nombre, email, documento
- Cargo, área, sede
- Respuestas a preguntas
- Fecha/hora de actividad

**¿Quién tiene acceso?**
- Solo tú y el hospital (admin)
- Los datos NO se comparten con terceros

**¿Cuánto duran mis datos?**
- Se guardan indefinidamente en Supabase
- Puedes solicitar eliminación al admin

---

## Contacto

**Problemas técnicos:** Contacta al administrador del sistema  
**Contenido del curso:** Contacta al área de SG-SST

---

**Última actualización:** 27 de noviembre de 2026
