// =============================================================
// api_interna/state.js
// =============================================================

const _listeners = {};
function on(event, fn) { (_listeners[event] = _listeners[event] || []).push(fn); }
function off(event, fn) {
    if (!_listeners[event]) return;
    _listeners[event] = _listeners[event].filter(f => f !== fn);
}
function emit(event, payload) {
    if (!_listeners[event]) return;
    _listeners[event].forEach(fn => { try { fn(payload); } catch (e) { console.error(e); } });
}

let bg_id_total = 0;
function incrementBgIdTotal() { bg_id_total = bg_id_total + 1; return bg_id_total; }

// IMPORTANTE: estado_actual es una LISTA, no null. Se inicializa vacía
// para que obtenerValoresPendientesDePintar pueda iterarla desde el inicio.
let estado_actual = [];
let valores_pendientes_editar = [];