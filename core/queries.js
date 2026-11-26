function getIntervals(bg_id, property) {
    const result = [];
    for (const grupo of unica_regla.rectangulos) {
        for (const rect of grupo) {
            if (rect.bg_id == bg_id && rect.property == property) result.push([rect.start, rect.end]);
        }
    }
    return result;
}

function ordenarRectList(rect_list, bg_id_orden) {
    if (!Array.isArray(bg_id_orden) || bg_id_orden.length === 0) return;
    const pos = {};
    bg_id_orden.forEach((id, i) => { pos[id] = i; });
    rect_list.sort((a, b) => {
        const pa = pos[a.bg_id];
        const pb = pos[b.bg_id];
        if (pa === undefined && pb === undefined) return 0;
        if (pa === undefined) return 1;
        if (pb === undefined) return -1;
        return pa - pb;
    });
}

function extraerBgIds(lista) { return lista.map(o => Number(o.bg_id)); }

function contarSublistasConFilename() {
    return unica_regla.rectangulos.filter(s =>
        Array.isArray(s) && s.some(o => o && o.property === 'filename')
    ).length;
}

function eliminarSublistasVacias() {
    unica_regla.rectangulos = unica_regla.rectangulos.filter(s => s.length > 0);
}

function getMaxFilenameEnd(options) {
    const opts = options || {};
    const include = opts.include;   // ej. "scene" → solo ese filetype
    const exclude = opts.exclude;   // ej. "scene" → todos menos ese
    if (include && exclude) {
        throw new Error("getMaxFilenameEnd: include y exclude son mutuamente excluyentes");
    }

    let maxEndSeconds = 0;
    for (let i = 0; i < unica_regla.rectangulos.length; i++) {
        const sub = unica_regla.rectangulos[i];
        if (!Array.isArray(sub) || sub.length === 0) continue;

        const subFiletype = sub[0] && sub[0].filetype;      // todos los segmentos de la sublista comparten filetype
        if (include && subFiletype !== include) continue;
        if (exclude && subFiletype === exclude) continue;

        for (let j = 0; j < sub.length; j++) {
            const seg = sub[j];
            if (!seg) continue;
            if (String(seg.property).trim() !== "filename") continue;
            const endSeconds = timeToSeconds(seg.end);
            if (endSeconds > maxEndSeconds) maxEndSeconds = endSeconds;
        }
    }
    return maxEndSeconds;
}

function getMaxFilenameEndTime() {
    return formatearTiempoDecimal(getMaxFilenameEnd());
}

function getMaxEnd() {
    const maxSecs = getMaxFilenameEnd({ include: "scene" });
    if (maxSecs <= 0) return;

    for (const sub of unica_regla.rectangulos) {
        if (!Array.isArray(sub) || sub.length === 0) continue;
        if (sub[0].filetype !== "scene") continue;
        if (sub[0].property !== "filename") continue;
        sub[0].end = formatearTiempoDecimal(maxSecs);
        return formatearTiempoDecimal(maxSecs);
    }
}

function getMaxIndexLayer() {
    let maxIdx = 0;
    for (const sub of unica_regla.rectangulos) {
        if (!Array.isArray(sub) || sub.length === 0) continue;
        if (sub[0].property !== "filename") continue;
        const il = parseInt(sub[0].index_layer);
        if (!isNaN(il) && il > maxIdx) maxIdx = il;
    }
    return maxIdx;
}

function agruparEmpleados(data) {
    const bossKeyword = "filename";
    const result = [];

    function intersecta(s1, e1, s2, e2) {
        return Math.max(timeToSeconds(s1), timeToSeconds(s2)) < Math.min(timeToSeconds(e1), timeToSeconds(e2));
    }

    // 1) Separar bosses y empleados. No depende del orden del array.
    const bosses = [];
    const employees = [];
    for (const sub of data) {
        if (!Array.isArray(sub) || sub.length === 0) continue;
        if (sub[0].property === bossKeyword) bosses.push(sub);
        else                                 employees.push(sub);
    }

    // 2) Para cada boss, sus empleados son los que comparten (index_layer, bg_id).
    //    Eso es identidad estructural, no posición en el array.
    for (const boss of bosses) {
        const bossCopy       = boss.map(d => ({ ...d, filtro_color: [] }));
        const bossLayerIndex = boss[0].index_layer;
        const bossBgId       = boss[0].bg_id;

        const myEmployees = employees.filter(emp =>
            String(emp[0].index_layer) === String(bossLayerIndex) &&
            String(emp[0].bg_id)       === String(bossBgId)
        );

        for (const bossInterval of bossCopy) {
            const overlap = myEmployees.map(emp =>
                emp.filter(ei => intersecta(
                    bossInterval.start, bossInterval.end, ei.start, ei.end
                ))
            );
            const extra = "%(separator)%start_value=" + bossInterval.start_value
                + "&anchor_point=" + bossInterval.anchor_point
                + "&color_rgb=" + bossInterval.color_rgb
                + "&font_name=" + bossInterval.font_name
                + "&start=" + bossInterval.start
                + "&end=" + bossInterval.end;
            bossInterval.filtro_color = JSON.stringify(overlap) + extra;
        }
        result.push(bossCopy);
    }
    return result;
}

