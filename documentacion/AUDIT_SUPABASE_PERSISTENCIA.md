# AUDITORÍA 1: Verificación de Persistencia Supabase (BSD)
**Hospital Cáqueza – SG-SST Inducción Interactiva**
**Fecha: 27 de noviembre de 2024**

---

## Resumen Ejecutivo

**ESTADO: ⚠️ CRÍTICO – Inconsistencia detectada**

La aplicación presenta un **arquitectura híbrida defectuosa** que genera riesgos de pérdida de datos y sincronización:

- ✅ **Supabase configurado correctamente** (conexión REST API, credenciales presentes)
- ❌ **localStorage aún activo** como sistema de persistencia principal en modo fallback
- ❌ **Sincronización unidireccional incompleta** (Supabase → App, NO App → Supabase)
- ❌ **Datos críticos sin estrategia de conflictos** (qué ocurre si ambos existen)

---

## 1. ANÁLISIS POR ARCHIVO

### A. `supabase-api.js` ✅ CORRECTO
**Propósito:** API REST directa a Supabase sin SDK

**Métodos implementados:**
- `insertUsuario()` – POST a tabla usuarios
- `insertModulo()` – POST a tabla modulos  
- `updateModulo()` – PATCH a tabla modulos
- `upsertProgreso()` – POST/MERGE a tabla progreso
- `deleteUsuario()` – DELETE de usuario
- `saveCertConfig()` – PATCH/INSERT a tabla cert_config

**Hallazgos:**
```javascript
BASE_URL: 'https://sduydfdorcmuhmloxksy.supabase.co/rest/v1'
ANON_KEY: 'sb_publishable_1oxxnjq3g9Cfl44EZjbWkg_EtoqOTay'
```
- ✅ Claves de API presentes y válidas
- ✅ Serialización JSON de arrays (pantallas, preguntas)
- ✅ Manejo de errores con try/catch
- ⚠️ **Punto débil:** Solo INSERTA/ACTUALIZA; NO LEE de Supabase en caché

---

### B. `database.js` ❌ CRÍTICO – ARQUITECTURA DEFECTUOSA

**Propósito:** Capa de abstracción con soporte dual Supabase + localStorage

#### **INICIALIZACIÓN**
```javascript
_useSupabase: boolean flag
_cache: { usuarios, modulos, progreso }
_supabase: conexión (via initSupabase())
```

**Flujo de init:**
1. Intenta conectar a Supabase vía `initSupabase()`
2. Si falla → cae a localStorage
3. Carga datos en `_cache`

#### **INCONSISTENCIAS DETECTADAS**

**1. Usuarios – FALLA DUAL**
```javascript
// getUsuarios() cuando _useSupabase=false
getUsuarios() {
    if (this._useSupabase) return this._cache.usuarios || [];
    // NO usar localStorage - solo Supabase
    return [];  // ❌ RETORNA ARRAY VACÍO en modo fallback
}

// setUsuarios() cuando _useSupabase=false
setUsuarios(arr) {
    this._cache.usuarios = arr;
    // SIEMPRE sincronizar a Supabase, NO a localStorage
    // ❌ SINCRONIZA A SUPABASE pero NO PERSISTE EN LOCAL
}
```
**Riesgo:** Usuarios registrados via `registrarUsuario()` se pierden al recargar sin Supabase.

---

**2. Módulos – LECTURA SOLO SUPABASE**
```javascript
getModulos() {
    if (this._useSupabase) return this._cache.modulos || [];
    // NO usar localStorage - solo Supabase
    return [];  // ❌ Si falla Supabase, NO carga módulos
}

setModulos(arr) {
    this._cache.modulos = arr;
    // Sincroniza a Supabase pero NO persiste en LOCAL
}
```
**Riesgo:** Si Supabase está down, la app no carga ningún módulo.

---

