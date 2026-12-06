/* views/myrequirements.js — Posted Requirements (client management) */
Router.routes["/posted"] = {
  state: { status: "all", type: "all", q: "" },

  render(el) {
    const me = Auth.currentUser();
    if (Auth.isFreelancerMode()) { el.innerHTML = UI.empty("🔒", "Client mode required", "Switch to Client mode to manage your posted requirements."); return; }
    const projectReqIds = new Set(DB.all("projects").map(p => p.requirementId));
    const reqs = DB.filter("requirements", r => r.clientId === me.id && !projectReqIds.has(r.id)).sort((a, b) => b.createdAt - a.createdAt);
    el.innerHTML = `
      <div class="page-head"><div><h1>Posted Requirements</h1><p>Review, edit and manage the requirements and microtasks you've published.</p></div>
        <a href="#/post" class="btn btn-primary">+ Post Requirement</a></div>
      <div class="filter-bar">
        <input type="text" id="pr-q" placeholder="Search your requirements…" value="${U.escape(this.state.q)}">
        <select id="pr-status">
          <option value="all">All statuses</option>
          <option value="open" ${this.state.status === "open" ? "selected" : ""}>Open</option>
          <option value="in_progress" ${this.state.status === "in_progress" ? "selected" : ""}>In progress</option>
          <option value="closed" ${this.state.status === "closed" ? "selected" : ""}>Closed</option>
          <option value="completed" ${this.state.status === "completed" ? "selected" : ""}>Completed</option>
        </select>
        <select id="pr-type">
          <option value="all">All types</option>
          <option value="project" ${this.state.type === "project" ? "selected" : ""}>Projects</option>
          <option value="microtask" ${this.state.type === "microtask" ? "selected" : ""}>Microtasks</option>
        </select>
      </div>
      <div class="results-count" id="pr-count"></div>
      <div id="pr-list"></div>`;

    const apply = () => {
      this.state.q = el.querySelector("#pr-q").value.trim().toLowerCase();
      this.state.status = el.querySelector("#pr-status").value;
      this.state.type = el.querySelector("#pr-type").value;
      this.renderList(el.querySelector("#pr-list"), el.querySelector("#pr-count"), reqs);
    };
    ["pr-q", "pr-status", "pr-type"].forEach(id => {
      const inp = el.querySelector("#" + id);
      inp.oninput = U.debounce(apply, id === "pr-q" ? 250 : 0);
      inp.onchange = apply;
    });
    apply();
  },

  renderList(container, countEl, reqs) {
    const s = this.state;
    const list = reqs.filter(r =>
      (s.status === "all" || r.status === s.status) &&
      (s.type === "all" || r.type === s.type) &&
      (!s.q || `${r.title} ${r.description || ""}`.toLowerCase().includes(s.q))
    );
    countEl.textContent = `${list.length} requirement${list.length === 1 ? "" : "s"}`;
    if (!list.length) {
      container.innerHTML = UI.empty("📋", "No posted requirements", "Requirements you publish will appear here so you can edit and manage them.", `<a href="#/post" class="btn btn-primary">Post a Requirement</a>`);
      return;
    }
    container.innerHTML = `<div class="mini-list">${list.map(r => this.card(r)).join("")}</div>`;
    container.querySelectorAll("[data-act]").forEach(b => b.onclick = () => this.handleAction(b.dataset.act, b.dataset.id));
  },

  card(r) {
    const cat = DB.category(r.categoryId);
    const props = DB.count("proposals", p => p.requirementId === r.id && p.status !== "withdrawn");
    const project = DB.findOne("projects", p => p.requirementId === r.id);
    const statusMeta = { open: ["badge-success", "Open"], in_progress: ["badge-primary", "In progress"], closed: ["badge-neutral", "Closed"], completed: ["badge-violet", "Completed"] }[r.status] || ["badge-neutral", r.status];
    const canEdit = !project && ["open", "closed"].includes(r.status);
    return `<div class="list-row" style="align-items:flex-start">
      <div style="flex:1;min-width:0">
        <div class="flex between wrap gap-2">
          <div><b>${U.escape(r.title)}</b> <span class="badge ${r.type === "microtask" ? "badge-accent" : "badge-violet"}">${r.type === "microtask" ? "Microtask" : "Project"}</span></div>
          <div class="price">${U.fmtMoney(r.budget)} <small>${U.escape(r.pricingModel || "")}</small></div>
        </div>
        <div class="ic-meta mt-1">${cat ? `${cat.icon} ${U.escape(cat.name)} · ` : ""}posted ${U.fmtDate(r.createdAt)} · ${props} proposal${props === 1 ? "" : "s"}${project ? ` · project: ${U.escape(project.status)}` : ""}</div>
        <div class="ic-meta mt-1">Deadline: <b>${r.deadline ? U.fmtDate(r.deadline) : "—"}</b> · ${r.remote ? "Remote" : U.escape(r.location || "—")} · ${U.escape(r.duration || "—")}</div>
        ${(r.skills || []).length ? `<div class="mt-1">${r.skills.slice(0, 6).map(s => `<span class="tag">${U.escape(s)}</span>`).join("")}${r.skills.length > 6 ? `<span class="tag">+${r.skills.length - 6}</span>` : ""}</div>` : ""}
      </div>
      <div class="flex gap-1 wrap" style="flex-shrink:0;justify-content:flex-end">
        <span class="badge ${statusMeta[0]}">${statusMeta[1]}</span>
        <a class="btn btn-sm btn-primary" href="${project ? "#/myprojects/" + project.id : "#/project/" + r.id}">${project ? "Project" : "Proposals"}</a>
        ${canEdit ? `<a class="btn btn-sm btn-outline" href="#/post?edit=${r.id}">Edit</a>` : ""}
        ${r.status === "open" ? `<button class="btn btn-sm btn-ghost" data-act="close" data-id="${r.id}">Close</button>` : ""}
        ${r.status === "closed" ? `<button class="btn btn-sm btn-ghost" data-act="reopen" data-id="${r.id}">Reopen</button>` : ""}
        <button class="btn btn-sm btn-ghost" style="color:var(--danger)" data-act="delete" data-id="${r.id}">Delete</button>
      </div>
    </div>`;
  },

  handleAction(act, id) {
    const r = DB.find("requirements", id);
    const me = Auth.currentUser();
    if (!r || r.clientId !== me.id) return;
    const project = DB.findOne("projects", p => p.requirementId === id);
    const refresh = () => { this.render(document.getElementById("content")); Router.renderNav(); };

    if (act === "close") {
      UI.confirm("Close requirement?", `Close <b>${U.escape(r.title)}</b>? It will be hidden from freelancers until you reopen it.`, () => {
        DB.update("requirements", id, { status: "closed" });
        DB.logActivity(me.id, "closed_requirement", r.title);
        UI.toast("Requirement closed", "info"); refresh();
      });
    } else if (act === "reopen") {
      UI.confirm("Reopen requirement?", `Reopen <b>${U.escape(r.title)}</b>? It will be visible to freelancers again.`, () => {
        DB.update("requirements", id, { status: "open" });
        DB.logActivity(me.id, "reopened_requirement", r.title);
        UI.toast("Requirement reopened", "success"); refresh();
      });
    } else if (act === "delete") {
      if (project) { UI.toast("Cannot delete — a project is linked. Manage it from My Projects.", "error"); return; }
      UI.confirm("Delete requirement?", `Delete <b>${U.escape(r.title)}</b>? Its proposals will also be removed. This cannot be undone.`, () => {
        DB.removeWhere("proposals", p => p.requirementId === id);
        DB.removeWhere("negotiations", n => n.requirementId === id);
        DB.remove("requirements", id);
        DB.logActivity(me.id, "deleted_requirement", r.title);
        UI.toast("Requirement deleted", "info"); refresh();
      }, { danger: true, confirmText: "Delete" });
    }
  }
};
