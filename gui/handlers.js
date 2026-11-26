function add_box() {
    if (!selected_rect) return;
    const index_global_row = parseInt(selected_rect.dataset.index_global_row);
    const file_type = selected_rect.dataset.filetype;
    let bg_id = parseInt(selected_rect.dataset.bg_id);

    const filaUnica = unica_regla.rectangulos[index_global_row];
    if (!Array.isArray(filaUnica)) return;
    const indiceSeleccionado = parseInt(selected_rect.dataset.indice);
    const rectSeleccionado = filaUnica[indiceSeleccionado];
    if (!rectSeleccionado) return;
    const uiSeleccionado = getUI(rectSeleccionado);
    if (!uiSeleccionado) return;

    const esScene =
    selected_rect.dataset.filetype === "scene" ||
    rectSeleccionado.filetype === "scene";

    const posicionBoton = uiSeleccionado.posicion + uiSeleccionado.ancho;
    let segundosInicio = (posicionBoton - PADDING) / SEGMENTO * VALOR_SEGMENTO;
    let segundosFin = segundosInicio + VALOR_SEGMENTO;
    const valor_extra = 1 / VALOR_SEGMENTO;
    let anchoDesplazamientoPx = SEGMENTO;

    if (current_view == "filename") {
        bg_id_total = incrementBgIdTotal();
        bg_id = bg_id_total;
        segundosFin = segundosInicio + valor_extra * VALOR_SEGMENTO;
        anchoDesplazamientoPx = SEGMENTO * valor_extra;
    } else if (!esScene) {
    const interval = getIntervals(bg_id, "filename");
    if (!interval || interval.length == 0) return;
    const end_filename = timeToSeconds(interval[0][1]);
    if (segundosFin > end_filename) {
        showErrorModal("The new segment doesn't fit. Return to the previous view and expand the item`s range.");
        return;
    }
}

    let new_start_value = "", new_end_value = "";
    if (selected_rect.dataset.property == "position" || selected_rect.dataset.property == "ratio") {
        new_start_value = selected_rect.dataset.end_value;
        new_end_value = selected_rect.dataset.end_value;
    } else if (selected_rect.dataset.property != "filename") {
        new_start_value = selected_rect.dataset.end_value;
        new_end_value = selected_rect.dataset.end_value;
    } else {
        new_start_value = "/%(empty)%/";
    }

    const nuevoRect = {
        bg_id: bg_id,
        layer_name: selected_rect.dataset.layer_name,
        index_layer: parseInt(selected_rect.dataset.index_layer),
        property: selected_rect.dataset.property,
        filetype: file_type,
        start: formatearTiempoDecimal(segundosInicio),
        end: formatearTiempoDecimal(segundosFin),
        start_value: new_start_value,
        end_value: new_end_value,
        video_audio_value: "",
        color_rgb: selected_rect.dataset.color_rgb,
        anchor_point: "0.5,0.5",
        font_name: selected_rect.dataset.font_name,
        original_size: selected_rect.dataset.original_size
    };

    insertSegmentVisual(nuevoRect, index_global_row, indiceSeleccionado, anchoDesplazamientoPx);
    renderizarElementosVisibles();

    if (current_view == "filename") {
        addPropertyInTheSameRow(nuevoRect, index_global_row);
        persistFromGui();
    }
}

function insertSegmentVisual(nuevoRect, index_global_row, indiceSeleccionado, anchoDesplazamientoPx) {
    const filaUnica = unica_regla.rectangulos[index_global_row];
    if (!Array.isArray(filaUnica)) return;
    const uiSel = getUI(filaUnica[indiceSeleccionado]);
    if (!uiSel) return;

    if (indiceSeleccionado < filaUnica.length - 1) {
        const uiDer = getUI(filaUnica[indiceSeleccionado + 1]);
        if (uiDer) {
            const fin = uiSel.posicion + uiSel.ancho;
            const ini = uiDer.posicion;
            if (Math.abs(fin - ini) < 1) {
                for (let i = indiceSeleccionado + 1; i < filaUnica.length; i++) {
                    const ui = getUI(filaUnica[i]);
                    if (!ui) continue;
                    ui.posicion += anchoDesplazamientoPx;
                    if (ui.elemento) ui.elemento.dataset.xReal = ui.posicion;
                    const sIni = (ui.posicion - PADDING) / SEGMENTO * VALOR_SEGMENTO;
                    const sFin = sIni + (ui.ancho / SEGMENTO * VALOR_SEGMENTO);
                    filaUnica[i].start = formatearTiempoDecimal(sIni);
                    filaUnica[i].end = formatearTiempoDecimal(sFin);
                }
            }
        }
    }

    filaUnica.splice(indiceSeleccionado + 1, 0, nuevoRect);
    reconstruirFilaVisual(index_global_row);

    const nuevoSeg = filaUnica[indiceSeleccionado + 1];
    const nuevoUI = getUI(nuevoSeg);
    if (nuevoUI && nuevoUI.elemento) seleccionarRectangulo(nuevoUI.elemento);
}

