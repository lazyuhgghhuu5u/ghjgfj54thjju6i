let selected_rect;

function seleccionarRectangulo(rect) {
    if (selected_rect) {
        apply_rounded_corners(selected_rect);
        hide_rect_extrems(selected_rect);
        if (selected_rect.dataset.color) selected_rect.style.background = selected_rect.dataset.color;
    }

    selected_rect = rect;
    if (selected_rect) remove_rounded_corners(selected_rect);
    show_rect_extrems(rect);
    rect.style.background = "#5bd966";

    box_options = ["Delete_file", "Add_file", "Clone", "Settings", "Split", "Add_keyframes", "ai_plugin_btn"];
    if (rect.dataset.property != "filename") {
        box_options = ["Delete_box", "Add_box", "keyframe_1", "keyframe_2"];
        if (rect.dataset.property.startsWith("ai_plugin") || rect.dataset.property.startsWith("camera_plugin")) {
    		box_options = ["Delete_box", "Add_box", "Select_plugin"];
	}
    } else {
        if (rect.dataset.filetype == "image") {
            if (!loaded_project) {
                box_options = ["Delete_file", "Add_file", "Clone", "Split", "Add_keyframes", "Anchor_point", "ai_plugin_btn"];
            } else {
                box_options = ["Delete_file", "Add_file", "Clone", "Split", "Add_keyframes", "ai_plugin_btn"];
            }
        }
        if (rect.dataset.filetype == "text") {
            box_options = ["Delete_file", "Add_box", "Clone", "Text_input", "Split", "Add_keyframes", "ai_plugin_btn"];
        }
        if (rect.dataset.filetype == "audio") {
            box_options = ["Delete_file", "Add_file", "Clone", "Settings", "Split"];
        }
	if (rect.dataset.filetype == "null_object" || rect.dataset.filetype == "adjustment_layer") {
    		box_options = ["Delete_file", "Add_box", "Clone", "Split", "Add_keyframes", "ai_plugin_btn"];
	}
    }

    const emptyBlockContainer = document.querySelector('.empty-block-container');
    const generalMain = document.querySelector('.general-main');

    if (window.innerWidth > 1000) {
        emptyBlockContainer.style.height = `calc(49vh - ${65}px)`;
    } else if (generalMain) {
        const alturaGeneralMain = generalMain.offsetHeight;
        const alturaViewport = window.innerHeight;
        emptyBlockContainer.style.height = `calc(${alturaViewport}px - 65px - ${alturaGeneralMain}px)`;
    }

    document.getElementById('segment_options').style.display = "flex";
    document.getElementById('botones-alineados').style.display = "flex";
    generarBotones(box_options);
}

function clearSelection() {
    hide_rect_extrems(selected_rect);

    if (selected_rect) {
        apply_rounded_corners(selected_rect);
        if (selected_rect.dataset.color) selected_rect.style.background = selected_rect.dataset.color;
    }

    document.getElementById('botones-alineados').style.display = "none";
    document.getElementById('segment_options').style.display = "none";

    const emptyBlockContainer = document.querySelector('.empty-block-container');
    const generalMain = document.querySelector('.general-main');

    if (window.innerWidth > 1000) {
        emptyBlockContainer.style.height = `calc(49vh)`;
    } else if (generalMain) {
        const alturaGeneralMain = generalMain.offsetHeight;
        const alturaViewport = window.innerHeight;
        emptyBlockContainer.style.height = `calc(${alturaViewport}px - ${alturaGeneralMain}px)`;
    }

    selected_rect = null;
}
/*
function manejarMousedownRect(rect) {
    return function (e) {
        e.preventDefault();
        if (e.button !== 0) return;
        if (!e.target.classList.contains('extremo-blanco')) {
            seleccionarRectangulo(rect);
            show_rect_extrems(rect);
        }
        let arrastrando = false;
        function onMouseMove() {
            if (!arrastrando) { arrastrando = true; iniciarArrastre(e, rect); }
        }
        function onMouseUp() {
            arrastrando = false;
            finalizarArrastre();
            window.removeEventListener('mousemove', onMouseMove);
            window.removeEventListener('mouseup', onMouseUp);
        }
        window.addEventListener('mousemove', onMouseMove);
        window.addEventListener('mouseup', onMouseUp);
    };
}
*/
//claude
function manejarMousedownRect(rect) {
    return function (e) {
        e.preventDefault();
        if (e.button !== 0) return;
        if (!e.target.classList.contains('extremo-blanco')) {
            seleccionarRectangulo(rect);
            show_rect_extrems(rect);
        }
        let modo = null; // "layer" | "horizontal"
        function onMouseMove(ev) {
            if (modo === "layer") { moverArrastreLayer(ev); return; }
            if (modo) return;
            const dx = ev.clientX - e.clientX, dy = ev.clientY - e.clientY;
            if (Math.abs(dx) < 4 && Math.abs(dy) < 4) return;
            if (Math.abs(dy) > Math.abs(dx) && puedeMoverLayer(rect, e) && iniciarArrastreLayer(e, rect)) {
                modo = "layer";
                moverArrastreLayer(ev);
                return;
            }
            modo = "horizontal";
            iniciarArrastre(e, rect);
        }
        function onMouseUp() {
            if (modo === "layer") finalizarArrastreLayer();
            else finalizarArrastre();
            window.removeEventListener('mousemove', onMouseMove);
            window.removeEventListener('mouseup', onMouseUp);
        }
        window.addEventListener('mousemove', onMouseMove);
        window.addEventListener('mouseup', onMouseUp);
    };
}


function manejarTouchstartRect(rect) {
    return function (e) {
        if (e.cancelable) e.preventDefault();
        if (!e.target.classList.contains('extremo-blanco')) {
            seleccionarRectangulo(rect);
            show_rect_extrems(rect);
        }
        iniciarArrastreTouch(e, rect);
    };
}

function manejarClickRect(rect) {
    return function (e) {
        if (e.button !== 0) return;
        if (!arrastreActivo && !redimensionActiva) seleccionarRectangulo(rect);
    };
}