# Botón Funcional: Agregar Nuevo Apartado

## Resumen
Se ha implementado un botón funcional en el panel administrativo que permite agregar nuevas secciones de información (apartados) a cualquier módulo de forma dinámica.

## Cambios Realizados

### 1. UI en `pages/admin.html`

#### Botón "Agregar nuevo apartado"
- Ubicado en la sección "Edición de módulos" del panel admin
- Aparece cuando se expande un módulo para ver sus apartados
- Abre un modal con formulario para crear el nuevo apartado

```html
<button class="btn btn-success" onclick="abrirAgregarApartado('${mod.id}')">
  <i class="fas fa-plus"></i> Agregar nuevo apartado
</button>
```

#### Botón "Eliminar" para cada apartado
- Agregado en la tabla de apartados de cada módulo
- Permite eliminar apartados existentes con confirmación

```html
<button class="btn btn-sm btn-danger"
        onclick="pedirEliminarApartado('${mod.id}', ${i})">
  <i class="fas fa-trash-can"></i> Eliminar
</button>
```

### 2. Modales Creados

#### Modal: Agregar Nuevo Apartado
- **ID**: `modal-agregar-apartado`
- **Campos**:
  - Título del apartado (requerido)
  - Contenido (HTML permitido, requerido)
  - Icono (emoji, opcional - usa 📋 por defecto)

#### Modal: Confirmar Eliminar Apartado
- **ID**: `modal-eliminar-apartado`
- Confirmación de seguridad antes de eliminar
- Muestra el nombre del apartado a eliminar

### 3. Funciones JavaScript Implementadas

#### `abrirAgregarApartado(modId)`
- Abre el modal de agregar apartado
- Establece el ID del módulo
- Limpia los campos del formulario
- Auto-focus en el campo de título

#### `guardarNuevoApartado()`
- Valida que título y contenido no estén vacíos
- Crea objeto apartado con estructura: `{titulo, contenido, icono}`
- Agrega el apartado al array `pantallas` del módulo
- Actualiza DB con `DB.actualizarModulo()`
- **Sincroniza con Supabase** vía `SupabaseAPI.updateModulo()`
- Actualiza la vista del módulo
- Muestra toast de confirmación

#### `pedirEliminarApartado(modId, apartIdx)`
- Muestra diálogo de confirmación
- Extrae el título del apartado para mostrarlo en el mensaje

#### `confirmarEliminarApartado()`
- Elimina el apartado del array `pantallas`
- Actualiza DB
- **Sincroniza con Supabase**
- Actualiza la vista
- Muestra toast de confirmación

## Estructura de Datos

Cada apartado (pantalla) tiene la siguiente estructura:

```javascript
{
  titulo: string,        // Ej. "Responsabilidades del Empleador"
  contenido: string,     // HTML permitido
  icono: string         // Emoji
}
```

Ejemplo:
```javascript
{
  titulo: "Medidas Preventivas",
  contenido: "<ul><li>Punto 1</li><li>Punto 2</li></ul>",
  icono: "🛡️"
}
```

## Funcionalidades

✅ **Agregar apartados** - Admin puede crear nuevas secciones de información en cualquier módulo  
✅ **Editar apartados** - Ya existía; se mantiene funcional  
✅ **Eliminar apartados** - Admin puede eliminar apartados con confirmación  
✅ **Sincronización Supabase** - Todos los cambios se sincronizan automáticamente a la BD remota  
✅ **Validación** - Campos requeridos (título y contenido) son obligatorios  
✅ **UX mejorada** - Iconos, toasts de confirmación, focus automático  

## Cómo Usar

### Para Agregar un Apartado:
1. Ve a **Panel Admin** → **Módulos**
2. Haz clic en el botón **"Editar pantallas"** del módulo deseado
3. Haz clic en **"Agregar nuevo apartado"** (botón verde con +)
4. Completa el formulario:
   - Título: requerido
   - Contenido: requerido (puedes usar HTML)
   - Icono: opcional (cualquier emoji)
5. Haz clic en **"Agregar apartado"**
6. Se actualiza automáticamente y se sincroniza con Supabase

### Para Eliminar un Apartado:
1. Ve a **Panel Admin** → **Módulos**
2. Haz clic en **"Editar pantallas"** del módulo
3. Haz clic en **"Eliminar"** (botón rojo con 🗑️) del apartado
4. Confirma en el diálogo
5. Se elimina y sincroniza automáticamente

## Integración con Existente

- ✅ Usa la estructura de datos existente (`pantallas` array en módulo)
- ✅ Integrado con `DB.actualizarModulo()`
- ✅ Integrado con `SupabaseAPI.updateModulo()` para sincronización
- ✅ Mismo patrón de UI/UX que el resto del admin panel
- ✅ Mismo sistema de validación y toasts
- ✅ Compatible con el flujo de lectura de apartados en la app

## Commit Git

```
Commit: f8b8dd2
Message: Add functional 'Agregar nuevo apartado' button to admin panel
Files: pages/admin.html (+150 líneas)
```

## Próximos Pasos (Opcionales)

Si necesitas:
- **Reordenar apartados** - Agregar drag-and-drop en la tabla
- **Duplicar apartado** - Agregar botón para copiar uno existente
- **Historial de cambios** - Registrar quién y cuándo cambió cada apartado
- **Importar apartados** - Desde CSV o JSON

Avisa y lo agregamos 👍
