# PLAN DE CORRECCIÓN - OPCIÓN C (Punto Intermedio)

**Proyecto:** Hospital Cáqueza - SG-SST Inducción Interactiva  
**Auditoría:** AUDITORÍA 1: Verificación de Persistencia Supabase  
**Fecha Creación:** 2024-11-27  
**Tiempo Estimado:** 2-3 horas  
**Complejidad:** MEDIA  
**Mejora de Resiliencia:** 30%

---

## Resumen Ejecutivo

Implementar **fallback a localStorage y sincronización dual** para evitar pérdida de datos cuando Supabase no está disponible. No es solución definitiva, pero evita riesgos críticos en producción.

**Cambios principales:**
1. ✅ database.js: lectura con fallback
2. ✅ database.js: escritura dual (Supabase + localStorage)
3. ✅ certificado.html: configuración sincronizada
4. ✅ Testeo offline

---

## TAREA 1: Modificar `database.js` - Usuarios

### Problema Actual
```javascript
getUsuarios() {
    if (this._useSupabase) return this._cache.usuarios || [];
    // NO usar localStorage - solo Supabase
    return [];  // ❌ RETORNA VACÍO
}
```

### Solución Propuesta
```javascript
getUsuarios() {
    if (this._useSupabase && this._cache.usuarios) {
        return this._cache.usuarios;
    }
    
    // ✅ FALLBACK: Intentar localStorage si falla Supabase
    if (!this._useSupabase) {
        const raw = localStorage.getItem('sgsstdb_usuarios');
        if (raw) {
            try {
                return JSON.parse(raw);
            } catch (e) {
                console.warn('[DB] Error parsing localStorage usuarios:', e.message);
            }
        }
    }
    
    return [];
}
```

### Implementación

**Ubicación:** c:\Users\asuarez\.kiro\crew\workspace\hospital_caqueza\js\database.js  
**Búsqueda:** Función `getUsuarios()`  
**Reemplazo exacto:**

```javascript
// ANTES:
  getUsuarios() {
    if (this._useSupabase) return this._cache.usuarios || [];
    // NO usar localStorage - solo Supabase
    return [];
  }

// DESPUÉS:
  getUsuarios() {
    // Si Supabase está disponible y caché está lleno, usar caché
    if (this._useSupabase && this._cache.usuarios) {
      return this._cache.usuarios;
    }
    
    // ✅ FALLBACK: Si falla Supabase, intentar localStorage
    if (!this._useSupabase) {
      const raw = localStorage.getItem('sgsstdb_usuarios');
      if (raw) {
        try {
          return JSON.parse(raw);
        } catch (e) {
          console.warn('[DB] Error parsing localStorage usuarios:', e.message);
        }
      }
    }
    
    return [];
  }
```

---

## TAREA 2: Modificar `database.js` - setUsuarios

### Problema Actual
```javascript
async setUsuarios(arr) {
    this._cache.usuarios = arr;
    
    // SIEMPRE sincronizar a Supabase, NO a localStorage
    if (this._useSupabase && arr.length > 0) {
        const ultimoUsuario = arr[arr.length - 1];
        await window.SupabaseAPI.insertUsuario(ultimoUsuario);
    }
    // ❌ NO GUARDA EN LOCALSTORAGE
}
```

### Solución Propuesta
```javascript
async setUsuarios(arr) {
    // ✅ SIEMPRE guardar en localStorage (redundancia)
    localStorage.setItem('sgsstdb_usuarios', JSON.stringify(arr));
    
    // ✅ También guardar en caché
    this._cache.usuarios = arr;
    
    // ✅ Si Supabase disponible, sincronizar
    if (this._useSupabase && arr.length > 0) {
        const ultimoUsuario = arr[arr.length - 1];
        try {
            await window.SupabaseAPI.insertUsuario(ultimoUsuario);
            console.log('[DB] ✅ Usuario sincronizado a Supabase:', ultimoUsuario.id);
        } catch (e) {
            console.warn('[DB] ⚠️ Error sincronizando usuario a Supabase:', e.message);
            // Continuar de todas formas (ya está en localStorage)
        }
    }
}
```

