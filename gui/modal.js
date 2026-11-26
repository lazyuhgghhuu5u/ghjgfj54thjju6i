function obtenerInputsYSelects(htmlString) {
    const temp = document.createElement("div");
    temp.innerHTML = htmlString.trim();
    const rootDiv = temp.firstElementChild;
    if (!rootDiv) return [];
    const els = rootDiv.querySelectorAll("input, select, textarea");
    const out = [];
    els.forEach(function (el) {
        if (el.id) out.push([el.id, el.tagName.toLowerCase(), el.value ?? ""]);
    });
    return out;
}

function obtenerInputsYSelects_2(html) {
    const rootDiv = html.firstElementChild;
    if (!rootDiv) return [];
    const els = rootDiv.querySelectorAll("input, select, textarea");
    const out = [];
    els.forEach(function (el) {
        if (el.id) out.push([el.id, el.tagName.toLowerCase(), el.value ?? ""]);
    });
    return out;
}

function recolectarValoresDeInputs(box) {
    const lista = obtenerInputsYSelects_2(box);
    const out = [];
    for (let i = 0; i < lista.length; i++) {
        const id = lista[i][0];
        if (!id.startsWith("input_dynamic_box_")) continue;
        out.push(limpiarEspacios(lista[i][2]));
    }
    return out;
}

function unirValoresParaGuardar(valores) {
    if (valores.length === 0) return "";
    let todosVacios = true;
    for (let i = 0; i < valores.length; i++) {
        if (valores[i] !== "") { todosVacios = false; break; }
    }
    if (todosVacios) return "";
    return valores.join(",");
}

