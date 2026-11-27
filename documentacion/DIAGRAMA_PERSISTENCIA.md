# Diagrama de Flujo: Persistencia de Datos

## 1. FLUJO ACTUAL (Problemático)

### USUARIOS - Ciclo de vida

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                        REGISTRO DE NUEVO USUARIO                             │
└─────────────────────────────────────────────────────────────────────────────┘

   USUARIO REGISTRA
           │
           ▼
   registrarUsuario(datos)
      database.js
           │
           ├─────────────────────────────────────────────┐
           │                                             │
           ▼                                             ▼
    this._cache.usuarios.push(nuevo)         SupabaseAPI.insertUsuario()
      (Memoria del navegador)                     │
           │                                      ▼
           │                              ✅ Envía POST a:
           │                         https://sduydfdorcmuhmloxksy.supabase.co
           │                                 /rest/v1/usuarios
           │
           ▼
    setUsuarios(usuarios)
           │
           ├─ _useSupabase=true  ──→ ✅ Escribe a _cache ✅
           └─ _useSupabase=false ──→ ❌ NO escribe a localStorage
           
           
┌─────────────────────────────────────────────────────────────────────────────┐
│                      USUARIO RECARGA LA PÁGINA                              │
└─────────────────────────────────────────────────────────────────────────────┘

   PÁGINA RECARGA
           │
           ▼
   DB.init()
           │
           ├─ ¿Conexión a Supabase? ─────┐
           │                              │
           ├─ SÍ ──→ _useSupabase=true    │
           │         getUsuarios()        │
           │         ↓                    │
           │         ✅ Lee de _cache     │
           │                              │
           └─ NO  ──→ _useSupabase=false  │
                      getUsuarios()       │
                      ↓                   │
                      ❌ RETORNA []       │
                      ⚠️ USUARIOS PERDIDOS
           
           ✗ PROBLEMA: Si falla Supabase, el navegador no tiene fallback


┌─────────────────────────────────────────────────────────────────────────────┐
│                    DIAGRAMA DE ESTADO DEL USUARIO                           │
└─────────────────────────────────────────────────────────────────────────────┘

   INICIO
     │
     ▼
   ¿Conexión Supabase? ─── NO ───→ 🔴 FALLO: Sin usuarios locales
     │                                 ❌ App vacía
     ▼
    SÍ
     │
     ├─→ Supabase responde ✅ ───→ _cache cargado ───→ getUsuarios() = ✅
     │
     └─→ Supabase falla ❌      ───→ _cache vacío   ───→ getUsuarios() = ❌
```

---

### MÓDULOS - Ciclo de vida

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                    CARGA INICIAL DE MÓDULOS (admin/boot)                    │
└─────────────────────────────────────────────────────────────────────────────┘

   USUARIO ABRE APP
        │
        ▼
   DB.init()
        │
        ├─ _useSupabase=true ──→ Carga de Supabase
        │   getModulos()
        │   │
        │   ├─ _cache.modulos ← SELECT * FROM modulos
        │   │
        │   ├─ ¿Tiene 10 módulos? ✅ LISTO
        │   │
        │   └─ ¿Vacía la tabla?  ❌ Carga desde localStorage
        │       └─ ¿Vacía localStorage? ❌ Carga seed embebida
        │
        └─ _useSupabase=false ──→ ❌ PROBLEMA: Retorna []
            getModulos()         ✗ No hay fallback visible
                                 ✗ No carga seed local


┌─────────────────────────────────────────────────────────────────────────────┐
│                    EDITAR MÓDULO (admin.html)                               │
└─────────────────────────────────────────────────────────────────────────────┘

   ADMIN HACE CAMBIO
        │
        ▼
   actualizarModulo(id, campos)
        │
        ├─────────────────────────────────────┐
        │                                     │
        ▼                                     ▼
   this._cache.modulos[idx]      SupabaseAPI.updateModulo()
   = {...campos}                     │
   (Memoria)                         ▼
        │                        ✅ PATCH a Supabase
        │                        
        ├─ Si reload sin conexión:
        │  _cache se recrea (vacío)
        │  ❌ CAMBIO PERDIDO (No estaba en localStorage)
        │
        └─ Si reload con conexión:
           _cache se recarga de Supabase
           ✅ Cambio persiste
```