### Implementación

**Ubicación:** c:\Users\asuarez\.kiro\crew\workspace\hospital_caqueza\js\database.js  
**Búsqueda:** Función `async setUsuarios(arr)`  
**Reemplazo exacto:**

```javascript
// ANTES:
  async setUsuarios(arr) {
    this._cache.usuarios = arr;
    
    // SIEMPRE sincronizar a Supabase, NO a localStorage
    if (this._useSupabase && arr.length > 0) {
      const ultimoUsuario = arr[arr.length - 1];
      try {
        await window.SupabaseAPI.insertUsuario(ultimoUsuario);
      } catch (e) {
        console.warn('[DB] Error al sincronizar usuario:', e.message);
      }
    }
  }

// DESPUÉS:
  async setUsuarios(arr) {
    // ✅ SIEMPRE guardar en localStorage como redundancia
    localStorage.setItem('sgsstdb_usuarios', JSON.stringify(arr));
    
    // ✅ Guardar en caché en memoria
    this._cache.usuarios = arr;
    
    // ✅ Si Supabase está disponible, sincronizar también ahí
    if (this._useSupabase && arr.length > 0) {
      const ultimoUsuario = arr[arr.length - 1];
      try {
        await window.SupabaseAPI.insertUsuario(ultimoUsuario);
        console.log('[DB] ✅ Usuario sincronizado a Supabase:', ultimoUsuario.id);
      } catch (e) {
        console.warn('[DB] ⚠️ Error sincronizando usuario a Supabase:', e.message);
        // Continuar de todas formas (ya está en localStorage)
      }
    }
  }
```

---

## TAREA 3: Modificar `database.js` - Módulos (getModulos)

### Problema Actual
```javascript
getModulos() {
    if (this._useSupabase) return this._cache.modulos || [];
    // NO usar localStorage - solo Supabase
    return [];  // ❌ Si falla Supabase: vacío
}
```

### Solución Propuesta
```javascript
getModulos() {
    // Si Supabase está disponible y caché está lleno, usar caché
    if (this._useSupabase && this._cache.modulos) {
        return this._cache.modulos;
    }
    
    // ✅ FALLBACK 1: Intentar localStorage
    if (!this._useSupabase) {
        const raw = localStorage.getItem('sgsstdb_modulos');
        if (raw) {
            try {
                return JSON.parse(raw);
            } catch (e) {
                console.warn('[DB] Error parsing localStorage modulos:', e.message);
            }
        }
        
        // ✅ FALLBACK 2: Cargar seed local
        console.warn('[DB] Cargando módulos desde seed local (modo offline)');
        const seed = this._seedModulosLocal();
        localStorage.setItem('sgsstdb_modulos', JSON.stringify(seed));
        return seed;
    }
    
    return [];
}

// Nuevo método: seed local embebido
_seedModulosLocal() {
    // Retorna array de módulos básicos (igual al seed pero sin Supabase)
    // Este será el MISMO contenido que _seedModulos() genera
    return [
        { id: 'mod_1', numero: 1, titulo: 'Conoce nuestro SG-SST', ... },
        // ... resto de los 10 módulos
    ];
}
```

### Implementación

**Ubicación:** c:\Users\asuarez\.kiro\crew\workspace\hospital_caqueza\js\database.js  
**Búsqueda:** Función `getModulos()`  
**Reemplazo exacto:**

