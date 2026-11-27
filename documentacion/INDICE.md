# 📚 Índice de Documentación - Hospital Cáqueza SG-SST

**Última actualización:** 27 de noviembre de 2026  
**Versión:** 2.0 (Firmas + Archivos por sección)

---

## 🎯 Comienza Aquí

### [`00-COMIENZA-AQUI.md`](./00-COMIENZA-AQUI.md)
**Para:** Todos (especialmente nuevos desarrolladores)

Contenido:
- Visión general de la app
- Arquitectura del sistema
- Stack tecnológico
- Estructura de carpetas
- Flujo de datos
- Roles de usuario
- Características principales
- Próximos pasos

**Tiempo de lectura:** 10 minutos

---

## ✅ Verificación

### [`VERIFICACION-FINAL.md`](./VERIFICACION-FINAL.md)
**Para:** Desarrolladores que quieren confirmar que todo está bien

Contenido:
- Checklist de verificación
- Persistencia de datos en Supabase
- Botones funcionales (admin + usuario)
- Sincronización Supabase
- Cache-busting
- Resumen de características
- Conclusión: Estado de producción

**Tiempo de lectura:** 5 minutos

---

## 🏗️ Arquitectura (Carpeta `1-arquitectura/`)

### [`1-arquitectura/TABLAS-SUPABASE.md`](./1-arquitectura/TABLAS-SUPABASE.md)
**Para:** Desarrolladores que necesitan entender BD

Contenido:
- 9 tablas principales
- Campos, tipos, relaciones
- Índices y constraints
- Supabase Storage bucket
- Consultas SQL comunes
- Backups recomendados

**Tiempo de lectura:** 20 minutos

---

## 📖 Guías de Usuario (Carpeta `2-guias/`)

### [`2-guias/ADMIN-PANEL.md`](./2-guias/ADMIN-PANEL.md)
**Para:** Administradores del sistema

Contenido:
- Acceso y autenticación
- Gestión de usuarios (ver, filtrar, exportar)
- Gestión de módulos (editar, agregar secciones)
- **Carga de archivos por sección** ✨
- Gestión de firma profesional SST ✨
- Configuración de certificado
- Gestión de preguntas (quiz)
- Reporte de progreso
- Troubleshooting admin

**Tiempo de lectura:** 15 minutos

---

### [`2-guias/USUARIO-NORMAL.md`](./2-guias/USUARIO-NORMAL.md)
**Para:** Participantes / Usuarios finales

Contenido:
- Acceso a plataforma
- Dashboard (menú principal)
- Módulos (contenido interactivo)
- Material de apoyo (descargar archivos)
- Quiz (evaluación)
- Progreso (seguimiento)
- Certificado (descarga PDF)
- Troubleshooting usuario
- Consejos y privacidad

**Tiempo de lectura:** 10 minutos

---

## 🔧 API & Desarrollo (Carpeta `3-api/`)

### [`3-api/FUNCIONES-JAVASCRIPT.md`](./3-api/FUNCIONES-JAVASCRIPT.md)
**Para:** Desarrolladores que modificarán/mejorarán código

Contenido:
- Funciones en `auth.js` (autenticación)
- Funciones en `database.js` (caché local)
- Funciones en `supabase-api.js` (sincronización)
- Funciones en `file-upload.js` (carga archivos)
- Funciones en `admin-editor-visual.js` (admin)
- Funciones en `certificado.html` (PDF)
- Checklist de funciones críticas

Cada función incluye:
- Propósito
- Parámetros
- Retorno
- Ejemplo
- Notas

**Tiempo de lectura:** 30 minutos

---

## 🐛 Solución de Problemas (Carpeta `4-troubleshooting/`)

> **En construcción** - Se agregan documentos conforme surgen issues

---

## 🚀 Despliegue (Carpeta `5-despliegue/`)

> **En construcción** - Guía paso a paso para deployar en Vercel

---

## 📋 Mapa Mental - Qué Leer Según Tu Rol

### 👨‍💼 **Administrador (Usuario del panel)**
Lee en este orden:
1. `00-COMIENZA-AQUI.md` (5 min)
2. `2-guias/ADMIN-PANEL.md` (15 min)
3. Listo para usar

---

### 👤 **Usuario Final (Participante)**
Lee en este orden:
1. `2-guias/USUARIO-NORMAL.md` (10 min)
2. Listo para hacer el curso

---

### 👨‍💻 **Desarrollador Full Stack**
Lee en este orden:
1. `00-COMIENZA-AQUI.md` (10 min) ← Visión general
2. `1-arquitectura/TABLAS-SUPABASE.md` (20 min) ← Entender BD
3. `3-api/FUNCIONES-JAVASCRIPT.md` (30 min) ← Código
4. `2-guias/ADMIN-PANEL.md` (15 min) ← UI admin
5. `2-guias/USUARIO-NORMAL.md` (10 min) ← UI usuario
6. `VERIFICACION-FINAL.md` (5 min) ← Confirmar estado

**Total:** ~90 minutos para dominar todo

---

### 👨‍🔧 **DevOps / Deployment**
Lee en este orden:
1. `00-COMIENZA-AQUI.md` (10 min)
2. `5-despliegue/VERCEL-DEPLOY.md` (15 min)
3. Listo para desplegar

---

