function adaptar_menu_speed_volume(speed_inicial, volume_inicial, t1, duration, t2) {
    speed_inicial = parseFloat(speed_inicial);
    volume_inicial = parseFloat(volume_inicial);

    const menu = document.querySelector('.type_speed_volume');
    if (!menu) {
        console.error('No se encontró el elemento con class: type_speed_volume');
        return;
    }

    const html_sliders = `
    <!-- Slider 1: Velocidad -->
    <div style="display:flex; flex-direction:column; gap:8px; margin-bottom:26px; width:100%;">
        <div style="display:flex; justify-content:space-between; align-items:baseline;">
            <label for="input_dynamic_box_0" style="color:#e8e6ee; font-size:14px; font-weight:600; letter-spacing:0.3px;">Velocidad</label>
            <span id="val_dynamic_box_0" style="color:#7c55e6; font-size:14px; font-weight:700; min-width:38px; text-align:right;">${speed_inicial.toFixed(2)}</span>
        </div>
        <style>
            #input_dynamic_box_0::-webkit-slider-thumb { -webkit-appearance:none; appearance:none; width:18px; height:18px; border-radius:50%; background:#ffffff; border:3px solid #7c55e6; box-shadow:0 0 0 4px rgba(124,85,230,0.18); cursor:pointer; margin-top:-6px; transition:box-shadow .15s ease, transform .15s ease; }
            #input_dynamic_box_0::-webkit-slider-thumb:hover { box-shadow:0 0 0 6px rgba(124,85,230,0.25); transform:scale(1.05); }
            #input_dynamic_box_0::-moz-range-thumb { width:18px; height:18px; border-radius:50%; background:#ffffff; border:3px solid #7c55e6; box-shadow:0 0 0 4px rgba(124,85,230,0.18); cursor:pointer; }
            #input_dynamic_box_0::-webkit-slider-runnable-track, #input_dynamic_box_0::-moz-range-track { height:6px; border-radius:999px; background:transparent; }
            #input_dynamic_box_0:focus-visible { outline:2px solid #7c55e6; outline-offset:4px; }
        </style>
        <input
            id="input_dynamic_box_0"
            type="range"
            min="0.5"
            max="2"
            step="0.01"
            value="${speed_inicial}"
            style="width:100%; -webkit-appearance:none; appearance:none; height:6px; border-radius:999px; background:#3a3a3a; outline:none; cursor:pointer;"
        >
        <div style="display:flex; justify-content:space-between; font-size:11px; color:#6f6d78;">
            <span>0.5</span>
            <span>2.0</span>
        </div>
    </div>

    <!-- Slider 2: Volume -->
    <div style="display:flex; flex-direction:column; gap:8px; width:100%;">
        <div style="display:flex; justify-content:space-between; align-items:baseline;">
            <label for="input_dynamic_box_1" style="color:#e8e6ee; font-size:14px; font-weight:600; letter-spacing:0.3px;">Volume</label>
            <span id="val_dynamic_box_1" style="color:#7c55e6; font-size:14px; font-weight:700; min-width:38px; text-align:right;">${volume_inicial}</span>
        </div>
        <style>
            #input_dynamic_box_1::-webkit-slider-thumb { -webkit-appearance:none; appearance:none; width:18px; height:18px; border-radius:50%; background:#ffffff; border:3px solid #7c55e6; box-shadow:0 0 0 4px rgba(124,85,230,0.18); cursor:pointer; margin-top:-6px; transition:box-shadow .15s ease, transform .15s ease; }
            #input_dynamic_box_1::-webkit-slider-thumb:hover { box-shadow:0 0 0 6px rgba(124,85,230,0.25); transform:scale(1.05); }
            #input_dynamic_box_1::-moz-range-thumb { width:18px; height:18px; border-radius:50%; background:#ffffff; border:3px solid #7c55e6; box-shadow:0 0 0 4px rgba(124,85,230,0.18); cursor:pointer; }
            #input_dynamic_box_1::-webkit-slider-runnable-track, #input_dynamic_box_1::-moz-range-track { height:6px; border-radius:999px; background:transparent; }
            #input_dynamic_box_1:focus-visible { outline:2px solid #7c55e6; outline-offset:4px; }
        </style>
        <input
            id="input_dynamic_box_1"
            type="range"
            min="0"
            max="100"
            step="1"
            value="${volume_inicial}"
            style="width:100%; -webkit-appearance:none; appearance:none; height:6px; border-radius:999px; background:#3a3a3a; outline:none; cursor:pointer;"
        >
        <div style="display:flex; justify-content:space-between; font-size:11px; color:#6f6d78;">
            <span>0</span>
            <span>100</span>
        </div>
    </div>

    <div class="type_speed_volume_buttons" translate="no" style="display:flex; gap:10px; width:100%;">
        <button class="btn-reset" translate="no" style="flex:1; padding:10px 0; border-radius:8px; border:1px solid #3a3a3a; background:transparent; color:#e8e6ee; font-size:13px; font-weight:600; cursor:pointer;">Reset</button>
        <button class="btn-save-speed-volume" translate="no" style="flex:1; padding:10px 0; border-radius:8px; border:none; background:#7c55e6; color:#ffffff; font-size:13px; font-weight:600; cursor:pointer;">Save</button>
    </div>

    <img src="x" alt="" style="display:none;" onerror="
        window.__syncSlider = window.__syncSlider || function(el, valId, decimals){
            const p = (el.value - el.min) / (el.max - el.min);
            const px = 9 + p * (el.offsetWidth - 18);
            el.style.background = 'linear-gradient(to right, #7c55e6 ' + px + 'px, #3a3a3a ' + px + 'px)';
            document.getElementById(valId).textContent = Number(el.value).toFixed(decimals);
        };
        const el0 = document.getElementById('input_dynamic_box_0');
        el0.value = ${speed_inicial};
        window.__syncSlider(el0, 'val_dynamic_box_0', 2);
        const el1 = document.getElementById('input_dynamic_box_1');
        el1.value = ${volume_inicial};
        window.__syncSlider(el1, 'val_dynamic_box_1', 0);
        this.remove();
    ">
    `;
    menu.insertAdjacentHTML('beforeend', html_sliders);

    const slider_speed = menu.querySelector('#input_dynamic_box_0');
    const slider_volume = menu.querySelector('#input_dynamic_box_1');
    const btn_reset = menu.querySelector('.btn-reset');
    const btn_save = menu.querySelector('.btn-save-speed-volume');

    slider_speed.addEventListener('input', () => window.__syncSlider(slider_speed, 'val_dynamic_box_0', 2));
    slider_volume.addEventListener('input', () => window.__syncSlider(slider_volume, 'val_dynamic_box_1', 0));

    btn_reset.addEventListener('click', () => {
        slider_speed.value = speed_inicial;
        slider_volume.value = volume_inicial;
        window.__syncSlider(slider_speed, 'val_dynamic_box_0', 2);
        window.__syncSlider(slider_volume, 'val_dynamic_box_1', 0);
    });

    btn_save.addEventListener('click', function () {
    if (!selected_rect) return;

    const indice = parseInt(selected_rect.dataset.indice);
    const index_global_row = parseInt(selected_rect.dataset.index_global_row);

    const sublist = unica_regla.rectangulos[index_global_row];
    if (!Array.isArray(sublist)) return;
    const seg = sublist[indice];
    if (!seg) return;

    const end_ajustado = sumarTiempo(seg.start, duration, slider_speed.value);
    const valor = t1 + "," + duration + "," + slider_speed.value + "," + slider_volume.value + "," + t2;

    seg.end = end_ajustado;
    seg.video_audio_value = valor;

    const start_sec = timeToSeconds(seg.start);
    const end_sec = timeToSeconds(end_ajustado);
    const width_sec = end_sec - start_sec;

    const ui = getUI(seg);
    if (ui) {
        ui.posicion = PADDING + (start_sec / VALOR_SEGMENTO) * SEGMENTO;
        ui.ancho = (width_sec / VALOR_SEGMENTO) * SEGMENTO;
        if (ui.elemento) {
            ui.elemento.dataset.widthReal = ui.ancho;
            ui.elemento.dataset.xReal = ui.posicion;
        }
    }

    persistFromGui();
});
}


