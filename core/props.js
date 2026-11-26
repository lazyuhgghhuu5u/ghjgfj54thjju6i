
function tplCameraPosition(ctx) { return ctx.cx + "," + ctx.cy + ",1"; }
function tplPosition(ctx) {
    if (ctx.original_size === "empty") return ctx.cx + "," + ctx.cy + ",0";
    return ctx.cx + "," + ctx.cy + ",0," + ctx.original_size;
}

const VISUAL_PROPS = {
    position: [tplPosition, tplPosition],
    scale: ["1", "1"],
    rotation: ["0", "0"],
    opacity: ["255", "255"],
    ai_plugin: ["", ""],
    ai_plugin_2: ["", ""],
    ai_plugin_3: ["", ""],
    ai_plugin_4: ["", ""]
};

const PROPS_POR_FILETYPE = {
    scene: {
        camera_position: [tplCameraPosition, tplCameraPosition],
        camera_rotation: ["0", "0"],
        camera_plugin:   ["", ""],
        camera_plugin_2: ["", ""],
        camera_plugin_3: ["", ""],
        camera_plugin_4: ["", ""]
    },
    image: VISUAL_PROPS,
    video: VISUAL_PROPS,
    text: VISUAL_PROPS,
    audio: {},
    null_object: VISUAL_PROPS,
    adjustment_layer: VISUAL_PROPS
};

function resolverPropValor(valor, ctx) {
    return typeof valor === "function" ? valor(ctx) : valor;
}