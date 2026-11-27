# 📚 Documentación Técnica Completa - Hospital Cáqueza SG-SST

**Versión**: 1.0  
**Fecha**: Noviembre 2024  
**Propósito**: Guía técnica para desarrolladores para agregar, modificar y mantener apartados, módulos y contenido

---

## 📖 Tabla de Contenidos

1. [Arquitectura General](#arquitectura-general)
2. [Estructura de Base de Datos](#estructura-de-base-de-datos)
3. [Estructura de Archivos](#estructura-de-archivos)
4. [Modelos de Datos](#modelos-de-datos)
5. [Funcionalidades de Módulos](#funcionalidades-de-módulos)
6. [Guías Prácticas](#guías-prácticas)
7. [API y Funciones](#api-y-funciones)
8. [Troubleshooting](#troubleshooting)

---

## 🏗️ Arquitectura General

### Vista General del Sistema

```
┌─────────────────────────────────────────────────────────────┐
│                    USUARIO FINAL (Browser)                  │
│  ┌────────────────────────────────────────────────────────┐ │
│  │  index.html / dashboard.html / admin.html              │ │
│  │  (Interfaz de usuario - React/HTML vanilla)             │ │
│  └────────────────────────────────────────────────────────┘ │
└─────────────────┬───────────────────────────────────────────┘
                  │
                  ↓
┌─────────────────────────────────────────────────────────────┐
│              CAPA DE LÓGICA (JavaScript)                     │
│  ┌────────────────────────────────────────────────────────┐ │
│  │  database.js (BD local + sincronización)                │ │
│  │  supabase-api.js (API REST a Supabase)                  │ │
│  │  auth.js (Autenticación)                                │ │
│  │  admin.html (funciones de admin)                        │ │
│  └────────────────────────────────────────────────────────┘ │
└─────────────────┬───────────────────────────────────────────┘
                  │
                  ↓
┌─────────────────────────────────────────────────────────────┐
│          SUPABASE (Base de Datos Remota)                     │
│  ┌────────────────────────────────────────────────────────┐ │
│  │  Tablas:                                                │ │
│  │  - usuarios                                             │ │
│  │  - modulos                                              │ │
│  │  - progreso                                             │ │
│  │  - cert_config                                          │ │
│  └────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

### Flujo de Datos

```
Admin → Agrega Apartado
  ↓
pages/admin.html (guardarNuevoApartado)
  ↓
database.js (DB.actualizarModulo)
  ↓
localStorage (respaldo local)
  ↓
supabase-api.js (SupabaseAPI.updateModulo)
  ↓
Supabase tabla 'modulos' (BD remota)
  ↓
Otros usuarios → DB.init() → Supabase → Renderiza nuevo apartado
```

---

## 🗄️ Estructura de Base de Datos

### Tabla: `modulos`

**Propósito**: Almacena los módulos de formación con sus apartados (pantallas) y preguntas.

#### Esquema SQL

```sql
CREATE TABLE modulos (
  id VARCHAR PRIMARY KEY,           -- Ej: 'mod_1', 'mod_4'
  numero INT,                       -- Número del módulo (1-10)
  titulo VARCHAR,                   -- Título del módulo
  descripcion TEXT,                 -- Descripción larga
  icono VARCHAR,                    -- Emoji o referencia de icono
  color VARCHAR,                    -- Color hexadecimal (#RRGGBB)
  pantallas JSONB,                  -- Array de apartados (ver estructura abajo)
  preguntas JSONB,                  -- Array de preguntas (ver estructura abajo)
  created_at TIMESTAMP,             -- Fecha de creación
  updated_at TIMESTAMP              -- Última actualización
);
```

#### Estructura de `pantallas` (JSON)

```json
[
  {
    "titulo": "Fundamentos de SST",
    "contenido": "<p>Texto en HTML</p><ul><li>Punto 1</li></ul>",
    "icono": "🎓"
  },
  {
    "titulo": "Riesgos Específicos",
    "contenido": "...",
    "icono": "⚠️"
  }
]
```

**Campos por Apartado:**
- `titulo` (string, requerido): Nombre del apartado
- `contenido` (string HTML, requerido): Contenido del apartado (permite HTML)
- `icono` (string, opcional): Emoji del apartado (default: 📋)

#### Estructura de `preguntas` (JSON)

```json
[
  {
    "id": "p4_1",
    "texto": "¿Cuál es el objetivo principal del SG-SST?",
    "opciones": [
      "Opción A",
      "Opción B",
      "Opción C",
      "Opción D"
    ],
    "correcta": 1,
    "retroalimentacion": "Texto que se muestra si el usuario falla o acierta"
  }
]
```

**Campos por Pregunta:**
- `id` (string, único): Identificador único (Ej: p4_1)
- `texto` (string): Enunciado de la pregunta
- `opciones` (array de strings): 4 opciones de respuesta
- `correcta` (number 0-3): Índice de la respuesta correcta
- `retroalimentacion` (string): Mensaje explicativo

---

### Tabla: `usuarios`

**Propósito**: Almacena información de usuarios registrados.

```sql
CREATE TABLE usuarios (
  id VARCHAR PRIMARY KEY,           -- UUID
  nombre VARCHAR,                   -- Nombre completo
  documento VARCHAR UNIQUE,         -- Cédula/Pasaporte
  cargo VARCHAR,                    -- Puesto de trabajo
  area VARCHAR,                     -- Departamento/Área
  vinculacion VARCHAR,              -- Contrato/Vinculación
  sede VARCHAR,                     -- Ubicación física
  correo VARCHAR,                   -- Email
  tipo_formacion VARCHAR,           -- Tipo de inducción
  acepta_privacidad BOOLEAN,        -- Consentimiento
  username VARCHAR UNIQUE,          -- Usuario login
  password VARCHAR,                 -- Hash contraseña
  rol VARCHAR,                      -- admin, invitado
  activo BOOLEAN,                   -- Activo/Inactivo
  fecha_registro TIMESTAMP          -- Cuándo se registró
);
```

---

### Tabla: `progreso`

**Propósito**: Rastrea el progreso de cada usuario por módulo.

```sql
CREATE TABLE progreso (
  id BIGINT PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  user_id VARCHAR,                  -- FK a usuarios.id
  modulo_id VARCHAR,                -- FK a modulos.id
  pantallas_vistas JSONB,           -- Array de índices de apartados vistos
  aprobado BOOLEAN,                 -- ¿Pasó el módulo?
  intentos JSONB,                   -- Array de intentos de examen
  fecha_aprobacion TIMESTAMP,       -- Cuándo aprobó
  created_at TIMESTAMP,
  updated_at TIMESTAMP,
  UNIQUE(user_id, modulo_id)
);
```

---

### Tabla: `cert_config`

**Propósito**: Almacena la configuración personalizada de certificados.

```sql
CREATE TABLE cert_config (
  id INT PRIMARY KEY,
  config JSONB,                     -- Configuración en JSON
  updated_at TIMESTAMP
);
```

**Estructura de `config`:**
```json
{
  "titulo": "Inducción SG-SST",
  "subtitulo": "Sistema de Gestión de Seguridad y Salud en el Trabajo",
  "institucion": "ESE Hospital San Rafael de Cáqueza",
  "vigencia": "Un (1) año",
  "horas": "4 horas",
  "firmaNombre": "Profesional SST",
  "firmaCargo": "Área de Seguridad y Salud en el Trabajo",
  "firmaEntidad": "ESE Hospital San Rafael de Cáqueza",
  "textoCuerpo": "completó y aprobó...",
  "prefijoCodigo": "CERT-HSR-"
}
```

---

## 📂 Estructura de Archivos

```
hospital_caqueza/
├── index.html                      # Página principal (login)
├── pages/
│   ├── dashboard.html              # Panel de usuario
│   ├── modulo.html                 # Renderización de módulos
│   ├── admin.html                  # Panel administrativo
│   ├── certificado.html            # Generación de certificado
│   └── ...
├── js/
│   ├── database.js                 # 🔑 Lógica de BD local + sincronización
│   ├── supabase-api.js             # API REST a Supabase
│   ├── supabase-config.js          # Configuración de Supabase
│   ├── auth.js                     # Autenticación de usuarios
│   ├── admin-editor-visual.js      # Componentes visuales admin
│   └── ...
├── css/
│   ├── styles.css                  # Estilos principales
│   ├── admin.css                   # Estilos del admin
│   └── ...
├── img/
│   ├── logo_sst.jpg
│   └── ...
└── DOCUMENTACION-DESARROLLADOR-COMPLETA.md  # Este archivo
```

---

## 🎯 Modelos de Datos

### Objeto: Módulo

```javascript
const modulo = {
  id: "mod_4",                              // Identificador único
  numero: 4,                                 // Número secuencial
  titulo: "La seguridad es responsabilidad de todos",
  descripcion: "Reconoce el papel de cada actor...",
  icono: "🔒",                               // Emoji del módulo
  color: "#FF5722",                          // Color en hexadecimal
  pantallas: [                               // Array de apartados (secciones de info)
    {
      titulo: "Fundamentos de SST",
      contenido: "<p>HTML permitido</p>",
      icono: "🎓"
    },
    // ... más apartados
  ],
  preguntas: [                               // Array de preguntas de evaluación
    {
      id: "p4_1",
      texto: "¿Cuál es...?",
      opciones: ["A", "B", "C", "D"],
      correcta: 1,
      retroalimentacion: "..."
    },
    // ... más preguntas
  ]
};
```

### Objeto: Usuario

```javascript
const usuario = {
  id: "usr_123abc",                         // UUID
  nombre: "Juan Pérez",
  documento: "1234567890",
  cargo: "Enfermero",
  area: "Urgencias",
  vinculacion: "Planta",
  sede: "Hospital San Rafael de Cáqueza",
  correo: "juan@hospital.com",
  tipoFormacion: "Inducción",
  aceptaPrivacidad: true,
  username: "1234567890",                   // Documento para login
  password: "1234567890",                   // Documento como contraseña inicial
  rol: "invitado",                          // admin o invitado
  fechaRegistro: "2024-11-27T12:00:00Z",
  activo: true
};
```

### Objeto: Progreso

```javascript
const progreso = {
  userId: "usr_123abc",
  modulos: {
    "mod_1": {
      pantallasVistas: [0, 1, 2, 3],        // Índices de apartados vistos
      aprobado: true,
      intentos: [
        {
          fecha: "2024-11-27T12:00:00Z",
          respuestas: [1, 0, 2, 1],         // Índice de respuesta por pregunta
          puntuacion: 100,
          aprobado: true
        }
      ],
      fechaAprobacion: "2024-11-27T12:30:00Z"
    },
    "mod_2": { /* ... */ },
    "mod_3": { /* ... */ },
    // ... más módulos
  }
};
```

---

## 🎓 Funcionalidades de Módulos

### ¿Qué es un Apartado (Pantalla)?

Un **apartado** es una sección de información dentro de un módulo. Es lo que el usuario ve cuando abre un módulo.

**Características:**
- Tiene un **título** descriptivo
- Contiene **contenido en HTML** (texto, listas, tablas, etc.)
- Puede tener un **icono emoji** para identificarse visualmente

**Ejemplos en Módulo 4:**
- Apartado 1: "Fundamentos de SST" 🎓
- Apartado 2: "Riesgos Específicos" ⚠️
- Apartado 3: "Programas SG-SST" 📋
- Apartado 4: "Responsabilidades del Empleador" 🏢
- Apartado 5: "Derechos y Deberes del Trabajador" ⚖️

### ¿Qué es una Pregunta?

Una **pregunta** es parte de la evaluación del módulo.

**Características:**
- Tiene un **texto** (enunciado)
- Tiene **4 opciones de respuesta**
- Una respuesta es **correcta**
- Incluye **retroalimentación** (explicación)

---

## 🛠️ Guías Prácticas

### Guía 1: Agregar un Nuevo Apartado a un Módulo Existente

#### Opción A: Mediante el Botón Admin (Recomendado)

1. **Accede al Panel Admin:**
   - URL: `https://tuapp.vercel.app/pages/admin.html`
   - Usuario: `admin`
   - Contraseña: `admin2026`

2. **Ve a la sección Módulos**

3. **Haz clic en "✏️ Editar pantallas"** del módulo donde quieres agregar

4. **Haz clic en "✚ Agregar nuevo apartado"**

5. **Completa el formulario:**
   ```
   Título: Ej. "Medidas de prevención"
   Contenido: <ul><li>Punto 1</li><li>Punto 2</li></ul>
   Icono: 🛡️
   ```

6. **Haz clic en "Agregar apartado"**

7. **Automáticamente se guarda en Supabase** ✅

#### Opción B: Editando database.js (Para desarrolladores)

1. **Abre `js/database.js`**

2. **Busca el módulo que quieres modificar:**
   ```javascript
   {
     id: 'mod_4',
     numero: 4,
     titulo: 'La seguridad es responsabilidad de todos',
     // ...
     pantallas: [
       { titulo: 'Fundamentos de SST', contenido: '...', icono: '🎓' },
       // ...
     ]
   }
   ```

3. **Agrega un nuevo apartado en el array `pantallas`:**
   ```javascript
   {
     titulo: 'Mi Nuevo Apartado',
     contenido: '<p>Contenido aquí</p>',
     icono: '🆕'
   }
   ```

4. **Guarda el archivo**

5. **Sincroniza manualmente a Supabase:**
   - Abre la consola del navegador (F12)
   - Ejecuta:
   ```javascript
   const modulo = DB.getModuloById('mod_4');
   SupabaseAPI.updateModulo(modulo).then(r => console.log(r));
   ```

6. **Haz push a Git:**
   ```bash
   git add js/database.js
   git commit -m "Add new apartado to mod_4"
   git push origin main
   ```

---

### Guía 2: Agregar una Nueva Pregunta a un Módulo

#### En el Panel Admin:

1. **Ve a Panel Admin → Preguntas**

2. **Selecciona el módulo** en el dropdown

3. **Verás la tabla de preguntas del módulo**

4. **Haz clic en "✏️ Editar"** de cualquier pregunta (o agrega nueva manualmente)

5. **En `database.js`, busca el módulo:**
   ```javascript
   preguntas: [
     { id: 'p4_1', texto: '...', opciones: [...], correcta: 1, ... },
     // Agrega aquí:
     { 
       id: 'p4_6',
       texto: '¿Nueva pregunta?',
       opciones: ['Opción A', 'Opción B', 'Opción C', 'Opción D'],
       correcta: 0,
       retroalimentacion: 'Explicación de por qué es correcta'
     }
   ]
   ```

6. **Sincroniza a Supabase igual que con apartados**

---

### Guía 3: Modificar Contenido de un Apartado

#### Desde el Admin:

1. **Panel Admin → Módulos**

2. **Haz clic en "✏️ Editar pantallas"**

3. **Haz clic en "✏️ Editar"** del apartado a modificar

4. **Cambia el contenido** (título, contenido HTML, icono)

5. **Haz clic en "Guardar cambios"**

6. **Se sincroniza automáticamente a Supabase** ✅

---

### Guía 4: Crear un Nuevo Módulo Completo

**Nota**: Esta es una operación avanzada. Contacta con el administrador.

```javascript
// En database.js, agrega en el array de módulos:
{
  id: 'mod_11',                           // ID único
  numero: 11,                             // Número secuencial
  titulo: 'Nuevo Módulo',                 // Nombre
  descripcion: 'Descripción del módulo',  // Descripción
  icono: '🆕',                            // Emoji
  color: '#2196F3',                       // Color en hexadecimal
  pantallas: [
    {
      titulo: 'Apartado 1',
      contenido: '<p>Contenido</p>',
      icono: '1️⃣'
    },
    {
      titulo: 'Apartado 2',
      contenido: '<p>Contenido</p>',
      icono: '2️⃣'
    }
  ],
  preguntas: [
    {
      id: 'p11_1',
      texto: 'Primera pregunta?',
      opciones: ['A', 'B', 'C', 'D'],
      correcta: 0,
      retroalimentacion: 'Explicación'
    },
    {
      id: 'p11_2',
      texto: 'Segunda pregunta?',
      opciones: ['A', 'B', 'C', 'D'],
      correcta: 1,
      retroalimentacion: 'Explicación'
    }
  ]
}
```

---

## 🔧 API y Funciones

### database.js - Funciones Principales

#### `DB.init()`
**Propósito**: Inicializa la base de datos, carga desde Supabase si está disponible.

```javascript
await DB.init();
// Carga: usuarios, módulos, progreso
```

#### `DB.getModulos()`
**Propósito**: Obtiene todos los módulos.

```javascript
const modulos = DB.getModulos();
// Retorna: [{ id: 'mod_1', ... }, { id: 'mod_2', ... }]
```

#### `DB.getModuloById(modId)`
**Propósito**: Obtiene un módulo específico.

```javascript
const modulo = DB.getModuloById('mod_4');
// Retorna: { id: 'mod_4', pantallas: [...], preguntas: [...] }
```

#### `DB.actualizarModulo(modId, cambios)`
**Propósito**: Actualiza un módulo en memoria y localStorage.

```javascript
DB.actualizarModulo('mod_4', {
  pantallas: [/* nuevo array */]
});
// Guarda en: memoria + localStorage
```

#### `DB.getUsuarios()`
**Propósito**: Obtiene todos los usuarios.

```javascript
const usuarios = DB.getUsuarios();
```

#### `DB.getProgreso(userId)`
**Propósito**: Obtiene el progreso de un usuario.

```javascript
const progreso = DB.getProgreso('usr_123');
// Retorna: { userId: '...', modulos: { mod_1: {...}, ... } }
```

#### `DB.registrarUsuario(datos)`
**Propósito**: Registra un nuevo usuario.

```javascript
const resultado = DB.registrarUsuario({
  nombre: 'Juan Pérez',
  documento: '1234567890',
  cargo: 'Enfermero',
  // ... otros campos
});
```

---

### supabase-api.js - Funciones Principales

#### `SupabaseAPI.updateModulo(modulo)`
**Propósito**: Sincroniza un módulo actualizado a Supabase.

```javascript
const resultado = await SupabaseAPI.updateModulo(modulo);
// Retorna: { ok: true } o { ok: false, error: '...' }
```

#### `SupabaseAPI.insertUsuario(usuario)`
**Propósito**: Inserta un nuevo usuario en Supabase.

```javascript
const resultado = await SupabaseAPI.insertUsuario(usuario);
```

#### `SupabaseAPI.upsertProgreso(progreso)`
**Propósito**: Guarda/actualiza el progreso de un usuario.

```javascript
const resultado = await SupabaseAPI.upsertProgreso({
  userId: 'usr_123',
  moduloId: 'mod_1',
  pantallasVistas: [0, 1, 2],
  aprobado: true,
  intentos: [/* ... */]
});
```

#### `SupabaseAPI.saveCertConfig(config)`
**Propósito**: Guarda la configuración del certificado.

```javascript
const resultado = await SupabaseAPI.saveCertConfig({
  titulo: 'Inducción SG-SST',
  // ... campos
});
```

---

### auth.js - Funciones de Autenticación

#### `Auth.login(username, password)`
**Propósito**: Autentica un usuario.

```javascript
const resultado = Auth.login('1234567890', '1234567890');
// Retorna: { ok: true, usuario: {...} }
```

#### `Auth.logout()`
**Propósito**: Cierra sesión.

```javascript
Auth.logout();
// Redirige a login
```

#### `Auth.esAdmin()`
**Propósito**: Verifica si el usuario actual es admin.

```javascript
if (Auth.esAdmin()) {
  // Mostrar panel admin
}
```

#### `Auth.usuarioActual()`
**Propósito**: Obtiene el usuario logueado.

```javascript
const usuario = Auth.usuarioActual();
```

---

### pages/admin.html - Funciones de Admin

#### `renderModulosEdit()`
**Propósito**: Renderiza la lista de módulos para edición.

```javascript
renderModulosEdit();
// Genera HTML con módulos y botones de editar
```

#### `abrirAgregarApartado(modId)`
**Propósito**: Abre el modal para agregar apartado.

```javascript
abrirAgregarApartado('mod_4');
// Muestra formulario modal
```

#### `guardarNuevoApartado()`
**Propósito**: Guarda un apartado nuevo.

```javascript
guardarNuevoApartado();
// 1. Valida campos
// 2. Agrega a pantallas[]
// 3. Guarda en DB
// 4. Sincroniza a Supabase
```

#### `pedirEliminarApartado(modId, apartIdx)`
**Propósito**: Pide confirmación para eliminar apartado.

```javascript
pedirEliminarApartado('mod_4', 0);
// Muestra diálogo de confirmación
```

#### `confirmarEliminarApartado()`
**Propósito**: Confirma y elimina apartado.

```javascript
confirmarEliminarApartado();
// 1. Elimina del array pantallas[]
// 2. Guarda en DB
// 3. Sincroniza a Supabase
```

---

## 🌐 HTML Permitido en Contenido

Los apartados pueden contener HTML. Aquí están las etiquetas permitidas y ejemplos:

### Etiquetas Soportadas

```html
<p>Párrafo de texto</p>

<strong>Texto en negrita</strong>
<b>Texto en negrita (alternativa)</b>

<em>Texto en itálica</em>
<i>Texto en itálica (alternativa)</i>

<u>Texto subrayado</u>

<h1>Título 1</h1>
<h2>Título 2</h2>
<h3>Título 3</h3>

<ul>
  <li>Punto 1</li>
  <li>Punto 2</li>
  <li>Punto 3</li>
</ul>

<ol>
  <li>Primer punto</li>
  <li>Segundo punto</li>
</ol>

<br> <!-- Salto de línea -->

<hr> <!-- Línea horizontal -->

<blockquote>Cita o texto destacado</blockquote>

<a href="https://ejemplo.com">Enlace</a>

<table>
  <tr><th>Encabezado</th></tr>
  <tr><td>Dato</td></tr>
</table>
```

### Ejemplo de Apartado Completo

```javascript
{
  titulo: "Procedimientos de Seguridad",
  contenido: `
    <h2>Requisitos Obligatorios</h2>
    <p>Todos los colaboradores deben cumplir con:</p>
    <ul>
      <li><strong>Usar EPP:</strong> Equipos de Protección Personal según el área</li>
      <li><strong>Reportar riesgos:</strong> Inmediatamente se detecten</li>
      <li><strong>Capacitación:</strong> Asistir a sesiones de SST</li>
    </ul>
    
    <h3>Proceso de Reporte</h3>
    <ol>
      <li>Identificar el peligro</li>
      <li>Comunicar al supervisor</li>
      <li>Diligenciar formulario SST</li>
      <li>Seguimiento por SST</li>
    </ol>
    
    <blockquote>
      "La seguridad no es negociable. Es responsabilidad de todos."
    </blockquote>
  `,
  icono: "🛡️"
}
```

---

## 🔄 Flujo de Sincronización

### Cuando un Admin Agrega un Apartado

```
1. Admin hace clic en "✚ Agregar nuevo apartado"
   ↓
2. Se abre modal (pages/admin.html)
   ↓
3. Admin completa: titulo, contenido, icono
   ↓
4. Hace clic "Agregar apartado"
   ↓
5. guardarNuevoApartado() se ejecuta:
   - Valida campos (titulo y contenido requeridos)
   - Obtiene módulo actual: DB.getModuloById(modId)
   - Crea nuevo objeto apartado
   - Agrega a array: pantallas.push(nuevoApartado)
   - Guarda en memoria: DB.actualizarModulo(modId, {pantallas})
   ↓
6. Sincroniza a Supabase:
   - SupabaseAPI.updateModulo(modulo)
   - Hace PATCH a tabla 'modulos'
   - Actualiza columna 'pantallas' con JSON.stringify
   ↓
7. Se cierra modal
   ↓
8. Se refresca renderModulosEdit()
   ↓
9. Muestra toast: "✅ Apartado agregado correctamente"
   ↓
10. Supabase actualiza remoto
    ↓
11. Próximo usuario que abre la app:
    - DB.init() carga desde Supabase
    - Ve el nuevo apartado automáticamente
```

---

## 🐛 Troubleshooting

### Problema: No aparece el botón "Agregar nuevo apartado"

**Causas posibles:**
1. No estás logueado como admin
2. El navegador tiene caché viejo
3. Vercel no ha redesplegado

**Solución:**
```
1. Verifica que eres admin:
   - Usuario: admin
   - Contraseña: admin2026

2. Limpia caché:
   - Ctrl+Shift+Delete (limpiar todo)
   - Cierra navegador completamente
   - Reabre

3. Fuerza hard refresh:
   - Ctrl+Shift+R

4. Si aún no aparece:
   - Verifica consola (F12)
   - Busca errores en rojo
   - Contacta al equipo técnico
```

---

### Problema: El apartado se guarda localmente pero no aparece en Supabase

**Causas posibles:**
1. SupabaseAPI no está disponible
2. No hay conexión a internet
3. Las credenciales de Supabase son incorrectas

**Solución:**
```javascript
// En la consola (F12), verifica:
console.log(typeof SupabaseAPI);  // Debe ser 'object'

// Intenta sincronizar manualmente:
const mod = DB.getModuloById('mod_4');
SupabaseAPI.updateModulo(mod).then(r => {
  console.log('Resultado:', r);
  if (r.ok) console.log('✅ Sincronizado!');
  else console.log('❌ Error:', r.error);
});
```

---

### Problema: El nuevo apartado aparece para el admin pero no para otros usuarios

**Causa**: La sincronización a Supabase aún no se completó

**Solución:**
1. Espera 2-3 segundos
2. Pide a otro usuario que recargue la página
3. Verifica en Supabase que la tabla 'modulos' se actualizó

---

### Problema: Error "Cannot read property 'pantallas' of undefined"

**Causa**: El módulo no existe o el ID es incorrecto

**Solución:**
```javascript
// Verifica que el módulo existe:
const mod = DB.getModuloById('mod_4');
console.log(mod);  // Debe mostrar objeto, no undefined

// Si es undefined, verifica el ID:
const todosModulos = DB.getModulos();
console.log(todosModulos.map(m => m.id));  // Ver IDs válidos
```

---

### Problema: Los cambios no se ven en la app de usuario

**Pasos de verificación:**
1. Verifica que se sincronizó a Supabase
2. El usuario cerró sesión y volvió a abrir
3. Fuerza refresh en navegador del usuario (Ctrl+Shift+R)
4. Verifica BD: Abre Supabase → tabla modulos → busca el módulo

---

## 📊 Monitoreo y Debug

### Logs Importantes

Busca en la consola del navegador (F12 → Console):

```
[DB] Conectado a Supabase.           ✅ BD conectada
[Admin] Pantalla sincronizada        ✅ Apartado guardado
[SupabaseAPI] ✅ Módulo actualizado  ✅ Sincronización exitosa
```

### Errores Comunes

```
❌ [DB] Error con Supabase            → No hay conexión
❌ [SupabaseAPI] Error updateModulo   → Credenciales inválidas
❌ Uncaught ReferenceError            → Función no definida
```

---

## 🔐 Consideraciones de Seguridad

### Autenticación

- Solo usuarios con `rol: 'admin'` pueden acceder a `pages/admin.html`
- Las credenciales admin se verifican en cada acción
- El token de Supabase está embebido en el cliente (público pero con RLS)

### RLS (Row Level Security) en Supabase

Asegúrate que las políticas RLS en Supabase permitan:
- **Lectura**: Todos los usuarios pueden leer módulos
- **Escritura**: Solo admin puede actualizar módulos
- **Usuarios**: Solo admin puede crear/eliminar usuarios

### Validación de Entrada

Siempre valida en el cliente:
- Título y contenido requeridos
- HTML permitido (no ejecutable)
- Caracteres especiales escapados

---

## 📈 Próximos Pasos Recomendados

1. **Agregar logs más detallados** en cada operación crítica
2. **Implementar versionado** de módulos (histórico de cambios)
3. **Agregar caché local** más inteligente con IndexedDB
4. **Replicación de Supabase local** para funcionalidad offline
5. **Auditoría**: Registrar quién cambió qué y cuándo

---

## 📞 Soporte y Contacto

Para problemas o preguntas:
1. Revisa los logs en la consola (F12)
2. Consulta esta documentación
3. Contacta al equipo de desarrollo
4. Abre un issue en GitHub

---

## 📝 Notas Finales

- **Esta app usa Supabase como fuente de verdad**: localStorage es solo respaldo
- **Los cambios se sincronizan automáticamente**: No necesitas hacer push manual
- **Vercel redespliega en ~2-3 minutos**: Después de hacer push a main
- **Los usuarios ven cambios inmediatamente**: Después de hacer login/logout o refresh

---

**Documento Versión 1.0 - Noviembre 2024**

Última actualización: 2024-11-27

Hecho por: Equipo de Desarrollo - Hospital Cáqueza SG-SST
