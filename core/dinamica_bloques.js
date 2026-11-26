/*
╔══════════════════════════════════════════════════════════════════════════════╗
║                        PHYSICAL COHERENCE RULES                             ║
╚══════════════════════════════════════════════════════════════════════════════╝

 ACTORS
 ──────
 box       → filename segment  (bg_id unique, defines geometry of shelf space)
 property  → non-filename segment inside a box (same bg_id, same shelf)
 shelf     → all boxes sharing same index_layer


 RULE 1 — PACKAGE CANNOT EXCEED BOX (right side)
 ─────────────────────────────────────────────────
 if package.end > box.end
 → box stretches right: box.end = package.end


 RULE 2 — PACKAGE CANNOT EXCEED BOX (left side)
 ────────────────────────────────────────────────
 if package.start < box.start
 → box stretches left: box.start = package.start


 RULE 3 — BOX STRETCH RIGHT PROPAGATES TO NEIGHBORS
 ────────────────────────────────────────────────────
 if box.end > nextBox.start  (same shelf, next box to the right)
 → nextBox shifts right by the overlap:
      delta = box.end - nextBox.start
      nextBox.start += delta
      nextBox.end   += delta
 → all packages inside nextBox shift by same delta
 → propagates in chain to all boxes further right


 RULE 4 — BOX STRETCH LEFT PROPAGATES TO NEIGHBORS
 ───────────────────────────────────────────────────
 if box.start < prevBox.end  (same shelf, next box to the left)
 → prevBox shifts left by the overlap:
      delta = prevBox.end - box.start
      prevBox.start -= delta
      prevBox.end   -= delta
 → all packages inside prevBox shift by same delta
 → propagates in chain to all boxes further left


 DIRECTION RULES
 ───────────────
 ✔ stretch right  → propagation goes right only
 ✔ stretch left   → propagation goes left only
 ✔ packages always move with their box (relative positions preserved)
 ✔ interaction direction: package → box → neighbor boxes (never reverse)
 ✔ only boxes on the SAME shelf interact


 EXAMPLE — RIGHT
 ────────────────
 before:
   box 1   start:0   end:10
     property2        start:1  end:14  ← exceeds box right side by 4

   box 2   start:12  end:25           ← 2 units away from box 1 end
     property2        start:13 end:20

   box 3   start:26  end:35
     property2        start:27 end:33

 resolution:
   1. package end:14 > box1 end:10  → box1 stretches → end:14
   2. box1 end:14 > box2 start:12   → delta:2 → box2 shifts right
                                       box2 start:14  end:27
                                       property2 start:15 end:22
   3. box2 end:27 > box3 start:26   → delta:1 → box3 shifts right
                                       box3 start:27  end:36
                                       property2 start:28 end:34

 after:
   box 1   start:0   end:14
     property2        start:1  end:14

   box 2   start:14  end:27
     property2        start:15 end:22

   box 3   start:27  end:36
     property2        start:28 end:34


 EXAMPLE — LEFT
 ───────────────
 before:
   box 1   start:0   end:10
     property2        start:2  end:8

   box 2   start:12  end:25
     property2        start:8  end:20  ← exceeds box left side by 4

   box 3   start:26  end:35
     property2        start:27 end:33

 resolution:
   1. package start:8 < box2 start:12  → box2 stretches → start:8
   2. box2 start:8 < box1 end:10       → delta:2 → box1 shifts left
                                          box1 start:-2  end:8
                                          property2 start:0 end:6
   3. box1 start:-2, no prev box       → chain stops

 after:
   box 1   start:-2  end:8
     property2        start:0  end:6

   box 2   start:8   end:25
     property2        start:8  end:20

   box 3   start:26  end:35  (untouched)
     property2        start:27 end:33

*/




