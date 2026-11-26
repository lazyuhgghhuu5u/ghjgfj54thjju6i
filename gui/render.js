const MINUTOS_TOTALES = 10;
const VALOR_SEGMENTO = 0.2;
const CALIBRACION = 4;
const PASO_DELTA = 1.0 / VALOR_SEGMENTO;
const SEGMENTO_BASE = 20;
const SEGMENTO = SEGMENTO_BASE * CALIBRACION;
const TOTAL_PUNTOS = MINUTOS_TOTALES * PASO_DELTA * 60;
const ALTURA_REGLA = 50;
const PADDING = 40;
const GRID = SEGMENTO * (2 / CALIBRACION);
let ANCHO_VENTANA_VIRTUAL = window.innerWidth;

let contenedor = document.getElementById('contenedor');
let scrollWrapper = document.querySelector('.scroll-wrapper');
let offsetVirtual = 0;
let marcadoresEnDOM = new Map();
let labelsEnDOM = new Map();
let todosLosMarcadores = [];
let todosLosLabels = [];

const _uiMetadata = new WeakMap();
function attachUI(seg, uiData) { if (seg) _uiMetadata.set(seg, uiData); }
function getUI(seg) { return seg ? _uiMetadata.get(seg) : null; }
function clearUIMetadata() {
    unica_regla.rectangulos.forEach(function (sub) {
        if (!sub) return;
        sub.forEach(function (seg) { if (seg) _uiMetadata.delete(seg); });
    });
}

function colorPorFiletype(filetype) {
    if (filetype === "image") return "rgb(195,136,35)";
    if (filetype === "video") return "rgb(1, 140, 96)";
    if (filetype === "audio") return "rgb(7, 74, 145)";
    if (filetype === "text")  return "#7c55e6";
    if (filetype === "scene") return "#7c55e6";
    if (filetype === "null_object")       return "rgb(120, 120, 120)";
    if (filetype === "adjustment_layer")  return "rgb(214, 100, 50)";
    return "rgb(189,32,41)";
}

function limpiarContenedor(elemento) {
    if (!elemento) return;
    while (elemento.firstChild) elemento.removeChild(elemento.firstChild);
}