function add_file() {
    const filetype = selected_rect.dataset.filetype;
    get_duration_file(filetype, { setResolution: !timeline_creado })
        .then(function (result) {
            if (!result) return;
            const index_global_row = parseInt(selected_rect.dataset.index_global_row);
            const file_name = result[0], original_size = result[3], fileIdentifier = result[4];
            const sub = unica_regla.rectangulos[index_global_row];
            const customName = sub[sub.length - 1].layer_name;

            let start_time = "00:00:00";
            if (sub.length > 0) start_time = sub[parseInt(selected_rect.dataset.indice)].end;

            const duracion = (filetype == "video" || filetype == "audio") ? result[1] : 1;
            const t = calcularTiemposSegmento(start_time, filetype, duracion);

            bg_id_total = incrementBgIdTotal();
            const nuevoRect = construirDicSegmentoFilename({
                bg_id: bg_id_total, layer_name: customName,
                index_layer: selected_rect.dataset.index_layer,
                filetype: filetype, start: start_time, end: t.end_time,
                start_value: file_name, video_audio_value: t.video_audio_value,
                original_size: original_size
            });
            uniqueFiles.push(fileIdentifier);

            const ancho = (current_view == "filename") ? SEGMENTO * (duracion / VALOR_SEGMENTO) : SEGMENTO;
            insertSegmentVisual(nuevoRect, index_global_row, parseInt(selected_rect.dataset.indice), ancho);
            renderizarElementosVisibles();

            if (current_view == "filename") {
                addPropertyInTheSameRow(nuevoRect, index_global_row);
                persistFromGui();
            }
            current_scroll_x = timeToSeconds(start_time);
            setRulerPosition(current_scroll_x);
        })
        .catch(err => console.error(err));
}

function add_file_uploads(result, file_i, N_files) {
    const filetype = selected_rect.dataset.filetype;
    const index_global_row = parseInt(selected_rect.dataset.index_global_row);
    const file_name = result[0], original_size = result[3];
    const sub = unica_regla.rectangulos[index_global_row];
    const customName = sub[sub.length - 1].layer_name;

    let start_time = "00:00:00";
    if (sub.length > 0) start_time = sub[parseInt(selected_rect.dataset.indice)].end;

    const duracion = (filetype == "video" || filetype == "audio") ? result[1] : 1;
    const t = calcularTiemposSegmento(start_time, filetype, duracion);

    bg_id_total = incrementBgIdTotal();
    const nuevoRect = construirDicSegmentoFilename({
        bg_id: bg_id_total, layer_name: customName,
        index_layer: selected_rect.dataset.index_layer,
        filetype: filetype, start: start_time, end: t.end_time,
        start_value: file_name, video_audio_value: t.video_audio_value,
        original_size: original_size
    });

    const ancho = (current_view == "filename") ? SEGMENTO * (duracion / VALOR_SEGMENTO) : SEGMENTO;
    
    insertSegmentVisual(nuevoRect, index_global_row, parseInt(selected_rect.dataset.indice), ancho);
    renderizarElementosVisibles();

    if (current_view == "filename") {
        addPropertyInTheSameRow(nuevoRect, index_global_row);
        if (file_i == N_files - 1) persistFromGui();
        else syncSelectedRowPositions();
    }
}

function current_full_keyframes() {
    const ctx = selected_rect
        ? { index_layer: selected_rect.dataset.index_layer, filetype: selected_rect.dataset.filetype }
        : null;
    clearSelection();
    current_view = "group";
    setViewContext(ctx);
    mostrarBotonPrincipalView();
    inicializar();
}

