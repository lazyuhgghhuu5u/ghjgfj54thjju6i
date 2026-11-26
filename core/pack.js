function packPosition(p) { return [p.x, p.y, p.z, p.w, p.h].join(","); }
function unpackPosition(str) {
    if (!str) return { x: "", y: "", z: "", w: "", h: "" };
    const p = str.split(",");
    return { x: p[0] ?? "", y: p[1] ?? "", z: p[2] ?? "", w: p[3] ?? "", h: p[4] ?? "" };
}

function packAnchorPoint(p) { return p.x + "," + p.y; }
function unpackAnchorPoint(str) {
    if (!str) return { x: "0.5", y: "0.5" };
    const p = str.split(",");
    return { x: p[0] ?? "0.5", y: p[1] ?? "0.5" };
}

function packColorRgb(p) { return p.r + "," + p.g + "," + p.b; }
function unpackColorRgb(str) {
    if (!str) return { r: "0", g: "0", b: "0" };
    const p = str.split(",");
    return { r: p[0] ?? "0", g: p[1] ?? "0", b: p[2] ?? "0" };
}

function packOriginalSize(p) { return p.w + "," + p.h; }
function unpackOriginalSize(str) {
    if (!str) return { w: "-1", h: "-1" };
    const p = str.split(",");
    return { w: p[0] ?? "-1", h: p[1] ?? "-1" };
}

function packVideoAudio(p) { return [p.t1, p.duration, p.speed, p.volume, p.end].join(","); }
function unpackVideoAudio(str) {
    if (!str) return { t1: "00:00:00", duration: "", speed: "1", volume: "100", end: "" };
    const p = str.split(",");
    return {
        t1: p[0] ?? "00:00:00",
        duration: p[1] ?? "",
        speed: p[2] ?? "1",
        volume: p[3] ?? "100",
        end: p[4] ?? ""
    };
}