function crearRectangulo(datos, indice, index_global_row, visual_row_index) {
    const yRegla = visual_row_index * ALTURA_REGLA + ALTURA_REGLA / 2;
    const segundosInicio = timeToSeconds(datos.start);
    const segundosFin = timeToSeconds(datos.end);
    const posicion = PADDING + (segundosInicio / VALOR_SEGMENTO) * SEGMENTO;
    const ancho = ((segundosFin - segundosInicio) / VALOR_SEGMENTO) * SEGMENTO;
    const colorRect = colorPorFiletype(datos.filetype);

    const rect = document.createElement('div');
    rect.classList.add('rectangulo-caja');
    rect.style.left = `${posicion - offsetVirtual}px`;
    rect.style.top = `${yRegla}px`;
    rect.style.width = `${ancho}px`;
    rect.style.backgroundColor = colorRect;
    rect.style.display = "flex";
    rect.style.flexDirection = "column";
    rect.style.justifyContent = "flex-start";
    rect.style.boxSizing = "border-box";
    rect.style.position = "absolute";

    let nombreVisible = "";
if (current_view == "filename") {
    nombreVisible = datos.layer_name + " - " + datos.start_value;
    if (datos.filetype == "text") nombreVisible = datos.layer_name;
    if (datos.filetype == "null_object" || datos.filetype == "adjustment_layer") {
        nombreVisible = datos.layer_name;
    }
} else {
    let propName = datos.property.replace("ai_plugin", "plugin");
    nombreVisible = datos.layer_name + " - " + propName;
    if (propName == "ratio") nombreVisible = datos.layer_name + " - custom size";
}

    const labelTop = document.createElement('span');
    labelTop.textContent = nombreVisible;
    labelTop.style.color = "rgb(255,255,255)";
    labelTop.style.fontSize = "14px";
    labelTop.style.fontWeight = "normal";
    labelTop.style.marginTop = "4px";
    labelTop.style.marginLeft = "16px";
    labelTop.style.whiteSpace = "nowrap";
    labelTop.style.overflow = "hidden";
    labelTop.style.textOverflow = "ellipsis";
    labelTop.style.pointerEvents = "none";
    labelTop.style.userSelect = "none";
    rect.appendChild(labelTop);

    if (datos.filetype == "text" || datos.filetype == "image" || datos.filetype == "video"
    || datos.filetype == "null_object" || datos.filetype == "adjustment_layer") {
        const labelBottom = document.createElement('span');
        let valores = "";
        if (datos.property != "filename") {
            valores = "(" + datos.start_value + ")";
            if (datos.end_value != "") valores = "(" + datos.start_value + ")  (" + datos.end_value + ")";
            if (datos.property.startsWith("ai_plugin") && datos.start_value != "") {
                const parsed = JSON.parse(datos.start_value);
                if (parsed.function_name) valores = parsed.function_name;
            }
        }
        if (datos.property == "filename" && datos.filetype == "text") {
            valores = datos.start_value;
            if (valores == "/%(empty)%/") valores = "";
            if (valores != "") valores = lineBreaksToSpaces(HexToString(valores));
        }
        labelBottom.textContent = valores;
        labelBottom.style.color = "rgb(255,255,255)";
        labelBottom.style.fontSize = "14px";
        labelBottom.style.fontWeight = "normal";
        labelBottom.style.marginTop = "2px";
        labelBottom.style.marginLeft = "16px";
        labelBottom.style.whiteSpace = "nowrap";
        labelBottom.style.overflow = "hidden";
        labelBottom.style.textOverflow = "ellipsis";
        labelBottom.style.pointerEvents = "none";
        labelBottom.style.userSelect = "none";
        rect.appendChild(labelBottom);
    }

    rect.style.borderLeft = '1px solid rgb(35, 45, 50)';
    rect.style.borderRight = '1px solid rgb(35, 45, 50)';

    rect.dataset.bg_id = datos.bg_id;
    rect.dataset.layer_name = datos.layer_name;
    rect.dataset.indice = indice;
    rect.dataset.property = datos.property;
    rect.dataset.filetype = datos.filetype;
    rect.dataset.index_layer = datos.index_layer;
    rect.dataset.index_global_row = index_global_row;
    rect.dataset.xReal = posicion;
    rect.dataset.yReal = ALTURA_REGLA * visual_row_index;
    rect.dataset.widthReal = ancho;
    rect.dataset.start = datos.start;
    rect.dataset.end = datos.end;
    rect.dataset.start_value = datos.start_value;
    rect.dataset.end_value = datos.end_value;
    rect.dataset.video_audio_value = datos.video_audio_value;
    rect.dataset.color = colorRect;
    rect.dataset.anchor_point = datos.anchor_point;
    rect.dataset.color_rgb = datos.color_rgb;
    rect.dataset.font_name = datos.font_name;
    rect.dataset.original_size = datos.original_size;

    const extremoIzq = document.createElement('div');
    extremoIzq.classList.add('extremo-blanco', 'izquierdo');
    extremoIzq.style.display = 'none';
    rect.appendChild(extremoIzq);
    const extremoDer = document.createElement('div');
    extremoDer.classList.add('extremo-blanco', 'derecho');
    extremoDer.style.display = 'none';
    rect.appendChild(extremoDer);

    contenedor.appendChild(rect);

    attachUI(datos, {
        elemento: rect,
        posicion: posicion,
        ancho: ancho,
        posicion_y: ALTURA_REGLA * visual_row_index
    });

    if (selected_rect
        && indice == parseInt(selected_rect.dataset.indice)
        && datos.property == selected_rect.dataset.property
        && datos.bg_id == selected_rect.dataset.bg_id) {
        seleccionarRectangulo(rect);
    }

    rect.addEventListener('mousedown', manejarMousedownRect(rect));
    rect.addEventListener('touchstart', manejarTouchstartRect(rect), { passive: false });
    rect.addEventListener('click', manejarClickRect(rect));

    if ((datos.filetype === "video" || datos.filetype === "audio") && datos.property === "filename") {
        return;
    }

    extremoIzq.addEventListener('mousedown', function (e) { iniciarRedimension(e, rect, 'izquierdo'); });
    extremoDer.addEventListener('mousedown', function (e) { iniciarRedimension(e, rect, 'derecho'); });
    extremoIzq.addEventListener('touchstart', function (e) { iniciarRedimensionTouch(e, rect, 'izquierdo'); });
    extremoDer.addEventListener('touchstart', function (e) { iniciarRedimensionTouch(e, rect, 'derecho'); });
}