## 🗂️ Estructura de Carpetas

```
documentacion/
├── 00-COMIENZA-AQUI.md         ← PUNTO DE ENTRADA
├── INDICE.md                   ← ESTE ARCHIVO
├── VERIFICACION-FINAL.md       ← Estado de producción
│
├── 1-arquitectura/
│   ├── TABLAS-SUPABASE.md      ← Esquema BD
│   ├── FLUJO-DATOS.md          ← (Próximo)
│   └── DIAGRAMA-ENTIDAD.md     ← (Próximo)
│
├── 2-guias/
│   ├── ADMIN-PANEL.md          ← Admin tutorial
│   ├── USUARIO-NORMAL.md       ← User tutorial
│   ├── INSTALACION.md          ← (Próximo)
│   └── CONFIGURACION-SUPABASE.md ← (Próximo)
│
├── 3-api/
│   ├── FUNCIONES-JAVASCRIPT.md ← Referencia API
│   ├── DATABASE-API.md         ← (Próximo)
│   └── FILE-UPLOAD-API.md      ← (Próximo)
│
├── 4-troubleshooting/
│   ├── ERRORES-COMUNES.md      ← (Próximo)
│   └── DEBUG.md                ← (Próximo)
│
└── 5-despliegue/
    └── VERCEL-DEPLOY.md        ← (Próximo)
```

---

## 🔄 Cómo Mantener Documentación Actualizada

### Cuando hagas cambios:
1. **Cambio en BD (tabla/campo):** Actualiza `1-arquitectura/TABLAS-SUPABASE.md`
2. **Cambio en función JS:** Actualiza `3-api/FUNCIONES-JAVASCRIPT.md`
3. **Cambio en UI admin:** Actualiza `2-guias/ADMIN-PANEL.md`
4. **Cambio en UI usuario:** Actualiza `2-guias/USUARIO-NORMAL.md`
5. **Deploy con cambios grandes:** Actualiza `VERIFICACION-FINAL.md`

### Versionamiento:
- Cada doc tiene "Última actualización: YYYY-MM-DD"
- Versión de app: Semver (ej: 2.0.1)

---

## 📞 Contacto

| Pregunta | Dónde buscar |
|----------|-------------|
| ¿Cómo funciona todo? | `00-COMIENZA-AQUI.md` |
| ¿Cómo usar panel admin? | `2-guias/ADMIN-PANEL.md` |
| ¿Cómo hacer login? | `2-guias/USUARIO-NORMAL.md` |
| ¿Qué funciones JavaScript hay? | `3-api/FUNCIONES-JAVASCRIPT.md` |
| ¿Cómo está la BD? | `1-arquitectura/TABLAS-SUPABASE.md` |
| ¿El sistema está listo? | `VERIFICACION-FINAL.md` |
| ¿Algún error? | `4-troubleshooting/` |
| ¿Cómo deployar? | `5-despliegue/` |

---

## ✨ Características Implementadas (v2.0)

- ✅ Autenticación (email + contraseña)
- ✅ Módulos con secciones
- ✅ Quiz interactivo
- ✅ Progreso de usuarios
- ✅ Certificado PDF
- **✨ Carga de imágenes por sección**
- **✨ Carga de presentaciones por sección**
- **✨ Firma del profesional SST**
- **✨ Almacenamiento en Supabase Storage**
- **✨ Fallback localStorage**

---

## 🎓 Sugerencias de Lectura

### Para aprender rápido
1. Leer `00-COMIENZA-AQUI.md` (10 min)
2. Leer `VERIFICACION-FINAL.md` (5 min)
3. Explorar el código en `/js/` y `/pages/`

### Para profundizar
1. Leer todo de carpeta `1-arquitectura/`
2. Leer `3-api/FUNCIONES-JAVASCRIPT.md`
3. Revisar archivos SQL en `supabase_schema.sql`

### Para hacer mejoras
1. Entender `1-arquitectura/TABLAS-SUPABASE.md`
2. Ver funciones en `3-api/FUNCIONES-JAVASCRIPT.md`
3. Hacer cambio en código
4. Actualizar doc correspondiente
5. Hacer commit + push
6. Verificar en deploy

---

## 📊 Estadísticas de Documentación

| Documento | Líneas | Tiempo lectura | Nivel |
|-----------|--------|----------------|-------|
| 00-COMIENZA-AQUI | 250 | 10 min | Principiante |
| VERIFICACION-FINAL | 400 | 5 min | Intermedio |
| TABLAS-SUPABASE | 500 | 20 min | Avanzado |
| ADMIN-PANEL | 350 | 15 min | Intermedio |
| USUARIO-NORMAL | 300 | 10 min | Principiante |
| FUNCIONES-JAVASCRIPT | 800 | 30 min | Avanzado |
| **TOTAL** | **2600+** | **90 min** | - |

---

## 🏆 Estado del Proyecto

**v2.0 - Producción:**
- ✅ Sistema completo funcional
- ✅ Datos en Supabase 100%
- ✅ Botones funcionales
- ✅ Documentación exhaustiva
- ✅ Listo para usar en Hospital Cáqueza

**Fecha:** 27 de noviembre de 2026

---

**¿Primera vez? Comienza con [`00-COMIENZA-AQUI.md`](./00-COMIENZA-AQUI.md) →**