/*
╔══════════════════════════════════════════════════════════════════════════════╗
║                         SPACE NORMALIZATION SYSTEM                          ║
╚══════════════════════════════════════════════════════════════════════════════╝

 CONCEPT
 ───────
 A warehouse with vertical shelves.
 Each shelf contains large boxes.
 Each box can contain smaller compartments inside.

   space       → the warehouse
   id          → a shelf
   bg_id       → a box on a shelf  (defined by "filename" layer)
   filename    → the box itself (geometry, position on shelf)
   properties  → compartments inside that box (position, scale, opacity...)
   start/end   → absolute X positions (floats)
                 by convention assumed inside the box,
                 but technically free — no restriction enforced

property(i) representa position,scale etc, puse property como nombre generico para el ejemplo


──────────────────────────────────────────────────────────────────────────────
 PHYSICAL LAYOUT
──────────────────────────────────────────────────────────────────────────────

 shelf rowA
 ├── box bg_id:"1"  ────────────────── x: 0.0 → 10.0
 │     property1    2.0→5.0  6.0→9.0
 │     property2       1.0→4.0  7.0→9.0
 │
 └── box bg_id:"2"  ────────────────── x: 11.0 → 20.0
       property1    12.0→18.0
       property2       13.0→19.0

 shelf rowB
 ├── box bg_id:"3"  ────────────────── x: 0.0 → 15.0
 │     property1    3.0→8.0  9.0→14.0
 │     property2       2.0→10.0
 │
 └── box bg_id:"4"  ────────────────── x: 16.0 → 30.0
       property1    17.0→25.0
       property2       18.0→28.0


──────────────────────────────────────────────────────────────────────────────
 INPUT: space  (sublists in ANY order, not reliable)
──────────────────────────────────────────────────────────────────────────────

 space = array of sublists
 each sublist = all items sharing the same (id + property)
 order of sublists is NOT reliable

 item = {
    id       : string  → shelf name         ("rowA", "rowB")
    bg_id    : string  → box id             (unique globally within filename)
    start    : float   → absolute X start
    end      : float   → absolute X end
    property : string  → layer name         ("filename" | "property1" | "property2" | ...)
 }

 unica_regla.rectangulos = [
   [ {id:"rowB", bg_id:"3", start:0.0,  end:15.0, property:"filename"    },
     {id:"rowB", bg_id:"4", start:16.0, end:30.0, property:"filename"    } ],

   [ {id:"rowA", bg_id:"1", start:2.0,  end:5.0,  property:"property1" },
     {id:"rowA", bg_id:"1", start:6.0,  end:9.0,  property:"property1" },
     {id:"rowA", bg_id:"2", start:12.0, end:18.0, property:"property1" } ],

   [ {id:"rowA", bg_id:"1", start:0.0,  end:10.0, property:"filename"    },
     {id:"rowA", bg_id:"2", start:11.0, end:20.0, property:"filename"    } ],

   [ {id:"rowB", bg_id:"3", start:2.0,  end:10.0, property:"property2"    },
     {id:"rowB", bg_id:"4", start:18.0, end:28.0, property:"property2"    } ],

   [ {id:"rowA", bg_id:"1", start:1.0,  end:4.0,  property:"property2"    },
     {id:"rowA", bg_id:"1", start:7.0,  end:9.0,  property:"property2"    },
     {id:"rowA", bg_id:"2", start:13.0, end:19.0, property:"property2"    } ],

   [ {id:"rowB", bg_id:"3", start:3.0,  end:8.0,  property:"property1" },
     {id:"rowB", bg_id:"3", start:9.0,  end:14.0, property:"property1" },
     {id:"rowB", bg_id:"4", start:17.0, end:25.0, property:"property1" } ],
 ]

 RULES:
  ✔ sublists are NOT ordered
  ✔ bg_id is globally unique only within filename layer
  ✔ compartments (non-filename) can repeat bg_id → multiple segments per box per layer
  ✔ start/end are absolute floats, free by convention assumed inside the box


──────────────────────────────────────────────────────────────────────────────
 IDENTITY
──────────────────────────────────────────────────────────────────────────────

 entity key = id + ":" + bg_id

 "rowA:1" → box 1 on shelf rowA
 "rowB:3" → box 3 on shelf rowB


──────────────────────────────────────────────────────────────────────────────
 normalizeSpace(space)  →  normalized
──────────────────────────────────────────────────────────────────────────────

 normalized = {

   entities: {

     "rowA:1": {
       id:    "rowA",
       bg_id: "1",
       segments: {
         filename:    [ { start:0.0,  end:10.0 } ],
         property1: [ { start:2.0,  end:5.0  },
                        { start:6.0,  end:9.0  } ],
         property2:    [ { start:1.0,  end:4.0  },
                        { start:7.0,  end:9.0  } ]
       }
     },

     "rowA:2": {
       id:    "rowA",
       bg_id: "2",
       segments: {
         filename:    [ { start:11.0, end:20.0 } ],
         property1: [ { start:12.0, end:18.0 } ],
         property2:    [ { start:13.0, end:19.0 } ]
       }
     },

     "rowB:3": {
       id:    "rowB",
       bg_id: "3",
       segments: {
         filename:    [ { start:0.0,  end:15.0 } ],
         property1: [ { start:3.0,  end:8.0  },
                        { start:9.0,  end:14.0 } ],
         property2:    [ { start:2.0,  end:10.0 } ]
       }
     },

     "rowB:4": {
       id:    "rowB",
       bg_id: "4",
       segments: {
         filename:    [ { start:16.0, end:30.0 } ],
         property1: [ { start:17.0, end:25.0 } ],
         property2:    [ { start:18.0, end:28.0 } ]
       }
     }
   },

   propertiesByRow: {
     "rowA": [ "filename", "property1", "property2" ],
     "rowB": [ "filename", "property1", "property2" ]
   }
 }

 segments[layerKey] is ALWAYS an array
 → a box can have multiple compartments of the same type


──────────────────────────────────────────────────────────────────────────────
 HOW TO USE normalized
──────────────────────────────────────────────────────────────────────────────

 // read all property1 segments of box 1 on shelf rowA
 normalized.entities["rowA:1"].segments["property1"]
 → [ { start:2.0, end:5.0 }, { start:6.0, end:9.0 } ]

 // read box geometry (filename)
 normalized.entities["rowA:1"].segments["filename"][0]
 → { start:0.0, end:10.0 }

 // edit a segment
 normalized.entities["rowA:1"].segments["filename"][0].start = 5.0

 // check if a layer exists for a box
 if (normalized.entities["rowA:1"].segments["property2"]) { ... }

 // iterate all boxes
 for (const key in normalized.entities) {
   const entity = normalized.entities[key]
   // entity.id, entity.bg_id, entity.segments
 }

 // iterate all layers of a shelf
 for (const propName of normalized.propertiesByRow["rowA"]) { ... }


──────────────────────────────────────────────────────────────────────────────
 denormalizeSpace(normalized)  →  space
──────────────────────────────────────────────────────────────────────────────

 rebuilds original space format from normalized
 result is functionally identical to input
 sublist order may differ (order was never reliable)

 for each shelf (rowId) in propertiesByRow
   for each propName in propertiesByRow[rowId]
     collect all segments of all boxes where entity.id === rowId
     rebuild items as { id, bg_id, start, end, property }
     push sublist to result


──────────────────────────────────────────────────────────────────────────────
 FLOW
──────────────────────────────────────────────────────────────────────────────

  space (unordered sublists)
        │
        ▼
  normalizeSpace()
        │
        ▼
  normalized
  ├── entities       ← central truth, indexed by "id:bg_id"
  │     └── segments ← per layer, always array of { start, end }
  └── propertiesByRow ← which properties exist per shelf
        │
        ▼
  denormalizeSpace()
        │
        ▼
  space (rebuilt)


──────────────────────────────────────────────────────────────────────────────
 RULES SUMMARY
──────────────────────────────────────────────────────────────────────────────

  ✔ never use array index to identify items
  ✔ identity is always (id + bg_id)
  ✔ bg_id is globally unique only in filename layer
  ✔ segments is always an array (even if only one segment)
  ✔ properties are independent, no implicit alignment between them
  ✔ start/end are absolute floats, free (by convention inside the box)
  ✔ property is a plain string, not an object

*/  