function reconstruirFilaVisual(index_global_row) {
    const sublist = unica_regla.rectangulos[index_global_row];
    if (!Array.isArray(sublist) || sublist.length === 0) return;

    let visual_row = -1;
    for (const seg of sublist) {
        const ui = getUI(seg);
        if (ui) { visual_row = Math.round(ui.posicion_y / ALTURA_REGLA); break; }
    }
    if (visual_row < 0) return;

    sublist.forEach(function (seg) {
        const ui = getUI(seg);
        if (ui && ui.elemento) ui.elemento.remove();
        _uiMetadata.delete(seg);
    });
    sublist.forEach(function (datos, indice) {
        crearRectangulo(datos, indice, index_global_row, visual_row);
    });
}

function actualizarPosicionesVisuales() {
    unica_regla.rectangulos.forEach(function (sub) {
        if (!sub) return;
        sub.forEach(function (seg) {
            const ui = getUI(seg);
            if (!ui || !ui.elemento) return;
            ui.elemento.style.left = `${ui.posicion - offsetVirtual}px`;
            ui.elemento.style.width = `${ui.ancho}px`;
        });
    });
}

function renderizarElementosVisibles() {
    const scrollLeft = scrollWrapper.scrollLeft;
    const anchoReal = PADDING + TOTAL_PUNTOS * SEGMENTO + PADDING;
    offsetVirtual = Math.max(0, scrollLeft);
    if (offsetVirtual + ANCHO_VENTANA_VIRTUAL > anchoReal) {
        offsetVirtual = Math.max(0, anchoReal - ANCHO_VENTANA_VIRTUAL);
    }
    contenedor.style.transform = `translateX(${offsetVirtual}px)`;

    const minX = offsetVirtual;
    const maxX = offsetVirtual + ANCHO_VENTANA_VIRTUAL;
    const marcadoresVisibles = new Set();
    const labelsVisibles = new Set();
    const marcadores_fijos = document.getElementById('marcadores_fijos');

    todosLosMarcadores.forEach(function (data, index) {
        if (data.x < minX || data.x > maxX) return;
        const puntos_segundo = 5 * 0.5 * CALIBRACION;
        if (index % puntos_segundo === 0) {
            if (marcadoresEnDOM.has(index)) {
                marcadoresEnDOM.get(index).remove();
                marcadoresEnDOM.delete(index);
            }
            return;
        }
        marcadoresVisibles.add(index);
        if (!marcadoresEnDOM.has(index)) {
            const diametro = 4;
            const m = document.createElement('div');
            m.classList.add('indice-marcador');
            m.textContent = Math.floor(index % puntos_segundo);
            m.style.position = "absolute";
            m.style.fontSize = "12px";
            m.style.color = "white";
            m.style.whiteSpace = "nowrap";
            m.style.top = `${(ALTURA_REGLA * 0.5 / 3) - diametro / 2}px`;
            m.style.left = `${data.x - offsetVirtual - diametro / 2}px`;
            marcadores_fijos.appendChild(m);
            marcadoresEnDOM.set(index, m);
        } else {
            marcadoresEnDOM.get(index).style.left = `${data.x - offsetVirtual - 1.5}px`;
        }
    });

    todosLosLabels.forEach(function (data, index) {
        if (data.x >= minX && data.x <= maxX) {
            labelsVisibles.add(index);
            if (!labelsEnDOM.has(index)) {
                const lbl = document.createElement('div');
                lbl.classList.add('label-medicion');
                lbl.textContent = data.texto;
                lbl.style.top = `${data.top}px`;
                lbl.style.left = `${data.x - offsetVirtual}px`;
                marcadores_fijos.appendChild(lbl);
                labelsEnDOM.set(index, lbl);
            } else {
                labelsEnDOM.get(index).style.left = `${data.x - offsetVirtual}px`;
            }
        }
    });

    marcadoresEnDOM.forEach(function (el, index) {
        if (!marcadoresVisibles.has(index)) { el.remove(); marcadoresEnDOM.delete(index); }
    });
    labelsEnDOM.forEach(function (el, index) {
        if (!labelsVisibles.has(index)) { el.remove(); labelsEnDOM.delete(index); }
    });

    actualizarPosicionesVisuales();
}

