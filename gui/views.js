function inicializar() {

    resetear();
    const initial_scroll_x = current_scroll_x;
    setRulerPosition(initial_scroll_x);

    scrollWrapper.addEventListener('scroll', function () {
        const pos = scrollWrapper.scrollLeft;
        const sigma = 2 / CALIBRACION;
        const pasos = Math.floor(pos / (SEGMENTO * sigma));
        const split_0 = Math.round(pos / (SEGMENTO * sigma));
        split_position_global = parseFloat(split_0 * (VALOR_SEGMENTO * sigma));
        current_scroll_x = split_position_global;

        const anchoReal = PADDING + TOTAL_PUNTOS * SEGMENTO + PADDING;
        const newOffsetVirtual = Math.max(0, pos);
        const finalOffset = (newOffsetVirtual + ANCHO_VENTANA_VIRTUAL > anchoReal)
            ? Math.max(0, anchoReal - ANCHO_VENTANA_VIRTUAL)
            : newOffsetVirtual;

        const segmentos = contenedor.querySelectorAll('.segmento-regla');
        segmentos.forEach(function (seg) {
            const xReal = parseFloat(seg.dataset.xReal);
            seg.style.left = `${xReal - finalOffset}px`;
        });

        setTimeout(renderizarElementosVisibles, 20);
    }, { passive: true });

    document.addEventListener("mousedown", function (e) {
        e.stopPropagation();
        if (e.target.closest("#modal_overlay_dinamico")
            || e.target.closest("#modal_box_dinamico")
            || e.target.closest("#segment_options")) return;
        if (e.target.closest("#principal_view")) { clearSelection(); return; }
        if (selected_rect) {
            const idx = parseInt(selected_rect.dataset.index_global_row);
            const indice = selected_rect.dataset.indice;
            const seg = unica_regla.rectangulos[idx] && unica_regla.rectangulos[idx][indice];
            const ui = seg ? getUI(seg) : null;
            if (ui && ui.elemento && !ui.elemento.contains(e.target)) {
                clearSelection();
                return;
            }
        }
    });
}

function resetear() {
    limpiarContenedor(contenedor);
    const dm = document.getElementById("marcadores_fijos");
    if (dm) dm.innerHTML = "";
    clearUIMetadata();

    todosLosMarcadores = [];
    todosLosLabels = [];
    marcadoresEnDOM.clear();
    labelsEnDOM.clear();

    crearPseudoRegla();
    crearRegla();
    ajustarScrollWrapper();
    construirVistaSegunCurrentView();
    renderizarElementosVisibles();
}

function construirVistaSegunCurrentView() {
    if (current_view === "filename")    return construirVistaFilename();
    if (current_view === "scene")       return construirVistaScene();
    if (current_view === "group")       return construirVistaPorIndexLayer(false);
    if (current_view === "view_plugin") return construirVistaPorIndexLayer(true);
    construirVistaProperty(current_view);
}

function construirVistaFilename() {
    getFilenameLayersSorted().forEach(function (l, vr) {
        l.sub.forEach(function (d, idx) { crearRectangulo(d, idx, l.i, vr); });
    });
}

function construirVistaProperty(propertyName) {
    let vr = 0;
    unica_regla.rectangulos.forEach(function (sub, i) {
        if (!sub || !sub[0]) return;
        if (sub[0].filetype === "scene") return;
        if (sub[0].property !== propertyName) return;
        sub.forEach(function (d, idx) { crearRectangulo(d, idx, i, vr); });
        vr++;
    });
}

function construirVistaScene() {
    const current_index_layer = 0;
    let vr = 0;

    // Pre-pasada: localizar el filename del layer y extraer sus bg_ids.
    // Independiente de dónde esté el filename en el array.
    let bg_list = [];
    for (const sub of unica_regla.rectangulos) {
        if (!Array.isArray(sub) || sub.length === 0) continue;
        if (String(sub[0].index_layer) !== String(current_index_layer)) continue;
        if (sub[0].property === "filename") {
            bg_list = extraerBgIds(sub);
            break;
        }
    }

    unica_regla.rectangulos.forEach(function (sub, i) {
        if (!sub || !sub[0]) return;
        const prop = sub[0].property;
        if (prop.startsWith("ai_plugin")) return;
        if (String(sub[0].index_layer) !== String(current_index_layer)) return;
        if (prop === "filename") return;                // ya procesado en pre-pasada
        ordenarRectList(sub, bg_list);
        sub.forEach(function (d, idx) { crearRectangulo(d, idx, i, vr); });
        vr++;
    });
}

function construirVistaPorIndexLayer(soloAiPlugin) {
    const ctx = getViewContext();
    if (!ctx || ctx.index_layer === null || ctx.index_layer === undefined) return;

    const current_index_layer = ctx.index_layer;
    let vr = 0;

    let bg_list = [];
    for (const sub of unica_regla.rectangulos) {
        if (!Array.isArray(sub) || sub.length === 0) continue;
        if (String(sub[0].index_layer) !== String(current_index_layer)) continue;
        if (sub[0].property === "filename") {
            bg_list = extraerBgIds(sub);
            break;
        }
    }

    unica_regla.rectangulos.forEach(function (sub, i) {
        if (!sub || !sub[0]) return;
        const prop = sub[0].property;
        if (soloAiPlugin) { if (!prop.startsWith("ai_plugin")) return; }
        else              { if (prop.startsWith("ai_plugin"))  return; }
        if (String(sub[0].index_layer) !== String(current_index_layer)) return;
        if (prop === "filename") return;
        ordenarRectList(sub, bg_list);
        sub.forEach(function (d, idx) { crearRectangulo(d, idx, i, vr); });
        vr++;
    });
}

on("model-changed", function () { resetear(); });

on("persist-progress", function (payload) {
    if (typeof setLoadingBar === "function") setLoadingBar(payload.fraction);
});

on("file-picked", function (payload) {
    if (typeof handleSingleFileUpload === "function") {
        handleSingleFileUpload(payload.file, payload.bg_id);
    }
});

on("physics-warning", function (payload) {
    if (typeof showErrorModal === "function") showErrorModal(payload.message);
});

