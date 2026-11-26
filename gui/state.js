let current_view = "filename";
let box_options = ["Delete_box"];
let timeline_creado = false;
let rewind_forward_activo = false;

let current_scroll_x = 0;
let split_position_global = 0;

let current_view_context = { index_layer: null, filetype: null };

function setViewContext(ctx) {
    current_view_context = ctx || { index_layer: null, filetype: null };
}

function getViewContext() {
    return current_view_context;
}