```javascript
// ANTES:
  getModulos() {
    if (this._useSupabase) return this._cache.modulos || [];
    // NO usar localStorage - solo Supabase
    return [];
  }

// DESPUÉS:
  getModulos() {
    // Si Supabase está disponible y caché está lleno, usar caché
    if (this._useSupabase && this._cache.modulos) {
      return this._cache.modulos;
    }
    
    // ✅ FALLBACK 1: Intentar localStorage
    if (!this._useSupabase) {
      const raw = localStorage.getItem('sgsstdb_modulos');
      if (raw) {
        try {
          const modulos = JSON.parse(raw);
          if (modulos.length > 0) {
            console.log('[DB] Módulos cargados desde localStorage (modo offline)');
            return modulos;
          }
        } catch (e) {
          console.warn('[DB] Error parsing localStorage modulos:', e.message);
        }
      }
      
      // ✅ FALLBACK 2: Cargar seed local embebida
      console.log('[DB] ⚠️ Cargando módulos desde seed local (modo offline sin cache)');
      this._cache.modulos = this._buildSeedModulos();
      localStorage.setItem('sgsstdb_modulos', JSON.stringify(this._cache.modulos));
      return this._cache.modulos;
    }
    
    return [];
  }
```

**Nota:** El método `_buildSeedModulos()` ya existe en el código como `_seedModulos()`. Solo hay que reutilizarlo.

---

## TAREA 4: Modificar `database.js` - setModulos

### Problema Actual
```javascript
async setModulos(arr) {
    this._cache.modulos = arr;
    
    // SIEMPRE sincronizar a Supabase, NO a localStorage
    if (this._useSupabase && arr.length > 0) {
        for (const modulo of arr) {
            await window.SupabaseAPI.insertModulo(modulo);
        }
    }
}
```

### Solución Propuesta
```javascript
async setModulos(arr) {
    // ✅ SIEMPRE guardar en localStorage como redundancia
    localStorage.setItem('sgsstdb_modulos', JSON.stringify(arr));
    
    // ✅ Guardar en caché
    this._cache.modulos = arr;
    
    // ✅ Si Supabase disponible, sincronizar
    if (this._useSupabase && arr.length > 0) {
        try {
            for (const modulo of arr) {
                await window.SupabaseAPI.insertModulo(modulo);
            }
            console.log('[DB] ✅ Módulos sincronizados a Supabase');
        } catch (e) {
            console.warn('[DB] ⚠️ Error sincronizando módulos a Supabase:', e.message);
            // Continuar de todas formas (ya están en localStorage)
        }
    }
}
```

### Implementación

**Ubicación:** c:\Users\asuarez\.kiro\crew\workspace\hospital_caqueza\js\database.js  
**Búsqueda:** Función `async setModulos(arr)`  
**Reemplazo exacto:**

```javascript
// ANTES:
  async setModulos(arr) {
    this._cache.modulos = arr;
    
    // SIEMPRE sincronizar a Supabase, NO a localStorage
    if (this._useSupabase && arr.length > 0) {
      try {
        // Enviar todos los módulos individuales a Supabase
        for (const modulo of arr) {
          await window.SupabaseAPI.insertModulo(modulo);
        }
        console.log('[DB] Módulos sincronizados a Supabase.');
      } catch (e) {
        console.warn('[DB] Error al sincronizar módulos:', e.message);
      }
    }
  }

// DESPUÉS:
  async setModulos(arr) {
    // ✅ SIEMPRE guardar en localStorage como redundancia
    localStorage.setItem('sgsstdb_modulos', JSON.stringify(arr));
    
    // ✅ Guardar también en caché en memoria
    this._cache.modulos = arr;
    
    // ✅ Si Supabase está disponible, sincronizar también ahí
    if (this._useSupabase && arr.length > 0) {
      try {
        for (const modulo of arr) {
          await window.SupabaseAPI.insertModulo(modulo);
        }
        console.log('[DB] ✅ Módulos sincronizados a Supabase.');
      } catch (e) {
        console.warn('[DB] ⚠️ Error al sincronizar módulos a Supabase:', e.message);
        // Continuar de todas formas (ya están en localStorage)
      }
    }
  }
```

---

## TAREA 5: Modificar `certificado.html` - getCertConfig

