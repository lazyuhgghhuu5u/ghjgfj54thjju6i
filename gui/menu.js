const grupo = document.getElementById("grupo-botones");

grupo.addEventListener("click", function (e) {
    if (!selected_rect) return;
    const index_global_row = selected_rect.dataset.index_global_row;
    const filaUnica = unica_regla.rectangulos[index_global_row];
    const btn = e.target.closest("button");
    if (!btn) return;
    const nombre_id = btn.id;
    if (!nombre_id) return;

    if (nombre_id === "Add_file") return addFileDesdeBiblioteca(e);//fuga hacia layouts externos(pendiente de corregir pero no es critico)
    if (nombre_id === "Add_box") return add_box();
    if (nombre_id === "Clone") return abrir_clone_menu();
    if (nombre_id === "Split") {
        if (selected_rect.dataset.filetype == "video" || selected_rect.dataset.filetype == "audio") split_segment();
        else split_segment_no_duration();
        return;
    }
    if (nombre_id === "ai_plugin_btn") return view_ai_segments("view_plugin");

    const current_filetype = selected_rect.dataset.filetype;
    const current_property = selected_rect.dataset.property;

    if (nombre_id === "Delete_box" || nombre_id === "Delete_file") {
    const indice = parseInt(selected_rect.dataset.indice);
    const index_bg = selected_rect.dataset.bg_id;

    if (filaUnica.length <= 1) {
        const layer_name = selected_rect.dataset.layer_name;
        const item_property = selected_rect.dataset.property;
        if (item_property != "filename") { showErrorModal('The last rectangle cannot be deleted.'); return; }
        showErrorModal('The last rectangle cannot be deleted.');
        deleteLayerByName(layer_name);
        return;  // ← AÑADIR: deleteLayerByName ya emite "model-changed" → resetear se ejecuta solo
    }

    const segEliminar = filaUnica[indice];
    const uiEliminar = getUI(segEliminar);
    if (uiEliminar && uiEliminar.elemento) uiEliminar.elemento.remove();
    deleteSegmentByIndice(parseInt(index_global_row), indice);
    clearSelection();
    renderizarElementosVisibles();
    persistFromGui();
} else {
        if (dic_dynamic_options
            && dic_dynamic_options[current_filetype]
            && dic_dynamic_options[current_filetype][current_property]
            && dic_dynamic_options[current_filetype][current_property][nombre_id]) {
            abrirModalDinamico(dic_dynamic_options[current_filetype][current_property][nombre_id], nombre_id);
        } else if (nombre_id == "Add_keyframes") {
            current_full_keyframes();
        }
    }
});

function generarBotones(listaOpciones) {
    const contenedorBtns = document.getElementById("botones-alineados");
    const grupoBtns = document.getElementById("grupo-botones");
    const botones = grupoBtns.querySelectorAll("button");

    const maxButtonWidth = 100;
    const minButtonWidth = 60;
    const total = listaOpciones.length;
    const anchoContenedor = contenedorBtns.clientWidth;
    let anchoBoton;

    if (total <= 4) {
        anchoBoton = Math.min(maxButtonWidth, Math.max(minButtonWidth, anchoContenedor / total));
        contenedorBtns.style.overflowX = "hidden";
    } else {
        anchoBoton = Math.min(maxButtonWidth, Math.max(minButtonWidth, anchoContenedor / 4.5));
        contenedorBtns.style.overflowX = "auto";
    }

    botones.forEach(function (btn) {
        btn.style.display = "none";
        btn.style.width = "";
        btn.style.backgroundColor = "";
    });

    listaOpciones.forEach(function (nombre_id, i) {
        const nombreVisible = reemplazarGuionesPorEspacios(nombre_id);
        if (i >= botones.length) return;
        const btn = botones[i];

        btn.innerHTML = `<span class="label">${nombreVisible}</span>`;
	//dentro de cada html_* esta el logo y texto del boton
        if (nombreVisible === "Delete box")    btn.innerHTML = html_delete_box;
        if (nombreVisible === "Delete file")   btn.innerHTML = html_delete_file;
        if (nombreVisible === "Split")         btn.innerHTML = html_split;
        if (nombreVisible === "Add file")      btn.innerHTML = html_add_file;
        if (nombreVisible === "Add box")       btn.innerHTML = html_add_box;
        if (nombreVisible === "Clone")         btn.innerHTML = html_clone_segment;
        if (nombreVisible === "Add keyframes") btn.innerHTML = html_add_keyframes;
        if (nombreVisible === "Text input")    btn.innerHTML = html_text_input;
        if (nombreVisible === "keyframe 1")    btn.innerHTML = html_keyframe_1;
        if (nombreVisible === "keyframe 2")    btn.innerHTML = html_keyframe_2;
        if (nombreVisible === "Anchor point")  btn.innerHTML = html_anchor_point;
        if (nombreVisible === "Settings")      btn.innerHTML = html_settings;
        if (nombreVisible === "ai plugin btn") btn.innerHTML = html_ai_plugin_btn;
        if (nombreVisible === "Select plugin") btn.innerHTML = html_select_plugin;

        btn.style.width = anchoBoton + "px";
        btn.style.textShadow = (nombreVisible === "Delete box") ? "1px 2px 4px rgba(0,0,0)" : "none";
        btn.style.fontWeight = "bold";
        btn.style.height = "auto";
        btn.style.backgroundColor = "transparent";
        btn.style.display = "flex";
        btn.style.flexDirection = "column";
        btn.style.alignItems = "center";
        btn.style.justifyContent = "center";
        btn.id = nombre_id;
    });

    if (window.innerWidth > 450) grupoBtns.style.justifyContent = "center";
    else grupoBtns.style.justifyContent = total <= 4 ? "center" : "flex-start";
}

window.addEventListener("resize", function () { generarBotones(box_options); });

function reemplazarCoincidencia(texto, buscar, reemplazo) {
    return texto.split(buscar).join(reemplazo);
}

function hide_vertical_line() {
    const o = document.getElementById("overlay_regla");
    if (o) o.style.display = "none";
}

function show_vertical_line() {
    const o = document.getElementById("overlay_regla");
    if (o) o.style.display = "block";
}