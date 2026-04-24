# AGENTS.md — Estimador de Proyectos de Software

## Meta

Herramienta de cotización de alto y bajo nivel para proyectos de software. Múltiples archivosJS/CSS.

---

## Stack Tecnológico

| Categoría | Tecnología |
|-----------|-------------|
| Frontend | HTML5 + Vanilla JavaScript |
| Estilos | Tailwind CSS (CDN) + styles.css personalizado |
| Íconos | FontAwesome 6.4 (CDN) |
| Export PDF | html2canvas 1.4.1 + jsPDF 2.5.1 |
| Export Excel | SheetJS 0.18.5 (xlsx.full.min.js) |
| TRM API | open.er-api.com/v6/latest/EUR |

---

## Estructura de Archivos

```
Cotizacion Alto nivel/
├── index.html          # Estructura HTML y layout
├── styles.css          # Estilos CSS personalizados
├── app.js              # Toda la lógica JavaScript
├── AGENTS.md           # Este archivo
└── assets/             # (futuro) Recursos adicionales
```

---

## Arquitectura de app.js

```
app.js
├── Estado de la Aplicación
│   ├── requerimientos[]    # Array de objetos requerimiento
│   └── contadorIds       # Contador para IDs únicos
│
├── Formateadores
│   ├── formatearEuros()   # Formato alemán (punto miles, coma decimal)
│   ├── formatearCOP()     # Formato colombiano (COP sin decimales)
│   └── formatearHoras()   # Formato horas (2 decimales + 'h')
│
├── Funciones de UI
│   ├── mostrarAlerta()    # Muestra modal de alerta
│   ├── cerrarAlerta()     # Cierra modal de alerta
│   ├── renderizarTabla()  # Renderiza filas de requerimientos
│   └── actualizarUI...()  # Funciones para actualizar la UI
│
├── CRUD Requerimientos
│   ├── agregarFila()      # Añade nuevo requerimiento
│   ├── eliminarFila()     # Elimina requerimiento (mínimo 1)
│   └── actualizarReq()   # Actualiza campo de requerimiento
│
├── Cálculos (Separados por Responsabilidad)
│   ├── calcularHorasDesarrollo()         # Suma horas de requerimientos
│   ├── calcularEsfuerzosAdicionales()   # Calcula horas por porcentaje
│   ├── calcularHolgura()                 # Calcula horas de holgura
│   ├── actualizarUIEsfuerzosAdicionales() # Actualiza UI de esfuerzos
│   ├── actualizarUIResumen()             # Actualiza panel de resumen
│   └── calcularTotales()                 # Orquestador de cálculos
│
├── Exportación
│   ├── prepararExportacionVisual()       # Prepara DOM para html2canvas
│   ├── limpiarExportacionVisual()        # Restaura DOM después de exportar
│   ├── exportarPDF()                     # Exporta a PDF usando jsPDF
│   └── exportarExcel()                  # Exporta a Excel usando SheetJS
│
└── Inicialización
    └── window.onload                      # Init + fetch TRM
```

---

## Estructura de Datos

### Estado de la Aplicación

```javascript
let requerimientos = [
    { id: 1, descripcion: 'Configuración inicial y arquitectura', horas: 8 }
];
let contadorIds = 1;
```

**REGLA:** El estado se divide en dos:
1. **Estado funcional** → array `requerimientos` (fuente de verdad)
2. **Estado de UI** → inputs del DOM (solo lectura visual)

### Modelo de Requerimiento

```javascript
{
    id: number,        // único, autoincrementable
    descripcion: string, // texto libre del requerimiento
    horas: number      // valor numérico (puede ser 0)
}
```

---

## Convenciones de Código

### Nomenclatura

| Tipo | Convención | Ejemplo |
|------|------------|---------|
| Funciones | camelCase + verbo descriptivo | `renderizarTabla()`, `calcularTotales()` |
| IDs de elementos | kebab-case | `tarifa-hora`, `subtotal-horas-dev` |
| Variables de estado | camelCase | `requerimientos`, `contadorIds` |
| Constantes formateadoras | `formatear` + tipo | `formatearEuros()`, `formatearCOP()` |

### Reglas de Funciones

