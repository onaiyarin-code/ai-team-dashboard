/* สั่งงานเลขาคิม: floating button + bottom sheet. Passcode stays in this browser's localStorage only. */
(function () {
  "use strict";
  var RELAY = "https://chom-office-relay.chom-office.workers.dev";
  var KEY = "chom_cmd_pass";
  var CHIPS = ["ขอคอนเทนต์โพสต์เช้านี้", "สรุปงานวันนี้", "เร่งงานค้าง"];
  var MAX = 1000;

  var css = [
    ".cmd-fab{position:fixed;z-index:50;bottom:calc(84px + env(safe-area-inset-bottom,0px));right:max(16px,calc(50vw - 204px));display:flex;align-items:center;gap:8px;min-height:48px;padding:0 20px;border:0;border-radius:999px;background:#1c1c1e;color:#fff;font:600 14px Prompt,Sarabun,'Noto Sans Thai',sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.18);cursor:pointer}",
    ".cmd-fab svg{width:18px;height:18px;flex:none}",
    ".cmd-fab:active{transform:scale(.97)}",
    ".cmd-back{position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.28);opacity:0;pointer-events:none;transition:opacity .2s}",
    ".cmd-back.on{opacity:1;pointer-events:auto}",
    ".cmd-sheet{position:fixed;z-index:61;left:50%;bottom:0;width:100%;max-width:440px;transform:translate(-50%,105%);transition:transform .25s ease;background:#fff;border-radius:24px 24px 0 0;padding:10px 20px calc(20px + env(safe-area-inset-bottom,0px));box-shadow:0 -10px 40px rgba(0,0,0,.12);font-family:Prompt,Sarabun,'Noto Sans Thai',sans-serif;color:#1c1c1e}",
    ".cmd-sheet.on{transform:translate(-50%,0)}",
    ".cmd-grab{width:40px;height:4px;border-radius:2px;background:#e1e1e6;margin:0 auto 14px}",
    ".cmd-sheet h2{font-size:18px;font-weight:700}",
    ".cmd-sub{margin-top:2px;font-size:12.5px;color:#8e8e93}",
    ".cmd-chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}",
    ".cmd-chip{border:1px solid #ececf0;background:#fafafb;color:#1c1c1e;border-radius:999px;padding:8px 14px;font:500 13px inherit;font-family:inherit;cursor:pointer}",
    ".cmd-chip:active{background:#f1f1f4}",
    ".cmd-ta,.cmd-pass{display:block;width:100%;margin-top:14px;border:1px solid #ececf0;border-radius:16px;padding:12px 14px;font:400 15px/1.5 Prompt,Sarabun,'Noto Sans Thai',sans-serif;color:#1c1c1e;background:#fff;outline:none}",
    ".cmd-ta{min-height:104px;resize:none}",
    ".cmd-ta:focus,.cmd-pass:focus{border-color:#1c1c1e}",
    ".cmd-row{display:flex;align-items:center;justify-content:space-between;margin-top:14px;gap:12px}",
    ".cmd-count{font-size:12px;color:#8e8e93}",
    ".cmd-link{border:0;background:none;color:#8e8e93;font:500 12px inherit;font-family:inherit;text-decoration:underline;cursor:pointer;padding:6px 0}",
    ".cmd-send{min-height:48px;padding:0 28px;border:0;border-radius:999px;background:#1c1c1e;color:#fff;font:600 15px Prompt,Sarabun,'Noto Sans Thai',sans-serif;cursor:pointer}",
    ".cmd-send[disabled]{opacity:.4;cursor:default}",
    ".cmd-note{margin-top:10px;font-size:13px;line-height:1.5;color:#5c5c64}",
    ".cmd-toast{position:fixed;z-index:70;left:50%;top:calc(16px + env(safe-area-inset-top,0px));transform:translate(-50%,-12px);max-width:88vw;background:#1c1c1e;color:#fff;font:500 13.5px/1.4 Prompt,Sarabun,'Noto Sans Thai',sans-serif;padding:11px 18px;border-radius:14px;opacity:0;pointer-events:none;transition:opacity .2s,transform .2s;text-align:center}",
    ".cmd-toast.on{opacity:1;transform:translate(-50%,0)}",
    ".cmd-toast.bad{background:#b3261e}"
  ].join("");
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  var fab = el("button", "cmd-fab");
  fab.type = "button"; fab.setAttribute("aria-label", "สั่งงานเลขาคิม");
  fab.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4 20-7z"/></svg>';
  fab.appendChild(document.createTextNode("สั่งงานเลขาคิม"));

  var back = el("div", "cmd-back");
  var sheet = el("div", "cmd-sheet"); sheet.setAttribute("role", "dialog"); sheet.setAttribute("aria-modal", "true"); sheet.setAttribute("aria-label", "สั่งงานเลขาคิม");
  var toast = el("div", "cmd-toast"); toast.setAttribute("role", "status");

  sheet.appendChild(el("div", "cmd-grab"));
  sheet.appendChild(el("h2", "", "สั่งงานเลขาคิม"));
  sheet.appendChild(el("div", "cmd-sub", "พิมพ์คำสั่ง เลขาคิมจะแจกงานให้ทีม"));

  // passcode step (first use)
  var passBox = el("div");
  var pass = el("input", "cmd-pass"); pass.type = "password"; pass.placeholder = "รหัสผ่านสั่งงาน"; pass.autocomplete = "off"; pass.setAttribute("aria-label", "รหัสผ่านสั่งงาน");
  passBox.appendChild(pass);
  passBox.appendChild(el("div", "cmd-note", "ครั้งแรกต้องใส่รหัสผ่าน เก็บไว้ในเครื่องนี้เท่านั้น"));
  sheet.appendChild(passBox);

  var chips = el("div", "cmd-chips");
  CHIPS.forEach(function (t) {
    var c = el("button", "cmd-chip", t); c.type = "button";
    c.onclick = function () { ta.value = ta.value ? (ta.value.replace(/\s+$/, "") + " " + t) : t; ta.focus(); upd(); };
    chips.appendChild(c);
  });
  sheet.appendChild(chips);

  var ta = el("textarea", "cmd-ta"); ta.placeholder = "เช่น ขอคอนเทนต์ที่จะโพสต์เช้านี้หน่อย"; ta.maxLength = MAX; ta.setAttribute("aria-label", "คำสั่งถึงเลขาคิม");
  sheet.appendChild(ta);

  var row = el("div", "cmd-row");
  var left = el("div");
  var count = el("div", "cmd-count", "0/" + MAX);
  var reset = el("button", "cmd-link", "เปลี่ยนรหัสผ่าน"); reset.type = "button";
  left.appendChild(count); left.appendChild(reset);
  var send = el("button", "cmd-send", "ส่งคำสั่ง"); send.type = "button"; send.disabled = true;
  row.appendChild(left); row.appendChild(send);
  sheet.appendChild(row);
  var note = el("div", "cmd-note"); note.hidden = true; sheet.appendChild(note);

  function getPass() { try { return localStorage.getItem(KEY) || ""; } catch (e) { return ""; } }
  function setPass(v) { try { if (v) localStorage.setItem(KEY, v); else localStorage.removeItem(KEY); } catch (e) {} }
  function needPass() { return !getPass(); }
  function upd() {
    passBox.hidden = !needPass();
    reset.hidden = needPass();
    count.textContent = ta.value.length + "/" + MAX;
    send.disabled = !ta.value.trim() || (needPass() && !pass.value.trim());
  }
  function say(msg, bad) {
    toast.textContent = msg; toast.className = "cmd-toast on" + (bad ? " bad" : "");
    clearTimeout(say.t); say.t = setTimeout(function () { toast.className = "cmd-toast" + (bad ? " bad" : ""); }, 3800);
  }
  function showNote(msg) { note.textContent = msg || ""; note.hidden = !msg; }

  var lastFocus = null;
  function open() { lastFocus = document.activeElement; showNote(""); upd(); back.classList.add("on"); sheet.classList.add("on"); setTimeout(function () { (needPass() ? pass : ta).focus(); }, 260); }
  function close() { back.classList.remove("on"); sheet.classList.remove("on"); if (lastFocus && lastFocus.focus) lastFocus.focus(); }

  fab.onclick = open; back.onclick = close;
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && sheet.classList.contains("on")) close(); });
  ta.addEventListener("input", upd); pass.addEventListener("input", upd);
  reset.onclick = function () { setPass(""); pass.value = ""; upd(); pass.focus(); };

  send.onclick = function () {
    var text = ta.value.trim(); if (!text) return;
    var pw = needPass() ? pass.value.trim() : getPass();
    send.disabled = true; send.textContent = "กำลังส่ง…"; showNote("");
    var ctl = typeof AbortController === "function" ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctl) ctl.abort(); }, 15000);
    fetch(RELAY + "/command", { method: "POST", headers: { "content-type": "application/json", "x-passcode": pw }, body: JSON.stringify({ text: text }), signal: ctl ? ctl.signal : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { return { s: r.status, d: d }; }); })
      .then(function (o) {
        if (o.s === 200 && o.d.ok) { setPass(pw); pass.value = ""; ta.value = ""; close(); say("ส่งคำสั่งให้เลขาคิมแล้ว"); }
        else if (o.s === 503) { showNote("ระบบสั่งงานยังไม่ได้ตั้งค่า ยังส่งคำสั่งไม่ได้ในตอนนี้"); say("ระบบสั่งงานยังไม่ได้ตั้งค่า", true); }
        else if (o.s === 401) { setPass(""); pass.value = ""; showNote("รหัสผ่านไม่ถูกต้อง ลองใหม่อีกครั้ง"); say("รหัสผ่านไม่ถูกต้อง", true); }
        else if (o.s === 429) { showNote("ส่งถี่เกินไป รอสักครู่แล้วลองใหม่"); say("ส่งถี่เกินไป รอสักครู่", true); }
        else { showNote("ส่งไม่สำเร็จ ลองใหม่อีกครั้ง"); say("ส่งไม่สำเร็จ ลองใหม่อีกครั้ง", true); }
      })
      .catch(function () { showNote("เชื่อมต่อไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่"); say("เชื่อมต่อไม่ได้ ลองใหม่อีกครั้ง", true); })
      .then(function () { clearTimeout(timer); send.textContent = "ส่งคำสั่ง"; upd(); });
  };

  function mount() { document.body.appendChild(fab); document.body.appendChild(back); document.body.appendChild(sheet); document.body.appendChild(toast); upd(); }
  if (document.body) mount(); else document.addEventListener("DOMContentLoaded", mount);
})();
