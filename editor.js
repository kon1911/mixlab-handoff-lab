"use strict";

const canvas = document.querySelector(".board canvas");
const copy = document.querySelector("#copy");
const sizeControl = document.querySelector("#size");
const ink = document.querySelector("#ink");
const weight = document.querySelector("#weight");
const fileInput = document.querySelector("#image-file");
const imageStatus = document.querySelector("#image-status");
const alignButtons = [...document.querySelectorAll(".align button")];
const alignments = ["left", "center", "right"];
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const segmenter = new Intl.Segmenter("ko", { granularity: "grapheme" });
const model = {
  fontId: "default",
  ratio: "1:1",
  background: createPosterBackground(),
  text: copy.value,
  size: Number(sizeControl.value),
  color: ink.value,
  weight: weight.value,
  leading: 1.2,
  align: "left",
  x: 0.05,
  y: 0.565
};

function layoutText(ctx, state, width, height) {
  const margin = Math.ceil(width * 0.025);
  const maxWidth = width - margin * 2;
  const metrics = ctx.measureText("가나다 Ágj");
  const glyphHeight = state.fontId === "default" ? 0 : 2 * Math.max(metrics.actualBoundingBoxAscent, metrics.actualBoundingBoxDescent);
  const lineHeight = Math.ceil(Math.max(state.size * state.leading, glyphHeight));
  if (!state.text.trim()) {
    return {left: 0, top: 0, width: 0, height: 0, lines: [], lineHeight, truncated: false};
  }
  const capacity = Math.max(1, Math.floor((height - margin * 2) / lineHeight));
  const lines = [];
  let line = "";
  let truncated = false;
  for (const {segment} of segmenter.segment(state.text)) {
    const newline = segment === "\n";
    if (newline || (line && ctx.measureText(line + segment).width > maxWidth)) {
      lines.push(line);
      if (lines.length === capacity) {
        truncated = true;
        break;
      }
      line = "";
    }
    if (!newline) line += segment;
  }
  if (truncated) {
    const tail = Array.from(segmenter.segment(lines.pop()), item => item.segment);
    while (tail.length && ctx.measureText(tail.join("") + "…").width > maxWidth) tail.pop();
    lines.push(tail.join("") + "…");
  } else {
    lines.push(line);
  }
  const boxWidth = Math.min(maxWidth, Math.ceil(Math.max(...lines.map(s => ctx.measureText(s).width))));
  const boxHeight = lines.length * lineHeight;
  const left = clamp(state.x * width, margin, width - margin - boxWidth);
  const top = clamp(state.y * height, margin, height - margin - boxHeight);
  return {left, top, width: boxWidth, height: boxHeight, lines, lineHeight, truncated};
}

// The preview bitmap is rendered at export resolution.
function renderComposition(target, state) {
  const ctx = target.getContext("2d");
  const {width, height} = target;
  const image = state.background;
  const w = image.naturalWidth || image.width;
  const h = image.naturalHeight || image.height;
  const scale = Math.max(width / w, height / h);
  ctx.clearRect(0, 0, width, height);
  ctx.drawImage(image, (width - w * scale) / 2, (height - h * scale) / 2, w * scale, h * scale);
  ctx.font = state.weight + " " + state.size + 'px ' + canvasFamily(state.fontId);
  ctx.textAlign = state.align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = state.color;
  const box = layoutText(ctx, state, width, height);
  const offset = {left: 0, center: 0.5, right: 1}[state.align];
  box.lines.forEach((line, index) => {
    ctx.fillText(line, box.left + box.width * offset, box.top + (index + 0.5) * box.lineHeight, box.width || 1);
  });
  return box;
}

let bounds;
const heights = { "1:1": 1080, "4:5": 1350, "9:16": 1920 };
const ratioButtons = document.querySelectorAll(".ratios button");
const download = document.querySelector("#download");
const downloadStatus = document.querySelector("#download-status");
let imageLoading = false;
let exporting = false;
function updateDownloadButton() {
  download.disabled = fontLoading || imageLoading || exporting;
}

