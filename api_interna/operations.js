//claude
function reorderLayer(index_layer, new_rank) {
    const layers = [];
    for (const sub of unica_regla.rectangulos) {
        if (!Array.isArray(sub) || sub.length === 0) continue;
        if (sub[0].property !== "filename" || sub[0].filetype === "scene") continue;
        layers.push(Number(sub[0].index_layer));
    }
    layers.sort(function (a, b) { return a - b; });

    const from = layers.indexOf(Number(index_layer));
    if (from < 0) return false;
    const to = Math.max(0, Math.min(layers.length - 1, new_rank));
    if (from === to) return false;

    // order[k] = index_layer viejo que debe ocupar la posición k
    const order = layers.slice();
    order.splice(to, 0, order.splice(from, 1)[0]);

    const remap = new Map();
    order.forEach(function (oldVal, k) { remap.set(oldVal, layers[k]); });

    // Filename y todas sus propiedades cambian juntas: nada queda huérfano
    for (const sub of unica_regla.rectangulos) {
        if (!Array.isArray(sub)) continue;
        for (const seg of sub) {
            const k = Number(seg.index_layer);
            if (remap.has(k)) seg.index_layer = remap.get(k);
        }
    }
    emit("model-changed", { reason: "reorder-layer" });
    return true;
}


function splitSegment(seg, splitSeconds) {
    let normalized = normalizeSpace(unica_regla.rectangulos);
    normalized = split_box(normalized, Number(seg.bg_id), splitSeconds);
    unica_regla.rectangulos = denormalizeSpace(normalized);
    emit("model-changed", { reason: "split" });
}

function rebuildLimits(mode, previous_state) {
    let normalized = normalizeSpace(unica_regla.rectangulos);
    const prev = (previous_state !== undefined) ? previous_state : last_normalized;

    const warnings = [];
    normalized = resolvePhysicalCoherence(normalized, prev, {
        mode: mode || "timeline",
        warnings: warnings
    });
    unica_regla.rectangulos = denormalizeSpace(normalized);

    for (let i = 0; i < warnings.length; i++) {
        emit("physics-warning", { message: warnings[i] });
    }
    emit("model-changed", { reason: "rebuild" });
}

function persist(options) {
    const opts = options || {};
    const should_update = opts.should_update !== false;

    actualizarSegmentosKeyframes();

    rebuildLimits(opts.mode || "timeline", opts.previous_state);

    last_normalized = normalizeSpace(unica_regla.rectangulos);

    const all_json = [];
    for (let i = 0; i < unica_regla.rectangulos.length; i++) {
        const sub = unica_regla.rectangulos[i];
        if (!sub || sub.length === 0) continue;
let property_name = sub[0].property;
if (sub[0].property=="ai_plugin"){
property_name = "ai_filter";
}
if (sub[0].property=="ai_plugin_2"){
property_name = "ai_filter_2";
}
if (sub[0].property=="ai_plugin_3"){
property_name = "ai_filter_3";
}
if (sub[0].property=="ai_plugin_4"){
property_name = "ai_filter_4";
}
if (sub[0].property=="camera_plugin"){
property_name = "camera_filter";
}
if (sub[0].property=="camera_plugin_2"){
    property_name = "camera_filter_2";
}
if (sub[0].property=="camera_plugin_3"){
    property_name = "camera_filter_3";
}
if (sub[0].property=="camera_plugin_4"){
    property_name = "camera_filter_4";
}
        all_json.push({
            "service": "save_item_data",
            "itemName": sub[0].layer_name,
            "property": property_name,
            "params": "empty",
            "rectangulos": sub.map(seg => serializarSegmento(seg, i))
        });
    }

    update_state(all_json, { should_update: should_update });
    emit("persist-done", {});
}

function deleteSegmentByIndice(irow, indice) {
    const sub = unica_regla.rectangulos[irow];
    if (!Array.isArray(sub)) return;
    const seg = sub[indice];
    if (!seg) return;

    sub.splice(indice, 1);
    if (seg.property == "filename") deleteSegmentsByBgId(seg.bg_id);

    emit("model-changed", { reason: "delete" });
}

function deleteSegmentsByBgId(bg_id_target) {
    unica_regla.rectangulos.forEach(function (fila) {
        let i = fila.length - 1;
        while (i >= 0) {
            if (String(fila[i].bg_id) === String(bg_id_target) && fila[i].property !== "filename") fila.splice(i, 1);
            i--;
        }
    });
    emit("model-changed", { reason: "delete-bg-id" });
}

function deleteSegmentsByLayerName(layer_name_value) {
    unica_regla.rectangulos = unica_regla.rectangulos.filter(function (sub) {
        return !sub.some(o => o && o.layer_name === layer_name_value);
    });

    ["image", "video", "audio"].forEach(function (k) {
        const i = item_types[k].indexOf(layer_name_value);
        if (i >= 0) item_types[k].splice(i, 1);
    });

    emit("model-changed", { reason: "delete-layer" });
}

function deleteLayerByName(layer_name) {
    deleteSegmentsByLayerName(layer_name);

    const json_data = [{
        "service": "delete_item",
        "item_to_delete": layer_name,
        "itemName": "empty",
        "property": "empty",
        "params": "empty",
        "file_type": "empty"
    }];
    const lista_json_data = {
        "service": "delete_item_json_list",
        "itemName": "empty",
        "property": "empty",
        "params": "empty",
        "lista_propiedades": json_data
    };
    websocketClient.send(JSON.stringify(lista_json_data));
}


function setField(seg, field, value) {
    if (seg) seg[field] = value;
}

function insertSegmentModel(nuevoRect, index_global_row, indiceInsertAfter) {
    const fila = unica_regla.rectangulos[index_global_row];
    if (!Array.isArray(fila)) return -1;
    fila.splice(indiceInsertAfter + 1, 0, nuevoRect);
    return indiceInsertAfter + 1;
}

function updateSceneCameraPosition(w, h) {
    const cx = String(w / 2);
    const cy = String(h / 2);
    for (const sub of unica_regla.rectangulos) {
        if (!Array.isArray(sub) || sub.length === 0) continue;
        if (sub[0].property !== "camera_position") continue;
        sub[0].start_value = cx + "," + cy + ",1";
	sub[0].end_value   = cx + "," + cy + ",1";
        break;
    }
}

