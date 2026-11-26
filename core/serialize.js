function serializarSegmento(seg, index_global_row) {
    const out = {
        "bg_id": seg.bg_id,
        "item_name": seg.layer_name,
        "index_item": seg.index_layer,
        "layer_order": seg.index_layer,
        "property": seg.property,
        "filetype": seg.filetype,
        "start": seg.start,
        "end": seg.end,
        "start_value": seg.start_value,
        "end_value": seg.end_value,
        "video_audio_value": seg.video_audio_value,
        "color_rgb": seg.color_rgb,
        "anchor_point": seg.anchor_point,
        "font_name": seg.font_name,
        "original_size": seg.original_size
    };
    if (index_global_row !== undefined) out.index_global_row = index_global_row;
    return out;
}

function extraerListasComoString(dic, claves, separator) {
    const out = [];
    for (const clave of claves) if (Array.isArray(dic[clave])) out.push(...dic[clave]);
    return out.join(separator);
}

function get_json_render(seconds_to_edit_str) {
    globalAudioBuffer = new Uint8Array(0);
    const seconds_to_edit = seconds_to_edit_str.join("-");
    const items_with_audio = extraerListasComoString(item_types, ["video", "audio"], "/separator/");
    return {
        "service": "update_video",
        "itemName": "random",
        "property": "filename",
        "params": "empty",
        "items_with_audio": items_with_audio,
        "seconds_to_edit": seconds_to_edit
    };
}