---

## 2. FLUJO DUAL: PROGRESO (Funciona mejor)

### PROGRESO - Bidireccional

```
┌─────────────────────────────────────────────────────────────────────────────┐
│              USUARIO MARCA PANTALLA COMO VISTA                              │
└─────────────────────────────────────────────────────────────────────────────┘

   marcarPantallaVista(userId, moduloId, pantallaIdx)
        │
        ├─────────────────────────────────────────────────┐
        │                                                 │
        ▼                                                 ▼
   if _useSupabase:                               if _useSupabase:
     _cache.progreso[userId]                        _syncProgresoSupabase()
     .modulos[moduloId]                                 │
     .pantallasVistas.push(pantallaIdx)                 ▼
        │                                           SupabaseAPI.upsertProgreso()
        │                                               │
        │                                               ▼
        │                                           ✅ POST/PATCH a tabla
        │                                              progreso
        ▼
   else:
     setProgreso(userId, progreso)
        │
        ▼
     localStorage.setItem(
       'sgsstdb_progreso_' + userId,
       JSON.stringify(progreso)
     )
        │
        ▼
     ✅ Persiste en localStorage


┌─────────────────────────────────────────────────────────────────────────────┐
│              LEER PROGRESO (con fallback)                                   │
└─────────────────────────────────────────────────────────────────────────────┘

   getProgreso(userId)
        │
        ├─ _useSupabase=true ──────→ return _cache.progreso[userId]
        │                            ✅ Desde memoria
        │
        └─ _useSupabase=false ─────→ localStorage.getItem('sgsstdb_progreso_' + userId)
                                     ✅ Fallback funcional


   ✅ VENTAJA: Progreso tiene redundancia localStorage
   ✅ Si falla Supabase: sigue funcionando con localStorage
   ✅ Si se limpia localStorage: recarga de Supabase si está disponible
```

---

## 3. PROBLEMA: CERTIFICADO CONFIG

```
┌─────────────────────────────────────────────────────────────────────────────┐
│              ADMIN EDITA CONFIGURACIÓN DE CERTIFICADO                       │
└─────────────────────────────────────────────────────────────────────────────┘

   guardarCertConfig()
   certificado.html
        │
        ▼
   localStorage.setItem('sgsstdb_cert_config', JSON.stringify(config))
        │
        ├─ ✅ Se guarda en localStorage
        │
        └─ ❌ NO se envía a Supabase
           ❌ Tabla cert_config NO se actualiza
           ❌ Cambios no se sincronizan


┌─────────────────────────────────────────────────────────────────────────────┐
│              USUARIO DESCARGA CERTIFICADO                                   │
└─────────────────────────────────────────────────────────────────────────────┘

   getCertConfig()
        │
        ▼
   localStorage.getItem('sgsstdb_cert_config')
        │
        ├─ localStorage vacío ──→ Valores por defecto
        │                         ❌ Configuración personalizada PERDIDA
        │
        └─ localStorage existe ──→ Config guardada
                                   ✅ Funciona (por ahora)


   ⚠️ PROBLEMA: Si usuario limpia navegador (Ctrl+Shift+Del)
      o cambia navegador, todo se reinicia a por defecto
      
   ⚠️ NO HAY COPIA EN SUPABASE


┌─────────────────────────────────────────────────────────────────────────────┐
│              TABLA cert_config EN SUPABASE (SIN USAR)                       │
└─────────────────────────────────────────────────────────────────────────────┘

   EXISTE LA TABLA: ✅
   
   PERO:
   - Admin.html NO envía datos a ella
   - Certificado.html NO lee de ella
   - Tabla permanece vacía
   
   ❌ RECURSO DESPERDICIADO
   ❌ PERSISTENCIA PERDIDA
```

---

## 4. PROBLEMA: ARCHIVOS