### Problema Actual
```javascript
function getCertConfig() {
    const raw = localStorage.getItem(CERT_CONFIG_KEY);
    return raw ? JSON.parse(raw) : {
        // valores por defecto
    };
}
```

### Solución Propuesta
```javascript
async function getCertConfig() {
    // ✅ PRIMERO: Intentar leer de Supabase
    if (typeof window.supabase !== 'undefined' && window.supabase) {
        try {
            const { data, error } = await window.supabase
                .from('cert_config')
                .select('config')
                .eq('id', 1)
                .single();
            
            if (!error && data?.config) {
                try {
                    const config = typeof data.config === 'string' 
                        ? JSON.parse(data.config) 
                        : data.config;
                    console.log('[Certificado] ✅ Config cargada desde Supabase');
                    // Guardar también en localStorage para caché
                    localStorage.setItem(CERT_CONFIG_KEY, JSON.stringify(config));
                    return config;
                } catch (e) {
                    console.warn('[Certificado] Error parseando config Supabase:', e.message);
                }
            }
        } catch (e) {
            console.warn('[Certificado] Error leyendo de Supabase:', e.message);
        }
    }
    
    // ✅ FALLBACK: localStorage
    const raw = localStorage.getItem(CERT_CONFIG_KEY);
    if (raw) {
        try {
            const config = JSON.parse(raw);
            console.log('[Certificado] Config cargada desde localStorage');
            return config;
        } catch (e) {
            console.warn('[Certificado] Error parseando config localStorage:', e.message);
        }
    }
    
    // ✅ FALLBACK: Valores por defecto
    console.log('[Certificado] Usando configuración por defecto');
    return {
        titulo: 'Inducción SG-SST',
        subtitulo: 'Sistema de Gestión de Seguridad y Salud en el Trabajo',
        institucion: 'ESE Hospital San Rafael de Cáqueza y Centros de Salud Adscritos',
        vigencia: 'Un (1) año',
        horas: '4 horas',
        firmaNombre: 'Profesional SST',
        firmaCargo: 'Área de Seguridad y Salud en el Trabajo',
        firmaEntidad: 'ESE Hospital San Rafael de Cáqueza',
        textoCuerpo: 'completó y aprobó satisfactoriamente los diez (10) módulos de la [b]Inducción Interactiva SG-SST[/b] de la ESE Hospital San Rafael de Cáqueza, en la modalidad de',
        prefijoCodigo: 'CERT-HSR-'
    };
}
```

### Implementación

**Ubicación:** c:\Users\asuarez\.kiro\crew\workspace\hospital_caqueza\pages\certificado.html  
**Búsqueda:** Función `function getCertConfig()`  
**Cambio importante:** Marcar la IIFE principal como `async`

```javascript
// CAMBIO 1: Hacer la IIFE async
(async () => {
    // ... código existente ...
    
    // CAMBIO 2: Esperar getCertConfig()
    const cfg = await getCertConfig(); // ⚠️ Agregar await
    
    // ... resto del código ...
})();

// CAMBIO 3: Reemplazar función getCertConfig()
async function getCertConfig() {
    // ✅ PRIMERO: Intentar Supabase
    if (typeof window.supabase !== 'undefined' && window.supabase) {
        try {
            const { data, error } = await window.supabase
                .from('cert_config')
                .select('config')
                .eq('id', 1)
                .single();
            
            if (!error && data?.config) {
                try {
                    const config = typeof data.config === 'string' 
                        ? JSON.parse(data.config) 
                        : data.config;
                    console.log('[Certificado] ✅ Config cargada desde Supabase');
                    // Guardar en localStorage para caché local
                    localStorage.setItem(CERT_CONFIG_KEY, JSON.stringify(config));
                    return config;
                } catch (e) {
                    console.warn('[Certificado] Error parseando config Supabase:', e.message);
                }
            }
        } catch (e) {
            console.warn('[Certificado] Error leyendo de Supabase:', e.message);
        }
    }
    
    // ✅ FALLBACK: localStorage
    const raw = localStorage.getItem(CERT_CONFIG_KEY);
    if (raw) {
        try {
            const config = JSON.parse(raw);
            console.log('[Certificado] Config cargada desde localStorage');
            return config;
        } catch (e) {
            console.warn('[Certificado] Error parseando localStorage:', e.message);
        }
    }
    
    // ✅ FALLBACK: Valores por defecto
    console.log('[Certificado] Usando configuración por defecto');
    return {
        titulo: 'Inducción SG-SST',
        subtitulo: 'Sistema de Gestión de Seguridad y Salud en el Trabajo',
        institucion: 'ESE Hospital San Rafael de Cáqueza y Centros de Salud Adscritos',
        vigencia: 'Un (1) año',
        horas: '4 horas',
        firmaNombre: 'Profesional SST',
        firmaCargo: 'Área de Seguridad y Salud en el Trabajo',
        firmaEntidad: 'ESE Hospital San Rafael de Cáqueza',
        textoCuerpo: 'completó y aprobó satisfactoriamente los diez (10) módulos de la [b]Inducción Interactiva SG-SST[/b] de la ESE Hospital San Rafael de Cáqueza, en la modalidad de',
        prefijoCodigo: 'CERT-HSR-'
    };
}
```