function transformList(input) {
    return input.map(sub => sub.map(function (item) {
        const va = unpackVideoAudio(item.video_audio_value);
        return {
            global_start: timeToSeconds(item.start),
            relative_start: timeToSeconds(va.t1),
            duration: parseFloat(va.duration),
            speed: parseFloat(va.speed),
            volume: parseFloat(va.volume),
            filename: item.start_value
        };
    }));
}

function transformList_all_files(input) {
    return input.map(sub => sub.map(function (item) {
        const dur = diffTime(item.start, item.end).toString();
        const va = unpackVideoAudio(item.video_audio_value);
        const relative_start = item.video_audio_value == "" ? "00:00:00" : va.t1;
        return {
            global_start: timeToSeconds(item.start),
            relative_start: timeToSeconds(relative_start),
            duration: parseFloat(dur),
            speed: 1, volume: 100,
            filename: item.start_value,
            filetype: item.filetype
        };
    }));
}

function filtrarSublistasFilename(filtroExtra) {
    const CLAVES = ['start', 'end', 'start_value', 'video_audio_value', 'filetype'];
    return unica_regla.rectangulos
        .filter(s => s.length > 0 && s[0].property === 'filename' && filtroExtra(s))
        .map(s => s.map(d => {
            const n = {};
            CLAVES.forEach(k => { if (k in d) n[k] = d[k]; });
            return n;
        }));
}

function filtrarSublistasPorProperty() {
    return filtrarSublistasFilename(s => s[0].video_audio_value != "");
}
function filtrarSublistasPorProperty_all_files() { return filtrarSublistasFilename(() => true); }
function filtrarSublistasPorProperty_all_files_no_audio() {
    return filtrarSublistasFilename(s => s[0].filetype != "audio");
}

function filtrarSublistasPorPropertyGeneral() {
    getMaxEnd();
    const lista = agruparEmpleados(unica_regla.rectangulos);
    const CLAVES = ['start', 'end', 'filtro_color', 'bg_id'];
    return lista
        .filter(s => s.length > 0 && s[0].property === 'filename' && s[0].filetype != "audio")
        .map(s => s.map(d => {
            const n = {};
            CLAVES.forEach(k => {
                if (k in d) {
                    if (k == "start" || k == "end") n[k] = parseFloat(timeToSeconds(d[k]));
                    else n[k] = d[k];
                }
            });
            return n;
        }));
}

function actualizarSegmentosKeyframes() {
    const KEYS = ["anchor_point", "font_name", "color_rgb", "original_size"];
    const dominantes = {};

    unica_regla.rectangulos.forEach(function (sub) {
        if (!Array.isArray(sub)) return;
        sub.forEach(function (dic) {
            if (!dic || dic.property !== "filename") return;
            const id = Number(dic.bg_id);
            dominantes[id] = {};
            KEYS.forEach(k => { if (k in dic) dominantes[id][k] = dic[k]; });
        });
    });

    unica_regla.rectangulos.forEach(function (sub) {
        if (!Array.isArray(sub)) return;
        sub.forEach(function (dic) {
            if (!dic || dic.property === "filename") return;
            const id = Number(dic.bg_id);
            if (!dominantes[id]) return;

            // 1. Propagar campos directos (anchor_point, font_name, color_rgb, original_size)
            Object.keys(dominantes[id]).forEach(k => { dic[k] = dominantes[id][k]; });

            // 2. Regenerar el JSON de start_value si contiene font_color o font_name
            if (dic.start_value && typeof dic.start_value === "string" && dic.start_value.startsWith("{")) {
                try {
                    const parsed = JSON.parse(dic.start_value);
                    if (parsed && typeof parsed === "object" &&
                        (parsed.font_color !== undefined || parsed.font_name !== undefined)) {
                        if (dominantes[id].color_rgb !== undefined) parsed.font_color = dominantes[id].color_rgb;
                        if (dominantes[id].font_name !== undefined) parsed.font_name = dominantes[id].font_name;
                        dic.start_value = JSON.stringify(parsed);
                    }
                } catch (e) {
                    // start_value no es JSON válido, se respeta tal cual
                }
            }
        });
    });
}


const LAYER_NAME_PREFIX = "Layer_";

// Layer_0 queda reservado para la scene, el primer layer normal es Layer_1.
// Mira todos los nombres existentes (también los antiguos Timeline_N, para no
// chocar con proyectos ya creados) y devuelve el siguiente libre.
function getNextLayerName() {
    let max = 0;
    for (const sub of unica_regla.rectangulos) {
        if (!Array.isArray(sub)) continue;
        for (const seg of sub) {
            if (!seg || typeof seg.layer_name !== "string") continue;
            const m = /^(?:Layer|Timeline)_(\d+)$/i.exec(seg.layer_name);
            if (m) max = Math.max(max, parseInt(m[1], 10));
        }
    }
    return LAYER_NAME_PREFIX + (max + 1);
}