function abrirModalDinamico(htmlString, boton_id) {
    hide_vertical_line();

    let index_global_row = selected_rect.dataset.index_global_row;
    let indice = selected_rect.dataset.indice;

    if (!unica_regla.rectangulos[index_global_row]) {
        index_global_row = parseInt(index_global_row);
        if (!unica_regla.rectangulos[index_global_row]) return;
    }
    if (!unica_regla.rectangulos[index_global_row][indice]) {
        indice = parseInt(indice);
        if (!unica_regla.rectangulos[index_global_row][indice]) return;
    }

    const overlay = document.getElementById('modal_overlay_dinamico');
    const string_btn_close = `
      <div>
        <button class="btn-close">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24">
              <path d="M19 5L5 19M5 5l14 14" stroke="#000" stroke-width="5" stroke-linecap="round"/>
            </svg>
        </button>
      </div>`;
    overlay.insertAdjacentHTML('afterbegin', string_btn_close);

    const box = document.getElementById('modal_box_dinamico');
    box.innerHTML = htmlString;
    document.getElementById('modal_overlay_dinamico').style.display = 'flex';

    const detalle = unica_regla.rectangulos[index_global_row][indice];

    let current_property_value = detalle.start_value;
    if (boton_id == "Anchor_point") current_property_value = detalle.anchor_point;
    if (boton_id == "Text_input") {
        mejorarInputDinamico();
        seleccionarFuente(selected_rect.dataset.font_name);
    }
    if (boton_id == "Settings") {
settings_snapshot = { key: detalle.index_layer + ":" + detalle.bg_id, state: normalizeSpace(unica_regla.rectangulos) };
        const va = unpackVideoAudio(selected_rect.dataset.video_audio_value);
        adaptar_menu_speed_volume(va.speed, va.volume, va.t1, va.duration, va.end);
    }

    const firstDiv = box.querySelector("div");
    if (firstDiv.className == "end_type") current_property_value = detalle.end_value;

    const list_values = current_property_value.split(",");
    const lista_inputs_and_selects = obtenerInputsYSelects(htmlString);

    for (let i = 0; i < lista_inputs_and_selects.length; i++) {
        const id = lista_inputs_and_selects[i][0];
        const elem = document.getElementById(id);
        if (!elem) continue;
        let v = list_values[i];
        if (v === undefined) v = "";
        if (v == "/%(empty)%/") v = "";
        if (boton_id == "Text_input") v = HexToString(v);
        if (v !== "" || current_property_value === "") elem.value = v;
    }

    if (boton_id == "Select_plugin") {
        if (detalle.start_value == "") { transformToTabsInterface("", selected_rect.dataset.filetype); return; }
        transformToTabsInterface(detalle.start_value, selected_rect.dataset.filetype);
    }

    if (boton_id == "keyframe_1" || boton_id == "keyframe_2") {
        if (selected_rect.dataset.property == "scale") crearSliderDinamicoScale('input_dynamic_box_0', "scale");
        if (selected_rect.dataset.property == "opacity") crearSliderDinamicoOpacity('input_dynamic_box_0');
        if (selected_rect.dataset.property == "rotation") crearSliderCircular('input_dynamic_box_0');
        if (selected_rect.dataset.property == "position") {
            const rw = parseInt(resolution_scene.split("x")[0]);
            const rh = parseInt(resolution_scene.split("x")[1]);
            const orig = unpackOriginalSize(selected_rect.dataset.original_size);
            const anch = unpackAnchorPoint(selected_rect.dataset.anchor_point);
            const frame_index = boton_id == "keyframe_1"
                ? parseInt(timeToSeconds(selected_rect.dataset.start) * TARGET_FPS)
                : parseInt(timeToSeconds(selected_rect.dataset.end) * TARGET_FPS);
            crearControlPosicion2D('input_dynamic_box_0','input_dynamic_box_1','input_dynamic_box_2','input_dynamic_box_3','input_dynamic_box_4',
                rw, rh, anch.x, anch.y, orig.w, orig.h, frame_index, boton_id, 200);
        }
	if (selected_rect.dataset.property == "camera_position") {
        	const rw = parseInt(resolution_scene.split("x")[0]);
        	const rh = parseInt(resolution_scene.split("x")[1]);
        	const isEndKeyframe = firstDiv.className === "end_type";
        	const valorActual = isEndKeyframe ? detalle.end_value : detalle.start_value;

        	crearControlCameraPosition2D(
            	'input_dynamic_box_0',
            	'input_dynamic_box_1',
            	rw,
            	rh,
            	valorActual,
            	boton_id,
            	firstDiv.className,
            	detalle
        	);
    	}
    }

    if (boton_id == "Anchor_point") {
        requestAnimationFrame(function () { initAnchorEvents(); loadAnchorImage(); });
    }
}

function aplicarOriginalSizeAPosicion(pos, rect_width, rect_height) {
    let w = pos.w, h = pos.h;
    if (w == "-1") w = rect_width;
    if (h == "-1") h = rect_height;
    return { x: pos.x, y: pos.y, z: pos.z, w: w, h: h };
}