1. **Una responsabilidad por función** — `calcularTotales()` es el orquestador que delega:
   - `calcularHorasDesarrollo()` — pureza
   - `calcularEsfuerzosAdicionales()` — pureza
   - `calcularHolgura()` — pureza
   - `actualizarUIEsfuerzosAdicionales()` — side effects
   - `actualizarUIResumen()` — side effects

2. **Nomenclatura de eventos**:
   - `onclick` → nombres verbales: `agregarFila()`, `eliminarFila()`
   - `oninput` → `actualizarReq(id, campo, valor)`

### Formateo de Moneda

```javascript
// Euros: formato alemán (punto miles, coma decimal)
formatearEuros(1234.5) → "1.234,50 €"

// COP: formato colombiano (punto miles, sin decimales)
formatearCOP(5000000) → "$ 5.000.000"

// Horas: siempre 2 decimales con 'h'
formatearHoras(8.5) → "8,50h"
```

---

## Lógica de Negocio

### Flujo de Cálculo

```
1. HORAS NETAS DESARROLLO
   → Sumatoria de horas de todos los requerimientos

2. ESFUERZOS ADICIONALES (calculados sobre horas desarrollo)
   → Revision = horasDev * (pct-revision / 100)
   → QA = horasDev * (pct-pruebas / 100)
   → Produccion = horasDev * (pct-produccion / 100)
   → Ajustes = horasDev * (pct-ajustes / 100)

3. SUBTOTAL CON ADICIONALES
   → horasDev + horasAdicionales

4. HOLGURA (calculada sobre subtotal con adicionales)
   → subtotalConAdicionales * (pct-holgura / 100)

5. TOTAL FINAL
   → subtotalConAdicionales + horasHolgura
   → costoTotal = horasTotales * tarifaHora

6. CONVERSION COP
   → costoTotalCOP = costoTotal * TRM
```

### Validaciones

| Escenario | Comportamiento |
|-----------|----------------|
| Último requerimiento | No se puede eliminar — mostrar alerta |
| Horas negativas | Se convierten a 0 con `parseFloat(valor) || 0` |
| Tarifa vacía | Se trata como 0 |
| TRM fallida | Mantiene valor por defecto (4200), Warning en consola |

---

## Exportación

### PDF (html2canvas + jsPDF)

1. `prepararExportacionVisual()` — Transforma inputs/textarea en textos planos para evitar bugs de renderizado
2. `html2canvas()` con `scale: 2` para alta resolución
3. `jsPDF` con dimensiones exactas del canvas (evita cortes de página)
4. `limpiarExportacionVisual()` — Restaura estado original del DOM

**CLASE IMPORTANTE:** `.hide-on-export` — elementos con esta clase se ocultan durante exportación (botones, inputs de configuración de %).

### Excel (SheetJS)

Genera hoja "Cotización" con estructura:
1. Metadatos (proyecto, analista, tarifa, TRM)
2. Tabla de requerimientos
3. Subtotales por sección
4. Resumen final

---

## Reglas de Desarrollo

### SIEMPRE

- Usar `formatearEuros()` y `formatearCOP()` para cualquier valor monetario visible al usuario
- Usar `formatearHoras()` para cualquier valor de horas
- Actualizar todos los elementos affected en cada cálculo (no dejar valores huérfanos)
- Usar la nomenclatura de IDs establecida (kebab-case)
- Probar exportación PDF y Excel después de cualquier cambio en la estructura del documento
- Mantener las funciones de cálculo separadas y reutilizables

### NUNCA

- Modificar directamente el DOM sin pasar por funciones de renderizado
- Hardcodear valores de tarifa o TRM (siempre leer de inputs)
- Agregar `console.log` en código de producción
- Hacer `innerHTML` directo sin sanitizar (usar `textContent` para datos de usuario)

---

## Comandos de Mantenimiento

```bash
# Ninguno — proyecto de archivos separados
# Solo-edición directa del HTML/CSS/JS
```

---

## Contacto del Proyecto

- **Autor:** Leonardo Pernett
- **Ubicación:** Desktop/Cotizacion Alto nivel/
- **Tipo:** Proyecto HTML/CSS/JS standalone (sin framework)