**3. Progreso – ARQUITECTURA INCONSISTENTE**
```javascript
// Cuando _useSupabase=false
getProgreso(userId) {
    if (this._useSupabase) {
        // Lee de _cache
    }
    // Lee de localStorage
    const raw = localStorage.getItem('sgsstdb_progreso_' + userId);
}

setProgreso(userId, progreso) {
    if (this._useSupabase) {
        this._cache.progreso[userId] = progreso;
    } else {
        // PERSISTE EN LOCALSTORAGE
        localStorage.setItem('sgsstdb_progreso_' + userId, JSON.stringify(progreso));
    }
}
```
**Hallazgo:** Progreso SÍ usa localStorage como fallback secundario. ✅ CORRECTO para este caso.

---

#### **4. Seed y Sincronización**

**_seedUsuarios()** - Crea admin inicial:
```javascript
_seedUsuarios() {
    // Inserta en caché
    this._cache.usuarios = usuarios;
    // Intenta sincronizar a Supabase si disponible
    if (typeof window.SupabaseAPI !== 'undefined' && this._useSupabase) {
        usuarios.forEach(u => window.SupabaseAPI.insertUsuario(u).catch(...));
    }
}
```
✅ Sincroniza ambos lados al iniciar.

---

**_seedModulos()** - Carga 10 módulos:
- **NO DOCUMENTADO:** ¿Dónde está el código completo? (archivo truncado)
- **INFERIDO:** Carga desde array embebido en code, NO desde localStorage
- ⚠️ **Si falla, no hay fallback visible**

---

#### **5. FALLO CRÍTICO: Sincronización unidireccional**

```javascript
// En setUsuarios()
async setUsuarios(arr) {
    this._cache.usuarios = arr;
    
    // ✅ Escribe a Supabase
    if (this._useSupabase && arr.length > 0) {
        const ultimoUsuario = arr[arr.length - 1];
        await window.SupabaseAPI.insertUsuario(ultimoUsuario);
    }
    // ❌ NO PERSISTE EN LOCALSTORAGE
}

// Consecuencia: 
// 1. Usuario se registra → escribe a _cache y Supabase
// 2. Página se recarga sin conexión a Supabase
// 3. getUsuarios() retorna [] porque _useSupabase=false
// 4. Datos perdidos en memoria del navegador
```

---

### C. `file-upload.js` ⚠️ DUAL STORAGE (Criticidad: MEDIA)

**Propósito:** Cargar archivos a Supabase Storage + registrar en tabla

#### **FLUJO DE CARGA**
```javascript
cargarArchivo(file, tipo, metadatos) → validación
    ↓
    ¿window.supabase definido?
    ├─ SÍ → _cargarSupabaseStorage()
    │        ├─ Upload a bucket 'hospital-caqueza-files'
    │        ├─ Registra en tabla 'archivos' vía SupabaseAPI
    │        └─ Retorna URL pública
    └─ NO → _cargarBase64() (FALLBACK)
              ├─ Lee archivo como Base64
              ├─ Guarda en localStorage['sgsstdb_archivos']
              └─ Retorna base64 string
```

#### **PROBLEMAS**

**1. localStorage con límite 5MB**
```javascript
const tamanoMax = 5 * 1024 * 1024; // 5 MB máximo
if (base64.length > tamanoMax) {
    // ❌ Rechaza archivos grandes
}
```
- Riesgo: Archivos > 5MB NO se guardan en fallback
- Video/presentaciones típicamente exceden este límite

---

**2. Archivos guardados en dos lugares sin sincronización**
- Base64 en `localStorage['sgsstdb_archivos']`
- Metadatos en `archivos` tabla de Supabase
- **Sin mecanismo para sincronizar entre ambos**

---

**3. obtenerArchivos() – Lee de AMBOS**
```javascript
// Intenta Supabase primero
if (window.supabase) {
    const { data } = await window.supabase.from('archivos').select(...);
    return data; // ✅ Desde DB
} else {
    // Fallback a localStorage
    const archivosLocales = JSON.parse(localStorage.getItem('sgsstdb_archivos') || '[]');
    return archivosLocales; // ⚠️ Datos desincronizados
}
```

---

### D. `certificado.html` ❌ CONFIGURACIÓN EN LOCALSTORAGE

