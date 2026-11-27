# 🚀 Hospital Cáqueza SG-SST – Guía Completa para Desarrolladores

## 📋 Índice
1. [Visión General](#visión-general)
2. [Arquitectura del Sistema](#arquitectura-del-sistema)
3. [Stack Tecnológico](#stack-tecnológico)
4. [Estructura de Carpetas](#estructura-de-carpetas)
5. [Flujo de Datos](#flujo-de-datos)
6. [Roles de Usuario](#roles-de-usuario)
7. [Características Principales](#características-principales)
8. [Próximos Pasos](#próximos-pasos)

---

## Visión General

**Hospital Cáqueza SG-SST** es una plataforma interactiva de **inducción en Seguridad y Salud en el Trabajo (SG-SST)** diseñada para:

- 📚 Gestionar módulos de formación interactivos
- ✅ Evaluar usuarios mediante preguntas de opción múltiple
- 🏆 Generar certificados automáticos de aprobación
- 📊 Registrar el progreso de cada participante
- 📁 Administrar archivos (imágenes, presentaciones, firmas)

**Base de datos:** Supabase (PostgreSQL)  
**Almacenamiento:** Supabase Storage (objetos públicos)  
**Frontend:** HTML5 + CSS3 + Vanilla JavaScript  
**Hosting:** Vercel

---

## Arquitectura del Sistema

```
┌─────────────────────────────────────────────────────────────┐
│                    NAVEGADOR DE USUARIO                     │
├─────────────────────────────────────────────────────────────┤
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │  index.html  │  │ dashboard.html│  │ modulo.html  │      │
│  │   (Login)    │  │  (Menú inicio)│  │  (Contenido) │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
│       ↓                  ↓                   ↓               │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │certificado   │  │ admin.html   │  │ Preguntas    │      │
│  │   .html      │  │  (Panel Admin)│  │   Respuestas │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└─────────────────────────────────────────────────────────────┘
              ↑                  ↑                ↑
              │                  │                │
┌─────────────┴──────────────────┴────────────────┴────────────┐
│                    CAPA JAVASCRIPT                            │
├─────────────────────────────────────────────────────────────┤
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │  auth.js     │  │database.js   │  │supabase-api  │      │
│  │  (Login)     │  │  (Cache BD)  │  │  .js (Sync)  │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
│                                                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │file-upload   │  │supabase-cfg  │  │admin-editor  │      │
│  │  .js (Files) │  │  .js (Config)│  │ -visual.js   │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└─────────────────────────────────────────────────────────────┘
              ↑                  ↑                ↑
              │                  │                │
┌─────────────┴──────────────────┴────────────────┴────────────┐
│          SUPABASE (PostgreSQL + Storage)                      │
├─────────────────────────────────────────────────────────────┤
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │  usuarios    │  │   modulos    │  │  preguntas   │      │
│  │   (Auth +    │  │  (Contenido) │  │  (Quiz)      │      │
│  │   Perfil)    │  │              │  │              │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
│                                                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │  respuestas  │  │   archivos   │  │cert_config   │      │
│  │  (Progreso)  │  │  (IMG, PDF)  │  │  (Firmas)    │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
│                                                              │
│  Storage: hospital-caqueza-files (URL públicas)             │
└─────────────────────────────────────────────────────────────┘
```

---

## Stack Tecnológico

| Componente | Tecnología | Propósito |
|-----------|-----------|----------|
| **Frontend** | HTML5, CSS3, Vanilla JS | UI/UX responsiva |
| **Base de datos** | Supabase (PostgreSQL) | Persistencia de datos |
| **Storage** | Supabase Storage | Archivos públicos (imágenes, PDFs, firmas) |
| **Autenticación** | Supabase Auth | Login + sesiones |
| **PDF** | html2canvas + jsPDF | Generación de certificados |
| **Hosting** | Vercel | Deploy + CDN |
| **Versionamiento** | Git + GitHub | Control de versiones |

---

## Estructura de Carpetas

```
hospital_caqueza/
├── documentacion/              ← TÚ ESTÁS AQUÍ
│   ├── 00-COMIENZA-AQUI.md    (Este archivo)
│   ├── 1-arquitectura/
│   │   ├── DIAGRAMA-ENTIDAD.md
│   │   ├── TABLAS-SUPABASE.md
│   │   └── FLUJO-DATOS.md
│   ├── 2-guias/
│   │   ├── INSTALACION.md
│   │   ├── CONFIGURACION-SUPABASE.md
│   │   ├── ADMIN-PANEL.md
│   │   └── USUARIO-NORMAL.md
│   ├── 3-api/
│   │   ├── FUNCIONES-JAVASCRIPT.md
│   │   ├── DATABASE-API.md
│   │   └── FILE-UPLOAD-API.md
│   ├── 4-troubleshooting/
│   │   ├── ERRORES-COMUNES.md
│   │   └── DEBUG.md
│   └── 5-despliegue/
│       └── VERCEL-DEPLOY.md
│
├── js/                         ← Código JavaScript
│   ├── auth.js                (Autenticación)
│   ├── database.js            (Caché local de BD)
│   ├── supabase-api.js        (Sincronización)
│   ├── supabase-config.js     (Conexión Supabase)
│   ├── file-upload.js         (Gestor de archivos)
│   └── admin-editor-visual.js (Editor visual admin)
│
├── pages/                      ← Páginas HTML
│   ├── admin.html             (Panel de administración)
│   ├── dashboard.html         (Menú principal usuario)
│   ├── modulo.html            (Contenido interactivo)
│   └── certificado.html       (Descarga de certificado)
│
├── css/                        ← Estilos
│   ├── styles.css             (Estilos globales)
│   ├── admin.css              (Panel admin)
│   ├── dashboard.css          (Dashboard usuario)
│   └── modulo.css             (Módulos)
│
├── img/                        ← Imágenes estáticas
│   ├── logo_sst.jpg
│   └── portada.png
│
├── index.html                  ← Página de login
├── supabase_schema.sql         ← Esquema BD (SQL)
├── README.md                   ← Info general
└── .git/                       ← Repositorio Git
```

---

## Flujo de Datos

### 1. **Login → Inicio de Sesión**
```
Usuario ingresa credenciales (email/contraseña)
         ↓
  auth.js valida en Supabase Auth
         ↓
  Sesión activa: se guarda token en localStorage (temporal)
         ↓
  Redirige a dashboard.html
```

### 2. **Carga de Módulos → Pantalla Principal**
```
Usuario entra a dashboard
         ↓
  database.js carga modulos desde localStorage (caché)
         ↓
  Si caché vacío: supabase-api.js descarga de Supabase
         ↓
  Se renderizan tarjetas de módulos disponibles
```

### 3. **Interacción con Módulo → Quiz + Calificación**
```
Usuario abre módulo → modulo.html carga
         ↓
  Muestra pantallas de contenido
         ↓
  Usuario responde preguntas → respuestas guardadas en Supabase
         ↓
  Se calcula progreso automáticamente
         ↓
  Si completa todos los módulos → Acceso a certificado
```

### 4. **Generación de Certificado → PDF**
```
Usuario en certificado.html
         ↓
  Carga config del certificado (nombre firmante, firma imagen)
         ↓
  html2canvas captura el DOM del certificado
         ↓
  jsPDF genera PDF con imagen embebida
         ↓
  Descarga automática al navegador
```

### 5. **Administración → Panel Admin**
```
Admin abre panel admin
         ↓
  ┌─ Gestión de Usuarios: lista, búsqueda, filtrado
  ├─ Gestión de Módulos: editar pantallas, agregar apartados
  ├─ Carga de Archivos: por sección (imagen, presentación)
  ├─ Gestión de Firma: subir imagen de firma del profesional
  ├─ Gestión de Preguntas: crear/editar/eliminar quiz
  └─ Configuración de Certificado: título, datos, vigencia
         ↓
  Todos los cambios se sincronizan a Supabase inmediatamente
         ↓
  Vercel redeploy automático (si es necesario)
```

---

## Roles de Usuario

### 👨‍💼 **Administrador**
- Acceso: `panel/admin` (password protegido en auth.js)
- Funciones:
  - Ver/filtrar usuarios
  - Editar módulos (crear pantallas, apartados)
  - Subir archivos (imagen, presentación, firma)
  - Crear/editar preguntas del quiz
  - Configurar datos del certificado
  - Exportar reportes Excel

### 👨‍💻 **Usuario Normal**
- Acceso: Autenticación email + contraseña
- Funciones:
  - Ver módulos asignados
  - Leer contenido (pantallas)
  - Responder preguntas
  - Ver progreso
  - Descargar certificado (si cumple requisitos)

---

## Características Principales

### ✅ **1. Sistema de Inducción Modular**
- Módulos con múltiples secciones/pantallas
- Contenido HTML editable
- Iconos emoji por tema
- Descripciones y contexto

### ✅ **2. Quiz Interactivo**
- Preguntas de opción múltiple (A, B, C, D)
- Respuestas únicas por usuario
- Almacenamiento en Supabase
- Cálculo automático de progreso

### ✅ **3. Gestión de Archivos**
- Carga de imágenes: PNG, JPG, GIF, WebP
- Carga de presentaciones: PDF, PPT, PPTX
- Validación de tamaño (10 MB normal, 2 MB para firmas)
- Almacenamiento en Supabase Storage
- Fallback a localStorage si falla Supabase

### ✅ **4. Certificado Automático**
- Generación en tiempo real
- Datos configurables (nombre firmante, cargo, vigencia)
- Firma del profesional SST (imagen escaneada)
- Código de verificación único
- Descarga PDF + impresión

### ✅ **5. Panel Admin Completo**
- Edición visual de pantallas
- Agregar/eliminar apartados
- Gestión de preguntas
- Carga de firma del profesional
- Reportes de progreso

---

## Próximos Pasos

1. 📖 **Lee la documentación detallada:**
   - `1-arquitectura/TABLAS-SUPABASE.md` - Esquema de BD
   - `2-guias/CONFIGURACION-SUPABASE.md` - Setup inicial
   - `3-api/DATABASE-API.md` - Funciones JavaScript

2. 🔧 **Para modificar/mejorar:**
   - Cambios en BD: actualiza `supabase_schema.sql`
   - Cambios en UI: edita HTML/CSS en `pages/` y `css/`
   - Cambios en lógica: edita `js/` (auth, database, api)

3. 🚀 **Para hacer deploy:**
   - Pushea cambios a GitHub
   - Vercel detecta automáticamente y redeploya
   - Ver `5-despliegue/VERCEL-DEPLOY.md`

4. 🐛 **Para debuggear:**
   - Abre DevTools (F12) en navegador
   - Revisa `Console` y `Network`
   - Ver `4-troubleshooting/DEBUG.md`

---

## Contacto & Soporte

**Repositorio:** https://github.com/AndresSuarezG/hospital_caqueza  
**Base de datos:** Supabase Project (ver credenciales en `js/supabase-config.js`)  
**Hosting:** Vercel (conectado a GitHub)

**Documentación:** Carpeta `/documentacion/` completa

---

**Última actualización:** 27 de noviembre de 2026  
**Versión:** 2.0 (Firma del profesional SST + Carga de archivos por sección)