function convertUnit(timeStr) { return timeToSeconds(timeStr); }
function invertUnit(Seconds) { return formatearTiempoDecimal(Seconds); }

let last_normalized;

function normalizeSpace(space) {
    const entities = {};
    const propertiesByRow = {};

    for (const sublist of space) {
        if (!Array.isArray(sublist) || sublist.length === 0) continue;
        const sample = sublist[0];
        const propName = sample.property;
        const rowId = String(sample.index_layer);

        if (!propertiesByRow[rowId]) propertiesByRow[rowId] = [];
        if (!propertiesByRow[rowId].includes(propName)) propertiesByRow[rowId].push(propName);

        for (const item of sublist) {
            const key = `${item.index_layer}:${item.bg_id}`;
            if (!entities[key]) {
                entities[key] = { index_layer: item.index_layer, bg_id: item.bg_id, segments: {} };
            }
            if (!entities[key].segments[propName]) entities[key].segments[propName] = [];
            entities[key].segments[propName].push({
                ...item,
                start: convertUnit(item.start),
                end: convertUnit(item.end)
            });
        }
    }
    return { entities, propertiesByRow };
}

function denormalizeSpace(normalized) {
    const { entities, propertiesByRow } = normalized;
    const result = [];
    for (const rowId in propertiesByRow) {
        for (const propName of propertiesByRow[rowId]) {
            const sublist = [];
            for (const key in entities) {
                const entity = entities[key];
                if (String(entity.index_layer) !== rowId) continue;
                if (!entity.segments[propName]) continue;
                for (const segment of entity.segments[propName]) {
                    sublist.push({
                        ...segment,
                        bg_id: entity.bg_id,
                        index_layer: entity.index_layer,
                        property: propName,
                        start: invertUnit(segment.start),
                        end: invertUnit(segment.end)
                    });
                }
            }
            if (sublist.length > 0) result.push(sublist);
        }
    }
    return result;
}