function ajustarScrollWrapper() {
    const anchoReal = PADDING + TOTAL_PUNTOS * SEGMENTO + PADDING;
    const sc = document.createElement('div');
    sc.style.width = `${anchoReal}px`;
    sc.style.height = '1px';
    sc.style.position = 'absolute';
    sc.style.top = '0';
    sc.style.left = '0';
    sc.style.pointerEvents = 'none';
    contenedor.appendChild(sc);
}

function cmToPx(cm) {
    const sigma = 2 / CALIBRACION;
    const pasos = redondearAPaso(cm / (VALOR_SEGMENTO * sigma));
    return pasos * (SEGMENTO * sigma);
}

function setRulerPosition(cm) {
    scrollWrapper.scrollLeft = cmToPx(cm);
}

const time_inicial = formatearTiempoDecimal(24);
console.log("time_inicial: ", time_inicial);

function crearPseudoRegla() {
    const alturaPseudo = ALTURA_REGLA * 0.5;
    for (let i = 0; i <= TOTAL_PUNTOS; i++) {
        const x = PADDING + i * SEGMENTO * (2.0 / CALIBRACION);
        todosLosMarcadores.push({ x: x, top: 0 });
        const puntos_segundo = 5 * 0.5 * CALIBRACION;
        if (i % puntos_segundo === 0) {
            todosLosLabels.push({ x: x, top: alturaPseudo / 3 - 4, texto: formatearTiempoRegla(i / puntos_segundo) });
        }
    }
}

