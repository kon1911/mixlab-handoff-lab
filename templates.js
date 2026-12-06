"use strict";

(() => {
  const key = "mixlab.templates.v1";
  const $ = selector => document.querySelector(selector);
  const list = $("#user-templates");
  const status = $("#library-status");
  const dialog = $("#template-dialog");
  const nameInput = $("#template-name");
  const submit = $("#confirm-template");
  const presets = {
    cyber: snapshot(),
    promo: { ...snapshot(), ratio: "4:5", text: "SPECIAL\nOFFER", size: 138, color: "#ffae78", x: .08, y: .26 },
    quote: { ...snapshot(), ratio: "9:16", text: "작은 시작이\n변화를 만든다.", size: 84, weight: "400", color: "#eedaff", align: "center", x: .22, y: .42, leading: 1.5 }
  };
  let records = [];
  let selected = "cyber";
  let operation;
  let busy = false;

  function snapshot() {
    const {ratio, text, x, y, size, color, weight, align, leading, fontId} = model;
    return {ratio, text, x, y, size, color, weight, align, leading, fontId};
  }

  function apply(settings) {
    setRatio(settings.ratio);
    for (const field of ["text","x","y","size","color","weight","align","leading"]) model[field] = settings[field];
    copy.value = model.text;
    sizeControl.value = model.size;
    sizeControl.style.setProperty("--fill", ((model.size - 16) / 240 * 100) + "%");
    $(".size-row output").firstChild.data = model.size + " ";
    ink.value = model.color;
    $(".color output").value = model.color.toUpperCase();
    weight.value = model.weight;
    leading.value = model.leading;
    alignButtons.forEach((button, index) => {
      const active = alignments[index] === model.align;
      button.classList.toggle("selected", active);
      button.setAttribute("aria-pressed", String(active));
    });
    refresh();
  }

  function read() {
    const raw = localStorage.getItem(key);
    if (raw === null) return [];
    try {
      const data = JSON.parse(raw);
      if (data.version !== 1) throw new Error();
      return TemplateFile.records(data.templates);
    } catch {
      throw new Error("템플릿 저장 데이터가 손상되었거나 버전이 달라요. 기존 데이터는 보존했어요.");
    }
  }
  function el(tag, text, cls) {
    const node = document.createElement(tag);
    node.textContent = text;
    if (cls) node.className = cls;
    return node;
  }
  function highlight() {
    document.querySelectorAll("[data-preset], [data-template]").forEach(button => {
      const active = (button.dataset.preset || button.dataset.template) === selected;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    for (const button of list.querySelectorAll("[data-edit]")) {
      button.disabled = button.dataset.edit !== selected;
      button.title = button.disabled ? "이 템플릿을 먼저 불러오세요" : "현재 설정으로 업데이트";
    }
  }
  function load(id, settings) {
    selectFont(settings.fontId || "default", () => { apply(settings); selected = id; highlight(); });
  }
  function showList() {
    list.replaceChildren();
    if (!records.length) list.append(el("small","저장한 템플릿이 없어요."));
    for (const item of records) {
      const row = el("div","","user-card");
      const card = el("button","","template");
      card.dataset.template = item.id;
      const swatch = el("span","Aa","thumb swatch");
      if (fontCatalog.has(item.settings.fontId)) {
        const glyph = el("span","","sample-ink");
        glyph.style.setProperty("--sample","url(./assets/fonts/"+item.settings.fontId+"/thumb.png)");
        swatch.replaceChildren(glyph);
      }
      swatch.style.color = item.settings.color;
      swatch.style.fontWeight = item.settings.weight;
      const caption = el("span","");
      caption.append(el("strong",item.name),el("small",item.settings.ratio));
      card.append(swatch,caption);
      card.onclick = () => load(item.id,item.settings);
      const edit = el("button","수정");
      edit.dataset.edit = item.id;
      edit.onclick = () => openDialog("edit",item);
      const remove = el("button","삭제");
      remove.onclick = () => openDialog("delete",item);
      const actions = el("div","","row-actions");
      actions.append(edit,remove);
      row.append(card,actions);
      list.append(row);
    }
    highlight();
  }
  function explain(error) {
    if (error.name === "QuotaExceededError") return "브라우저 저장 공간이 부족해요. 기존 템플릿은 유지했어요.";
    if (error.name === "SecurityError") return "브라우저가 로컬 저장소 접근을 차단했어요.";
    return error.message || "템플릿 저장소를 사용할 수 없어요.";
  }
  function reload() {
    try {
      records = read();
      if (!Object.hasOwn(presets,selected) && !records.some(item => item.id === selected)) selected = null;
      status.textContent = "";
      showList();
    } catch (error) { status.textContent = explain(error); }
  }
  function openDialog(mode, item) {
    operation = {mode,item};
    const deleting = mode === "delete";
    $("#dialog-title").textContent = {create:"새 템플릿 저장",edit:"템플릿 수정",delete:"템플릿 삭제"}[mode];
    $("#dialog-hint").textContent = deleting ? "‘" + item.name + "’ 템플릿을 삭제할까요?"
      : mode === "edit" ? "현재 편집 설정으로 이 템플릿을 업데이트해요." : "이미지는 이 브라우저에서 처리해요. 템플릿 이름과 문구는 로컬에 저장되므로 민감한 정보는 입력하지 마세요.";
    $("#name-field").hidden = deleting;
    nameInput.value = item?.name || "";
    $("#dialog-error").textContent = "";
    submit.textContent = {create:"저장",edit:"업데이트",delete:"삭제"}[mode];
    dialog.showModal();
    if (deleting) $("#cancel-template").focus();
    else { nameInput.focus(); nameInput.select(); }
  }

  $("#save-template").onclick = () => openDialog("create");
  $("#cancel-template").onclick = () => dialog.close();
  dialog.oncancel = event => { if (busy) event.preventDefault(); };
  for (const button of document.querySelectorAll("[data-preset]")) {
    button.onclick = () => load(button.dataset.preset,presets[button.dataset.preset]);
  }
  $("#template-form").onsubmit = async event => {
    event.preventDefault();
    if (busy) return;
    const {mode,item} = operation;
    const name = nameInput.value.trim();
    if (mode !== "delete" && !name) {
      $("#dialog-error").textContent = "템플릿 이름을 입력해 주세요.";
      nameInput.focus();
      return;
    }
    busy = true;
    submit.disabled = $("#cancel-template").disabled = true;
    const settings = snapshot();
    const commit = () => {
      const next = read();
      const now = new Date().toISOString();
      let nextSelected = selected;
      if (mode === "create") {
        const id = crypto.randomUUID?.() || Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2,"0")).join("");
        next.push({id,name,settings,createdAt:now,updatedAt:now});
        nextSelected = id;
      } else {
        const index = next.findIndex(t => t.id === item.id);
        if (index < 0 || next[index].updatedAt !== item.updatedAt)
          throw new Error("다른 창에서 템플릿을 변경했어요. 취소한 뒤 목록에서 다시 선택해 주세요.");
        if (mode === "edit") next[index] = {...next[index],name,settings,updatedAt:now};
        else {
          next.splice(index,1);
          if (selected === item.id) nextSelected = null;
        }
      }
      localStorage.setItem(key,JSON.stringify({version:1,templates:next}));
      records = next;
      selected = nextSelected;
    };
    try {
      if (navigator.locks) await navigator.locks.request(key,commit);
      else commit();
      dialog.close();
      showList();
      status.textContent = {create:"새 템플릿을 저장했어요.",edit:"템플릿을 업데이트했어요.",delete:"템플릿을 삭제했어요."}[mode];
    } catch (error) { $("#dialog-error").textContent = explain(error); }
    finally { busy = false; submit.disabled = $("#cancel-template").disabled = false; }
  };
  const picker = $("#json-file");
  const importButton = $("#import-templates");
  const exportButton = $("#export-templates");
  importButton.onclick = () => picker.click();
  picker.onchange = async () => {
    const file = picker.files[0];
    picker.value = "";
    if (!file || importButton.disabled) return;
    importButton.disabled = exportButton.disabled = true;
    status.textContent = "템플릿 파일을 확인하고 있어요…";
    try {
      const imported = await TemplateFile.decode(file);
      const merge = () => {
        const current = read();
        const byId = new Map(current.map(item => [item.id,item]));
        const additions = [];
        for (const item of imported) {
          if (!byId.has(item.id)) additions.push(item);
          else if (JSON.stringify(byId.get(item.id)) !== JSON.stringify(item))
            throw new Error("기존 템플릿과 ID가 충돌합니다. 가져오기를 취소했어요.");
        }
        const next = current.concat(additions);
        if (additions.length) localStorage.setItem(key,JSON.stringify({version:1,templates:next}));
        records = next;
        showList();
        status.textContent = "템플릿 가져오기가 완료되었습니다. 추가 " + additions.length
          + "개 · 중복 건너뜀 " + (imported.length - additions.length) + "개";
      };
      if (navigator.locks) await navigator.locks.request(key,merge);
      else merge();
    } catch (error) { status.textContent = explain(error); }
    finally { importButton.disabled = exportButton.disabled = false; }
  };
  exportButton.onclick = () => {
    try {
      const now = new Date();
      const date = [now.getFullYear(),now.getMonth()+1,now.getDate()].map(n => String(n).padStart(2,"0")).join("-");
      const url = URL.createObjectURL(TemplateFile.encode(read(),now));
      const link = document.createElement("a");
      try {
        link.href = url;
        link.download = "mixlab-templates-" + date + ".json";
        document.body.appendChild(link);
        link.click();
        status.textContent = "템플릿 JSON 다운로드를 요청했어요.";
      } finally { link.remove(); setTimeout(() => URL.revokeObjectURL(url),30000); }
    } catch (error) { status.textContent = explain(error); }
  };
  window.addEventListener("storage", event => { if (event.key === key || event.key === null) reload(); });
  reload();
})();


