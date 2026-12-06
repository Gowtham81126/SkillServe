/* views/dashboard.js */
Router.routes["/dashboard"] = {
  render(el, param) {
    const u = Auth.currentUser();
    const hour = new Date().getHours();
    const greet = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
    const role = Auth.roleMode();
    const isClient = role === "client";
    const profile = DB.profile(u.id);
    const completion = profile ? Math.min(100, 40 + (profile.skills?.length || 0) * 10 + (profile.portfolio?.length || 0) * 15 + (u.verified ? 15 : 0) + (u.bio ? 10 : 0)) : 40;

    // stats
    const myProjectsClient = DB.filter("projects", p => p.clientId === u.id);
    const myProjectsFreelancer = DB.filter("projects", p => p.freelancerId === u.id);
    const myProposals = DB.filter("proposals", p => p.freelancerId === u.id && p.status === "pending");
    const activeProjects = [...myProjectsClient, ...myProjectsFreelancer].filter(p => p.status === "active");
    const pendingProps = DB.filter("proposals", p => p.status === "pending" && DB.find("requirements", p.requirementId)?.clientId === u.id);

    const weekly = [];
    for (let i = 6; i >= 0; i--) {
      const dayStart = Date.now() - i * 86400000;
      weekly.push({ label: new Date(dayStart).toLocaleDateString("en-US", { weekday: "short" }), value: DB.count("activity", a => a.at > dayStart && a.at < dayStart + 86400000) });
    }

    const activity = DB.query("activity", { where: a => a.userId === u.id, sort: ["at", "desc"], limit: 8 });

    el.innerHTML = `
      <div class="hero-strip">
        <h2>${greet}, ${U.escape(u.name.split(" ")[0])} 👋</h2>
        <p>${isClient ? "Find the perfect freelancer for your next project — or switch to Freelancer mode to offer your skills." : "Browse open projects, send proposals and grow your reputation."}</p>
        <div class="flex gap-2 wrap">
          ${isClient
            ? `<a href="#/post" class="btn btn-lg" style="background:rgba(255,255,255,.2);color:#fff;border:1px solid rgba(255,255,255,.35)">+ Post a Requirement</a><a href="#/discover" class="btn btn-lg" style="background:#fff;color:var(--primary)">Discover Freelancers</a>`
            : `<a href="#/projects" class="btn btn-lg" style="background:rgba(255,255,255,.2);color:#fff;border:1px solid rgba(255,255,255,.35)">Find Projects</a><a href="#/microtasks" class="btn btn-lg" style="background:#fff;color:var(--primary)">Microtasks</a>`}
        </div>
      </div>

      <div class="stat-grid">
        <div class="stat-card"><div class="stat-ico" style="background:var(--primary-50)">📁</div><div class="stat-label">My Active Projects</div><div class="stat-value">${activeProjects.length}</div><div class="stat-sub">${myProjectsClient.length} as client · ${myProjectsFreelancer.length} as freelancer</div></div>
        <div class="stat-card"><div class="stat-ico" style="background:var(--warning-50)">📨</div><div class="stat-label">Pending Proposals</div><div class="stat-value">${pendingProps.length + myProposals.length}</div><div class="stat-sub">${pendingProps.length} on my requirements · ${myProposals.length} I submitted</div></div>
        <div class="stat-card"><div class="stat-ico" style="background:#f3e8ff">⭐</div><div class="stat-label">Profile Completion</div><div class="stat-value">${completion}%</div><div class="progress mt-1"><div style="width:${completion}%"></div></div></div>
      </div>

      <div class="grid" style="grid-template-columns:1fr 1fr;align-items:start">
        <div class="card card-pad"><div class="card-title">My Activity — Last 7 Days</div><div class="chart-box" id="act-chart"></div></div>
        <div class="card card-pad"><div class="card-title">Recent Activity</div>
          <div class="mini-list">
            ${activity.map(a => `<div class="list-row" style="cursor:default"><div style="flex:1"><div style="font-size:13px"><b>${U.escape(a.action.replace(/_/g," "))}</b> — ${U.escape(a.detail || "")}</div><div class="ic-meta">${U.fmtTimeAgo(a.at)}</div></div></div>`).join("") || `<div class="empty-state" style="padding:30px"><p class="muted">No activity yet.</p></div>`}
          </div>
        </div>
      </div>`;

    Charts.bars(el.querySelector("#act-chart"), weekly);
  }
};