function setRatio(ratio) {
    if (ratio === model.ratio) return;
  model.ratio = ratio;
  canvas.height = heights[ratio];
  canvas.style.setProperty("--canvas-ratio", canvas.width / canvas.height);
  document.querySelector(".preview h2 small").textContent = ratio;
  document.querySelector(".canvas-info span:last-child").textContent =
    canvas.width + " × " + canvas.height + " px";
  for (const item of ratioButtons) {
    item.classList.toggle("selected", item.dataset.ratio === ratio);
    item.setAttribute("aria-pressed", String(item.dataset.ratio === ratio));
  }
}
for (const button of ratioButtons) {
  button.addEventListener("click", () => { setRatio(button.dataset.ratio); refresh(); });
}
const leading = document.querySelector("#leading");
leading.addEventListener("change", () => { model.leading = Number(leading.value); refresh(); });
download.addEventListener("click", async () => {
  const filename = "mixlab-" + model.ratio.replace(":", "x") + ".png";
  exporting = true;
  updateDownloadButton();
  downloadStatus.textContent = "PNG를 준비하고 있어요.";
  try {
    // toBlob snapshots the current rendered pixels even if editing continues.
    const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
    if (!blob) throw new Error("PNG encoding failed");
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    try {
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      downloadStatus.textContent = filename + " 다운로드를 요청했어요.";
    } finally {
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    }
  } catch {
    downloadStatus.textContent = "PNG를 만들거나 다운로드하지 못했어요. 다시 시도해 주세요.";
  } finally {
    exporting = false;
    updateDownloadButton();
  }
});

function refresh() {
  bounds = renderComposition(canvas, model);
  document.querySelector("#text-status").textContent = bounds.truncated
    ? "문구가 캔버스 높이를 넘었어요. 전체를 표시하려면 글자 크기를 줄여 주세요." : "";
}
copy.addEventListener("input", () => { model.text = copy.value; refresh(); });
sizeControl.addEventListener("input", () => {
  model.size = Number(sizeControl.value);
  sizeControl.style.setProperty("--fill", ((model.size - 16) / 240 * 100) + "%");
  document.querySelector(".size-row output").firstChild.data = model.size + " ";
  refresh();
});
ink.addEventListener("input", () => {
  model.color = ink.value;
  document.querySelector(".color output").value = ink.value.toUpperCase();
  refresh();
});
weight.addEventListener("change", () => { model.weight = weight.value; refresh(); });
alignButtons.forEach((button, index) => button.addEventListener("click", () => {
  model.align = alignments[index];
  model.x = [0.025, (1 - bounds.width / canvas.width) / 2, 1 - bounds.width / canvas.width - 0.025][index];
  alignButtons.forEach(item => {
    item.setAttribute("aria-pressed", String(item === button));
    item.classList.toggle("selected", item === button);
  });
  refresh();
}));

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {x: (event.clientX - rect.left) * canvas.width / rect.width,
          y: (event.clientY - rect.top) * canvas.height / rect.height};
}
function hitsText(point) {
  return model.text.trim() && point.x >= bounds.left && point.x <= bounds.left + bounds.width
    && point.y >= bounds.top && point.y <= bounds.top + bounds.height;
}
const undoMoveButton = document.querySelector("#undo-move");
let lastMoveStart = null;
let drag;

function undoLastMove() {
  if (!lastMoveStart || drag) return;
  model.x = lastMoveStart.x;
  model.y = lastMoveStart.y;
  lastMoveStart = null;
  undoMoveButton.disabled = true;
  refresh();
}

undoMoveButton.addEventListener("click", undoLastMove);
// Scope the shortcut to the canvas: text fields retain their native editing undo.
canvas.addEventListener("keydown", event => {
  if (event.defaultPrevented || event.isComposing || !event.ctrlKey || event.shiftKey ||
      event.altKey || event.metaKey || event.key.toLowerCase() !== "z") return;
  event.preventDefault();
  if (!event.repeat) undoLastMove();
});
canvas.addEventListener("pointerdown", event => {
  const point = canvasPoint(event);
  if (drag || event.button !== 0 || !hitsText(point)) return;
  canvas.focus({preventScroll: true});
  drag = {
    id: event.pointerId,
    dx: point.x - bounds.left,
    dy: point.y - bounds.top,
    startLeft: bounds.left,
    startTop: bounds.top
  };
  canvas.setPointerCapture(event.pointerId);
  canvas.style.cursor = "grabbing";
});
canvas.addEventListener("pointermove", event => {
  const point = canvasPoint(event);
  if (!drag) { canvas.style.cursor = hitsText(point) ? "grab" : ""; return; }
  if (drag.id !== event.pointerId) return;
  model.x = (point.x - drag.dx) / canvas.width;
  model.y = (point.y - drag.dy) / canvas.height;
  refresh();
  model.x = bounds.left / canvas.width;
  model.y = bounds.top / canvas.height;
});
canvas.addEventListener("pointerup", event => {
  if (!drag || drag.id !== event.pointerId) return;
  if (bounds.left === drag.startLeft && bounds.top === drag.startTop) return;
  lastMoveStart = {x: drag.startLeft / canvas.width, y: drag.startTop / canvas.height};
  undoMoveButton.disabled = false;
});
canvas.addEventListener("lostpointercapture", () => { drag = null; canvas.style.cursor = ""; });

