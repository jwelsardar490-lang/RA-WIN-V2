(() => {
  "use strict";
  const SERVICE_ORIGIN = new URL(document.currentScript.src).origin;
  const endpoint = path => SERVICE_ORIGIN + path;
  const badge = document.getElementById("badge");
  const ui = document.getElementById("ui");
  if (!badge || !ui || window.__RA_WIN_LOADED__) return;
  window.__RA_WIN_LOADED__ = true;

  let verified = false, busy = false, dragging = false, pointer = null;
  let previewPanel = null;

  const api = async (url, body={}) => {
    const r = await fetch(endpoint(url), {method:"POST", headers:{"Content-Type":"application/json"}, credentials:"include", body:JSON.stringify(body)});
    const data = await r.json().catch(()=>({}));
    if (!r.ok) throw new Error(data.error || "Request failed");
    return data;
  };

  function showKeyPanel() {
    const backdrop = document.createElement("div");
    backdrop.className = "panel-backdrop";
    backdrop.innerHTML = `<section class="key-panel" role="dialog" aria-modal="true" aria-label="RA WIN access verification">
      <h2 class="key-title">RA WIN</h2><p class="key-sub">SECURE ACCESS VERIFICATION</p>
      <form id="key-form"><input class="key-input" id="key-input" type="password" autocomplete="current-password" placeholder="ENTER ACCESS KEY" required maxlength="160">
      <button class="verify-btn" type="submit">VERIFY ACCESS</button><p class="panel-message" id="panel-message"></p></form></section>`;
    ui.appendChild(backdrop);
    const form = backdrop.querySelector("#key-form"), input = backdrop.querySelector("#key-input"), msg = backdrop.querySelector("#panel-message");
    input.focus();
    form.addEventListener("submit", async e => {
      e.preventDefault();
      const btn = form.querySelector("button");
      btn.disabled = true; btn.textContent = "VERIFYING...";
      try {
        await api("/api/verify-key", {key:input.value});
        verified = true;
        backdrop.remove();
        showPreviewPanel();
      } catch (err) {
        msg.textContent = err.message;
        btn.disabled = false; btn.textContent = "VERIFY ACCESS";
      }
    });
  }

  function showPreviewPanel() {
    if (previewPanel) previewPanel.remove();
    previewPanel = document.createElement("div");
    previewPanel.className = "preview-backdrop";
    previewPanel.innerHTML = `<section class="preview-panel" role="dialog" aria-label="RA WIN visual preview">
      <div class="preview-head"><strong>RA WIN CONTROL</strong><span>ACCESS OK</span></div>
      <p class="preview-caption">CANDLE ANIMATION PREVIEW</p>
      <p class="preview-warning">VISUAL DEMO ONLY — NOT A MARKET SIGNAL. No CALL/PUT advice and no trades are generated.</p>
      <button class="preview-run" id="preview-run" type="button">RUN VISUAL PREVIEW</button>
      <button class="preview-close" id="preview-close" type="button">CLOSE</button>
      <div class="preview-status" id="preview-status">Ready</div>
    </section>`;
    ui.appendChild(previewPanel);
    previewPanel.querySelector("#preview-run").addEventListener("click", runVisualPreview);
    previewPanel.querySelector("#preview-close").addEventListener("click", () => previewPanel.remove());
  }

  async function restoreSession() {
    try {
      const r = await fetch(endpoint("/api/session"), {credentials:"include"});
      const d = await r.json();
      verified = !!d.authorized;
      if (verified) showPreviewPanel();
    } catch (_) {}
  }

  function showCandlePreview() {
    const old = ui.querySelector(".preview-candles");
    if (old) old.remove();
    const group = document.createElement("div");
    group.className = "preview-candles";
    group.setAttribute("aria-label", "Decorative candle animation preview");
    group.innerHTML = `<div class="preview-stamp">VISUAL PREVIEW ONLY</div><div class="preview-candle green"><i></i><b></b></div><div class="preview-candle red"><i></i><b></b></div><div class="preview-candle green"><i></i><b></b></div><div class="preview-candle red"><i></i><b></b></div><div class="preview-candle green"><i></i><b></b></div>`;
    ui.appendChild(group);
    setTimeout(() => group.remove(), 6500);
  }

  async function runVisualPreview() {
    if (busy) return;
    busy = true;
    const button = previewPanel?.querySelector("#preview-run");
    const status = previewPanel?.querySelector("#preview-status");
    if (button) { button.disabled = true; button.textContent = "PREVIEW RUNNING..."; }
    if (status) status.textContent = "Rendering decorative candle animation…";
    const layer = document.createElement("div");
    layer.className = "analysis-layer";
    layer.innerHTML = `<div class="scanline"></div><div class="radar"><div class="radar-sweep"></div></div><div class="analysis-label">VISUAL PREVIEW</div>`;
    ui.appendChild(layer);
    await new Promise(resolve => setTimeout(resolve, 4500));
    layer.remove();
    showCandlePreview();
    if (status) status.textContent = "Preview complete — no signal generated.";
    if (button) { button.disabled = false; button.textContent = "RUN VISUAL PREVIEW AGAIN"; }
    busy = false;
  }

  badge.addEventListener("pointerdown", e => {
    if (e.button !== undefined && e.button !== 0) return;
    const r = badge.getBoundingClientRect();
    pointer = {id:e.pointerId,x:e.clientX,y:e.clientY,left:r.left,top:r.top};
    dragging = false;
    try { badge.setPointerCapture(e.pointerId); } catch (_) {}
  });
  badge.addEventListener("pointermove", e => {
    if (!pointer || pointer.id !== e.pointerId) return;
    const dx=e.clientX-pointer.x, dy=e.clientY-pointer.y;
    if (!dragging && Math.hypot(dx,dy)<6) return;
    dragging=true;
    badge.style.left=Math.max(8,Math.min(innerWidth-badge.offsetWidth-8,pointer.left+dx))+"px";
    badge.style.top=Math.max(8,Math.min(innerHeight-badge.offsetHeight-8,pointer.top+dy))+"px";
  });
  const endDrag = e => { if(pointer && (!e || pointer.id===e.pointerId)) pointer=null; };
  badge.addEventListener("pointerup",endDrag);
  badge.addEventListener("pointercancel",endDrag);
  badge.addEventListener("lostpointercapture",endDrag);
  badge.addEventListener("click", e => {
    if (dragging) { e.preventDefault(); e.stopPropagation(); dragging=false; return; }
    if (!verified) showKeyPanel();
    else showPreviewPanel();
  });

  restoreSession();
})();