document.addEventListener("click", async function (e) {
    if (e.target.matches("#update_video")) {
	reset_export_progress(); 
    	show_percent_export(100);
	request_export();
    }
    if (e.target.matches("#create_new_project")) request_new_project();
    if (e.target.matches("#btn-close-export") || e.target.closest("#btn-close-export")) cancel_export();

    const isClose = e.target.matches(".btn-close") || e.target.closest(".btn-close")
        || e.target.closest(".btn-save-speed-volume");

    if (!isClose) return;

    const box = document.getElementById('modal_box_dinamico');
    const divPrincipal = box ? box.querySelector("div") : null;

    if (!selected_rect || !box || !divPrincipal) {
        closeModalDinamico();
        return;
    }

    const index_global_row = selected_rect.dataset.index_global_row;
    const indice = parseInt(selected_rect.dataset.indice);
    const valoresDelModal = recolectarValoresDeInputs(box);
    const inputs_combined = unirValoresParaGuardar(valoresDelModal);

    const seg = unica_regla.rectangulos[index_global_row]
        && unica_regla.rectangulos[index_global_row][indice];

    if (!seg) {
        closeModalDinamico();
        resetear();
        return;
    }

    // ==========================================================
    // INICIO: Parche blindado para Camera Position y Zoom
    // ==========================================================
    if (selected_rect.dataset.property === "camera_position" && _activeCameraPositionPanel) {
        const state = _activeCameraPositionPanel.getState();
        const isEnd = _activeCameraPositionPanel.isEnd;
        const fieldToUpdate = isEnd ? "end_value" : "start_value";

        console.log("🎯 [DEBUG] Guardando Cámara -> isEnd:", isEnd, "| Campo:", fieldToUpdate, "| Estado:", state);

setField(seg, fieldToUpdate, `${state.x},${state.y},${state.zoom}`);
if (selected_rect) {
    selected_rect.dataset[fieldToUpdate] = `${state.x},${state.y},${state.zoom}`;
}
        // 3. Persistir y cerrar
        persistFromGui();
        closeModalDinamico();
        
        return; // ⚠️ CRÍTICO: Detiene la ejecución para que los 'if' genéricos de abajo NO lo sobrescriban
    }
    // ==========================================================
    // FIN: Parche blindado
    // ==========================================================


    if (divPrincipal.className == "start_type") {
        setField(seg, "start_value", inputs_combined);
        persistFromGui();
    }
    if (divPrincipal.className == "end_type") {
        setField(seg, "end_value", inputs_combined);
        persistFromGui();
    }
    if (divPrincipal.className == "start_end_type") {
        const f = obtenerFuenteSeleccionada();
        if (f != "") setField(seg, "font_name", f);
        setField(seg, "start_value", inputs_combined);
        setField(seg, "end_value", inputs_combined);
        persistFromGui();
    }
    if (divPrincipal.className == "start_end_type_text") {
        let valorHex = StringToHex(inputs_combined);
        if (valorHex == "") valorHex = "/%(empty)%/";
        const f = obtenerFuenteSeleccionada();
        if (f != "") setField(seg, "font_name", f);

        const text_value = HexToString(valorHex);
        let rect_height = 100;
        const rect_width = await getTextWidthByHeight({ fontUrl: fuente_url[f], text: text_value, height: rect_height });
        const n = contarSaltosNoConsecutivos(text_value);
        rect_height = (n + 1) * rect_height;
        setField(seg, "original_size", rect_width + "," + rect_height);

        const nextRow = parseInt(index_global_row) + 1;
        if (unica_regla.rectangulos[nextRow] && unica_regla.rectangulos[nextRow][indice]) {
            const p1 = unpackPosition(unica_regla.rectangulos[nextRow][indice].start_value);
            const p2 = unpackPosition(unica_regla.rectangulos[nextRow][indice].end_value);
            unica_regla.rectangulos[nextRow][indice].start_value = packPosition(aplicarOriginalSizeAPosicion(p1, rect_width, rect_height));
            unica_regla.rectangulos[nextRow][indice].end_value   = packPosition(aplicarOriginalSizeAPosicion(p2, rect_width, rect_height));
        }

        setField(seg, "start_value", valorHex);
        setField(seg, "end_value", valorHex);
        persistFromGui();
    }
    if (divPrincipal.className == "start_end_type_anchorpoint") {
        setField(seg, "anchor_point", inputs_combined);
        persistFromGui();
    }
    if (divPrincipal.className == "start_end_type_filter") {
        const state = getFilterTabsState();
        if (selected_rect.dataset.filetype == "text") {
            state["font_name"] = selected_rect.dataset.font_name;
            state["font_color"] = selected_rect.dataset.color_rgb;
        }
        delete state["custom_description"];
        let new_start_value = JSON.stringify(state);
        if (state.function_name == '') new_start_value = '';
        if (seg.start_value != new_start_value) {
            setField(seg, "start_value", new_start_value);
            persistFromGui();
        }
    }

    closeModalDinamico();
});











//camera_position
let _activeCameraPositionPanel = null;