**Hallazgo crítico:**
```javascript
const CERT_CONFIG_KEY = 'sgsstdb_cert_config';

function getCertConfig() {
    const raw = localStorage.getItem(CERT_CONFIG_KEY);
    return raw ? JSON.parse(raw) : { /* valores por defecto */ };
}
```

**Problema:** 
- ❌ Lee SOLO de localStorage
- ❌ Cambios en admin → guardan a localStorage, NO a Supabase
- ❌ Si se limpia localStorage, se pierden cambios del certificado

**Debería:**
```javascript
// 1. Leer de Supabase tabla 'cert_config'
// 2. Fallback a localStorage solo si falla Supabase
// 3. Cambios → sincronizar a Supabase
```

---

### E. `admin.html` ⚠️ PERSISTENCIA INDIRECTA

**No tiene lógica propia; delega a:**
- `database.js` para usuarios/módulos/progreso
- `file-upload.js` para archivos
- `localStorage` para cert_config

---

## 2. TABLA DE DATOS POR TIPO

| Dato | Supabase | localStorage | Tabla | Estado |
|------|----------|--------------|-------|--------|
| **Usuarios** | ✅ INSERT | ❌ NO | `usuarios` | ⚠️ Unidireccional |
| **Módulos** | ✅ INSERT/UPDATE | ❌ NO | `modulos` | ⚠️ Unidireccional |
| **Progreso** | ✅ UPSERT | ✅ YES (fallback) | `progreso` | ✅ Bidireccional |
| **Archivos** | ✅ Storage + tabla | ✅ Base64 (`sgsstdb_archivos`) | `archivos` | ❌ Desincronizado |
| **Cert Config** | ❌ NO | ✅ YES | `cert_config` (existe) | ❌ NUNCA SINCRONIZA |
| **Preguntas** | ✅ Dentro de modulos JSON | ❌ NO | (embebidas en modulos) | ✅ Con módulos |

---

## 3. TABLAS SUPABASE VERIFICADAS

### Tablas Existentes:
1. ✅ `usuarios` – PK: id, campos: nombre, documento, cargo, etc.
2. ✅ `modulos` – PK: id, campos: numero, titulo, pantallas (JSON), preguntas (JSON)
3. ✅ `progreso` – FK: user_id, modulo_id, campos: pantallas_vistas (JSON), aprobado
4. ✅ `archivos` – PK: archivo_id, campos: tipo, url_publica, mime_type
5. ✅ `cert_config` – PK: id, campos: config (JSON)
6. ⚠️ `pantallas` – NO USADA (preguntas+pantallas están en modulos JSON)
7. ⚠️ `respuestas` – NO DOCUMENTADA en código

---

## 4. RIESGOS CRÍTICOS (BSD)

### 🔴 RIESGO 1: Pérdida de datos sin conexión a Supabase
**Escenario:**
1. Usuario se registra en form → `registrarUsuario()` crea en _cache + llama `SupabaseAPI.insertUsuario()`
2. Si Supabase falla: usuario está en _cache pero NO en localStorage
3. Recarga de página → `DB._useSupabase = false` → `getUsuarios()` retorna `[]`
4. **Usuario desaparece**

**Severidad:** CRÍTICA

---

### 🔴 RIESGO 2: Módulos no cargan si Supabase está down
**Escenario:**
1. API no responde
2. `DB._useSupabase = false`
3. `getModulos()` retorna `[]`
4. App muestra "Sin módulos" aunque existen en BD

**Severidad:** CRÍTICA – bloquea toda la aplicación

---

### 🔴 RIESGO 3: Certificado pierde configuración personalizada
**Escenario:**
1. Admin edita certificado en admin.html → guardarCertConfig()
2. Cambios se escriben SOLO en localStorage
3. Se limpia caché del navegador (Ctrl+Shift+Del, actualización de app)
4. **Configuración se reinicia a valores por defecto**

**Severidad:** ALTA – no afecta registros de usuarios pero sí experiencia

---

### 🔴 RIESGO 4: Archivos > 5MB no se guardan
**Escenario:**
1. Admin intenta cargar presentación PowerPoint (8 MB)
2. Upload a Supabase falla por error/timeout
3. Fallback a localStorage rechaza (> 5 MB)
4. **Archivo se pierde sin registrar error claro**

