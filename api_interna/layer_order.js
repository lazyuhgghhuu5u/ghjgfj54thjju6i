// =============================================================
// api_interna/layer_order.js
// Inyecta la property "layer_order" en el JSON de guardado,
// solo en el primer segmento filename de cada layer.
// =============================================================

const LAYER_ORDER_START = "00:00:00";
const LAYER_ORDER_END   = "00:00:00.1";

// ⚠️ RECORDATORIO PARA EL FUTURO
const LAYER_ORDER_NOTE =
    "RECORDAR: si cambio la calibración de la regla (CALIBRACION / VALOR_SEGMENTO / PASO_TIEMPO), " +
    "hay que modificar LAYER_ORDER_END para que siga ajustado a la nueva escala de tiempo.";

function inyectarLayerOrder(lista_json) {
    const out = [];
    for (const item of lista_json) {
        if (!item) continue;
        // Descarta layer_order previos (p. ej. cargados del servidor): se regenera siempre
        if (item.property === "layer_order") continue;

        out.push(item);

        if (item.service !== "save_item_data" || item.property !== "filename") continue;
        const segs = item.rectangulos;
        if (!Array.isArray(segs) || segs.length === 0) continue;

        const first = segs[0];                         // primer segmento filename del layer
        if (first.filetype === "scene") continue;      // la scene no tiene orden de capa

        const v = String(first.index_item);            // index_layer serializado
        out.push({
            service: item.service,
            itemName: item.itemName,
            property: "layer_order",
            params: item.params,
            rectangulos: [{
                ...first,
                property: "layer_order",
                start: LAYER_ORDER_START,
                end: LAYER_ORDER_END,
                start_value: v,
                end_value: v
            }]
        });
    }
    return out;
}