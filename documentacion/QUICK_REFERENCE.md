# QUICK REFERENCE - Auditoría Supabase

**Uso:** Consulta rápida de hallazgos y soluciones  
**Tiempo:** 5 minutos máximo

---

## 🎯 EL PROBLEMA EN 1 FRASE

**La app pierde datos de usuarios, módulos y configuración cuando Supabase no funciona.**

---

## 🔴 RIESGOS CRÍTICOS (5)

| # | Riesgo | Escenario | Impacto | Solución |
|---|--------|-----------|--------|----------|
| 1 | Usuarios desaparecen | Registrar sin Supabase + recarga | Datos perdidos | Fallback localStorage |
| 2 | App sin módulos | Supabase down | Inoperable | Fallback localStorage |
| 3 | Certificado reinicia | Limpiar caché | Config perdida | Sincronizar Supabase |
| 4 | Archivos > 5MB pierden | Upload grande sin Supabase | Contenido no disponible | Aumentar límite |
| 5 | Archivos desincronizados | Guardados en dos lugares | Inconsistencia | Sincronización dual |

---

## 📊 MATRIZ DE DATOS

```
TIPO         SUPABASE    LOCALSTORAGE    STATUS
─────────────────────────────────────────────────
Usuarios     ✅ Escribe  ❌ No lee       🔴 UNI-DIR
Módulos      ✅ Escribe  ❌ No lee       🔴 UNI-DIR  
Progreso     ✅ UPSERT   ✅ Fallback     🟢 OK
Archivos     ✅ Storage  ⚠️ Base64       🟡 DUAL
Certificado  ❌ Nunca    ✅ Solo local   🔴 NUNCA
```

---

## 🛠️ OPCIONES DE SOLUCIÓN

### OPCIÓN C (RECOMENDADO - AHORA)
⏱️ **2-3 horas**  
📝 **Cambios menores**  
📈 **+30% resiliencia**  
✅ **Fallback a localStorage + sincronización dual**

**Acciones:**
- database.js: agregar fallback localStorage
- certificado.html: sincronizar Supabase
- admin.html: guardar en ambos lados

---

### OPCIÓN A (LARGO PLAZO)
⏱️ **1-2 semanas**  
📝 **Refactorización significativa**  
📈 **+95% resiliencia**  
✅ **100% Supabase, eliminar localStorage**

**Acciones:**
- Lectura/escritura siempre desde Supabase
- Estrategia de conflictos
- Caché solo para performance

---

### OPCIÓN B (OFFLINE COMPLETO)
⏱️ **1-2 semanas**  
📝 **Muy compleja**  
📈 **+100% resiliencia**  
✅ **Supabase + localStorage con sincronización de fondo**

**Acciones:**
- Sincronización bidireccional
- Cola de cambios (IndexedDB)
- Merge strategy

---

## ✅ ARCHIVOS A CAMBIAR (OPCIÓN C)

```
database.js (4 cambios)
├─ getUsuarios()      ← Agregar fallback localStorage
├─ setUsuarios()      ← Guardar en ambos lados
├─ getModulos()       ← Agregar fallback localStorage + seed
└─ setModulos()       ← Guardar en ambos lados

certificado.html (2 cambios)
├─ getCertConfig()    ← Leer Supabase primero
└─ IIFE principal     ← Marcar como async

admin.html (1 cambio)
└─ guardarCertConfig() ← Guardar en ambos lados
```

---

## 🧪 TESTS REQUERIDOS (OPCIÓN C)

| Test | Qué valida | Pass/Fail |
|------|-----------|-----------|
| Test 1 | Usuarios cargan de localStorage sin Supabase | ✅/❌ |
| Test 2 | Módulos cargan de seed local sin Supabase | ✅/❌ |
| Test 3 | Nuevos usuarios se guardan en localStorage | ✅/❌ |
| Test 4 | Config certificado persiste en localStorage | ✅/❌ |
| Test 5 | Sincronización automática cuando vuelve Supabase | ✅/❌ |

---

## 📍 UBICACIÓN DE DOCUMENTOS

| Documento | Qué es | Lectura |
|-----------|--------|---------|
| RESUMEN_EJECUTIVO.md | Resumen para directores | 10 min |
| AUDIT_SUPABASE_PERSISTENCIA.md | Análisis técnico completo | 40 min |
| DIAGRAMA_PERSISTENCIA.md | Flujos visuales (ASCII) | 20 min |
| PLAN_CORRECCION_OPCION_C.md | Pasos de implementación | 30 min |
| audit-report.json | Reporte máquina legible | 5 min |
| INDICE_AUDITORIA.md | Guía de documentos | 10 min |

---

## 🚀 CÓMO PROCEDER