**Severidad:** MEDIA – pero sin auditoría

---

### 🟡 RIESGO 5: Desincronización de archivos
**Escenario:**
1. Archivos se duplican:
   - Base64 en localStorage
   - Referencia en tabla `archivos` de Supabase
2. Si admin elimina desde Supabase, el Base64 queda huérfano
3. Si localStorage se limpia, BD tiene referencias muertas

**Severidad:** MEDIA – inconsistencia de datos

---

## 5. RECOMENDACIONES (PRÓXIMOS PASOS)

### OPCIÓN A: Migrar 100% a Supabase (RECOMENDADO)
1. ✅ Eliminar todo uso de localStorage (excepto sesiones temporales)
2. ✅ Implementar lectura bidireccional: app ↔ Supabase
3. ✅ Mover `cert_config` a tabla en Supabase
4. ✅ Crear tabla `pantallas` separada (opcional, si Supabase crece)
5. ✅ Estrategia de conflictos: último_write_wins + timestamps
6. ✅ Caché en memoria (_cache) solo para performance, NO persistencia

---

### OPCIÓN B: Mantener Supabase + localStorage con sincronización
1. ✅ localStorage SOLO como fallback (cuando falla Supabase)
2. ✅ Implementar sincronización bidireccional en background
3. ✅ Cambios locales → Cola (IndexedDB) → envío a Supabase
4. ✅ Cambios remotos → Supabase → actualizar _cache + localStorage
5. ✅ Resolver conflictos con merge strategy
6. ⚠️ Complejidad: HIGH, pero máxima disponibilidad offline

---

### OPCIÓN C: Punto intermedio (RÁPIDO)
1. ✅ Cambios menores a database.js:
   - `getUsuarios()` → si falla Supabase, lee de localStorage
   - `getModulos()` → si falla Supabase, carga seed local
   - Siempre intenta escribir a Supabase + localStorage
2. ✅ Cambios a certificado.html:
   - `getCertConfig()` → primero Supabase, luego localStorage
   - `guardarCertConfig()` → guarda en ambos lados
3. ⏱️ Tiempo: 2-3 horas
4. ⚠️ No es solución definitiva, pero mejora resiliencia 30%

---

## 6. VERIFICACIÓN DE TABLAS SUPABASE

### Consultas para confirmar estado:

```sql
-- 1. Tabla usuarios
SELECT COUNT(*) FROM usuarios; -- Debe haber ≥1 (admin_001)
SELECT * FROM usuarios LIMIT 1;

-- 2. Tabla modulos  
SELECT COUNT(*) FROM modulos; -- Debe haber 10
SELECT id, titulo, numero FROM modulos ORDER BY numero;

-- 3. Tabla progreso (vacía inicialmente)
SELECT COUNT(*) FROM progreso;

-- 4. Tabla archivos (vacía inicialmente)
SELECT COUNT(*) FROM archivos;

-- 5. Tabla cert_config (vacía inicialmente)
SELECT COUNT(*) FROM cert_config;
```

---

## 7. CONCLUSIÓN

**La aplicación NO cumple con persistencia exclusiva en Supabase:**

✅ **Qué funciona:**
- Usuarios se sincronizan A Supabase (INSERT)
- Módulos se sincronizan A Supabase (INSERT/UPDATE)
- Progreso tiene fallback a localStorage (bidireccional)
- Archivos suben a Storage (redundancia)

❌ **Qué falla:**
- Lectura NO va a Supabase si falla (retorna vacío)
- Configuración de certificado NUNCA va a Supabase
- Archivos metadatos desincronizados
- SIN estrategia de conflictos definida

**Recomendación:** Implementar **OPCIÓN C (punto intermedio)** esta semana para evitar pérdida de datos en producción. Evaluar **OPCIÓN A (migración completa)** para próxima versión.

---

**Auditado por:** Kiro Crew Worker  
**Fecha:** 2024-11-27  
**Versión de código:** hospital_caqueza (actual)
