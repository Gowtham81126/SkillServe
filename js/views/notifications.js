/* views/notifications.js */
Router.routes["/notifications"] = {
  state: { filter: "all" },

  icons: { proposal: "📨", message: "💬", project: "📁", collaboration: "🤝", deadline: "⏰", negotiation: "💼", system: "⚙️" },
  colors: { proposal: "var(--primary-50)", message: "#e0f2fe", project: "#f3e8ff", collaboration: "#fef3c7", deadline: "var(--danger-50)", negotiation: "#ffedd5" },

  render(el) {
    const me = Auth.currentUser();
    const notifs = DB.query("notifications", { where: n => n.userId === me.id, sort: ["createdAt", "desc"] });
    const filters = [["all", "All"], ["unread", "Unread"], ["proposal", "Proposals"], ["message", "Messages"], ["project", "Projects"]];
    const list = this.state.filter === "all" ? notifs : this.state.filter === "unread" ? notifs.filter(n => !n.read) : notifs.filter(n => n.type === this.state.filter);
    const unread = notifs.filter(n => !n.read).length;

    el.innerHTML = `
      <div class="page-head"><div><h1>Notifications</h1><p>${unread} unread notification${unread === 1 ? "" : "s"}</p></div>
      <div class="page-actions">${unread ? `<button class="btn btn-outline" id="mark-all">✓ Mark all read</button>` : ""}</div></div>
      <div class="tabs">${filters.map(([k, t]) => `<button class="${this.state.filter === k ? "active" : ""}" data-f="${k}">${t}</button>`).join("")}</div>
      <div class="card">${list.length ? list.map(n => `
        <div class="notif-item ${n.read ? "" : "unread"}" data-n="${n.id}" style="cursor:pointer">
          <div class="n-ico" style="background:${this.colors[n.type] || "var(--surface-2)"}">${this.icons[n.type] || "🔔"}</div>
          <div style="flex:1;min-width:0"><div class="n-title">${U.escape(n.title)}</div><div class="n-body">${U.escape(n.body)}</div></div>
          <div style="text-align:right"><div class="n-time">${U.fmtTimeAgo(n.createdAt)}</div>${!n.read ? '<span class="badge badge-primary" style="font-size:9.5px;margin-top:4px">NEW</span>' : ""}</div>
        </div>`).join("") : UI.empty("🔔", "No notifications", "You're all caught up!")}</div>`;

    el.querySelectorAll("[data-f]").forEach(b => b.onclick = () => { this.state.filter = b.dataset.f; this.render(el); });
    el.querySelectorAll("[data-n]").forEach(item => item.onclick = () => {
      const n = DB.find("notifications", item.dataset.n);
      if (n && !n.read) { DB.update("notifications", n.id, { read: true }); Router.renderApp(); }
      if (n?.link) Router.go(n.link);
    });
    const ma = el.querySelector("#mark-all");
    if (ma) ma.onclick = () => { DB.updateWhere("notifications", n => n.userId === me.id && !n.read, { read: true }); UI.toast("All notifications marked read", "success"); this.render(el); Router.renderApp(); };
  }
};