function crearRegla() {
    if (current_view == "filename") return;
    if (current_view == "scene")    return;

    const dic_local = {
        "scene": ["camera_position", "camera_rotation", "camera_plugin",
                  "camera_plugin_2", "camera_plugin_3", "camera_plugin_4"],
        "image": ["position", "scale", "rotation", "opacity"],
        "video": ["position", "scale", "rotation", "opacity"],
        "audio": [],
        "text":  ["position", "scale", "rotation", "opacity"],
        "null_object":      ["position", "scale", "rotation", "opacity"],
        "adjustment_layer": ["position", "scale", "rotation", "opacity"]
    };

    // ¿Qué filtra esta vista?
    let index_layer = -1;
    let aiFilter = null;         // null = todos, "only" = solo ai_plugin, "none" = excluir ai_plugin
    let sceneMode = false;
    let propertyView = null;     // vista individual: "position", "scale", ...
    const ctx = getViewContext();

    if (current_view == "group" && ctx && ctx.index_layer !== null && ctx.index_layer !== undefined) {
        index_layer = ctx.index_layer;
        aiFilter = "none";
    } else if (current_view == "scene") {
        index_layer = 0;
        sceneMode = true;
        aiFilter = "none";
    } else if (current_view == "view_plugin" && ctx && ctx.index_layer !== null && ctx.index_layer !== undefined) {
        index_layer = ctx.index_layer;
        aiFilter = "only";
    } else if (current_view == "view_mask" && ctx && ctx.index_layer !== null && ctx.index_layer !== undefined) {
        index_layer = ctx.index_layer;
    } else {
        propertyView = current_view;
    }

    // ── CÁLCULO DE FILAS ──
    // veces = nº de sublistas de property que construirVista* va a pintar en esta vista.
    // Se cuenta sobre el modelo real, no sobre dic_local.
    let veces;
    if (propertyView !== null) {
        veces = 1;
    } else {
        const propsSet = new Set();
        for (const sub of unica_regla.rectangulos) {
            if (!Array.isArray(sub) || sub.length === 0) continue;
            const prop = sub[0].property;
            if (prop === "filename") continue;
            const isAi = prop.startsWith("ai_plugin");
            if (aiFilter === "only" && !isAi) continue;
            if (aiFilter === "none" && isAi) continue;
            if (sceneMode) {
                if (String(sub[0].index_layer) !== "0") continue;
            } else {
                if (String(sub[0].index_layer) !== String(index_layer)) continue;
            }
            propsSet.add(prop);
        }
        veces = propsSet.size;
        if (veces === 0) veces = 1;
    }

    // ── SETUP CONTENEDOR ── (sin cambios)
    contenedor.innerHTML = '';
    const offsetY = 0;
    contenedor.style.width = `${ANCHO_VENTANA_VIRTUAL}px`;
    contenedor.style.boxSizing = 'border-box';
    contenedor.style.position = "relative";
    contenedor.style.overflow = 'visible';

    const scrollLeft = scrollWrapper.scrollLeft;
    const anchoReal = PADDING + TOTAL_PUNTOS * SEGMENTO + PADDING;
    const newOffset = Math.max(0, scrollLeft);
    const finalOffset = (newOffset + ANCHO_VENTANA_VIRTUAL > anchoReal)
        ? Math.max(0, anchoReal - ANCHO_VENTANA_VIRTUAL)
        : newOffset;

    // ── PINTAR SOMBRAS ──
    // rowIndex avanza UNA vez por fila de property, no por clip.
    let rowIndex = 0;
    for (let i = 0; i < unica_regla.rectangulos.length; i++) {
        const sub = unica_regla.rectangulos[i];
        if (!sub || sub.length === 0) continue;
        if (sub[0].property !== "filename") continue;
        if (sub[0].filetype == "audio") continue;

        if (propertyView !== null) {
            if (!dic_local[sub[0].filetype] || !dic_local[sub[0].filetype].includes(propertyView)) continue;
        } else {
            if (String(sub[0].index_layer) !== String(index_layer)) continue;
        }

        for (let iter = 0; iter < veces; iter++) {
            const top = Math.floor(offsetY + rowIndex * ALTURA_REGLA);
            sub.forEach(function (seg) {
                const xS = timeToX(seg.start);
                const xE = timeToX(seg.end);
                if (xE <= xS) return;
                const f = document.createElement('div');
                f.classList.add('segmento-regla');
                f.style.position = 'absolute';
                f.style.top = `${top + 4}px`;
                f.style.left = `${xS - finalOffset}px`;
                f.style.width = `${xE - xS}px`;
                f.style.height = `${ALTURA_REGLA - 7}px`;
                f.style.backgroundColor = 'rgba(200, 200, 200, 0.2)';
                f.style.borderRadius = "8px";
                f.style.zIndex = '0';
                f.dataset.xReal = xS;
                contenedor.appendChild(f);
            });
            rowIndex++;
        }
    }
}






