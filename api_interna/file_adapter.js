// =============================================================
// api_interna/file_adapter.js
// =============================================================

const ACCEPT_POR_TIPO = { image: 'image/*', video: 'video/*', audio: 'audio/*', text: 'text/*' };

// Diálogo de selección. Devuelve File[] o null si se cancela.
function elegirArchivos(tipo, multiple) {
    return new Promise(function (resolve, reject) {
        const accept = ACCEPT_POR_TIPO[tipo];
        if (!accept) { reject('Tipo no soportado'); return; }
        const input = document.createElement('input');
        input.type = 'file';
        input.multiple = !!multiple;
        input.accept = accept;
        input.onchange = function () { resolve(input.files.length ? Array.from(input.files) : null); };
        input.oncancel = function () { resolve(null); };
        input.click();
    });
}

// Un solo elemento <video>/<audio> da duración y dimensiones.
// Devuelve { dur, w, h, url } o null si no se puede leer.
function leerMediaMetadatos(file, tipo) {
    return new Promise(function (resolve) {
        const url = URL.createObjectURL(file);
        const el = document.createElement(tipo);
        el.preload = "metadata";
        el.muted = true;
        el.src = url;
        el.onerror = function () { URL.revokeObjectURL(url); resolve(null); };
        el.onloadedmetadata = function () {
            const w = el.videoWidth, h = el.videoHeight;
            if (Number.isFinite(el.duration) && el.duration > 0) {
                resolve({ dur: el.duration, w: w, h: h, url: url });
                return;
            }
            // Duración infinita (p. ej. webm): salto al final para obtener la real
            el.ontimeupdate = function () {
                el.ontimeupdate = null;
                const d = el.duration;
                el.currentTime = 0;
                resolve({ dur: d, w: w, h: h, url: url });
            };
            el.currentTime = 1e101;
        };
    });
}

function getVideoDuration(file, type) {
    return leerMediaMetadatos(file, type).then(function (m) { return m ? m.dur : -1; });
}

// NÚCLEO: procesa UN archivo. Lo usan la subida simple y la múltiple.
// ctx = { setResolution, resolution_set }
// Devuelve [nombre, duración, tipo, "w,h", identificador] o null si no se puede leer.
async function procesarArchivo(file, tipoPedido, ctx) {
    const file_name = file.name.replace(/\s+/g, "");
    const fileIdentifier = file_name + "-" + file.size + "-" + file.lastModified;

    let tipo = tipoPedido;
    if (file.type.startsWith('image/')) tipo = "image";
    else if (file.type.startsWith('video/')) tipo = "video";
    else if (file.type.startsWith('audio/')) tipo = "audio";

    if (tipo === "video" || tipo === "audio") {
        const meta = await leerMediaMetadatos(file, tipo);
        if (!meta) return null;
        let w = "-1", h = "-1";
        if (tipo === "video") {
            w = meta.w; h = meta.h;
            if (!w || !h) { w = 1280; h = 720; }
            if (ctx.setResolution && !ctx.resolution_set) {
                setResolutionScene(w, h);
                updateSceneCameraPosition(w, h);
                ctx.resolution_set = true;
            }
        }
        filename_url[file_name] = meta.url;
        return [file_name, meta.dur, tipo, w + "," + h, fileIdentifier];
    }

    if (tipo === "image") {
        const blobUrl = URL.createObjectURL(file);
        const size = await new Promise(function (res) {
            const img = new Image();
            img.onload = function () { res({ w: img.naturalWidth || 800, h: img.naturalHeight || 600 }); };
            img.onerror = function () { res(null); };
            img.src = blobUrl;
        });
        if (!size) { URL.revokeObjectURL(blobUrl); return null; }
        filename_url[file_name] = blobUrl;
        filename_dic_url[file_name] = { "blob_url": blobUrl, "filetype": tipo };
        return [file_name, "", tipo, size.w + "," + size.h, fileIdentifier];
    }

    return [file_name, "", tipo, "-1,-1", fileIdentifier];   // text u otros
}

// SIMPLE: elige 1 archivo → núcleo
async function get_duration_file(tipo, options) {
    const files = await elegirArchivos(tipo, false);
    if (!files) return null;
    const ctx = { setResolution: !!(options && options.setResolution), resolution_set: false };
    const result = await procesarArchivo(files[0], tipo, ctx);
    if (!result) return null;
    emit("file-picked", { file: files[0], bg_id: bg_id_total + 1 });
    return result;
}

// MÚLTIPLE: elige N archivos → mismo núcleo, uno a uno
async function get_duration_file_multiuploads(tipo, options) {
    const files = await elegirArchivos(tipo, true);
    if (!files) return null;
    const ctx = { setResolution: !!(options && options.setResolution), resolution_set: false };
    const results = [], aceptados = [];
    for (const file of files) {
        const r = await procesarArchivo(file, tipo, ctx);
        if (r) { results.push(r); aceptados.push(file); }
    }
    // El bg_id de cada archivo es el que los handlers le asignarán después
    // (incrementBgIdTotal, en este mismo orden).
    aceptados.forEach(function (file, i) {
        emit("file-picked", { file: file, bg_id: bg_id_total + i + 1 });
    });
    return results;
}