function current_full_keyframes_scene() {
    current_view = "scene";
    mostrarBotonPrincipalView();
    inicializar();
    closeModalDinamico();
}

function view_ai_segments(current_view_name) {
    const ctx = selected_rect
        ? { index_layer: selected_rect.dataset.index_layer, filetype: selected_rect.dataset.filetype }
        : null;
    clearSelection();
    current_view = current_view_name;
    setViewContext(ctx);
    mostrarBotonPrincipalView();
    inicializar();
}

function mostrarBotonPrincipalView() {
    const pv = document.getElementById('principal_view');
    const ev = document.getElementById('export_video');
    const cv = document.getElementById('change_view');
    const ci = document.getElementById('create_item');
    if (pv && ev && cv && ci) {
        pv.style.display = 'flex';
        ev.style.display = 'none';
        cv.style.display = 'none';
        ci.style.display = 'none';
    }
}

function ocultarBotonPrincipalView() {
    const pv = document.getElementById('principal_view');
    const ev = document.getElementById('export_video');
    const cv = document.getElementById('change_view');
    const ci = document.getElementById('create_item');
    if (pv && ev && cv && ci) {
        pv.style.display = 'none';
        if (ev.dataset.visible === 'true') ev.style.display = 'block';
        if (window.innerWidth > 500) cv.style.display = 'block';
        ci.style.display = 'flex';
    }
}

function mostrarVistaPrincipal() {
    current_view = "filename";
    setViewContext(null);
    inicializar();
    ocultarBotonPrincipalView();
}

function crear_camara() {

    const max_index_layer = getMaxIndexLayer();

    const index_layer = parseInt(max_index_layer).toString();
    bg_id_total = 0;

    const first_rect = {
        bg_id: bg_id_total, layer_name: "scene", index_layer: Number(index_layer),
        property: "filename", filetype: "scene",
        start: "00:00:00", end: "00:00:01",
        start_value: "", end_value: "", video_audio_value: "",
        color_rgb: "0,0,0", anchor_point: "0.5,0.5", font_name: "montserrat.ttf"
    };
    expandDicInput(first_rect, "empty");
    resetear();
}

function manejarBotonConfirm(e) {
    const btn = e.target.closest(".btn-confirm");
    const id = btn.id;

    if (id == "image-item" || id == "video-item" || id == "audio-item" || id == "text-item"
        || id == "null_object-item" || id == "adjustment_layer-item") {
        crearNuevoItemDesdeModal(id);
    }

    if (id == "clone-footage")   clone_footage_source();
    if (id == "clone-animation") clone_animation();

    if (id == "view-position" || id == "view-scale" || id == "view-rotation" || id == "view-opacity" || id == "view-plugin") {
        if (id == "view-position") current_view = "position";
        if (id == "view-scale")    current_view = "scale";
        if (id == "view-rotation") current_view = "rotation";
        if (id == "view-opacity")  current_view = "opacity";
        if (id == "view-plugin")   current_view = "ai_plugin";
        setViewContext(null);
        clearSelection();
        inicializar();
        closeModalDinamico();
        mostrarBotonPrincipalView();
    }
    if (id == "view-scene") current_full_keyframes_scene();
}

function crearNuevoItemDesdeModal(id) {
    let tipo = null;
    if (id == "image-item")  tipo = "image";
    if (id == "video-item")  tipo = "video";
    if (id == "audio-item")  tipo = "audio";
    if (id == "text-item")   tipo = "text";
    if (id == "null_object-item")      tipo = "null_object";
    if (id == "adjustment_layer-item") tipo = "adjustment_layer";

    if (tipo == null) return;

    if (tipo == "image" || tipo == "video" || tipo == "audio") {
    	abrirSelectorBiblioteca(tipo);//fuga hacia layouts externos(pendiente de corregir pero no es critico)
    } else {
    	crearItemVacio(tipo);
    }
}