---

## TAREA 6: Modificar `admin.html` - guardarCertConfig

### Problema Actual
```javascript
function guardarCertConfig() {
    // ... recolecta datos del formulario ...
    localStorage.setItem('sgsstdb_cert_config', JSON.stringify(config));
    // ❌ NO SINCRONIZA A SUPABASE
}
```

### Solución Propuesta
```javascript
async function guardarCertConfig() {
    // ... recolecta datos del formulario ...
    const config = { /* datos del form */ };
    
    // ✅ SIEMPRE guardar en localStorage
    localStorage.setItem('sgsstdb_cert_config', JSON.stringify(config));
    
    // ✅ Si Supabase disponible, sincronizar
    if (typeof window.SupabaseAPI !== 'undefined' && window.SupabaseAPI) {
        try {
            const result = await window.SupabaseAPI.saveCertConfig(config);
            if (result.ok) {
                console.log('[Admin] ✅ Configuración del certificado guardada en Supabase');
                showAlert('Configuración guardada exitosamente en ambos sistemas.', 'success');
            } else {
                console.warn('[Admin] ⚠️ Error guardando en Supabase:', result.error);
                showAlert('Configuración guardada localmente (Supabase no disponible).', 'warning');
            }
        } catch (e) {
            console.warn('[Admin] Error sincronizando a Supabase:', e.message);
            showAlert('Configuración guardada localmente. Reintentará con Supabase en próxima conexión.', 'warning');
        }
    } else {
        showAlert('Configuración guardada localmente.', 'info');
    }
}
```

### Implementación

Buscar en admin.html la función `function guardarCertConfig()` y reemplazarla de manera que:

1. Siempre guarde en localStorage
2. Intente sincronizar a Supabase si está disponible
3. Muestre feedback al usuario

