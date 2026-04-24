/* ========================================
   Estimador de Proyectos de Software
   Lógica de Aplicación
   ======================================== */

// ========================================
// Estado de la Aplicación
// ========================================

let requerimientos = [
    { id: 1, descripcion: 'Configuración inicial y arquitectura', horas: 8 }
];
let contadorIds = 1;

// ========================================
// Formateadores de Moneda y Horas
// ========================================

/**
 * Formatea un valor a Euros (formato alemán: punto miles, coma decimal)
 * @param {number} valor - Valor a formatear
 * @returns {string} Ej: "1.234,50 €"
 */
const formatearEuros = (valor) => {
    return new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(valor);
};

/**
 * Formatea un valor a Pesos Colombianos (sin decimales)
 * @param {number} valor - Valor a formatear
 * @returns {string} Ej: "$ 5.000.000"
 */
const formatearCOP = (valor) => {
    return new Intl.NumberFormat('es-CO', {
        style: 'currency',
        currency: 'COP',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    }).format(valor);
};

/**
 * Formatea un valor de horas con 2 decimales y suffix 'h'
 * @param {number} valor - Valor a formatear
 * @returns {string} Ej: "8,50h"
 */
const formatearHoras = (valor) => {
    return new Intl.NumberFormat('de-DE', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(valor) + 'h';
};

// ========================================
// Funciones de Alerta Personalizada
// ========================================

function mostrarAlerta(mensaje) {
    document.getElementById('custom-alert-message').textContent = mensaje;
    document.getElementById('custom-alert').classList.remove('hidden');
}

function cerrarAlerta() {
    document.getElementById('custom-alert').classList.add('hidden');
}

// ========================================
// Renderizado de la Tabla de Requerimientos
// ========================================

function renderizarTabla() {
    const tbody = document.getElementById('tabla-requerimientos');
    const tarifa = parseFloat(document.getElementById('tarifa-hora').value) || 0;
    tbody.innerHTML = '';

    requerimientos.forEach((req, index) => {
        const tr = document.createElement('tr');
        tr.className = "border-b border-slate-100 hover:bg-slate-50/50 transition-colors group";

        tr.innerHTML = `
            <td class="p-3 text-slate-500">${index + 1}</td>
            <td class="p-2">
                <textarea rows="1" oninput="actualizarReq(${req.id}, 'descripcion', this.value); this.style.height = ''; this.style.height = this.scrollHeight + 'px'"
                          class="w-full bg-transparent border border-transparent hover:border-slate-200 focus:border-indigo-400 focus:bg-white rounded p-1 outline-none resize-none transition-all"
                          placeholder="Describe el requerimiento...">${req.descripcion}</textarea>
            </td>
            <td class="p-2">
                <input type="number" min="0" value="${req.horas}" oninput="actualizarReq(${req.id}, 'horas', this.value)"
                       class="w-full bg-transparent border border-transparent hover:border-slate-200 focus:border-indigo-400 focus:bg-white rounded p-1 text-right pr-4 outline-none transition-all">
            </td>
            <td id="costo-req-${req.id}" class="p-3 text-right font-medium text-slate-700">${formatearEuros(req.horas * tarifa)}</td>
            <td class="p-2 text-center hide-on-export">
                <button onclick="eliminarFila(${req.id})" class="text-slate-300 hover:text-red-500 transition-colors p-1" title="Eliminar fila">
                    <i class="fa-solid fa-trash-can"></i>
                </button>
            </td>
        `;
        tbody.appendChild(tr);
    });

    calcularTotales();
}

// ========================================
// Acciones CRUD sobre Requerimientos
// ========================================

function agregarFila() {
    contadorIds++;
    requerimientos.push({ id: contadorIds, descripcion: '', horas: 0 });
    renderizarTabla();
}

function eliminarFila(id) {
    if (requerimientos.length > 1) {
        requerimientos = requerimientos.filter(req => req.id !== id);
        renderizarTabla();
    } else {
        mostrarAlerta("Debe existir al menos un requerimiento en la estimación.");
    }
}

function actualizarReq(id, campo, valor) {
    const req = requerimientos.find(r => r.id === id);
    if (req) {
        req[campo] = campo === 'horas' ? (parseFloat(valor) || 0) : valor;
        calcularTotales();
    }
}

// ========================================
// Funciones de Cálculo (Separadas por Responsabilidad)
// ========================================

/**
 * Calcula las horas netas de desarrollo sumando todas las horas de requerimientos
 * @returns {number} Horas netas de desarrollo
 */
function calcularHorasDesarrollo() {
    return requerimientos.reduce((sum, req) => sum + req.horas, 0);
}

/**
 * Calcula las horas de esfuerzos adicionales basadas en porcentajes
 * @param {number} horasDev - Horas de desarrollo base
 * @returns {object} Objeto con horas de cada esfuerzo adicional
 */
function calcularEsfuerzosAdicionales(horasDev) {
    const pctRev = parseFloat(document.getElementById('pct-revision').value) || 0;
    const pctQA = parseFloat(document.getElementById('pct-pruebas').value) || 0;
    const pctProd = parseFloat(document.getElementById('pct-produccion').value) || 0;
    const pctAjustes = parseFloat(document.getElementById('pct-ajustes').value) || 0;

    return {
        revision: horasDev * (pctRev / 100),
        qa: horasDev * (pctQA / 100),
        produccion: horasDev * (pctProd / 100),
        ajustes: horasDev * (pctAjustes / 100)
    };
}

/**
 * Calcula las horas de holgura basadas en el subtotal con adicionales
 * @param {number} subtotalConAdicionales - Subtotal con esfuerzos adicionales
 * @returns {number} Horas de holgura
 */
function calcularHolgura(subtotalConAdicionales) {
    const pctHolgura = parseFloat(document.getElementById('pct-holgura').value) || 0;
    return subtotalConAdicionales * (pctHolgura / 100);
}

/**
 * Actualiza la UI de los inputs de esfuerzo adicional con las horas calculadas
 * @param {object} esfuerzos - Objeto con horas de cada esfuerzo
 */
function actualizarUIEsfuerzosAdicionales(esfuerzos) {
    document.getElementById('horas-calc-revision').textContent = formatearHoras(esfuerzos.revision);
    document.getElementById('horas-calc-pruebas').textContent = formatearHoras(esfuerzos.qa);
    document.getElementById('horas-calc-produccion').textContent = formatearHoras(esfuerzos.produccion);
    document.getElementById('horas-calc-ajustes').textContent = formatearHoras(esfuerzos.ajustes);
    document.getElementById('horas-calc-holgura').textContent = formatearHoras(0); // Se actualiza después
}

/**
 * Actualiza la UI del resumen final con todos los totales
 * @param {object} params - Objeto con todos los valores calculados
 */
function actualizarUIResumen({ horasDev, horasAdicionales, horasHolgura, horasTotales, costoTotal, costoTotalCOP }) {
    document.getElementById('res-horas-dev').textContent = formatearHoras(horasDev);
    document.getElementById('res-horas-adicionales').textContent = formatearHoras(horasAdicionales);
    document.getElementById('res-horas-holgura').textContent = formatearHoras(horasHolgura);

    document.getElementById('total-general-horas').textContent = formatearHoras(horasTotales);
    document.getElementById('total-general-costo').textContent = formatearEuros(costoTotal);
    document.getElementById('total-general-cop').textContent = formatearCOP(costoTotalCOP);
}

// ========================================
// Lógica Principal de Cálculo
// ========================================

function calcularTotales() {
    const tarifa = parseFloat(document.getElementById('tarifa-hora').value) || 0;
    const trm = parseFloat(document.getElementById('trm-cop').value) || 0;

    // 1. Horas Netas Desarrollo
    const horasDev = calcularHorasDesarrollo();
    const costoDev = horasDev * tarifa;

    // Actualizar costos individuales de cada fila
    requerimientos.forEach(req => {
        const celdaCosto = document.getElementById(`costo-req-${req.id}`);
        if (celdaCosto) {
            celdaCosto.textContent = formatearEuros(req.horas * tarifa);
        }
    });

    // Actualizar tabla principal
    document.getElementById('subtotal-horas-dev').textContent = formatearHoras(horasDev);
    document.getElementById('subtotal-costo-dev').textContent = formatearEuros(costoDev);

    // 2. Tiempos Adicionales
    const esfuerzos = calcularEsfuerzosAdicionales(horasDev);
    const horasAdicionales = esfuerzos.revision + esfuerzos.qa + esfuerzos.produccion + esfuerzos.ajustes;

    actualizarUIEsfuerzosAdicionales(esfuerzos);

    const subtotalConAdicionales = horasDev + horasAdicionales;

    // 3. Holgura (calculada sobre subtotal con adicionales)
    const horasHolgura = calcularHolgura(subtotalConAdicionales);
    document.getElementById('horas-calc-holgura').textContent = formatearHoras(horasHolgura);

    // 4. Totales Finales
    const horasTotales = subtotalConAdicionales + horasHolgura;
    const costoTotal = horasTotales * tarifa;

    // 5. Cálculo COP
    const costoTotalCOP = costoTotal * trm;

    // Actualizar UI del Resumen
    actualizarUIResumen({
        horasDev,
        horasAdicionales,
        horasHolgura,
        horasTotales,
        costoTotal,
        costoTotalCOP
    });
}

// ========================================
// Preparación de DOM para Exportación
// ========================================

function prepararExportacionVisual() {
    document.body.classList.add('exporting');
    const contenedor = document.getElementById('documento-estimacion');
    const inputs = contenedor.querySelectorAll('input, textarea');

    inputs.forEach(el => {
        if (el.closest('.hide-on-export')) return;

        const mock = document.createElement('div');
        mock.className = 'export-mock-element';

        mock.innerText = el.value || el.placeholder || '';

        const estilos = window.getComputedStyle(el);
        mock.style.width = estilos.width;
        mock.style.minHeight = estilos.height;
        mock.style.padding = estilos.padding;
        mock.style.margin = estilos.margin;
        mock.style.fontFamily = estilos.fontFamily;
        mock.style.fontSize = estilos.fontSize;
        mock.style.fontWeight = estilos.fontWeight;
        mock.style.color = el.value ? estilos.color : '#94a3b8';
        mock.style.textAlign = estilos.textAlign;
        mock.style.lineHeight = estilos.lineHeight;
        mock.style.boxSizing = 'border-box';
        mock.style.backgroundColor = 'transparent';

        if (el.tagName === 'TEXTAREA') {
            mock.style.whiteSpace = 'pre-wrap';
            mock.style.wordBreak = 'break-word';
        } else {
            mock.style.whiteSpace = 'nowrap';
            mock.style.overflow = 'hidden';
            mock.style.display = 'flex';
            mock.style.alignItems = 'center';
            if (estilos.textAlign === 'center') mock.style.justifyContent = 'center';
            else if (estilos.textAlign === 'right') mock.style.justifyContent = 'flex-end';
        }

        el.parentNode.insertBefore(mock, el);
        el.style.display = 'none';
        el.classList.add('oculto-por-exportacion');
    });
}

function limpiarExportacionVisual() {
    document.body.classList.remove('exporting');
    document.querySelectorAll('.export-mock-element').forEach(el => el.remove());
    document.querySelectorAll('.oculto-por-exportacion').forEach(el => {
        el.style.display = '';
        el.classList.remove('oculto-por-exportacion');
    });
}

// ========================================
// Exportación a PDF
// ========================================

async function exportarPDF() {
    const btn = document.getElementById('btn-exportar');
    const btnText = btn.innerHTML;
    btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> <span>Generando...</span>';
    btn.disabled = true;

    prepararExportacionVisual();
    const contenedor = document.getElementById('documento-estimacion');

    try {
        const canvas = await html2canvas(contenedor, {
            scale: 2,
            backgroundColor: '#ffffff',
            useCORS: true,
            scrollY: -window.scrollY
        });

        const imgData = canvas.toDataURL('image/png');
        const { jsPDF } = window.jspdf;

        const pdf = new jsPDF({
            orientation: canvas.width > canvas.height ? 'l' : 'p',
            unit: 'px',
            format: [canvas.width, canvas.height]
        });

        pdf.addImage(imgData, 'PNG', 0, 0, canvas.width, canvas.height);
        pdf.save('Estimacion_Proyecto.pdf');

    } catch (error) {
        console.error("Error al exportar PDF:", error);
        mostrarAlerta("Hubo un problema al generar el documento PDF.");
    } finally {
        limpiarExportacionVisual();
        btn.innerHTML = btnText;
        btn.disabled = false;
    }
}

// ========================================
// Exportación a Excel
// ========================================

async function exportarExcel() {
    const btn = document.getElementById('btn-exportar-excel');
    const btnText = btn.innerHTML;
    btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> <span>Generando...</span>';
    btn.disabled = true;

    try {
        const tarifa = parseFloat(document.getElementById('tarifa-hora').value) || 0;
        const trm = parseFloat(document.getElementById('trm-cop').value) || 0;

        // Reutilizar funciones de cálculo
        const horasDev = calcularHorasDesarrollo();
        const esfuerzos = calcularEsfuerzosAdicionales(horasDev);
        const horasAdicionales = esfuerzos.revision + esfuerzos.qa + esfuerzos.produccion + esfuerzos.ajustes;
        const subtotalConAdicionales = horasDev + horasAdicionales;
        const horasHolgura = calcularHolgura(subtotalConAdicionales);
        const horasTotales = subtotalConAdicionales + horasHolgura;
        const costoTotal = horasTotales * tarifa;
        const costoTotalCOP = costoTotal * trm;

        const ws_data = [];

        // Metadatos
        ws_data.push(["ESTIMACIÓN DE PROYECTO DE SOFTWARE"]);
        ws_data.push(["Proyecto / Requerimiento:", document.querySelector('textarea[placeholder="Ej. Portal de Gestión de Clientes..."]').value || "N/A"]);
        ws_data.push(["Analista:", document.querySelector('textarea[placeholder="Tu Nombre"]').value || "N/A"]);
        ws_data.push(["Tarifa Hora (€):", tarifa]);
        ws_data.push(["TRM (COP):", trm]);
        ws_data.push([]);

        // Cabeceras de la tabla
        ws_data.push(["N°", "Descripción del Requerimiento", "Horas", "Costo Base (€)"]);

        // Filas de requerimientos
        requerimientos.forEach((req, index) => {
            ws_data.push([
                index + 1,
                req.descripcion,
                req.horas,
                req.horas * tarifa
            ]);
        });

        // Secciones de Subtotales
        ws_data.push([]);
        ws_data.push(["", "Subtotal Desarrollo", horasDev, horasDev * tarifa]);
        ws_data.push([]);

        const pctRev = parseFloat(document.getElementById('pct-revision').value) || 0;
        const pctQA = parseFloat(document.getElementById('pct-pruebas').value) || 0;
        const pctProd = parseFloat(document.getElementById('pct-produccion').value) || 0;
        const pctAjustes = parseFloat(document.getElementById('pct-ajustes').value) || 0;
        const pctHolgura = parseFloat(document.getElementById('pct-holgura').value) || 0;

        ws_data.push(["ESFUERZOS ADICIONALES Y RIESGO"]);
        ws_data.push(["", `Revisión de Código (${pctRev}%)`, esfuerzos.revision, esfuerzos.revision * tarifa]);
        ws_data.push(["", `Pruebas QA (${pctQA}%)`, esfuerzos.qa, esfuerzos.qa * tarifa]);
        ws_data.push(["", `Salida a Producción (${pctProd}%)`, esfuerzos.produccion, esfuerzos.produccion * tarifa]);
        ws_data.push(["", `Ajustes / Correcciones (${pctAjustes}%)`, esfuerzos.ajustes, esfuerzos.ajustes * tarifa]);
        ws_data.push(["", `Holgura Recomendada (${pctHolgura}%)`, horasHolgura, horasHolgura * tarifa]);
        ws_data.push([]);
        ws_data.push(["RESUMEN FINAL"]);
        ws_data.push(["", "TOTAL TIEMPO ESTIMADO (Horas)", horasTotales]);
        ws_data.push(["", "COSTO TOTAL ESTIMADO (€)", "", costoTotal]);
        ws_data.push(["", "COSTO TOTAL ESTIMADO (COP)", "", costoTotalCOP]);

        // Crear libro y hoja
        const ws = XLSX.utils.aoa_to_sheet(ws_data);
        const wb = XLSX.utils.book_new();

        // Configurar anchos de columna
        const wscols = [
            { wch: 5 },
            { wch: 55 },
            { wch: 15 },
            { wch: 20 }
        ];
        ws['!cols'] = wscols;

        XLSX.utils.book_append_sheet(wb, ws, "Cotización");
        XLSX.writeFile(wb, "Estimacion_Proyecto.xlsx");

    } catch (error) {
        console.error("Error al exportar Excel:", error);
        mostrarAlerta("Hubo un problema al generar el documento Excel.");
    } finally {
        btn.innerHTML = btnText;
        btn.disabled = false;
    }
}

// ========================================
// Inicialización
// ========================================

window.onload = async () => {
    renderizarTabla();

    // Intentar obtener la TRM actual (EUR a COP) automáticamente
    try {
        const response = await fetch('https://open.er-api.com/v6/latest/EUR');
        const data = await response.json();
        if (data && data.rates && data.rates.COP) {
            document.getElementById('trm-cop').value = data.rates.COP.toFixed(2);
            calcularTotales();
        }
    } catch (error) {
        console.warn("No se pudo obtener la TRM automáticamente. Usando valor por defecto.", error);
    }
};
