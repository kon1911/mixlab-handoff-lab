"use strict";

const fontCatalog = new Map([
  ["noto-sans-kr", ["Noto Sans KR","본고딕","선명한 고딕 · 정보와 안내",true]],
  ["noto-serif-kr", ["Noto Serif KR","본명조","차분한 명조 · 문장과 인용",true]],
  ["black-han-sans", ["Black Han Sans","검은고딕","두꺼운 제목 · 스포츠와 이벤트",false]],
  ["jua", ["Jua","배민 주아체","둥근 획 · 카페와 일상",false]],
  ["nanum-pen-script", ["Nanum Pen Script","나눔손글씨 펜","손글씨 · 여행과 편지",false]]
]);
const systemFont = 'Arial, "Malgun Gothic", sans-serif';
function canvasFamily(id) {
  return fontCatalog.has(id) ? '"ML-' + id + '", ' + systemFont : systemFont;
}
const pendingFonts = new Map();
function ensureFont(id) {
  if (!pendingFonts.has(id)) {
    const sheet = document.createElement("link");
    sheet.rel = "stylesheet";
    sheet.href = "./assets/fonts/" + id + "/face.css";
    const ready = new Promise((resolve,reject) => {
      sheet.onerror = () => reject(new Error("stylesheet"));
      sheet.onload = async () => {
        try {
          const faces = await document.fonts.load('400 32px "ML-' + id + '"','가나다 Aa');
          if (!faces.length || !faces.every(f => f.status === "loaded")) throw new Error("font");
          resolve();
        } catch (error) { reject(error); }
      };
      document.head.append(sheet);
    }).catch(error => { pendingFonts.delete(id); sheet.remove(); throw error; });
    pendingFonts.set(id,ready);
  }
  return pendingFonts.get(id);
}
let fontRequest = 0;
let fontLoading = false;
let previousWeight = "700";
function selectFont(id, commit) {
  const request = ++fontRequest;
  const note = document.querySelector("#font-status");
  const apply = () => {
    if (request !== fontRequest) return;
    fontLoading = false;
    const info = fontCatalog.get(id);
    const single = info && !info[3];
    if (!fontCatalog.has(model.fontId) || fontCatalog.get(model.fontId)[3]) previousWeight = model.weight;
    const weights = ["100","200","300","400","500","600","700","800","900"];
    const supported = single ? ["400"] : info ? weights.slice(id === "noto-serif-kr" ? 1 : 0) : ["400","700","900"];
    const labels = {"400":"Regular","700":"Bold","900":"Black"};
    weight.replaceChildren(...supported.map(v => new Option(labels[v] || v,v)));
    weight.disabled = Boolean(single);
    model.weight = single ? "400" : supported.includes(previousWeight) ? previousWeight : "400";
    model.fontId = id;
    if (commit) commit();
    weight.value = model.weight;
    note.textContent = single ? "이 서체는 한 가지 굵기를 제공합니다." : "";
    document.querySelector("#font-name").textContent = info ? info[1] : "기본 글씨체";
    for (const button of document.querySelectorAll("[data-font]")) {
      const active = button.dataset.font === id;
      button.classList.toggle("selected",active);
      button.setAttribute("aria-pressed",String(active));
    }
    document.querySelector("#font-menu").open = false;
    updateDownloadButton();
    refresh();
  };
  if (id === "default") { apply(); return; }
  fontLoading = true;
  updateDownloadButton();
  note.textContent = fontCatalog.get(id)[1] + " 불러오는 중…";
  return ensureFont(id).then(apply,() => {
    if (request !== fontRequest) return;
    fontLoading = false;
    updateDownloadButton();
    note.textContent = "글씨체 파일을 읽지 못했어요. 현재 서체를 유지합니다. 다시 선택해 주세요.";
  });
}
function initFontMenu() {
  const list = document.querySelector("#font-options");
  for (const [id,[name,ko,desc]] of fontCatalog) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.font = id;
    button.setAttribute("aria-pressed","false");
    const preview = new Image();
    preview.loading = "lazy";
    preview.src = "./assets/fonts/"+id+"/specimen.png";
    preview.alt = "가나다 Aa";
    const label = document.createElement("strong");
    label.textContent = ko + " · " + name;
    const description = document.createElement("small");
    description.textContent = desc;
    button.append(preview,label,description);
    button.onclick = () => selectFont(id);
    list.append(button);
  }
  document.querySelector("#font-reset").onclick = () => selectFont("default");
}
