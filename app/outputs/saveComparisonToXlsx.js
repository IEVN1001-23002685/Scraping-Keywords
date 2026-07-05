import xlsx from 'xlsx';
import path from 'path';

/**
 * Guarda el análisis de comparación en XLSX con estructura optimizada
 * 6 hojas: Resumen, Coincidencias, Sin Sugerencia, Variantes, Oportunidades, Resumen Keywords
 */
function saveComparisonToXlsx(outputPath, comparison) {

    const workbook = xlsx.utils.book_new();

    // HOJA 1: RESUMEN - Métricas clave

    const resumenRows = [
        ['Métrica', 'Total'],
        ['Coincidencias exactas', comparison.coincidencias.length],
        ['Búsquedas internas sin sugerencia', comparison.busquedasSinSugerencia.length],
        ['Sugerencias no buscadas internamente', comparison.oportunidadesSugeridas.length],
    ];

    xlsx.utils.book_append_sheet(workbook, xlsx.utils.aoa_to_sheet(resumenRows), 'Resumen');

    // HOJA 2: COINCIDENCIAS - Búsquedas que SÍ aparecen en Google

    const coincidenciasRows = [
        ['Búsqueda interna', 'Cantidad', 'Producto', 'Keyword sugerida', 'Tipo']
    ];

    for (const item of comparison.coincidencias) {
        coincidenciasRows.push([
            item.busqueda,
            item.cantidad || 1,
            item.productoUrl || item.producto || '',
            item.keywordSugerida || item.coincidenciaEncontrada || '',
            item.tipo || 'Coincidencia con sugerencia Google',
        ]);
    }

    xlsx.utils.book_append_sheet(workbook, xlsx.utils.aoa_to_sheet(coincidenciasRows), 'Coincidencias');

    // HOJA 3: BÚSQUEDAS SIN SUGERENCIA - Oportunidades de SEO

    const sinSugerenciaRows = [
        ['Búsqueda interna', 'Cantidad', 'Tipo']
    ];

    for (const item of comparison.busquedasSinSugerencia) {
        sinSugerenciaRows.push([
            item.busqueda,
            item.cantidad || 1,
            'Búsqueda interna sin sugerencia obtenida',
        ]);
    }

    xlsx.utils.book_append_sheet(workbook, xlsx.utils.aoa_to_sheet(sinSugerenciaRows), 'Barra busqueda sin sugerencia');

    // HOJA 4: VARIANTES - Diferentes formas de escribir la misma keyword

    const variantesRows = [
        ['Producto', 'Keyword variante de relación', '']
    ];

    // Agrupar variantes por producto
    const variantesPorProducto = new Map();

    for (const oportunidad of comparison.oportunidadesSugeridas) {
        const productoUrl = oportunidad.productoUrl || oportunidad.producto || 'Sin producto';

        if (!variantesPorProducto.has(productoUrl)) {
            variantesPorProducto.set(productoUrl, []);
        }

        variantesPorProducto.get(productoUrl).push(oportunidad.sugerencia);
    }

    for (const [producto, variantes] of variantesPorProducto) {
        if (variantes.length > 0) {
            variantesRows.push([producto, variantes[0], '']);

            for (const variante of variantes.slice(1)) {
                variantesRows.push(['', variante, '']);
            }
        }
    }

    xlsx.utils.book_append_sheet(workbook, xlsx.utils.aoa_to_sheet(variantesRows), 'Variante');

    // HOJA 5: OPORTUNIDADES - Sugerencias Google no buscadas internamente

    const oportunidadesRows = [
        ['Producto', 'Keyword sugerida', 'Tipo']
    ];

    for (const item of comparison.oportunidadesSugeridas) {
        oportunidadesRows.push([
            item.productoUrl || item.producto || '',
            item.sugerencia,
            'Sugerencia no buscada internamente',
        ]);
    }

    xlsx.utils.book_append_sheet(workbook, xlsx.utils.aoa_to_sheet(oportunidadesRows), 'Oportunidades');

    // HOJA 6: RESUMEN DE RELACIÓN KEYWORDS - Total por producto

    const resumenKeywordsRows = [
        ['Producto', 'Total sugerencias únicas']
    ];

    // Contar sugerencias únicas por producto
    const sugerenciasPorProducto = new Map();

    for (const item of comparison.oportunidadesSugeridas) {
        const producto = item.productoUrl || item.producto || 'Sin producto';

        if (!sugerenciasPorProducto.has(producto)) {
            sugerenciasPorProducto.set(producto, new Set());
        }

        sugerenciasPorProducto.get(producto).add(item.sugerencia);
    }

    for (const [producto, sugerencias] of sugerenciasPorProducto) {
        resumenKeywordsRows.push([
            producto,
            sugerencias.size,
        ]);
    }

    xlsx.utils.book_append_sheet(workbook, xlsx.utils.aoa_to_sheet(resumenKeywordsRows), 'Resumen de relacion keywords');

    // AJUSTAR ANCHO DE COLUMNAS PARA TODAS LAS HOJAS

    const anchos = {
        'Resumen': [{ wch: 35 }, { wch: 15 }],
        'Coincidencias': [{ wch: 30 }, { wch: 10 }, { wch: 80 }, { wch: 35 }, { wch: 25 }],
        'Barra busqueda sin sugerencia': [{ wch: 30 }, { wch: 10 }, { wch: 35 }],
        'Variante': [{ wch: 80 }, { wch: 40 }, { wch: 10 }],
        'Oportunidades': [{ wch: 80 }, { wch: 40 }, { wch: 30 }],
        'Resumen de relacion keywords': [{ wch: 80 }, { wch: 15 }],
    };

    for (const sheetName of workbook.SheetNames) {
        const ws = workbook.Sheets[sheetName];
        ws['!cols'] = anchos[sheetName] || [{ wch: 20 }, { wch: 20 }];
    }

    // GUARDAR ARCHIVO

    xlsx.writeFile(workbook, outputPath);

    // Resumen en consola
    console.log(`\n✅ Comparación guardada: ${outputPath}`);
    console.log(`\n📊 Estadísticas:`);
    console.log(`   • Coincidencias: ${comparison.coincidencias.length}`);
    console.log(`   • Búsquedas sin sugerencia: ${comparison.busquedasSinSugerencia.length}`);
    console.log(`   • Oportunidades (sugerencias no buscadas): ${comparison.oportunidadesSugeridas.length}`);
    console.log(`\n📄 Hojas generadas: 6`);
    console.log(`   1. Resumen`);
    console.log(`   2. Coincidencias`);
    console.log(`   3. Barra busqueda sin sugerencia`);
    console.log(`   4. Variante`);
    console.log(`   5. Oportunidades`);
    console.log(`   6. Resumen de relacion keywords\n`);

    return outputPath;
}

/**
 * Estructura esperada de 'comparison':
 * {
 *   coincidencias: [
 *     { busqueda, cantidad, tipo, producto, productoUrl, keywordSugerida, coincidenciaEncontrada },
 *     ...
 *   ],
 *   busquedasSinSugerencia: [
 *     { busqueda, cantidad },
 *     ...
 *   ],
 *   oportunidadesSugeridas: [
 *     { sugerencia, producto, productoUrl },
 *     ...
 *   ]
 * }
 */


export {
    saveComparisonToXlsx,
};