function sumarTiempo(timestamp, segundosFlotante, velocidad = 1) {
    // Parsear HH:MM:SS(.d)?
    const [h, m, s] = timestamp.split(':');

    // Normalizar segundos del timestamp a 1 decimal
    const segundosBase = Math.round(parseFloat(s) * 10) / 10;

    // Convertir timestamp completo a segundos
    let total = h * 3600 + m * 60 + segundosBase;

    // Aplicar velocidad → duración efectiva
    let duracionAjustada = segundosFlotante / velocidad;
    duracionAjustada = Math.trunc(duracionAjustada * 10) / 10;
console.log("duracionAjustada:",duracionAjustada);

    // Redondear duración a 1 decimal
    duracionAjustada = Math.round(duracionAjustada * 10) / 10;
console.log("duracionAjustada2:",duracionAjustada);

    // Sumar duración ajustada
    total += duracionAjustada;

    // Redondeo general a 1 decimal para evitar basura
    total = Math.round(total * 10) / 10;

    // Descomponer
    const horas = Math.floor(total / 3600);
    const minutos = Math.floor((total % 3600) / 60);
    let segundos = total - horas * 3600 - minutos * 60;

    // Redondeo final
    segundos = Math.round(segundos * 10) / 10;

    // Caso borde: segundos = 60.0
    if (segundos >= 60) {
        segundos = 0;
        minutos++;
    }

    // Partes finales
    const segundosEnteros = Math.floor(segundos);
    const decima = Math.round((segundos - segundosEnteros) * 10);
console.log("decima:",decima);

    let result =
        String(horas).padStart(2, '0') + ':' +
        String(minutos).padStart(2, '0') + ':' +
        String(segundosEnteros).padStart(2, '0');

    if (decima > 0) result += '.' + decima;

    return result;
}




function timeToSeconds(timeStr) {
    const parts = timeStr.split(':');
    const horas = parseInt(parts[0]);
    const minutos = parseInt(parts[1]);
    const segundosPartes = parts[2].split('.');
    const segundos = parseInt(segundosPartes[0]);
    //const decima = segundosPartes[1] ? parseInt(segundosPartes[1]) / 10 : 0;
    const decima = segundosPartes[1] ? parseInt(segundosPartes[1]) / Math.pow(10, segundosPartes[1].length) : 0;
    return horas * 3600 + minutos * 60 + segundos + decima;
}

