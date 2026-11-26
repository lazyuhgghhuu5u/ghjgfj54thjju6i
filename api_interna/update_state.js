// =============================================================
// api_interna/update_state.js
//
// should_update default = true. Solo retorna sin hacer nada si
// explícitamente se pasa false (equivalente al viejo !timeline_creado).
// =============================================================

function update_state(all_json, options) {
    const opts = options || {};
    if (opts.should_update === false) return;

    const nuevo_estado = filtrarSublistasPorPropertyGeneral();
    const nuevos_valores = obtenerValoresPendientesDePintar(estado_actual, nuevo_estado);
console.log("nuevos_valores:",nuevos_valores);
if (nuevos_valores.length==0) return;

    add_valores_pendientes(nuevos_valores);

    for (let i = 0; i < valores_pendientes_editar.length; i++) {
        const valor = parseFloat(valores_pendientes_editar[i]);
        valores_pendientes_editar[i] = String(Math.floor(valor));
    }

    if (valores_pendientes_editar.length === 0) {
        emit("persist-progress", { fraction: -1 });
    }

    estado_actual = nuevo_estado;
console.log("all_json.length:",all_json.length);
    if (all_json.length > 0) {
        const json_render = get_json_render(valores_pendientes_editar);
        all_json.push(json_render);
        emit("persist-progress", { fraction: 0.95 / parseFloat(valores_pendientes_editar.length) });
        send_updates_edit_data(all_json);
        send_current_state();
    }
}