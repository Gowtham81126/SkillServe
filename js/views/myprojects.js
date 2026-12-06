/* views/myprojects.js — project management */
Router.routes["/myprojects"] = {
  state: { tab: "active" },

  render(el, param) {
    const me = Auth.currentUser();
    if (param) return this.detail(el, param);
    const projects = [...DB.filter("projects", p => p.clientId === me.id || p.freelancerId === me.id || (p.teamMembers || []).includes(me.id))]
      .sort((a, b) => b.createdAt - a.createdAt);
    const tabs = [["active", "Active"], ["completed", "Completed"], ["all", "All"]];
    const list = this.state.tab === "all" ? projects : projects.filter(p => this.state.tab === "completed" ? p.status === "completed" : p.status !== "completed" && p.status !== "cancelled");

    el.innerHTML = `
      <div class="page-head"><div><h1>My Projects</h1><p>Track milestones, deliverables and progress for every project you're part of.</p></div>
      <a href="#/projects" class="btn btn-outline">Find Projects</a></div>
      <div class="tabs">${tabs.map(([k, t]) => `<button class="${this.state.tab === k ? "active" : ""}" data-tab="${k}">${t}</button>`).join("")}</div>
      ${list.length ? `<div class="card-grid">${list.map(p => this.card(p, me)).join("")}</div>` : UI.empty("📁", "No projects", this.state.tab === "active" ? "Accept a proposal or post a requirement to get started." : "Nothing here yet.")}`;

    el.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => { this.state.tab = b.dataset.tab; this.render(el); });
    el.querySelectorAll("[data-proj]").forEach(c => c.onclick = e => { if (!e.target.closest("button")) Router.go("#/myprojects/" + c.dataset.proj); });
  },

  card(p, me) {
    const other = DB.user(p.clientId === me.id ? p.freelancerId : p.clientId);
    const req = DB.find("requirements", p.requirementId);
    return `<div class="item-card" data-proj="${p.id}" style="cursor:pointer">
      <div class="ic-head"><div style="flex:1"><h3 class="truncate">${U.escape(p.title)}</h3><div class="ic-meta">with ${U.escape(other?.name || "?")}</div></div>
      <span class="badge ${p.status === "completed" ? "badge-success" : p.status === "active" ? "badge-primary" : "badge-neutral"}">${p.status}</span></div>
      <div class="progress"><div style="width:${p.progress}%"></div></div>
      <div class="flex between"><span class="ic-meta">${p.progress}% complete · ${U.fmtMoney(p.budget)}</span>
      <span class="ic-meta">${p.milestones?.filter(m => m.status === "completed").length || 0}/${p.milestones?.length || 0} milestones</span></div>
    </div>`;
  },

  detail(el, pid) {
    const p = DB.find("projects", pid);
    if (!p) { el.innerHTML = UI.empty("❓", "Project not found", "", `<a href="#/myprojects" class="btn btn-primary">Back</a>`); return; }
    const me = Auth.currentUser();
    const isClient = p.clientId === me.id;
    const isFreelancer = p.freelancerId === me.id || (p.teamMembers || []).includes(me.id);
    const client = DB.user(p.clientId), freelancer = DB.user(p.freelancerId);
    const req = DB.find("requirements", p.requirementId);
    const conv = DB.findOne("conversations", c => c.projectId === p.id);
    const reviews = DB.filter("reviews", r => r.projectId === p.id);
    const delRows = (p.deliverables || []).map(d => {
      const rec = DB.findOne("deliverables", x => x.projectId === p.id && x.title === d.title) || {};
      const ms = d.milestoneId ? (p.milestones || []).find(m => m.id === d.milestoneId) : null;
      return { kind: "deliverable", title: d.title, milestone: ms?.title || d.milestoneTitle || null, note: d.note || rec.note, files: d.files || rec.files, at: d.submittedAt, status: d.status };
    });
    const msRows = (p.milestones || []).filter(m => m.submittedAt || m.note).map(m => ({ kind: "milestone", title: m.title, milestone: m.title, note: m.note, files: m.files, at: m.submittedAt, status: m.status }));
    const history = [...delRows, ...msRows].sort((a, b) => (b.at || 0) - (a.at || 0));

    el.innerHTML = `
      <a href="#/myprojects" class="btn btn-ghost btn-sm mb-2">← Back to Projects</a>
      <div class="card card-pad mb-2">
        <div class="flex between wrap gap-2">
          <div><h1 style="font-size:22px">${U.escape(p.title)}</h1>
          <div class="muted mt-1">${isClient ? `Freelancer: <b>${U.escape(freelancer?.name || "?")}</b>` : `Client: <b>${U.escape(client?.name || "?")}</b>`} · ${U.fmtDate(p.createdAt)}</div></div>
          <div style="text-align:right"><span class="badge ${p.status === "completed" ? "badge-success" : "badge-primary"}">${p.status}</span>
          <div class="price mt-1">${U.fmtMoney(p.budget)}</div></div>
        </div>
        <div class="mt-2"><div class="flex between" style="font-size:12.5px"><span>Progress</span><b>${p.progress}%</b></div>
        <div class="progress progress-lg mt-1"><div style="width:${p.progress}%"></div></div></div>
        <div class="flex gap-2 wrap mt-2">
          ${conv ? `<a href="#/messages/${conv.id}" class="btn btn-outline btn-sm">💬 Open Chat</a>` : `<button class="btn btn-outline btn-sm" id="open-chat">💬 Open Chat</button>`}
          <button class="btn btn-outline btn-sm" id="add-ms">+ Add Milestone</button>
          ${isFreelancer && p.status === "active" ? `<button class="btn btn-primary btn-sm" id="submit-del">📤 Submit Deliverable</button>` : ""}
          ${p.status === "active" ? `<button class="btn btn-success btn-sm" id="req-complete">✓ Request Completion</button>` : ""}
          ${p.status === "completed" ? `<button class="btn btn-outline btn-sm" id="rate-btn">⭐ Rate ${isClient ? "Freelancer" : "Client"}</button>` : ""}
        </div>
      </div>

      <div class="two-col">
        <div>
          <div class="card card-pad mb-2"><div class="card-title">Milestones</div>
            ${p.milestones?.length ? p.milestones.map(m => `
              <div class="milestone-row">
                <span class="milestone-dot" style="background:${m.status === "completed" ? "var(--success)" : m.status === "in_progress" ? "var(--warning)" : "var(--border-strong)"}"></span>
                <div style="flex:1"><div style="font-weight:600;font-size:13.5px">${U.escape(m.title)}</div>
                <div class="ic-meta">due ${m.dueDate ? U.fmtDate(m.dueDate) : "—"}${m.submittedAt ? ` · submitted ${U.fmtDate(m.submittedAt)}` : ""}</div></div>
                <span class="badge ${m.status === "completed" ? "badge-success" : m.status === "in_progress" ? "badge-warning" : "badge-neutral"}">${m.status.replace(/_/g," ")}</span>
                ${isFreelancer && m.status !== "completed" ? `<button class="btn btn-sm btn-outline" data-ms="${m.id}">Submit</button>` : ""}
                ${isClient && m.status === "submitted" ? `<button class="btn btn-sm btn-primary" data-ms-review="${m.id}">Approve</button>` : ""}
              </div>`).join("") : `<p class="muted">No milestones defined.</p>`}
          </div>
          <div class="card card-pad mb-2"><div class="card-title">Deliverable History</div>
            ${history.length ? `<div class="mini-list">${history.map(h => `<div class="list-row"><div style="flex:1"><div style="font-weight:600;font-size:13.5px">${h.kind === "milestone" ? "🪜 " : ""}${U.escape(h.title)}</div>
              <div class="ic-meta">${h.at ? "Submitted " + U.fmtDate(h.at) : ""}${h.milestone ? ` · milestone: ${U.escape(h.milestone)}` : ""}${h.note ? ` · ${U.escape(h.note)}` : ""}${h.files?.length ? ` · 📎 ${h.files.map(f => U.escape(f.name || f)).join(", ")}` : ""}</div></div>
              <span class="badge ${h.status === "approved" || h.status === "completed" ? "badge-success" : h.status === "pending_review" || h.status === "submitted" ? "badge-warning" : h.status === "revision_requested" ? "badge-danger" : "badge-neutral"}">${(h.status || "").replace(/_/g," ") || "—"}</span></div>`).join("")}</div>`
            : `<p class="muted">No deliverables submitted yet.</p>`}
          </div>
        </div>
        <div>
          <div class="card card-pad mb-2"><div class="card-title">Project Info</div>
            <div class="mini-list" style="font-size:13px">
              <div class="list-row" style="cursor:default"><span class="muted">Budget</span><b style="margin-left:auto">${U.fmtMoney(p.budget)}</b></div>
              <div class="list-row" style="cursor:default"><span class="muted">Pricing</span><b style="margin-left:auto">${p.pricingModel}</b></div>
              <div class="list-row" style="cursor:default"><span class="muted">Started</span><b style="margin-left:auto">${U.fmtDate(p.startedAt)}</b></div>
              <div class="list-row" style="cursor:default"><span class="muted">Due</span><b style="margin-left:auto">${p.dueDate ? U.fmtDate(p.dueDate) : "—"}</b></div>
              ${(p.teamMembers || []).length ? `<div class="list-row" style="cursor:default"><span class="muted">Team</span><b style="margin-left:auto">${p.teamMembers.map(id => U.escape(DB.user(id)?.name?.split(" ")[0] || "?")).join(", ")}</b></div>` : ""}
            </div>
          </div>
          <div class="card card-pad mb-2"><div class="card-title">History</div>
            <div class="mini-list">
              ${DB.query("activity", { where: a => a.detail?.includes(p.title) || a.detail?.includes(req?.title || "___"), sort: ["at", "desc"], limit: 6 }).map(a =>
                `<div class="list-row" style="cursor:default;padding:9px 12px"><div style="flex:1;font-size:12.5px"><b>${U.escape(a.action.replace(/_/g," "))}</b> — ${U.escape(a.detail || "")}</div><span class="ic-meta">${U.fmtTimeAgo(a.at)}</span></div>`).join("") || `<p class="muted" style="font-size:13px">No history yet.</p>`}
            </div>
          </div>
          ${reviews.length ? `<div class="card card-pad"><div class="card-title">Reviews</div>${reviews.map(r2 => { const rev = DB.user(r2.reviewerId); return `<div class="list-row" style="cursor:default"><div style="flex:1"><div class="flex gap-1">${U.stars(r2.rating)} <b style="font-size:12.5px">${U.escape(rev?.name || "?")}</b></div><div class="ic-meta">${U.escape(r2.comment || "")}</div></div></div>`; }).join("")}</div>` : ""}
        </div>
      </div>`;

    const openChat = () => {
      let c = conv;
      if (!c) {
        c = DB.insert("conversations", { userA: p.clientId, userB: p.freelancerId, projectId: p.id, requirementId: p.requirementId });
      }
      Router.go("#/messages/" + c.id);
    };
    const oc = el.querySelector("#open-chat"); if (oc) oc.onclick = openChat;
    el.querySelector("#add-ms").onclick = () => UI.prompt("Add Milestone", [
      { name: "title", label: "Milestone Title", required: true },
      { name: "due", label: "Due Date", type: "date" }
    ], d => {
      const m = { id: U.uid("ms"), title: d.title, status: "pending", dueDate: d.due ? new Date(d.due).getTime() : U.daysAgo(-14) };
      DB.update("projects", p.id, rec => { rec.milestones.push(m); return rec; });
      UI.toast("Milestone added", "success"); this.detail(el, pid);
    });
    const sd = el.querySelector("#submit-del");
    if (sd) sd.onclick = () => UI.prompt("Submit Deliverable", [
      { name: "title", label: "Deliverable Title", required: true },
      { name: "note", label: "Notes", type: "textarea", placeholder: "Describe what you're submitting…" },
      { name: "milestoneId", label: "Linked Milestone", type: "select", value: "", options: [{ v: "", t: "— None —" }, ...(p.milestones || []).map(m => ({ v: m.id, t: m.title }))] },
      { name: "files", label: "Files", type: "file", multiple: true }
    ], d => {
      const ms = (p.milestones || []).find(x => x.id === d.milestoneId);
      DB.insert("deliverables", { projectId: p.id, milestoneId: ms?.id || null, milestoneTitle: ms?.title || null, title: d.title, status: "pending_review", submittedAt: U.now(), note: d.note, files: d.files || [] });
      DB.update("projects", p.id, rec => { rec.deliverables.push({ id: U.uid("del"), milestoneId: ms?.id || null, milestoneTitle: ms?.title || null, title: d.title, status: "pending_review", submittedAt: U.now(), note: d.note, files: d.files || [] }); rec.progress = Math.min(95, rec.progress + 10); return rec; });
      DB.notify(p.clientId, "project", "Deliverable submitted", `${me.name} submitted "${d.title}" for "${p.title}".`, "#/myprojects/" + p.id);
      DB.logActivity(me.id, "submitted_deliverable", d.title);
      UI.toast("Deliverable submitted for review", "success"); this.detail(el, pid);
    }, { submitText: "Submit" });
    const rc = el.querySelector("#req-complete");
    if (rc) rc.onclick = () => UI.confirm("Request Completion", "Ask the client to confirm project completion? All milestones should be done.", () => {
      DB.notify(p.clientId, "project", "Completion requested", `${me.name} requested completion of "${p.title}".`, "#/myprojects/" + p.id);
      UI.toast("Completion request sent", "success");
    });
    el.querySelectorAll("[data-ms]").forEach(b => b.onclick = () => UI.prompt("Submit Milestone", [
      { name: "note", label: "Submission note", type: "textarea", placeholder: "What did you complete?" },
      { name: "files", label: "Files", type: "file", multiple: true }
    ], d => {
      const m = p.milestones.find(x => x.id === b.dataset.ms);
      DB.update("projects", p.id, rec => {
        const mm = rec.milestones.find(x => x.id === b.dataset.ms);
        mm.status = "submitted"; mm.submittedAt = U.now(); mm.note = d.note; mm.files = d.files || []; return rec;
      });
      DB.notify(p.clientId, "project", "Milestone submitted", `${me.name} submitted "${m.title}" for review.`, "#/myprojects/" + p.id);
      UI.toast("Milestone submitted for approval", "success"); this.detail(el, pid);
    }, { submitText: "Submit" }));
    el.querySelectorAll("[data-ms-review]").forEach(b => b.onclick = () => {
      const m = p.milestones.find(x => x.id === b.dataset.msReview);
      if (!m) return;
      const modal = UI.modal({
        title: `Review: ${m.title}`, size: "sm",
        body: `<div class="ic-meta" style="margin-bottom:8px">Submitted ${m.submittedAt ? U.fmtDate(m.submittedAt) : "—"} by ${U.escape(DB.user(p.freelancerId)?.name || "?")}</div>
          <div style="background:var(--surface-2);border:1px solid var(--border);border-radius:10px;padding:12px;font-size:13.5px;white-space:pre-wrap">${U.escape(m.note || "No note provided.")}</div>
          ${m.files?.length ? `<div class="ic-meta" style="margin-top:8px">📎 ${m.files.map(f => U.escape(f.name || f)).join(", ")}</div>` : ""}`,
        footer: `<button class="btn btn-ghost" data-close-inline>Cancel</button><button class="btn btn-outline" id="ms-rev">Request Revision</button><button class="btn btn-success" id="ms-app">Approve</button>`
      });
      modal.el.querySelector("#ms-app").onclick = () => {
        modal.close();
        DB.update("projects", p.id, rec => {
          const mm = rec.milestones.find(x => x.id === m.id);
          mm.status = "completed";
          rec.progress = Math.round((rec.milestones.filter(x => x.status === "completed").length / Math.max(1, rec.milestones.length)) * 100);
          return rec;
        });
        DB.notify(p.freelancerId, "project", "Milestone approved", `"${m.title}" was approved for "${p.title}".`, "#/myprojects/" + p.id);
        DB.logActivity(me.id, "approved_milestone", m.title);
        UI.toast("Milestone approved", "success"); this.detail(el, pid);
      };
      modal.el.querySelector("#ms-rev").onclick = () => {
        modal.close();
        DB.update("projects", p.id, rec => { const mm = rec.milestones.find(x => x.id === m.id); mm.status = "revision_requested"; return rec; });
        DB.notify(p.freelancerId, "project", "Revision requested", `Client requested revisions on a milestone for "${p.title}".`, "#/myprojects/" + p.id);
        UI.toast("Revision requested — freelancer notified", "warning"); this.detail(el, pid);
      };
    });
    const rb = el.querySelector("#rate-btn");
    if (rb) rb.onclick = () => this.rateForm(p);
  },

  completeProject(pid) {
    const p = DB.find("projects", pid);
    UI.confirm("Complete Project", `Mark "${U.escape(p.title)}" as completed?`, () => {
      DB.update("projects", pid, { status: "completed", progress: 100 });
      const req = DB.find("requirements", p.requirementId);
      if (req) DB.update("requirements", req.id, { status: "completed" });
      DB.notify(p.freelancerId, "project", "Project completed", `"${p.title}" was marked complete.`, "#/myprojects/" + p.id);
      DB.logActivity(Auth.currentUser().id, "completed_project", p.title);
      UI.toast("Project completed", "success");
      Router.go("#/myprojects");
    }, { confirmText: "Mark Complete" });
  },

  rateForm(p) {
    const me = Auth.currentUser();
    const target = p.clientId === me.id ? p.freelancerId : p.clientId;
    const targetUser = DB.user(target);
    const existing = DB.findOne("reviews", r => r.projectId === p.id && r.reviewerId === me.id);
    UI.prompt(existing ? "Update Review" : "Rate Experience", [
      { name: "rating", label: "Rating", type: "select", value: existing?.rating || 5, options: [5,4,3,2,1].map(n => ({ v: n, t: "★".repeat(n) + "☆".repeat(5 - n) + ` (${n})` })) },
      { name: "comment", label: "Review", type: "textarea", value: existing?.comment, placeholder: "Share your experience…" }
    ], d => {
      if (existing) DB.update("reviews", existing.id, { rating: +d.rating, comment: d.comment });
      else DB.insert("reviews", { projectId: p.id, reviewerId: me.id, revieweeId: target, rating: +d.rating, comment: d.comment });
      DB.notify(target, "project", "New review", `${me.name} left you a ${d.rating}-star review.`, "#/reviews");
      UI.toast("Review submitted", "success");
    }, { submitText: "Submit Review" });
  }
};