function split_audio(dic, split_position_global) {
    function secondsToString(sec) { return sec.toFixed(3); }
    const startGlobal = parseFloat(dic.start);
    const endGlobal = parseFloat(dic.end);
    const splitGlobal = parseFloat(split_position_global);
    const durationFirst = splitGlobal - startGlobal;
    const durationSecond = endGlobal - splitGlobal;

    const audioParams = dic.video_audio_value.split(",");
    const firstAudioParams = [...audioParams];
    firstAudioParams[1] = secondsToString(durationFirst);
    const oldBox_video_audio_value = firstAudioParams.join(",");

    const secondAudioParams = [...audioParams];
    secondAudioParams[0] = sumarTiempo(audioParams[0], durationFirst);
    secondAudioParams[1] = secondsToString(durationSecond);
    const newBox_video_audio_value = secondAudioParams.join(",");

    return [oldBox_video_audio_value, newBox_video_audio_value];
}

function split_box(normalized, bg_id, x) {
    const { entities, propertiesByRow } = normalized;
    const oldKey = Object.keys(entities).find(key => entities[key].bg_id === bg_id && entities[key].segments["filename"]);
    if (!oldKey) return normalized;
    const oldEntity = entities[oldKey];
    const oldBox = oldEntity.segments["filename"][0];
    if (x <= oldBox.start || x >= oldBox.end) return normalized;

    const oldBoxOriginalEnd = oldBox.end;
    const maxBgId = Math.max(...Object.values(entities).filter(e => e.segments["filename"]).map(e => Number(e.bg_id)));
    const newBgId = maxBgId + 1;
    const rowId = oldEntity.index_layer;
    const newKey = `${rowId}:${newBgId}`;
    const list_video_audio_value = split_audio(oldBox, x);

    let newEntity = {
        ...oldEntity,
        bg_id: newBgId,
        segments: { filename: [{ ...oldBox, start: x, end: oldBox.end }] }
    };
    if (oldBox.video_audio_value && oldBox.video_audio_value != "") {
        oldBox.video_audio_value = list_video_audio_value[0];
        newEntity = {
            ...oldEntity,
            bg_id: newBgId,
            segments: {
                filename: [{ ...oldBox, start: x, end: oldBox.end, video_audio_value: list_video_audio_value[1] }]
            }
        };
    }
    oldBox.end = x;

    for (const propName in oldEntity.segments) {
        if (propName === "filename") continue;
        const leftPkgs = [], rightPkgs = [];
        for (const pkg of oldEntity.segments[propName]) {
            const { bg_id: _bg_id, ...pkgClean } = pkg;
            if (pkg.end <= x) leftPkgs.push(pkg);
            else if (pkg.start >= x) rightPkgs.push({ ...pkgClean });
            else {
                leftPkgs.push({ ...pkgClean, end: x });
                rightPkgs.push({ ...pkgClean, start: x, start_value: pkg.end_value, end_value: pkg.end_value });
            }
        }
        oldEntity.segments[propName] = leftPkgs;
        if (rightPkgs.length > 0) {
            if (!newEntity.segments[propName]) newEntity.segments[propName] = [];
            newEntity.segments[propName] = rightPkgs;
        }
    }

    const leftBoxLen = x - oldBox.start;
    const rightBoxLen = oldBoxOriginalEnd - x;

    for (const propName in oldEntity.segments) {
    if (propName === "filename") continue;
    const leftEmpty  = oldEntity.segments[propName].length === 0;
    const rightEmpty = !newEntity.segments[propName] || newEntity.segments[propName].length === 0;

    if (leftEmpty && !rightEmpty) {
        const template = newEntity.segments[propName][0];
        const { bg_id: _bg_id, ...templateClean } = template;
        const len = Math.min(leftBoxLen, 1);
        oldEntity.segments[propName] = [{ ...templateClean, start: oldBox.start, end: oldBox.start + len }];
    } else if (rightEmpty && !leftEmpty) {
        const template = oldEntity.segments[propName][0];
        const { bg_id: _bg_id, ...templateClean } = template;
        const len = Math.min(rightBoxLen, 1);
        newEntity.segments[propName] = [{ ...templateClean, start: x, end: x + len }];
    }
}


    const reordered = {};
    for (const k in entities) {
        reordered[k] = entities[k];
        if (k === oldKey) reordered[newKey] = newEntity;
    }
    Object.keys(entities).forEach(k => delete entities[k]);
    Object.assign(entities, reordered);

    if (!propertiesByRow[rowId]) propertiesByRow[rowId] = [];
    for (const propName in newEntity.segments) {
        if (!propertiesByRow[rowId].includes(propName)) propertiesByRow[rowId].push(propName);
    }
    return normalized;
}