const uploadButton = document.querySelector(".drop");
uploadButton.addEventListener("click", () => fileInput.click());
let loadVersion = 0;
async function checkImageSize(file) {
  const damaged = "이미지를 열 수 없어요. 파일이 손상되었는지 확인해 주세요.";
  if (!file.size) throw new Error("빈 이미지 파일이에요.");
  if (file.size > 32 * 1024 * 1024) throw new Error("32 MiB 이하의 이미지를 선택해 주세요.");
  const header = new Uint8Array(await file.slice(0, 24).arrayBuffer());
  let width, height;
  if ([137,80,78,71,13,10,26,10].every((b,i) => header[i] === b)) {
    if (header.length < 24) throw new Error(damaged);
    const view = new DataView(header.buffer);
    if (view.getUint32(8) !== 13 || view.getUint32(12) !== 0x49484452) throw new Error(damaged);
    width = view.getUint32(16);
    height = view.getUint32(20);
  } else if (header[0] === 255 && header[1] === 216 && header[2] === 255) {
    // Scan the bounded compressed data without allocating a decoded image.
    const data = new Uint8Array(await file.arrayBuffer());
    let pos = 2;
    while (pos + 4 <= file.size) {
      const bytes = data.subarray(pos, pos + 9);
      if (bytes[0] !== 255) break;
      if (bytes[1] === 255) { pos++; continue; }
      const marker = bytes[1];
      const length = bytes[2] * 256 + bytes[3];
      if (length < 2 || pos + 2 + length > file.size || marker === 0xda || marker === 0xd9) break;
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4,0xc8,0xcc].includes(marker)) {
        if (length < 8 || bytes.length < 9) break;
        height = bytes[5] * 256 + bytes[6];
        width = bytes[7] * 256 + bytes[8];
        break;
      }
      pos += 2 + length;
    }
  } else throw new Error("PNG 또는 JPEG 파일을 선택해 주세요.");
  if (!width || !height) throw new Error(damaged);
  if (width > 16384 || height > 16384 || width * height > 4096 ** 2)
    throw new Error("이미지가 너무 커요. 한 변 16,384px 이하, 총 16,777,216픽셀 이하로 줄여 주세요.");
}
fileInput.addEventListener("change", async () => {
  const file = fileInput.files[0];
  if (!file) return;
  fileInput.value = "";
  const version = ++loadVersion;
  imageLoading = true;
  updateDownloadButton();
  let url;
  imageStatus.classList.remove("error");
  imageStatus.textContent = "이미지를 읽는 중…";
  try {
    await checkImageSize(file);
    if (version !== loadVersion) return;
    url = URL.createObjectURL(file);
    const image = new Image();
    image.src = url;
    try { await image.decode(); }
    catch { throw new Error("이미지를 열 수 없어요. 파일이 손상되었는지 확인해 주세요."); }
    if (version !== loadVersion) return;
    model.background = image;
    refresh();
    uploadButton.querySelector("strong").textContent = "이미지 교체";
    imageStatus.textContent = file.name;
  } catch (error) {
    if (version === loadVersion) {
      imageStatus.classList.add("error");
      imageStatus.textContent = error.message;
    }
  } finally {
    if (url) URL.revokeObjectURL(url);
    if (version === loadVersion) {
      imageLoading = false;
      updateDownloadButton();
    }
  }
});
refresh();
initFontMenu();
