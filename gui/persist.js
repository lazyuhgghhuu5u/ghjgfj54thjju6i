function syncModelPositions() {
    unica_regla.rectangulos.forEach(function (sub) {
        if (!Array.isArray(sub)) return;
        sub.forEach(function (seg) {
            const ui = getUI(seg);
            if (!ui) return;
            const sIni = (ui.posicion - PADDING) / SEGMENTO * VALOR_SEGMENTO;
            const sFin = sIni + (ui.ancho / SEGMENTO * VALOR_SEGMENTO);
            seg.start = formatearTiempoDecimal(sIni);
            seg.end = formatearTiempoDecimal(sFin);
        });
    });
}

function syncSelectedRowPositions() {
    if (!selected_rect) return;
    const irow = parseInt(selected_rect.dataset.index_global_row);
    const sub = unica_regla.rectangulos[irow];
    if (!Array.isArray(sub)) return;
    sub.forEach(function (seg) {
        const ui = getUI(seg);
        if (!ui) return;
        const sIni = (ui.posicion - PADDING) / SEGMENTO * VALOR_SEGMENTO;
        const sFin = sIni + (ui.ancho / SEGMENTO * VALOR_SEGMENTO);
        seg.start = formatearTiempoDecimal(sIni);
        seg.end = formatearTiempoDecimal(sFin);
    });
}

let settings_snapshot = null;
function persistFromGui(options) {
    const opts = options || {};
    
    // 1. Capturar el estado ANTES de cualquier cambio para que la física detecte diferencias reales
    //const previous_state = normalizeSpace(unica_regla.rectangulos);
    const previous_state = normalizeSpace(unica_regla.rectangulos);
    if (settings_snapshot) {
        const old = settings_snapshot.state.entities[settings_snapshot.key];
        if (old) previous_state.entities[settings_snapshot.key] = old;
        settings_snapshot = null;
    }

    // 2. Sincronizar siempre. Es vital para que el modelo refleje la posición visual actual.
    // Si no lo haces, al mover un segmento de camera_position, el modelo no se entera.
    //syncModelPositions();
syncSelectedRowPositions();
    
    // 3. Tu adaptador especial para la escena (muy útil, como dijiste)
    if (typeof syncSceneEndToMaxFilenameEnd === 'function') {
        syncSceneEndToMaxFilenameEnd();
    }

    // 4. Persistir
    persist({
        mode: (current_view === "filename") ? "timeline" : "layer",
        should_update: opts.should_update !== false,
        previous_state: previous_state
    });
}



function syncSceneEndToMaxFilenameEnd() {
    const maxSecs = getMaxFilenameEnd({ exclude: "scene" });
    if (maxSecs <= 0) return;

    const formatted = formatearTiempoDecimal(maxSecs);
    for (const sub of unica_regla.rectangulos) {
        if (!Array.isArray(sub) || sub.length === 0) continue;
        if (sub[0].filetype !== "scene") continue;
        if (sub[0].property !== "filename") continue;
        sub[0].end = formatted;
        break;
    }
}