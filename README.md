# Estimador de Proyectos de Software

Herramienta de cotización de alto y bajo nivel para proyectos de software. Genera estimaciones detalladas con soporte para exportación a PDF y Excel, conversión a COP usando TRM en tiempo real.

## Características

- **Gestión de Requerimientos**: Agrega, edita y elimina requerimientos con sus horas estimadas
- **Cálculos Automáticos**: Horas de desarrollo, esfuerzos adicionales (revisión, QA, producción, ajustes) y holgura
- **Exportación PDF**: Genera cotizaciones profesionales usando html2canvas y jsPDF
- **Exportación Excel**: Exporta a formato XLSX con estructura completa usando SheetJS
- **Conversión TRM**: Obtiene la tasa de cambio EUR/COP en tiempo real desde open.er-api.com
- **Formateo Localizado**: Formato alemán para euros (punto miles, coma decimal) y colombiano para COP

## Stack Tecnológico

| Categoría | Tecnología |
|-----------|-------------|
| Frontend | HTML5 + Vanilla JavaScript |
| Estilos | Tailwind CSS (CDN) + styles.css personalizado |
| Íconos | FontAwesome 6.4 (CDN) |
| Export PDF | html2canvas 1.4.1 + jsPDF 2.5.1 |
| Export Excel | SheetJS 0.18.5 (xlsx.full.min.js) |
| TRM API | open.er-api.com/v6/latest/EUR |

## Estructura de Archivos

```
Cotizacion Alto nivel/
├── index.html          # Estructura HTML y layout
├── styles.css          # Estilos CSS personalizados
├── app.js              # Toda la lógica JavaScript
├── AGENTS.md           # Documentación técnica del proyecto
└── README.md           # Este archivo
```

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
| Horas negativas | Se convierten a 0 |
| Tarifa vacía | Se trata como 0 |
| TRM fallida | Mantiene valor por defecto (4200) |

## Uso

1. Abre `index.html` en cualquier navegador moderno
2. Agrega requerimientos con descripción y horas estimadas
3. Ajusta los porcentajes de esfuerzos adicionales según necesidad
4. Configura la tarifa por hora en euros
5. Exporta a PDF o Excel según necesites

## Formateo de Moneda

```javascript
// Euros: formato alemán (punto miles, coma decimal)
formatearEuros(1234.5) → "1.234,50 €"

// COP: formato colombiano (punto miles, sin decimales)
formatearCOP(5000000) → "$ 5.000.000"

// Horas: siempre 2 decimales con 'h'
formatearHoras(8.5) → "8,50h"
```

## Reglas de Desarrollo

### SIEMPRE

- Usar `formatearEuros()` y `formatearCOP()` para cualquier valor monetario visible al usuario
- Usar `formatearHoras()` para cualquier valor de horas
- Actualizar todos los elementos affected en cada cálculo
- Usar la nomenclatura de IDs establecida (kebab-case)
- Probar exportación PDF y Excel después de cualquier cambio en la estructura del documento
- Mantener las funciones de cálculo separadas y reutilizables

### NUNCA

- Modificar directamente el DOM sin pasar por funciones de renderizado
- Hardcodear valores de tarifa o TRM (siempre leer de inputs)
- Agregar `console.log` en código de producción
- Hacer `innerHTML` directo sin sanitizar (usar `textContent` para datos de usuario)

## Autor

**Leonardo Pernett**

Proyecto HTML/CSS/JS standalone (sin framework)
