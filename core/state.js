// =============================================================
// core/state.js
// =============================================================

const unica_regla = { rectangulos: [] };

// Resolución del proyecto. Es estado del MODELO.
let resolution_scene = "1920x1080";

function setResolutionScene(w, h) {
    resolution_scene = w + "x" + h;
}

const CLAVES_SERVIDOR = [
    "bg_id", "layer_name", "index_layer", "property", "filetype",
    "start", "end", "start_value", "end_value",
    "video_audio_value", "color_rgb", "anchor_point", "font_name",
    "original_size"
];

let globalBuffer = new Uint8Array(0);
let globalAudioBuffer = new Uint8Array(0);
let item_types = { "image": [], "video": [], "audio": [] };

let PASO_TIEMPO = 0.1;//cada marcador de la regla aumenta 0.1 segundos, desde el gui se puede modificar

function setPasoTiempo(nuevoPaso) {
    if (typeof nuevoPaso === "number" && nuevoPaso > 0) PASO_TIEMPO = nuevoPaso;
}