const longitud_minima_paquete = 0.1;

const packageAnomalyHandlers = [
    {
        // Handler 1: Desplazamiento (tamaño NO cambió) → clampar al rango
        detect: (pkg, box, entity, key, propName, last_normalized) => {
            if (pkg.end <= box.end && pkg.start >= box.start) return false;
            const lastPkg = last_normalized?.entities?.[key]?.segments?.[propName]
                ?.find(p => Math.abs((p.end - p.start) - (pkg.end - pkg.start)) < 1e-9);
            return lastPkg != null && Math.abs((pkg.end - pkg.start) - (lastPkg.end - lastPkg.start)) < 1e-9;
        },
        resolve: (pkg, box, entity, key, propName, last_normalized, warnings) => resolveDrift(entity, box, pkg, warnings)
    },
    {
        // Handler 2: Redimensionado fuera del rango (tamaño SÍ cambió) → RESTAURAR estado original
        detect: (pkg, box, entity, key, propName, last_normalized) => {
            if (pkg.end <= box.end && pkg.start >= box.start) return false;
            const lastPkgs = last_normalized?.entities?.[key]?.segments?.[propName];
            if (!lastPkgs || lastPkgs.length === 0) return false;
            const sameSizeExists = lastPkgs.some(p => 
                Math.abs((p.end - p.start) - (pkg.end - pkg.start)) < 1e-9
            );
            return !sameSizeExists;
        },
        resolve: (pkg, box, entity, key, propName, last_normalized, warnings) => {
            // Restaurar TODOS los paquetes de esta propiedad a su estado original
            const lastPkgs = last_normalized?.entities?.[key]?.segments?.[propName];
            if (lastPkgs && lastPkgs.length > 0) {
                entity.segments[propName] = lastPkgs.map(p => ({ ...p }));
            }
            if (warnings) {
                warnings.push("Keyframes cannot extend beyond the item range. Return to the previous expand the segment length.");
            }
        }
    },
    {
        // Handler 3: Fallback (stretch del box) - solo si no hay estado previo
        detect: (pkg, box, entity, key, propName, last_normalized) => {
            if (!last_normalized) return pkg.end > box.end || pkg.start < box.start;
            return false;
        },
        resolve: (pkg, box) => resolveStretch(box, pkg)
    }
];

