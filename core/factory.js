function construirDicSegmentoFilename(o) {
    return {
        bg_id: o.bg_id,
        layer_name: o.layer_name,
        index_layer: Number(o.index_layer),
        property: "filename",
        filetype: o.filetype,
        start: o.start,
        end: o.end,
        start_value: o.start_value,
        end_value: "",
        video_audio_value: o.video_audio_value,
        anchor_point: "0.5,0.5",
        color_rgb: "0,0,0",
        font_name: "montserrat.ttf",
        original_size: o.original_size
    };
}

function calcularTiemposSegmento(start_time, filetype, duracion) {
    let end_time, va = "";
    if (filetype == "video" || filetype == "audio") {
        end_time = sumarTiempo(start_time, duracion);
        va = packVideoAudio({ t1: "00:00:00", duration: duracion, speed: 1, volume: 100, end: end_time });
    } else {
        end_time = sumarTiempo(start_time, 1);
    }
    return { end_time, video_audio_value: va };
}

function expandDicInput(dic_input, original_size) {
    const filetype = dic_input.filetype;
    const props = PROPS_POR_FILETYPE[filetype];
    if (!props) { unica_regla.rectangulos.push([dic_input]); return unica_regla.rectangulos; }

    unica_regla.rectangulos.push([dic_input]);

    const cx = String(parseInt(resolution_scene.split("x")[0]) / 2);
    const cy = String(parseInt(resolution_scene.split("x")[1]) / 2);
    const ctx = { cx, cy, original_size };

    Object.keys(props).forEach(function (prop) {
        const [startTpl, endTpl] = props[prop];
        const newDic = { ...dic_input };
        newDic.property = prop;
        newDic.start_value = resolverPropValor(startTpl, ctx);
        newDic.end_value = resolverPropValor(endTpl, ctx);
        unica_regla.rectangulos.push([newDic]);
    });
    return unica_regla.rectangulos;
}


function addPropertyInTheSameRow(dic_input, index_global_row_input) {
    const filetype = dic_input.filetype;
    const props = PROPS_POR_FILETYPE[filetype];
    if (!props) return unica_regla.rectangulos;

    Object.keys(props).forEach(function (prop) {
        // Buscar la sublista que contiene ESTA property y pertenece a ESTE layer.
        // No asume posición, no asume contigüidad, no asume orden.
        const target = unica_regla.rectangulos.find(sub =>
            Array.isArray(sub) && sub.length > 0 &&
            sub[0].property === prop &&
            String(sub[0].index_layer) === String(dic_input.index_layer)
        );
        if (!target || target.length === 0) return;

        const newDic = { ...dic_input };
        newDic.property = prop;

        let newEndValue = target[target.length - 1].end_value;
        if (prop == "position") {
            const p = unpackPosition(newEndValue);
            newEndValue = p.x + "," + p.y + ",0,-1,-1";
        }
        newDic.start_value = newEndValue;
        newDic.end_value = newEndValue;
        target.push(newDic);
    });
    return unica_regla.rectangulos;
}