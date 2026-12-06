/* views/reviews.js — ratings & reputation */
Router.routes["/reviews"] = {
  state: { tab: "received" },

  render(el) {
    const me = Auth.currentUser();
    const received = DB.filter("reviews", r => r.revieweeId === me.id).sort((a, b) => b.createdAt - a.createdAt);
    const given = DB.filter("reviews", r => r.reviewerId === me.id).sort((a, b) => b.createdAt - a.createdAt);
    const rat = DB.getUserRating(me.id);
    const prof = DB.profile(me.id);
    const completed = DB.count("projects", p => (p.clientId === me.id || p.freelancerId === me.id) && p.status === "completed");
    const reliability = Math.min(100, Math.round(rat.avg * 18 + (completed > 0 ? 10 : 0) + (me.online ? 5 : 0)));

    const tabs = [["received", `Received (${received.length})`], ["given", `Given (${given.length})`], ["reputation", "My Reputation"]];
    const list = this.state.tab === "received" ? received : this.state.tab === "given" ? given : null;

    const reviewRow = r => {
      const other = DB.user(this.state.tab === "received" ? r.reviewerId : r.revieweeId);
      const proj = DB.find("projects", r.projectId);
      return `<div class="list-row" style="align-items:flex-start">
        ${U.avatar(other, "avatar-sm")}
        <div style="flex:1"><div class="flex between"><div class="flex gap-1">${U.stars(r.rating)} <b>${U.escape(other?.name || "?")}</b></div><span class="ic-meta">${U.fmtDate(r.createdAt)}</span></div>
        ${proj ? `<div class="ic-meta">on ${U.escape(proj.title)}</div>` : ""}
        <p style="font-size:13px;margin-top:4px">${U.escape(r.comment || "—")}</p></div>
      </div>`;
    };

    el.innerHTML = `
      <div class="page-head"><div><h1>Reviews & Reputation</h1><p>Ratings from clients and freelancers build your reputation score.</p></div></div>
      <div class="stat-grid">
        <div class="stat-card"><div class="stat-ico" style="background:var(--warning-50)">⭐</div><div class="stat-label">Average Rating</div><div class="stat-value">${rat.avg ? rat.avg.toFixed(1) : "—"}<span style="font-size:15px;color:var(--text-3)">/5</span></div><div class="stat-sub">${rat.count} review${rat.count === 1 ? "" : "s"} received</div></div>
        <div class="stat-card"><div class="stat-ico" style="background:var(--primary-50)">🎯</div><div class="stat-label">Reliability Score</div><div class="stat-value">${reliability}%</div><div class="progress mt-1"><div style="width:${reliability}%"></div></div></div>
        <div class="stat-card"><div class="stat-ico" style="background:var(--success-50)">✅</div><div class="stat-label">Completion Rate</div><div class="stat-value">${prof?.completionRate || "—"}%</div><div class="stat-sub">Projects completed on time</div></div>
        <div class="stat-card"><div class="stat-ico" style="background:#fef3c7">🏅</div><div class="stat-label">Badges</div><div class="stat-value" style="font-size:14px;padding-top:8px">${(me.badges || []).map(b => `<span class="badge badge-warning">${U.escape(b)}</span>`).join(" ") || "None yet"}</div></div>
      </div>
      <div class="tabs">${tabs.map(([k, t]) => `<button class="${this.state.tab === k ? "active" : ""}" data-tab="${k}">${t}</button>`).join("")}</div>
      <div class="card">${this.state.tab === "reputation" ? this.reputationTab(me, rat, completed) : (list.length ? list.map(reviewRow).join("") : `<div class="empty-state"><div class="es-ico">⭐</div><h3>No reviews</h3><p>${this.state.tab === "received" ? "Complete projects to earn reviews." : "You haven't reviewed anyone yet."}</p></div>`)}</div>`;

    el.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => { this.state.tab = b.dataset.tab; this.render(el); });
  },

  reputationTab(me, rat, completed) {
    // distribution histogram
    const all = DB.filter("reviews", r => r.revieweeId === me.id);
    const dist = [5,4,3,2,1].map(n => ({ n, c: all.filter(r => r.rating === n).length }));
    const max = Math.max(...dist.map(d => d.c), 1);
    const topSkills = DB.getUserSkills(me.id).slice(0, 6);
    const avgResponse = "~2 hrs";
    return `<div class="card-pad">
      <div class="grid" style="grid-template-columns:1fr 1fr">
        <div><b style="font-size:13px">Rating Distribution</b>${dist.map(d => `
          <div class="flex gap-2 mt-1" style="font-size:12.5px"><span style="width:50px">${"★".repeat(d.n)}</span>
          <div class="progress" style="flex:1;height:10px"><div style="width:${(d.c / max) * 100}%"></div></div><b style="width:24px;text-align:right">${d.c}</b></div>`).join("")}
        </div>
        <div><b style="font-size:13px">Reputation Factors</b>
          ${[["Average rating", rat.avg ? (rat.avg / 5 * 100).toFixed(0) + "%" : "—"], ["Reviews received", rat.count], ["Projects completed", completed], ["Response time", avgResponse], ["Profile verified", me.verified ? "Yes ✅" : "No"], ["Member since", U.fmtDate(me.joinedAt)]].map(([k, v]) =>
            `<div class="toggle-row" style="padding:9px 0"><span style="font-size:13px">${k}</span><b style="font-size:13px">${v}</b></div>`).join("")}
        </div>
      </div>
      ${topSkills.length ? `<div class="mt-2"><b style="font-size:13px">Top Skills</b><div class="uc-skills mt-1">${topSkills.map(s => `<span class="tag">${U.escape(s)}</span>`).join("")}</div></div>` : ""}
    </div>`;
  }
};