const boxAnomalyHandlers = [
  {
    detect: (box, entity, key, last_normalized) => {
      const lastBox = last_normalized?.entities?.[key]?.segments?.["filename"]?.[0];
      if (!lastBox) return false;
      return Math.abs((box.end - box.start) - (lastBox.end - lastBox.start)) > 1e-9;
    },
    resolve: (box, entity, key, last_normalized) => {
      // PASO 1: Calcular el mínimo global ANTES de procesar cualquier propiedad
      let maxMinBoxLen = 0;
      for (const propName in entity.segments) {
        if (propName === "filename") continue;
        const pkgs = entity.segments[propName];
        if (pkgs && pkgs.length > 0) {
          const minLen = pkgs.length * longitud_minima_paquete;
          if (minLen > maxMinBoxLen) maxMinBoxLen = minLen;
        }
      }
      
      // PASO 2: Aplicar el mínimo global al box UNA SOLA VEZ
      if (box.end - box.start < maxMinBoxLen) {
        box.end = box.start + maxMinBoxLen;
      }
      
      // PASO 3: Procesar cada propiedad con el box YA en su tamaño correcto
      for (const propName in entity.segments) {
        if (propName === "filename") continue;
        resolveBoxDeform(entity, box, propName, last_normalized, key);
      }
    }
  },
  {
    detect: (box, entity, key, last_normalized) => {
      const lastBox = last_normalized?.entities?.[key]?.segments?.["filename"]?.[0];
      if (!lastBox) return false;
      const sameLength = Math.abs((box.end - box.start) - (lastBox.end - lastBox.start)) < 1e-9;
      const moved = Math.abs(box.start - lastBox.start) > 1e-9;
      return sameLength && moved;
    },
    resolve: (box, entity, key, last_normalized) => {
      const lastBox = last_normalized.entities[key].segments["filename"][0];
      const delta = box.start - lastBox.start;
      for (const propName in entity.segments) {
        if (propName === "filename") continue;
        resolveBoxDrift(entity, delta, propName);
      }
    }
  }
];

// options.mode: "timeline" | "layer"
// options.warnings: array (opcional) donde se acumulan mensajes de error.
//                   El core NO conoce cómo se muestran; solo los acumula.
function resolvePhysicalCoherence(current_normalized, last_normalized, options) {
    const opts = options || {};
    const mode = opts.mode || "timeline";
    const warnings = opts.warnings || [];
    const { entities, propertiesByRow } = current_normalized;

    for (const rowId in propertiesByRow) {
        const boxKeys = getBoxKeysSorted(entities, rowId);

        if (mode === "layer") {
            for (const key of boxKeys) {
                const entity = entities[key];
                if (!shouldConstrainPropsToFilenameRange(entity)) continue;

                const box = entity.segments["filename"][0];
                for (const propName in entity.segments) {
                    if (propName === "filename") continue;
                    for (const pkg of entity.segments[propName]) {
                        for (const handler of packageAnomalyHandlers) {
                            if (handler.detect(pkg, box, entity, key, propName, last_normalized)) {
                                handler.resolve(pkg, box, entity, key, propName, last_normalized, warnings);
                                break;
                            }
                        }
                    }
                }
            }
        } else {
            for (const key of boxKeys) {
                const entity = entities[key];
                const box = entity.segments["filename"][0];
                for (const handler of boxAnomalyHandlers) {
                    if (handler.detect(box, entity, key, last_normalized)) {
                        handler.resolve(box, entity, key, last_normalized);
                        break;
                    }
                }
            }
        }

        resolveCollisions(entities, boxKeys);
    }
    return current_normalized;
}

function getBoxKeysSorted(entities, rowId) {
    return Object.keys(entities)
        .filter(key => String(entities[key].index_layer) === rowId && entities[key].segments["filename"])
        .sort((a, b) => entities[a].segments["filename"][0].start - entities[b].segments["filename"][0].start);
}

function shiftEntity(entity, delta) {
    entity.segments["filename"][0].start += delta;
    entity.segments["filename"][0].end += delta;
    for (const lk in entity.segments) {
        if (lk === "filename") continue;
        for (const p of entity.segments[lk]) { p.start += delta; p.end += delta; }
    }
}

