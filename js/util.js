/* util.js — helpers */
const U = {
  uid(prefix = "id") {
    return prefix + "_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  },
  now() { return Date.now(); },
  daysAgo(n, h = 12) { return Date.now() - n * 86400000 - h * 3600000; },
  hoursAgo(n) { return Date.now() - n * 3600000; },
  fmtDate(ts) {
    if (!ts) return "—";
    const d = new Date(ts);
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: d.getFullYear() !== new Date().getFullYear() ? "numeric" : undefined });
  },
  fmtDateTime(ts) {
    if (!ts) return "—";
    const d = new Date(ts);
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" }) + ", " + d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  },
  fmtMoney(n) {
    n = Number(n) || 0;
    return "₹" + n.toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  },
  fmtTimeAgo(ts) {
    if (!ts) return "";
    const s = (Date.now() - ts) / 1000;
    if (s < 60) return "just now";
    if (s < 3600) return Math.floor(s / 60) + "m ago";
    if (s < 86400) return Math.floor(s / 3600) + "h ago";
    if (s < 86400 * 7) return Math.floor(s / 86400) + "d ago";
    return this.fmtDate(ts);
  },
  initials(name) {
    return (name || "?").split(/\s+/).map(w => w[0]).slice(0, 2).join("").toUpperCase();
  },
  avatar(user, cls = "") {
    const u = user || {};
    const color = u.avatarColor || "linear-gradient(135deg,#0ea5e9,#4f46e5)";
    return `<div class="avatar ${cls}" style="background:${color}">${this.escape(this.initials(u.name || u.displayName))}</div>`;
  },
  stars(rating, size = "") {
    const r = Math.round(Number(rating) || 0);
    return `<span class="stars">${"★".repeat(r)}${"☆".repeat(5 - r)}</span>`;
  },
  ratingBadge(rating, count) {
    return `<span class="rating"><span class="stars">${"★".repeat(Math.round(rating || 0))}${"☆".repeat(5 - Math.round(rating || 0))}</span> ${Number(rating || 0).toFixed(1)}${count != null ? ` <span class="muted-3" style="font-weight:500">(${count})</span>` : ""}</span>`;
  },
  escape(s) {
    return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  },
  esc: null, // set below
  debounce(fn, ms = 300) {
    let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
  },
  el(html) { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstElementChild; },
  clamp(n, min, max) { return Math.max(min, Math.min(max, n)); },
  pct(part, whole) { return whole ? Math.round((part / whole) * 100) : 0; },
  csvDownload(filename, rows) {
    const csv = rows.map(r => r.map(c => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = filename; a.click(); URL.revokeObjectURL(a.href);
  },
  fileIcon(name) {
    const ext = (name || "").split(".").pop().toLowerCase();
    const map = { pdf: "📄", doc: "📝", docx: "📝", xls: "📊", xlsx: "📊", ppt: "📽️", pptx: "📽️", zip: "🗜️", png: "🖼️", jpg: "🖼️", jpeg: "🖼️", svg: "🖼️", mp4: "🎬", txt: "📃" };
    return map[ext] || "📎";
  },
  downloadSim(name, content) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([content], { type: "text/plain" }));
    a.download = name; a.click(); URL.revokeObjectURL(a.href);
  }
};
U.esc = U.escape;