function crearControlCameraPosition2D(idInputX, idInputY, lienzo_width, lienzo_height, startValue, boton_id, className, posSeg) {
    const input_x = document.getElementById(idInputX);
    const input_y = document.getElementById(idInputY);

    if (!input_x || !input_y) return;

const parts = String(startValue || "").split(",");
let posX = parseFloat(parts[0]);
let posY = parseFloat(parts[1]);
let zoom = parseFloat(parts[2]);                  // ← zoom embebido
if (!isFinite(posX)) posX = lienzo_width  / 2;
if (!isFinite(posY)) posY = lienzo_height / 2;

const MIN_ZOOM = 0.1;
const MAX_ZOOM = 10;
const HANDLE = 10;
const PAD = 24;
const pasos = 50;

if (!isFinite(zoom) || zoom <= 0) zoom = 1;       // ← default 1 (proyectos viejos)
zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));







    let rectW = lienzo_width / zoom;
    let rectH = lienzo_height / zoom;

    function clampZoom(z) {
        return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z));
    }

    let VISUAL_WIDTH = Math.min(560, Math.max(320, (document.getElementById('modal_box_dinamico')?.clientWidth || 560) - 40));
    let VISUAL_HEIGHT = Math.round(VISUAL_WIDTH * (lienzo_height / lienzo_width));

    const contenedor = document.createElement('div');
    contenedor.style.cssText = 'display:flex; flex-direction:column; align-items:center; gap:14px; width:100%;';

    const canvasContainer = document.createElement('div');
    canvasContainer.style.cssText = `
        position:relative;
        width:${VISUAL_WIDTH}px;
        height:${VISUAL_HEIGHT}px;
        overflow:hidden;
        border:2px solid white;
        background:transparent;
        touch-action:none;
    `;

    const canvas = document.createElement('canvas');
    canvas.width = VISUAL_WIDTH;
    canvas.height = VISUAL_HEIGHT;
    canvas.style.cssText = 'position:absolute; left:0; top:0;';
    const ctx = canvas.getContext('2d');
    canvasContainer.appendChild(canvas);

    // === INICIO: Carga del frame de fondo según el keyframe ===
    let fondoBitmap = null;
    const frame_index = boton_id === "keyframe_1"
        ? parseInt(timeToSeconds(posSeg.start) * TARGET_FPS)
        : parseInt(timeToSeconds(posSeg.end) * TARGET_FPS);

    getFrame(frame_index).then(bitmap => {
        fondoBitmap = bitmap;
        if (fondoBitmap === null && frame_index > 0) {
            console.log('fondoBitmap error: null, intentando frame anterior');
            getFrame(frame_index - 1).then(prevBitmap => {
                fondoBitmap = prevBitmap;
                draw();
            });
        } else {
            console.log('fondoBitmap cargado correctamente');
            draw();
        }
    }).catch(err => {
        console.error('Error al obtener el frame:', err);
        draw(); // Dibuja igual con el fondo por defecto si falla la promesa
    });
    // === FIN: Carga del frame de fondo ===

    const rectOverlay = document.createElement('div');
    rectOverlay.style.cssText = `
        position:absolute;
        background:rgba(124,85,230,0.45);
        border:2px solid #7c55e6;
        cursor:move;
        z-index:10;
        touch-action:none;
        box-sizing:border-box;
    `;
    canvasContainer.appendChild(rectOverlay);

    const HANDLE_POS = [
        [0, 0, 'nw-resize'],
        [1, 0, 'ne-resize'],
        [1, 1, 'se-resize'],
        [0, 1, 'sw-resize']
    ];

    const handles = HANDLE_POS.map(function (h) {
        const el = document.createElement('div');
        el.style.cssText = `
            position:absolute;
            width:${HANDLE}px;
            height:${HANDLE}px;
            background:white;
            border:2px solid #7c55e6;
            transform:translate(-50%,-50%);
            cursor:${h[2]};
            z-index:12;
            touch-action:none;
            box-sizing:border-box;
        `;
        canvasContainer.appendChild(el);
        return el;
    });

    const zoomBox = document.createElement('div');
    zoomBox.style.cssText = 'display:flex; gap:10px; align-items:center; width:100%;';

    const zoomLabel = document.createElement('span');
    zoomLabel.textContent = 'Zoom';
    zoomLabel.style.color = 'white';

    const zoomRange = document.createElement('input');
    zoomRange.type = 'range';
    zoomRange.min = String(MIN_ZOOM);
    zoomRange.max = String(MAX_ZOOM);
    zoomRange.step = '0.001';
    zoomRange.value = String(zoom);
    zoomRange.style.flex = '1';

    const zoomText = document.createElement('input');
    zoomText.type = 'text';
    zoomText.readOnly = true;
    zoomText.value = zoom.toFixed(3);
    zoomText.style.cssText = 'width:80px; text-align:center; color:white; background:rgba(65,65,65,.6); border:1px solid rgba(124,85,230,.3); border-radius:6px; padding:6px;';

    zoomBox.appendChild(zoomLabel);
    zoomBox.appendChild(zoomRange);
    zoomBox.appendChild(zoomText);

    contenedor.appendChild(canvasContainer);
    contenedor.appendChild(zoomBox);

    const parent = input_x.parentNode && input_x.parentNode.parentNode && input_x.parentNode.parentNode.parentNode;
    if (parent) parent.insertBefore(contenedor, input_x.parentNode.parentNode);
    else document.getElementById('modal_box_dinamico').appendChild(contenedor);

    function computeView() {
        const needW = Math.max(lienzo_width, rectW) + PAD * 2;
        const needH = Math.max(lienzo_height, rectH) + PAD * 2;
        const scale = Math.min(VISUAL_WIDTH / needW, VISUAL_HEIGHT / needH);
        return {
            scale: scale,
            offX: (VISUAL_WIDTH - lienzo_width * scale) / 2,
            offY: (VISUAL_HEIGHT - lienzo_height * scale) / 2
        };
    }

    let view = computeView();

        function draw() {
        view = computeView();
        ctx.clearRect(0, 0, VISUAL_WIDTH, VISUAL_HEIGHT);
        const sx = view.offX;
        const sy = view.offY;
        const sw = lienzo_width * view.scale;
        const sh = lienzo_height * view.scale;
        
        // === INICIO: Dibujar el frame de fondo si existe ===
        if (fondoBitmap) {
            ctx.drawImage(fondoBitmap, sx, sy, sw, sh);
        } else {
            ctx.fillStyle = 'rgba(80,80,80,0.35)';
            ctx.fillRect(sx, sy, sw, sh);
        }
        // === FIN: Dibujar el frame de fondo ===
        
        ctx.strokeStyle = 'white';
        ctx.lineWidth = 2;
        ctx.strokeRect(sx, sy, sw, sh);
        
        const tl = { x: posX - rectW / 2, y: posY - rectH / 2 };
        const rx = view.offX + tl.x * view.scale;
        const ry = view.offY + tl.y * view.scale;
        const rw = rectW * view.scale;
        const rh = rectH * view.scale;
        
        rectOverlay.style.left = rx + 'px';
        rectOverlay.style.top = ry + 'px';
        rectOverlay.style.width = rw + 'px';
        rectOverlay.style.height = rh + 'px';
        
        HANDLE_POS.forEach(function (h, i) {
            handles[i].style.left = (rx + h[0] * rw) + 'px';
            handles[i].style.top = (ry + h[1] * rh) + 'px';
        });
    }

    function updateInputs() {
        input_x.value = Math.round(posX);
        input_y.value = Math.round(posY);
        zoomText.value = zoom.toFixed(3);
        zoomRange.value = String(zoom);
    }

    function applyZoom(newZoom) {
        zoom = clampZoom(newZoom);
        rectW = lienzo_width / zoom;
        rectH = lienzo_height / zoom;
        draw();
        updateInputs();
    }

    zoomRange.addEventListener('input', function () {
        applyZoom(parseFloat(this.value));
    });

    let dragMode = null;
    let dragStart = null;
    let dragView = null;
    let startPosX = 0, startPosY = 0;
    let startZoom = 1;

    function eventXY(e) {
        if (e.touches && e.touches.length) {
            return { x: e.touches[0].clientX, y: e.touches[0].clientY };
        }
        return { x: e.clientX, y: e.clientY };
    }

    function localXY(e) {
        const p = eventXY(e);
        const r = canvasContainer.getBoundingClientRect();
        return { x: p.x - r.left, y: p.y - r.top };
    }

    function screenToWorld(p) {
        return {
            x: (p.x - dragView.offX) / dragView.scale,
            y: (p.y - dragView.offY) / dragView.scale
        };
    }

    function beginMove(e) {
        dragMode = 'move';
        dragStart = localXY(e);
        dragView = { ...view };
        startPosX = posX;
        startPosY = posY;
        e.preventDefault();
    }

    function beginCorner(e, idx) {
        dragMode = 'corner-' + idx;
        dragStart = localXY(e);
        dragView = { ...view };
        startPosX = posX;
        startPosY = posY;
        startZoom = zoom;
        e.preventDefault();
        e.stopPropagation();
    }

    function onMove(e) {
        if (!dragMode || !dragStart || !dragView) return;

        const p = localXY(e);
        const w = screenToWorld(p);

        if (dragMode === 'move') {
            const s = screenToWorld(dragStart);
            posX = startPosX + (w.x - s.x);
            posY = startPosY + (w.y - s.y);
        } else {
            // Resize simétrico desde cualquier esquina:
            // el centro de la cámara no se mueve; solo cambia zoom.
            const dx = Math.abs(w.x - startPosX);
            let newW = Math.max(lienzo_width / MAX_ZOOM, dx * 2);
            let newZoom = lienzo_width / newW;

            const minW = lienzo_width / MAX_ZOOM;
            const maxW = lienzo_width / MIN_ZOOM;
            newW = Math.min(maxW, Math.max(minW, newW));
            newZoom = clampZoom(lienzo_width / newW);

            zoom = newZoom;
            rectW = lienzo_width / zoom;
            rectH = lienzo_height / zoom;
            posX = startPosX;
            posY = startPosY;
        }

        draw();
        updateInputs();
        if (e.cancelable) e.preventDefault();
    }

    function onEnd() {
        if (!dragMode) return;

        if (dragMode === 'move') {
            const pasoX = lienzo_width / pasos;
            const pasoY = lienzo_height / pasos;
            posX = Math.round(posX / pasoX) * pasoX;
            posY = Math.round(posY / pasoY) * pasoY;
        } else {
            zoom = Math.round(zoom * 1000) / 1000;
            rectW = lienzo_width / zoom;
            rectH = lienzo_height / zoom;
        }

        dragMode = null;
        dragStart = null;
        dragView = null;
        draw();
        updateInputs();
    }

    rectOverlay.addEventListener('mousedown', beginMove);
    rectOverlay.addEventListener('touchstart', beginMove, { passive: false });

    handles.forEach(function (h, i) {
        h.addEventListener('mousedown', function (e) { beginCorner(e, i); });
        h.addEventListener('touchstart', function (e) { beginCorner(e, i); }, { passive: false });
    });

    document.addEventListener('mousemove', onMove);
    document.addEventListener('touchmove', function (e) { if (dragMode) onMove(e); }, { passive: false });
    document.addEventListener('mouseup', onEnd);
    document.addEventListener('touchend', onEnd);
    document.addEventListener('touchcancel', onEnd);

        // ... (todo el código anterior de crearControlCameraPosition2D se mantiene igual) ...

    _activeCameraPositionPanel = {
        seg: posSeg,
        // DOBLE VERIFICACIÓN: Usamos la clase Y el ID del botón que lo invocó
        isEnd: (className === "end_type" || className.includes("end_type") || boton_id === "keyframe_2"),
        getState: function () {
            return {
                x: posX,
                y: posY,
                zoom: Math.round(zoom * 1000) / 1000
            };
        }
    };
    
    draw();
    updateInputs();
}