function crearLayerDesdeResultados(results, selectedOption_item) {
    let file_i = 0;
    for (const result of results) {
                if (file_i > 0) { add_file_uploads(result, file_i, results.length); file_i++; continue; }
                file_i++;
                if (!result) continue;

                const original_size = result[3], fileIdentifier = result[4], file_name = result[0];
                selectedOption_item = result[2];

		const max_index_layer = getMaxIndexLayer();

                const nuevo_indice = parseInt(max_index_layer) + 1;
                const customName = getNextLayerName();//"Timeline_" + nuevo_indice.toString();
                const index_layer = nuevo_indice.toString();

                if (!loaded_project && !timeline_creado && unica_regla.rectangulos.length >= 0) request_new_project();
                timeline_creado = true;

                let end_time = "00:00:01.0", va = "";
                if (selectedOption_item == "video" || selectedOption_item == "audio") {
                    end_time = formatearTiempoDecimal(result[1]);
                    va = packVideoAudio({ t1: "00:00:00", duration: result[1], speed: 1, volume: 100, end: end_time });
                }
                let start_time = formatearTiempoDecimal(current_scroll_x);
                end_time = sumarTiempo(start_time, 1);
                if (selectedOption_item == "video" || selectedOption_item == "audio") end_time = sumarTiempo(start_time, result[1]);

                bg_id_total = incrementBgIdTotal();
                const first_rect = construirDicSegmentoFilename({
                    bg_id: bg_id_total, layer_name: customName, index_layer: index_layer,
                    filetype: selectedOption_item, start: start_time, end: end_time,
                    start_value: file_name, video_audio_value: va, original_size: original_size
                });
                uniqueFiles.push(fileIdentifier);

                expandDicInput(first_rect, original_size);
                resetear();
                closeModalDinamico();

                const cv = document.getElementById('change_view');
                if (cv && cv.style.display === 'none' && window.innerWidth > 500) cv.style.display = 'block';
                const eb = document.getElementById('export-btn');
                const ur = document.getElementById('undo-redo-container-2');
                if (eb && ur && window.innerWidth > 540) { eb.style.display = "flex"; ur.style.display = "flex"; }

                if (item_types[selectedOption_item] && !item_types[selectedOption_item].includes(customName)) {
                    item_types[selectedOption_item].push(customName);
                }

                const full_json = [{
                    "service": "full_creation",
                    "itemName": customName, "property": "empty",
                    "params": "filetype=" + selectedOption_item,
                    "file_type": selectedOption_item,
                    "resolution": resolution_scene,
                    "rectangulos": [serializarSegmento(first_rect)]
                }];
                safeSend(JSON.stringify({
                    "service": "full_creation_list", "itemName": "empty", "property": "empty",
                    "params": "empty", "lista_propiedades": full_json
                }));
    }
}
function crearItemsDesdeArchivos(selectedOption_item) {      // ya no la usa el modal; se conserva
    get_duration_file_multiuploads(selectedOption_item, { setResolution: !timeline_creado })
        .then(function (results) {
            if (!results) return;
            crearLayerDesdeResultados(results, selectedOption_item);
        })
        .catch(err => console.error(err));
}

function crearItemTexto() {

    const max_index_layer = getMaxIndexLayer();

    const nuevo_indice = parseInt(max_index_layer) + 1;
    const customName = getNextLayerName();//"Timeline_" + nuevo_indice.toString();
    const index_layer = nuevo_indice.toString();

    let start_time = formatearTiempoDecimal(current_scroll_x);
    let end_time = sumarTiempo(start_time, 1);

    bg_id_total = incrementBgIdTotal();
    const first_rect = construirDicSegmentoFilename({
        bg_id: bg_id_total, layer_name: customName, index_layer: index_layer,
        filetype: "text", start: start_time, end: end_time,
        start_value: "/%(empty)%/", video_audio_value: "", original_size: "-1,-1"
    });

    expandDicInput(first_rect, "-1,-1");
    resetear();
    closeModalDinamico();

    if (!loaded_project && !timeline_creado && unica_regla.rectangulos.length >= 0) request_new_project();
    timeline_creado = true;

    const cv = document.getElementById('change_view');
    if (cv && cv.style.display === 'none' && window.innerWidth > 500) cv.style.display = 'block';
    const eb = document.getElementById('export-btn');
    const ur = document.getElementById('undo-redo-container-2');
    if (eb && ur && window.innerWidth > 540) { eb.style.display = "flex"; ur.style.display = "flex"; }

    const full_json = [{
        "service": "full_creation", "itemName": customName, "property": "empty",
        "params": "filetype=text", "file_type": "text",
        "resolution": resolution_scene,
        "rectangulos": [serializarSegmento(first_rect)]
    }];
    safeSend(JSON.stringify({
        "service": "full_creation_list", "itemName": "empty", "property": "empty",
        "params": "empty", "lista_propiedades": full_json
    }));
}