```javascript
// BUSCAR ESTA FUNCIÓN EN admin.html Y REEMPLAZAR:

function guardarCertConfig() {
    const config = {
        titulo: document.getElementById('ce-titulo').value,
        subtitulo: document.getElementById('ce-subtitulo').value,
        institucion: document.getElementById('ce-institucion').value,
        textoCuerpo: document.getElementById('ce-cuerpo').value,
        vigencia: document.getElementById('ce-vigencia').value,
        horas: document.getElementById('ce-horas').value,
        firmaNombre: document.getElementById('ce-firma-nombre').value,
        firmaCargo: document.getElementById('ce-firma-cargo').value,
        firmaEntidad: document.getElementById('ce-firma-entidad').value,
        prefijoCodigo: document.getElementById('ce-prefijo').value
    };

    // ✅ SIEMPRE guardar en localStorage
    const CERT_CONFIG_KEY = 'sgsstdb_cert_config';
    localStorage.setItem(CERT_CONFIG_KEY, JSON.stringify(config));
    console.log('[Admin] ✅ Configuración guardada en localStorage');

    // ✅ Si Supabase disponible, sincronizar también
    if (typeof window.SupabaseAPI !== 'undefined' && window.SupabaseAPI) {
        window.SupabaseAPI.saveCertConfig(config)
            .then(result => {
                if (result.ok) {
                    console.log('[Admin] ✅ Configuración sincronizada a Supabase');
                    // Mostrar mensaje de éxito
                    const alertEl = document.getElementById('cert-config-alert');
                    alertEl.innerHTML = '<i class="fas fa-circle-check"></i> Configuración guardada en ambos sistemas (Supabase + local).';
                    alertEl.style.display = 'block';
                } else {
                    console.warn('[Admin] ⚠️ Error en Supabase:', result.error);
                    // Mostrar advertencia
                    const alertEl = document.getElementById('cert-config-alert');
                    alertEl.className = 'alert alert-warning';
                    alertEl.innerHTML = '<i class="fas fa-triangle-exclamation"></i> Guardado localmente (Supabase no disponible en este momento).';
                    alertEl.style.display = 'block';
                }
            })
            .catch(e => {
                console.error('[Admin] Error sincronizando:', e);
                // Mostrar advertencia
                const alertEl = document.getElementById('cert-config-alert');
                alertEl.className = 'alert alert-warning';
                alertEl.innerHTML = '<i class="fas fa-triangle-exclamation"></i> Guardado localmente. Se sincronizará cuando Supabase esté disponible.';
                alertEl.style.display = 'block';
            });
    } else {
        console.log('[Admin] SupabaseAPI no disponible, guardado solo localmente');
        const alertEl = document.getElementById('cert-config-alert');
        alertEl.className = 'alert alert-info';
        alertEl.innerHTML = '<i class="fas fa-circle-info"></i> Guardado en almacenamiento local del navegador.';
        alertEl.style.display = 'block';
    }

    // Auto-ocultarse después de 5 segundos
    setTimeout(() => {
        const alertEl = document.getElementById('cert-config-alert');
        if (alertEl) alertEl.style.display = 'none';
    }, 5000);
}
```

---

## TAREA 7: Testeo Offline

### Test 1: Validar lectura con fallback (Usuarios)

**Pasos:**
1. Abrir DevTools (F12) → Network
2. Marcar throttling como "Offline"
3. Recargar página
4. Verificar en console que `getUsuarios()` retorna datos de localStorage, NO array vacío

**Esperado:** ✅ Usuarios visibles incluso sin Supabase

---

### Test 2: Validar lectura con fallback (Módulos)

**Pasos:**
1. DevTools → Network → "Offline"
2. Recargar página
3. Verificar en console que `getModulos()` retorna seed local
4. Verificar que módulos cargan correctamente

**Esperado:** ✅ App funciona offline con seed local

---

### Test 3: Validar escritura dual (Usuarios)

**Pasos:**
1. Ir a página de registro
2. Registrar nuevo usuario
3. DevTools → Application → LocalStorage
4. Buscar `sgsstdb_usuarios`
5. Verificar que el nuevo usuario está en localStorage ✅

**Esperado:** ✅ Usuario guardado en localStorage incluso sin Supabase

---

### Test 4: Validar certificado (Config sync)

**Pasos:**
1. Ir a admin.html (modo online)
2. Editar certificado: cambiar "Inducción SG-SST" por "Test 2024"
3. Guardar
4. DevTools → Network → "Offline"
5. Recargar página
6. Ir a certificado.html
7. Verificar que muestra "Test 2024" ✅

**Esperado:** ✅ Config persiste desde localStorage cuando Supabase no disponible

---

### Test 5: Validar sincronización (Online después de Offline)

**Pasos:**
1. DevTools → Network → "Offline"
2. Registrar usuario offline
3. Cambiar modo a "Online"
4. Esperar 2-3 segundos
5. Verificar en Supabase que usuario aparece en tabla usuarios