// Reemplaza resolveStretch por esta versión:
function resolveStretch(box, pkg) {
    const width = pkg.end - pkg.start;
    
    // Si el paquete se sale por la derecha, clamparlo al final del box
    if (pkg.end > box.end) {
        pkg.end = box.end;
        pkg.start = box.end - width;
        // Si al clampar el inicio se sale por la izquierda, ajustar ambos
        if (pkg.start < box.start) {
            pkg.start = box.start;
            pkg.end = box.start + width;
        }
    }
    // Si el paquete se sale por la izquierda, clamparlo al inicio del box
    else if (pkg.start < box.start) {
        pkg.start = box.start;
        pkg.end = box.start + width;
        // Si al clampar el final se sale por la derecha, ajustar ambos
        if (pkg.end > box.end) {
            pkg.end = box.end;
            pkg.start = box.end - width;
        }
    }
}

function resolveDrift(entity, box, pkg, warnings) {
    for (const propName in entity.segments) {
        if (propName === "filename") continue;
        const pkgs = entity.segments[propName];
        if (pkgs.length === 0) continue;

        let clamped = false;
        for (const p of pkgs) {
            const width = p.end - p.start;
            if (p.start < box.start) { p.start = box.start; p.end = box.start + width; clamped = true; }
            else if (p.end > box.end) { p.end = box.end; p.start = box.end - width; clamped = true; }
        }
        if (clamped && warnings) {
            warnings.push("Keyframes cannot extend beyond the item range. Return to the previous expand the segment length.");
        }

        const sorted = [...pkgs].sort((a, b) => a.start - b.start);
        for (let i = 1; i < sorted.length; i++) {
            const prev = sorted[i - 1], curr = sorted[i];
            if (curr.start < prev.end) {
                const width = curr.end - curr.start;
                curr.start = prev.end;
                curr.end = prev.end + width;
            }
        }

        const last = sorted[sorted.length - 1];
        if (last.end > box.end) {
            const overflow = last.end - box.end;
            for (const p of sorted) { p.start -= overflow; p.end -= overflow; }
        }
    }
}

// Tolerancia para colisiones: por debajo de 10ms se considera ruido de
// redondeo px↔tiempo y no se aplica corrección. Esto evita que un error
// de 0.001s en el end de un filename desplace todo el entity siguiente.
const COLLISION_EPSILON = 0.02;

function resolveCollisions(entities, boxKeys) {
    // Pase hacia adelante: si el actual se solapa con el siguiente, empujar el siguiente
    for (let i = 0; i < boxKeys.length - 1; i++) {
        const cur = entities[boxKeys[i]].segments["filename"][0];
        const next = entities[boxKeys[i + 1]];
        const nextBox = next.segments["filename"][0];
        const overlap = cur.end - nextBox.start;
        if (overlap > COLLISION_EPSILON) shiftEntity(next, overlap);
    }
    // Pase hacia atrás: si el actual se solapa con el anterior, empujar el anterior
    for (let i = boxKeys.length - 1; i > 0; i--) {
        const cur = entities[boxKeys[i]].segments["filename"][0];
        const prev = entities[boxKeys[i - 1]];
        const prevBox = prev.segments["filename"][0];
        const overlap = prevBox.end - cur.start;
        if (overlap > COLLISION_EPSILON) shiftEntity(prev, -overlap);
    }
}

function resolveBoxDrift(entity, delta, layerKey) {
    for (const p of entity.segments[layerKey]) { p.start += delta; p.end += delta; }
}



