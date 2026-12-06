"use strict";

// Version 1 deliberately shares the record shape with the local library.
// Project fields explicitly in a stable order for export and duplicate comparison.
const TemplateFile = (() => {
  const maxBytes = 16 * 1024 * 1024;
  function requireFields(obj, keys, location) {
    if (!obj || typeof obj !== "object" || Array.isArray(obj))
      throw new Error(location + " 데이터는 객체여야 합니다.");
    for (const key of keys) {
      if (!Object.hasOwn(obj,key)) throw new Error(location + " 필수 데이터가 누락되었습니다 (" + key + ").");
    }
  }
  function dateOK(value) {
    if (typeof value !== "string" || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/.test(value)) return false;
    const time = Date.parse(value);
    return Number.isFinite(time) && new Date(time).toISOString() === value.replace(/(\d\d)Z$/, (_, seconds) => value.includes(".") ? seconds + "Z" : seconds + ".000Z");
  }
  function record(input,index) {
    const label = (index + 1) + "번째 템플릿";
    requireFields(input,["id","name","settings","createdAt","updatedAt"],label);
    const {id,name,createdAt,updatedAt} = input;
    requireFields(input.settings,["ratio","text","x","y","size","color","weight","align","leading"],label);
    const {ratio,text,x,y,size,color,weight,align,leading} = input.settings;
    const check = (valid,field) => { if (!valid) throw new Error(label + "의 " + field + " 값이 올바르지 않습니다."); };
    check(typeof id === "string" && id.trim() && !["cyber","promo","quote"].includes(id),"ID");
    check(typeof name === "string" && name.trim(),"이름");
    check(["1:1","4:5","9:16"].includes(ratio),"이미지 비율");
    check(typeof text === "string","텍스트");
    check([x,y].every(n => Number.isFinite(n) && n >= 0 && n <= 1),"좌표");
    check(Number.isInteger(size) && size >= 16 && size <= 256,"글자 크기");
    check(typeof color === "string" && /^#[0-9a-f]{6}$/i.test(color),"색상");
    const fontId = Object.hasOwn(input.settings,"fontId") ? input.settings.fontId : "default";
    check(fontId === "default" || fontCatalog.has(fontId),"글씨체");
    const validWeight = fontId === "default" ? ["400","700","900"].includes(weight)
      : fontCatalog.get(fontId)[3] ? typeof weight === "string" && /^[1-9]00$/.test(weight) && (fontId !== "noto-serif-kr" || weight !== "100") : weight === "400";
    check(validWeight,"굵기");
    check(["left","center","right"].includes(align),"정렬");
    check([1,1.2,1.5,2].includes(leading),"줄 간격");
    check(dateOK(createdAt) && dateOK(updatedAt) && Date.parse(updatedAt) >= Date.parse(createdAt),"날짜");
    return {id,name,settings:{ratio,text,x,y,size,color,weight,align,leading,fontId},createdAt,updatedAt};
  }
  function records(items) {
    if (!Array.isArray(items)) throw new Error("템플릿 목록은 배열이어야 합니다.");
    const ids = new Set();
    return items.map((item,index) => {
      const clean = record(item,index);
      if (ids.has(clean.id)) throw new Error("파일 안에 중복된 템플릿 ID가 있습니다.");
      ids.add(clean.id);
      return clean;
    });
  }
  async function decode(file) {
    if (file.size > maxBytes) throw new Error("JSON 파일 크기는 16 MiB 이하여야 합니다.");
    let text;
    try { text = new TextDecoder("utf-8",{fatal:true}).decode(await file.arrayBuffer()); }
    catch { throw new Error("파일을 UTF-8 텍스트로 읽을 수 없습니다."); }
    if (!text.trim()) throw new Error("JSON 파일이 비어 있습니다.");
    let doc;
    try { doc = JSON.parse(text); } catch { throw new Error("JSON 형식이 올바르지 않습니다."); }
    requireFields(doc,["app","schemaVersion","exportedAt","templates"],"파일");
    if (doc.app !== "MIXLAB") throw new Error("MIXLAB 템플릿 파일이 아닙니다.");
    if (doc.schemaVersion !== 1) throw new Error("지원하지 않는 파일 버전입니다.");
    if (!dateOK(doc.exportedAt)) throw new Error("내보내기 날짜가 올바르지 않습니다.");
    return records(doc.templates);
  }
  function encode(items,now) {
    const doc = {app:"MIXLAB",schemaVersion:1,exportedAt:now.toISOString(),templates:records(items)};
    return new Blob([JSON.stringify(doc,null,2)],{type:"application/json;charset=utf-8"});
  }
  return {records,decode,encode};
})();