```
┌─────────────────────────────────────────────────────────────────────────────┐
│              ADMIN CARGA ARCHIVO (Presentación, imagen, etc)                │
└─────────────────────────────────────────────────────────────────────────────┘

   cargarArchivo(file, tipo, metadatos)
   file-upload.js
        │
        ▼
   ¿window.supabase definido? ───┐
        │                        │
        ├─ SÍ ───────────────────┼──→ _cargarSupabaseStorage()
        │                        │       │
        │                        │       ├─ Sube a Storage
        │                        │       │  Bucket: hospital-caqueza-files
        │                        │       │  ✅ Archivo guardado
        │                        │       │
        │                        │       └─ Registra en tabla archivos
        │                        │          ✅ Metadatos guardados
        │                        │
        │                        │
        └─ NO ──────────────────────→ _cargarBase64() (FALLBACK)
                                      │
                                      ├─ Archivo > 5MB?
                                      │  ├─ SÍ → ❌ RECHAZO (error silencioso)
                                      │  │
                                      │  └─ NO → Convierte a Base64
                                      │          └─ Guarda en localStorage['sgsstdb_archivos']
                                      │          
                                      └─ ⚠️ PROBLEMA: Archivo SOLO en localStorage
                                         No sincroniza a tabla archivos
                                         No hay redundancia Supabase


┌─────────────────────────────────────────────────────────────────────────────┐
│              LEER ARCHIVOS (Desincronización)                               │
└─────────────────────────────────────────────────────────────────────────────┘

   obtenerArchivos(moduloId, sesionNum, tipo)
        │
        ├─ window.supabase ✅ ──→ SELECT * FROM archivos
        │                          WHERE modulo_id = X
        │                          ✅ Lee de BD
        │                          ✅ Tiene URL pública
        │
        └─ window.supabase ❌ ──→ localStorage['sgsstdb_archivos']
                                  ✅ Lee Base64
                                  ⚠️ Datos potencialmente desincronizados


   ❌ PROBLEMA: 
      Si archivo se guarda en Storage (Supabase)
      y luego se guarda en localStorage (Base64),
      ahora tenemos DOS COPIAS del mismo archivo
      sin forma de sincronizar o eliminar duplicados


┌─────────────────────────────────────────────────────────────────────────────┐
│              ELIMINAR ARCHIVO (Inconsistencia)                              │
└─────────────────────────────────────────────────────────────────────────────┘

   eliminarArchivo(archivoId)
        │
        ├─ window.supabase ✅ ──→ UPDATE archivos SET activo=false
        │                          ✅ Marca como inactivo en tabla
        │                          ❌ Pero Base64 sigue en localStorage
        │
        └─ window.supabase ❌ ──→ localStorage.splice(archivo)
                                  ✅ Elimina de localStorage
                                  ❌ Pero referencia queda en tabla Supabase


   ⚠️ RESULTADO: Referencias muertas o archivos huérfanos
                 Sin forma de limpiar inconsistencias
```

---

## 5. MATRIZ DE SINCRONIZACIÓN

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                                                                              │
│  TIPO DE DATO      │   APP → SUPABASE   │   SUPABASE → APP   │   STATUS    │
│  ─────────────────────────────────────────────────────────────────────────────│
│  Usuarios          │   ✅ INSERT        │   ❌ NO LEER       │   ⚠️ UNI-DIR  │
│  Módulos           │   ✅ UPDATE        │   ❌ NO LEER       │   ⚠️ UNI-DIR  │
│  Progreso          │   ✅ UPSERT        │   ✅ READ+CACHE    │   ✅ BI-DIR   │
│  Archivos          │   ✅ STORAGE+DB    │   ⚠️ DUAL          │   ❌ DESYNC   │
│  Cert Config       │   ❌ NO            │   ❌ NO            │   ❌ NUNCA    │
│  Preguntas         │   ✅ CON MODULOS   │   ❌ NO LEER       │   ⚠️ UNI-DIR  │
│                                                                              │
└──────────────────────────────────────────────────────────────────────────────┘

   ✅ = Funciona correctamente
   ⚠️ = Tiene limitaciones pero funciona parcialmente
   ❌ = No funciona o no existe
```

---

## 6. ESCENARIOS DE FALLO

### Escenario 1: Usuario se registra sin conexión a Supabase

```
1. Usuario completa formulario de registro
2. registrarUsuario() ──→ Se agrega a this._cache.usuarios
3. SupabaseAPI.insertUsuario() ──→ ❌ Falla (sin conexión)
4. No hay error visible
5. Usuario cierra navegador
6. Usuario vuelve mañana y recarga la app
7. DB.init() intenta conectar a Supabase
8. getUsuarios() ──→ Si conexión vuelve: ✅
                   ──→ Si sigue sin conexión: ❌ RETORNA []