function resolveBoxDeform(entity, box, propName, last_normalized, key) {
  const pkgs = entity.segments[propName];
  if (!pkgs || pkgs.length === 0) return;
  
  // NOTA: El mínimo global ya se garantizó en boxAnomalyHandlers
  
  const availableLen = box.end - box.start;
  const totalPkgLen = pkgs.reduce((acc, p) => acc + (p.end - p.start), 0);
  
  if (totalPkgLen <= availableLen) {
    // CABEN: preservar posiciones relativas según el lado de deformación
    const lastBox = last_normalized?.entities?.[key]?.segments?.["filename"]?.[0];
    repositionPackagesSmart(pkgs, box, lastBox);
    return;
  }
  
  // NO CABEN: distribución proporcional estricta (nadie roba espacio)
  const minTotal = pkgs.length * longitud_minima_paquete;
  let remainingSpace = availableLen - minTotal;
  if (remainingSpace < 0) remainingSpace = 0;
  
  const lengths = pkgs.map(p => p.end - p.start);
  const totalLen = lengths.reduce((a, b) => a + b, 0);
  
  let cursor = box.start;
  for (let i = 0; i < pkgs.length; i++) {
    const proportion = totalLen > 0 ? lengths[i] / totalLen : 1 / pkgs.length;
    let finalLen = longitud_minima_paquete + (remainingSpace * proportion);
    finalLen = Math.round(finalLen * 1000) / 1000;
    
    pkgs[i].start = cursor;
    pkgs[i].end = cursor + finalLen;
    cursor = pkgs[i].end;
  }
  
  // Cierre exacto: el último segmento toca box.end sin desbordes por redondeo
  if (pkgs.length > 0) {
    pkgs[pkgs.length - 1].end = Math.round(box.end * 1000) / 1000;
  }
}

function repositionPackagesSmart(pkgs, box, lastBox) {
  if (!lastBox) {
    // Fallback: comportamiento original
    const firstStart = pkgs[0].start;
    const delta = box.start - firstStart;
    for (const p of pkgs) { p.start += delta; p.end += delta; }
    return;
  }
  
  const startChanged = Math.abs(box.start - lastBox.start) > 1e-9;
  const endChanged = Math.abs(box.end - lastBox.end) > 1e-9;
  
  if (startChanged && !endChanged) {
    // Deformación solo por IZQUIERDA: mantener gap al final
    const lastPkg = pkgs[0]; // Asumimos que el primer paquete define el gap
    const gapToEnd = lastBox.end - lastPkg.end;
    const newEnd = box.end - gapToEnd;
    const delta = newEnd - lastPkg.end;
    for (const p of pkgs) { p.start += delta; p.end += delta; }
  } 
  else if (!startChanged && endChanged) {
    // Deformación solo por DERECHA: mantener posición relativa al inicio
    const delta = box.start - lastBox.start; // Este será ~0
    for (const p of pkgs) { p.start += delta; p.end += delta; }
  } 
  else if (startChanged && endChanged) {
    // Deformación por AMBOS lados: mantener proporciones relativas
    const lastBoxLen = lastBox.end - lastBox.start;
    const newBoxLen = box.end - box.start;
    const scale = newBoxLen / lastBoxLen;
    
    for (const p of pkgs) {
      const relativeStart = (p.start - lastBox.start) / lastBoxLen;
      const relativeEnd = (p.end - lastBox.start) / lastBoxLen;
      p.start = box.start + relativeStart * newBoxLen;
      p.end = box.start + relativeEnd * newBoxLen;
    }
  }
  // Si nada cambió, no hacer nada
}

function repositionPackages(pkgs, box) {
    const firstStart = pkgs[0].start;
    const delta = box.start - firstStart;
    if (Math.abs(delta) < 1e-9) return;
    for (const p of pkgs) { p.start += delta; p.end += delta; }
}

function bresenhamDistribute(idealLengths, totalAvailable) {
    const floors = idealLengths.map(l => Math.floor(l * 1000) / 1000);
    const errors = idealLengths.map((l, i) => l - floors[i]);
    let remaining = Math.round((totalAvailable - floors.reduce((a, b) => a + b, 0)) * 1000) / 1000;

    const indices = errors.map((e, i) => ({ i, e })).sort((a, b) => b.e - a.e);
    const result = [...floors];
    const increment = longitud_minima_paquete;

    for (const { i } of indices) {
        if (remaining <= 0) break;
        result[i] += increment;
        remaining = Math.round((remaining - increment) * 1000) / 1000;
    }
    for (let i = 0; i < result.length; i++) {
        if (result[i] < longitud_minima_paquete) result[i] = longitud_minima_paquete;
    }
    return result;
}



const PHYSICS_FILETYPE_RULES = {
    scene: { constrainPropsToFilenameRange: false }
};

function shouldConstrainPropsToFilenameRange(entity) {
    const box = entity?.segments?.filename?.[0];
    const rule = PHYSICS_FILETYPE_RULES[box?.filetype];
    return rule ? rule.constrainPropsToFilenameRange !== false : true;
}