### PASO 1: Decisión (5 min)
¿Implementamos OPCIÓN C esta semana?
```
[✅ SÍ] → Ir a PASO 2
[❌ NO] → Documentar riesgos, aceptar CRÍTICO
```

### PASO 2: Preparación (30 min)
- Lee completamente `PLAN_CORRECCION_OPCION_C.md`
- Prepara entorno (editor, DevTools)
- Revisa archivos a cambiar

### PASO 3: Implementación (2 horas)
- Aplica 7 tareas en orden
- Sigue código exacto de PLAN_CORRECCION_OPCION_C.md
- Verifica logs en DevTools

### PASO 4: Testing (1 hora)
- Ejecuta 5 test cases
- Verifica offline mode
- Confirma sincronización

### PASO 5: Deploy (30 min)
- Git commit
- Push a rama
- Pull request
- Merge a main

---

## 💾 CLAVES DE LOCALSTORAGE (DESPUÉS DE OPCION C)

```javascript
localStorage = {
  'sgsstdb_initialized': 'true',
  'sgsstdb_usuarios': JSON.stringify([...]),           // ✅ NUEVA
  'sgsstdb_modulos': JSON.stringify([...]),            // ✅ NUEVA
  'sgsstdb_progreso_<userId>': JSON.stringify({...}),  // EXISTENTE
  'sgsstdb_archivos': JSON.stringify([...]),           // EXISTENTE
  'sgsstdb_cert_config': JSON.stringify({...})         // EXISTENTE
}
```

---

## ⚡ COMANDOS ÚTILES

### Ver contenido de localStorage (DevTools)
```javascript
// En console del navegador
localStorage.getItem('sgsstdb_usuarios')
localStorage.getItem('sgsstdb_modulos')
localStorage.getItem('sgsstdb_cert_config')
```

### Limpiar localStorage (simular offline)
```javascript
// En console del navegador
localStorage.clear() // ❌ Cuidado: borra TODO
localStorage.removeItem('sgsstdb_usuarios') // Mejor
```

### Simular Supabase offline
```
DevTools → Network → Throttling
Cambiar a "Offline"
Recargar página
```

### Ver logs de sincronización
```javascript
// En console del navegador
// Ver mensajes que comienzan con [DB] o [Admin]
```

---

## 📈 GRÁFICO DE MEJORA

```
Resiliencia sin Supabase

Actual:   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  0%
          ❌ Datos perdidos

Opción C: ███░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  30%
          ✅ Fallback funcional, mejor que nada

Opción A: ██████████████████████████████░░░░  95%
          ✅ Casi completamente resiliente

Opción B: ██████████████████████████████████  100%
          ✅ Completamente resiliente (offline-first)
```

---

## ⚠️ LO QUE NO SE INCLUYE EN OPCIÓN C

| Componente | Incluido? | Fase |
|------------|-----------|------|
| Usuarios fallback | ✅ | 1 |
| Módulos fallback | ✅ | 1 |
| Certificado sync | ✅ | 1 |
| Archivos sync | ❌ | 2 |
| Progreso (ya funciona) | N/A | - |
| Sincronización de fondo | ❌ | 2 |
| Merge strategy | ❌ | 3 |

---

## 🎓 DIAGRAMA UNA LÍNEA

```
ANTES: App →(escribe)→ Supabase →(no lee)→ App    ❌ Pérdida de datos
DESPUÉS: App ←→ Supabase + localStorage           ✅ Redundancia
```

---

## 🤔 PREGUNTAS RÁPIDAS

**P: ¿Cuánto se demora?**
R: OPCIÓN C: 2-3 horas. OPCIÓN A: 1-2 semanas.

**P: ¿Hay que reescribir mucho?**
R: No. OPCIÓN C son cambios quirúrgicos en 3 funciones.

**P: ¿Los usuarios ven cambios?**
R: No. Es transparente, solo mejora fallback interno.

**P: ¿Qué pasa si no hacemos nada?**
R: Producción tiene riesgos CRÍTICOS. No recomendado.

**P: ¿Debo hacer OPCIÓN A o OPCIÓN C?**
R: OPCIÓN C ahora (rápido), OPCIÓN A después (definitivo).

---

## 🔗 NAVEGACIÓN RÁPIDA

- ➡️ Necesito detalles → `AUDIT_SUPABASE_PERSISTENCIA.md`
- ➡️ Voy a implementar → `PLAN_CORRECCION_OPCION_C.md`
- ➡️ Necesito visuales → `DIAGRAMA_PERSISTENCIA.md`
- ➡️ Necesito JSON → `audit-report.json`
- ➡️ Busco guía → `INDICE_AUDITORIA.md`

---

**Última actualización:** 2024-11-27  
**Estado:** REQUIERE ACCIÓN  
**Prioridad:** ALTA