function crearItemVacio(tipo) {

    const max_index_layer = getMaxIndexLayer();

    const nuevo_indice = parseInt(max_index_layer) + 1;
    const customName = getNextLayerName();//"Timeline_" + nuevo_indice.toString();
    const index_layer = nuevo_indice.toString();

    let start_time = formatearTiempoDecimal(current_scroll_x);
    let end_time = sumarTiempo(start_time, 1);

    let start_value_inicial = "";
    if (tipo === "text")                 start_value_inicial = "/%(empty)%/";
    else if (tipo === "null_object")     start_value_inicial = "nullobject";
    else if (tipo === "adjustment_layer") start_value_inicial = "adjustment_layer";

    bg_id_total = incrementBgIdTotal();
    const first_rect = construirDicSegmentoFilename({
        bg_id: bg_id_total, layer_name: customName, index_layer: index_layer,
        filetype: tipo, start: start_time, end: end_time,
        start_value: start_value_inicial,
        video_audio_value: "", original_size: "-1,-1"
    });

    expandDicInput(first_rect, "-1,-1");
    resetear();
    closeModalDinamico();

    if (!loaded_project && !timeline_creado && unica_regla.rectangulos.length >= 0) request_new_project();
    timeline_creado = true;

    const cv = document.getElementById('change_view');
    if (cv && cv.style.display === 'none' && window.innerWidth > 500) cv.style.display = 'block';
    const eb = document.getElementById('export-btn');
    const ur = document.getElementById('undo-redo-container-2');
    if (eb && ur && window.innerWidth > 540) { eb.style.display = "flex"; ur.style.display = "flex"; }

    const full_json = [{
        "service": "full_creation",
        "itemName": customName, "property": "empty",
        "params": "filetype=" + tipo,
        "file_type": tipo,
        "resolution": resolution_scene,
        "rectangulos": [serializarSegmento(first_rect)]
    }];
    safeSend(JSON.stringify({
        "service": "full_creation_list",
        "itemName": "empty",
        "property": "empty",
        "params": "empty",
        "lista_propiedades": full_json
    }));
}
function split_segment() {
    if (!selected_rect) return;
    const irow = parseInt(selected_rect.dataset.index_global_row);
    const indice = parseInt(selected_rect.dataset.indice);
    const seg = unica_regla.rectangulos[irow] && unica_regla.rectangulos[irow][indice];
    if (!seg) return;
    splitSegment(seg, split_position_global);
    clearSelection();
    inicializar();
    persistFromGui();
}

function split_segment_no_duration() {
    split_segment();
}

document.addEventListener("click", function (e) {
    if (e.target.matches("#rewind") || e.target.closest("#rewind")) {
        request_captions();
        rewind_forward_activo = true;
        if (scrollWrapper.scrollLeft < 200 * 10) {
            scrollWrapper.scrollTo({ left: 0, behavior: 'smooth' });
            return;
        }
        scrollWrapper.scrollTo({ left: scrollWrapper.scrollLeft - 200 * 10, behavior: 'smooth' });
    }
    if (e.target.matches("#forward") || e.target.closest("#forward")) {
        rewind_forward_activo = true;
        scrollWrapper.scrollTo({ left: scrollWrapper.scrollLeft + 400 * 10, behavior: 'smooth' });
    }
    if (e.target.closest("#ABBA") || e.target.closest("#zoom-in")) {
        timeline_creado = true;
        get_project();
    }
    if (e.target.matches("#undo") || e.target.closest("#undo")) undo();
    if (e.target.matches("#redo") || e.target.closest("#redo")) redo();
    if (e.target.matches("#principal_view") || e.target.closest("#principal_view")) mostrarVistaPrincipal();
    if (e.target.matches("#create_item") || e.target.closest("#create_item")) {
        abrirModalDinamicoSimple(html_create_item);
        renderPendientesAddFile(progress_visible_names);
    }
    if (e.target.matches("#change_view")) abrirModalDinamicoSimple(html_change_view);
    if (e.target.matches(".btn-confirm") || e.target.closest(".btn-confirm")) manejarBotonConfirm(e);
});