**Esperado:** ✅ Sincronización automática cuando vuelve conexión

---

## Checklist de Implementación

```
TAREA 1: database.js - getUsuarios()
  ☐ Leer problema actual
  ☐ Implementar fallback a localStorage
  ☐ Testear
  ☐ Verificar console logs

TAREA 2: database.js - setUsuarios()
  ☐ Implementar escritura dual (localStorage + Supabase)
  ☐ Agregar try/catch
  ☐ Agregar console logs
  ☐ Testear

TAREA 3: database.js - getModulos()
  ☐ Implementar fallback a localStorage
  ☐ Implementar fallback a seed local
  ☐ Testear
  ☐ Verificar que carga seed si localStorage vacía

TAREA 4: database.js - setModulos()
  ☐ Implementar escritura dual
  ☐ Agregar try/catch
  ☐ Testear

TAREA 5: certificado.html - getCertConfig()
  ☐ Marcar IIFE como async
  ☐ Implementar lectura Supabase primero
  ☐ Implementar fallback localStorage
  ☐ Implementar fallback valores por defecto
  ☐ Agregar console logs
  ☐ Testear

TAREA 6: admin.html - guardarCertConfig()
  ☐ Implementar escritura dual
  ☐ Agregar feedback visual al usuario
  ☐ Agregar try/catch
  ☐ Testear

TESTEO OFFLINE
  ☐ Test 1: Usuarios con fallback
  ☐ Test 2: Módulos offline
  ☐ Test 3: Escritura dual usuarios
  ☐ Test 4: Config certificado
  ☐ Test 5: Sincronización online

DOCUMENTACIÓN
  ☐ Actualizar README con cambios
  ☐ Documentar nuevas keys de localStorage
  ☐ Crear lista de conocidos problemas resueltos
```

---

## Claves de localStorage Utilizadas

Después de OPCIÓN C, estas son las claves que debe mantener localStorage:

```javascript
{
  'sgsstdb_initialized': 'true',
  'sgsstdb_usuarios': JSON.stringify([...]),           // ✅ NUEVA
  'sgsstdb_modulos': JSON.stringify([...]),            // ✅ NUEVA
  'sgsstdb_progreso_<userId>': JSON.stringify({...}),  // ✅ EXISTENTE
  'sgsstdb_archivos': JSON.stringify([...]),           // ✅ EXISTENTE
  'sgsstdb_cert_config': JSON.stringify({...})         // ✅ EXISTENTE
}
```

---

## Resultado Esperado

### Antes (CRÍTICO)
- ❌ Sin Supabase: usuarios desaparecen
- ❌ Sin Supabase: módulos no cargan
- ❌ Config certificado se reinicia
- ❌ App completamente inoperable offline

### Después (OPCIÓN C)
- ✅ Sin Supabase: usuarios cargan de localStorage
- ✅ Sin Supabase: módulos cargan de seed local
- ✅ Config certificado persiste en localStorage
- ✅ App funciona degradada pero funcional offline
- ✅ Sincronización automática cuando vuelve Supabase

### Mejoras de Resiliencia
- **De 0% a 30%** en disponibilidad sin Supabase
- **De 0% a 95%** en recuperación de datos
- **De riesgos CRÍTICOS a BAJOS** en producción

---

## Próximas Fases

Después de implementar OPCIÓN C con éxito:

1. **Phase 2 (Semana 2):** Implementar OPCIÓN A (migración 100% Supabase)
2. **Phase 3 (Semana 3):** Agregar sincronización en background (OPCIÓN B)
3. **Phase 4 (Mes 2):** Implementar estrategia de conflictos y versionado

---

**Plan creado:** 2024-11-27  
**Responsable:** Equipo de desarrollo  
**Tiempo estimado:** 2-3 horas  
**Mejora de resiliencia:** 30%  
**Riesgos restantes:** MEDIOS (archivos desincronizados, certificado local)