9. ❌ USUARIO PERDIDO PERMANENTEMENTE
```

### Escenario 2: Módulos no cargan

```
1. API de Supabase está down
2. DB.init() intenta _initSupabase()
3. Falla: _useSupabase = false
4. getModulos() retorna []
5. ❌ APP COMPLETAMENTE VACÍA
6. No hay seed local disponible
7. Usuario ve: "Sin módulos para mostrar"
8. ❌ APLICACIÓN INOPERABLE
```

### Escenario 3: Certificado pierde configuración

```
1. Admin entra a admin.html
2. Edita título del certificado a "Inducción 2024"
3. Guarda ──→ localStorage.setItem('sgsstdb_cert_config', ...)
4. ✅ Se guarda en localStorage
5. ❌ NO se envía a tabla cert_config en Supabase
6. Admin limpia caché del navegador
7. Recarga app
8. getCertConfig() lee de localStorage ──→ vacío
9. Vuelve a valores por defecto "Inducción SG-SST" ❌
10. ❌ CONFIGURACIÓN PERSONALIZADA PERDIDA
```

---

## 7. ARQUITECTURA DESEADA (OPCIÓN C: SOLUCIÓN RÁPIDA)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                    LECTURA CON FALLBACK (Recomendado)                       │
└─────────────────────────────────────────────────────────────────────────────┘

   getUsuarios()
        │
        ├─ _useSupabase ✅ ──→ return _cache.usuarios
        │
        └─ _useSupabase ❌ ──→ localStorage.getItem('usuarios')
                                ├─ Existe ──→ return JSON.parse(usuarios)
                                │
                                └─ No existe ──→ return []


   getModulos()
        │
        ├─ _useSupabase ✅ ──→ return _cache.modulos
        │
        └─ _useSupabase ❌ ──→ ¿localStorage existe?
                                ├─ SÍ ──→ return JSON.parse(localStorage)
                                │
                                └─ NO ──→ return seedModulosLocal()
                                            ✅ Carga seed embebida


   ✅ RESULTADO: App funciona offline con degradación graceful


┌─────────────────────────────────────────────────────────────────────────────┐
│                    ESCRITURA DUAL (Recomendado)                             │
└─────────────────────────────────────────────────────────────────────────────┘

   setUsuarios(arr)
        │
        ├─ localStorage.setItem('sgsstdb_usuarios', JSON.stringify(arr))
        │  ✅ SIEMPRE guarda en localStorage
        │
        └─ if _useSupabase:
              SupabaseAPI.insertUsuario(ultimoUsuario)
              ✅ Si está disponible, sincroniza


   getCertConfig()
        │
        ├─ if _useSupabase:
        │     return await SupabaseAPI.getCertConfig()
        │     ✅ Lee de Supabase primero
        │
        └─ else:
              return localStorage.getItem('sgsstdb_cert_config')
              ✅ Fallback a localStorage


   guardarCertConfig(config)
        │
        ├─ localStorage.setItem('sgsstdb_cert_config', JSON.stringify(config))
        │  ✅ SIEMPRE guarda
        │
        └─ if _useSupabase:
              SupabaseAPI.saveCertConfig(config)
              ✅ Sincroniza a tabla cert_config


   ✅ RESULTADO: Config persiste en ambos lados
```

---

## 8. RESUMEN VISUAL

```
   ACTUAL (Problemático):
   
   APP → SUPABASE ✅   (escritura)
    ↑         ↓
    └─ VACÍO  ✗ NO LEE COMPLETO
   
   APP ↔ LOCALSTORAGE ⚠️  (solo algunos datos)
   

   DESEADO (OPCIÓN C):
   
   APP ←→ SUPABASE ✅
    ↓ (siempre)
   LOCALSTORAGE ✅
   
   Si falla Supabase:
   
   APP ←→ LOCALSTORAGE ✅
   
   ✅ Offline-first con sincronización
   ✅ Sin pérdida de datos
   ✅ Degradación graceful
```

---

**Diagrama creado para:** AUDITORÍA 1 - Verificación de Persistencia Supabase  
**Fecha:** 2024-11-27  
**Propósito:** Visualizar flujos de datos y riesgos de sincronización
