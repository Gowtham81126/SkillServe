/* ui.js — modal, toast, confirm, dropdown helpers */
const UI = {
  modal(options) {
    // options: {title, body(HTML or fn(container)), footer(HTML), size, onOpen}
    const overlay = U.el(`<div class="modal-overlay"><div class="modal ${options.size ? "modal-" + options.size : ""}">
      <div class="modal-head"><h3>${U.escape(options.title || "")}</h3><button class="icon-btn" data-close>✕</button></div>
      <div class="modal-body"></div>
      ${options.footer !== undefined ? `<div class="modal-foot">${options.footer}</div>` : ""}
    </div></div>`);
    const body = overlay.querySelector(".modal-body");
    if (typeof options.body === "function") options.body(body, overlay.querySelector(".modal"));
    else body.innerHTML = options.body || "";
    const close = () => { overlay.remove(); document.removeEventListener("keydown", esc); };
    const esc = e => { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", esc);
    overlay.addEventListener("mousedown", e => { if (e.target === overlay) close(); });
    overlay.querySelector("[data-close]").onclick = close;
    overlay.querySelectorAll("[data-close-inline]").forEach(b => b.onclick = close);
    document.getElementById("modal-root").appendChild(overlay);
    if (options.onOpen) options.onOpen(overlay.querySelector(".modal"), close);
    return { close, el: overlay };
  },

  confirm(title, message, onConfirm, opts = {}) {
    const m = this.modal({
      title, size: "sm",
      body: `<p class="muted" style="font-size:14px">${message}</p>`,
      footer: `<button class="btn btn-ghost" data-close-inline>Cancel</button><button class="btn ${opts.danger ? "btn-danger" : "btn-primary"}" id="cf-yes">${opts.confirmText || "Confirm"}</button>`
    });
    m.el.querySelector("#cf-yes").onclick = () => { onConfirm(); m.close(); };
    return m;
  },

  prompt(title, fields, onSubmit, opts = {}) {
    // fields: [{name,label,type,value,required,placeholder,hint,options:[{v,t}]}]
    const m = this.modal({
      title, size: opts.size || "md",
      body: `<form id="prompt-form" novalidate>${fields.map(f => {
        if (f.type === "textarea") return `<div class="field"><label>${f.label}${f.required ? ' <span class="req">*</span>' : ""}</label><textarea name="${f.name}" placeholder="${f.placeholder || ""}" ${f.required ? "required" : ""}>${f.value || ""}</textarea>${f.hint ? `<div class="hint">${f.hint}</div>` : ""}</div>`;
        if (f.type === "select") return `<div class="field"><label>${f.label}${f.required ? ' <span class="req">*</span>' : ""}</label><select name="${f.name}" ${f.required ? "required" : ""}>${(f.options || []).map(o => `<option value="${o.v}" ${o.v === f.value ? "selected" : ""}>${o.t}</option>`).join("")}</select></div>`;
        if (f.type === "checkbox") return `<div class="field"><label class="check-row" style="display:flex"><input type="checkbox" name="${f.name}" ${f.value ? "checked" : ""}><div><div class="cr-title">${f.label}</div>${f.hint ? `<div class="cr-desc">${f.hint}</div>` : ""}</div></label></div>`;
        if (f.type === "chips") return `<div class="field"><label>${f.label}</label><div class="chip-select" data-chips="${f.name}">${(f.options || []).map(o => `<span class="chip ${f.value && f.value.includes(o) ? "selected" : ""}" data-val="${o}">${o}</span>`).join("")}</div>${f.hint ? `<div class="hint">${f.hint}</div>` : ""}</div>`;
        if (f.type === "file") return `<div class="field"><label>${f.label}</label><input type="file" name="${f.name}" ${f.multiple ? "multiple" : ""}><div class="hint">${f.hint || "Attachment stored locally as metadata only."}</div></div>`;
        return `<div class="field"><label>${f.label}${f.required ? ' <span class="req">*</span>' : ""}</label><input type="${f.type || "text"}" name="${f.name}" value="${U.escape(f.value || "")}" placeholder="${f.placeholder || ""}" ${f.required ? "required" : ""} ${f.min != null ? `min="${f.min}"` : ""} ${f.step ? `step="${f.step}"` : ""}>${f.hint ? `<div class="hint">${f.hint}</div>` : ""}</div>`;
      }).join("")}</form>`,
      footer: `<button class="btn btn-ghost" data-close-inline>Cancel</button><button class="btn btn-primary" id="p-submit">${opts.submitText || "Save"}</button>`
    });
    // chips toggle
    m.el.querySelectorAll("[data-chips]").forEach(box => {
      box.addEventListener("click", e => {
        const c = e.target.closest(".chip"); if (!c) return;
        c.classList.toggle("selected");
      });
    });
    m.el.querySelector("#p-submit").onclick = () => {
      const form = m.el.querySelector("#prompt-form");
      const data = {};
      let valid = true;
      form.querySelectorAll("[required]").forEach(inp => {
        const f = inp.closest(".field");
        if (!inp.value.trim()) { f.classList.add("invalid"); valid = false; } else f.classList.remove("invalid");
      });
      if (!valid) { this.toast("Please fill in all required fields", "error"); return; }
      form.querySelectorAll("input,select,textarea").forEach(inp => {
        if (inp.type === "checkbox") data[inp.name] = inp.checked;
        else if (inp.type === "file") data[inp.name] = inp.files.length ? [...inp.files].map(f => ({ name: f.name, size: (f.size / 1024).toFixed(1) + " KB" })) : [];
        else data[inp.name] = inp.value;
      });
      form.querySelectorAll("[data-chips]").forEach(box => {
        data[box.dataset.chips] = [...box.querySelectorAll(".chip.selected")].map(c => c.dataset.val);
      });
      const res = onSubmit(data, m);
      if (res !== false) m.close();
    };
    return m;
  },

  toast(msg, type = "success", title) {
    const icons = { success: "✅", error: "❌", warning: "⚠️", info: "ℹ️" };
    const t = U.el(`<div class="toast ${type}"><span>${icons[type] || icons.info}</span><div>${title ? `<b>${U.escape(title)}</b><br>` : ""}${U.escape(msg)}</div><span class="t-close">✕</span></div>`);
    t.querySelector(".t-close").onclick = () => t.remove();
    document.getElementById("toast-root").appendChild(t);
    setTimeout(() => { t.style.opacity = "0"; t.style.transition = "opacity .3s"; setTimeout(() => t.remove(), 350); }, 4200);
  },

  dropdown(anchor, items, opts = {}) {
    // items: [{label, icon, danger, onclick, href}]
    document.querySelectorAll(".dropdown.open").forEach(d => d.remove());
    const dd = U.el(`<div class="dropdown open" style="position:fixed;z-index:300"></div>${items.map(i =>
      i.divider ? "" : ""
    ).join("")}`);
    dd.innerHTML = items.map(i =>
      i.divider ? "<hr>" : `<div class="dd-item ${i.danger ? "danger" : ""}" data-i="${items.indexOf(i)}">${i.icon ? `<span>${i.icon}</span>` : ""}<span>${i.label}</span></div>`
    ).join("");
    document.body.appendChild(dd);
    const rect = anchor.getBoundingClientRect();
    const w = dd.offsetWidth, h = dd.offsetHeight;
    let top = rect.bottom + 6;
    let left = opts.align === "left" ? rect.left : rect.right - w;
    if (top + h > window.innerHeight - 8) top = Math.max(8, rect.top - h - 6);
    left = Math.max(8, Math.min(left, window.innerWidth - w - 8));
    dd.style.top = top + "px";
    dd.style.left = left + "px";
    dd.querySelectorAll(".dd-item").forEach(el => {
      el.onclick = () => { const it = items[+el.dataset.i]; dd.remove(); it.onclick && it.onclick(); };
    });
    const close = e => { if (!dd.contains(e.target) && e.target !== anchor) { dd.remove(); document.removeEventListener("click", close); } };
    setTimeout(() => document.addEventListener("click", close), 0);
    return dd;
  },

  loading(container, rows = 3) {
    container.innerHTML = Array(rows).fill(`<div class="card card-pad" style="margin-bottom:12px"><div class="skeleton" style="height:14px;width:40%;margin-bottom:10px"></div><div class="skeleton" style="height:12px;width:80%"></div></div>`).join("");
  },

  empty(icon, title, msg, actionHtml = "") {
    return `<div class="empty-state"><div class="es-ico">${icon}</div><h3>${title}</h3><p>${msg}</p>${actionHtml}</div>`;
  },

  fieldError(field, msg) {
    field.classList.add("invalid");
    let em = field.querySelector(".error-msg");
    if (!em) { em = U.el(`<div class="error-msg"></div>`); field.appendChild(em); }
    em.textContent = msg;
  }
};
