/* views/projects.js — Find Projects marketplace + requirement detail */
Router.routes["/projects"] = {
  state: { q: "", cat: "", pricing: "", sort: "new" },

  render(el) {
    const q = new URLSearchParams(location.hash.split("?")[1] || "").get("q");
    if (q && this.state.q !== q) this.state.q = q;
    const me = Auth.currentUser();
    const reqs = DB.all("requirements").filter(r => r.clientId !== me.id && r.status === "open" && r.type !== "microtask");
    const cats = DB.all("categories");
    el.innerHTML = `
      <div class="page-head"><div><h1>Find Projects</h1><p>Browse open requirements from clients — submit proposals and win work.</p></div></div>
      <div class="filter-bar">
        <input type="text" id="p-q" placeholder="Search projects…" value="${U.escape(this.state.q)}">
        <select id="p-cat"><option value="">All categories</option>${cats.map(c => `<option value="${c.id}" ${this.state.cat === c.id ? "selected" : ""}>${c.icon} ${c.name}</option>`).join("")}</select>
        <select id="p-pricing"><option value="">Any pricing</option>${["fixed","negotiable","monthly"].map(p => `<option ${this.state.pricing === p ? "selected" : ""}>${p}</option>`).join("")}</select>
        <select id="p-sort"><option value="new">Newest</option><option value="budget" ${this.state.sort === "budget" ? "selected" : ""}>Highest budget</option><option value="deadline" ${this.state.sort === "deadline" ? "selected" : ""}>Deadline</option></select>
      </div>
      <div class="results-count" id="p-count"></div>
      <div class="card-grid" id="p-results"></div>`;

    const apply = () => {
      this.state.q = el.querySelector("#p-q").value;
      this.state.cat = el.querySelector("#p-cat").value;
      this.state.pricing = el.querySelector("#p-pricing").value;
      this.state.sort = el.querySelector("#p-sort").value;
      this.renderResults(el.querySelector("#p-results"), el.querySelector("#p-count"), reqs);
    };
    ["p-q","p-cat","p-pricing","p-sort"].forEach(id => {
      const inp = el.querySelector("#" + id);
      inp.oninput = U.debounce(apply, id === "p-q" ? 250 : 0);
      inp.onchange = apply;
    });
    apply();
  },

  renderResults(container, countEl, reqs) {
    const s = this.state;
    let list = Match.searchRequirements(reqs, s.q);
    if (s.cat) list = list.filter(r => r.categoryId === s.cat);
    if (s.pricing) list = list.filter(r => r.pricingModel === s.pricing);
    if (s.sort === "budget") list = list.slice().sort((a, b) => (b.budget || 0) - (a.budget || 0));
    else if (s.sort === "deadline") list = list.slice().sort((a, b) => (a.deadline || 9e15) - (b.deadline || 9e15));
    else list = list.slice().sort((a, b) => b.createdAt - a.createdAt);
    countEl.textContent = `${list.length} open project${list.length === 1 ? "" : "s"}`;
    if (!list.length) { container.innerHTML = UI.empty("💼", "No projects found", "Try different filters — or post your own requirement."); return; }

    container.innerHTML = list.map(r => {
      const cat = DB.category(r.categoryId), client = DB.user(r.clientId);
      const props = DB.count("proposals", p => p.requirementId === r.id && p.status !== "withdrawn");
      return `<div class="item-card" data-req="${r.id}" style="cursor:pointer">
        <div class="ic-head"><div style="flex:1;min-width:0"><h3 class="truncate">${U.escape(r.title)}</h3>
        <div class="ic-meta">${cat ? `${cat.icon} ${cat.name}` : ""}</div></div>
        <div class="price">${U.fmtMoney(r.budget)}<br><small>${r.pricingModel}</small></div></div>
        <div class="ic-meta" style="display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${U.escape(r.description)}</div>
        <div>${(r.skills || []).slice(0, 5).map(s => `<span class="tag">${U.escape(s)}</span>`).join("")}</div>
        <div class="ic-foot">
          <div class="ic-meta">${U.escape(client?.name || "?")} · ${props} proposal${props === 1 ? "" : "s"}<br>⏱ ${r.duration || "—"} · 📍 ${r.remote ? "Remote" : U.escape(r.location || "")}</div>
          <div class="flex gap-1"><span class="badge ${r.type === "microtask" ? "badge-accent" : "badge-violet"}">${r.type === "microtask" ? "Microtask" : "Project"}</span>
          <span class="badge ${r.urgency === "high" ? "badge-danger" : r.urgency === "low" ? "badge-neutral" : "badge-warning"}">${r.urgency}</span></div>
        </div>
      </div>`;
    }).join("");
    container.querySelectorAll("[data-req]").forEach(c => c.onclick = () => Router.go("#/project/" + c.dataset.req));
  }
};

/* Requirement detail + proposals */
Router.routes["/project"] = {
  render(el, param) {
    const r = DB.find("requirements", param);
    if (!r) { el.innerHTML = UI.empty("❓", "Requirement not found", "", `<a href="#/projects" class="btn btn-primary">Back to Projects</a>`); return; }
    const me = Auth.currentUser();
    const isOwner = r.clientId === me.id;
    const freelancerMode = Auth.isFreelancerMode();
    const cat = DB.category(r.categoryId), client = DB.user(r.clientId);
    const allProposals = DB.filter("proposals", p => p.requirementId === r.id && p.status !== "withdrawn").sort((a, b) => b.createdAt - a.createdAt);
    const proposals = (freelancerMode && !isOwner) ? allProposals.filter(p => p.freelancerId === me.id) : allProposals;
    const proposalTitle = (freelancerMode && !isOwner) ? "Your Proposal" : `Proposals (${proposals.length})`;
    const myProp = DB.findOne("proposals", p => p.requirementId === r.id && p.freelancerId === me.id);
    const project = DB.findOne("projects", p => p.requirementId === r.id);

    el.innerHTML = `
      <a href="#/projects" class="btn btn-ghost btn-sm mb-2">← Back to Projects</a>
      <div class="card card-pad mb-2">
        <div class="flex between wrap gap-2">
          <div><h1 style="font-size:22px">${U.escape(r.title)}</h1>
          <div class="muted mt-1">${cat ? `${cat.icon} ${cat.name}` : ""} · posted by <b>${U.escape(client?.name || "?")}</b> · ${U.fmtDate(r.createdAt)}</div></div>
          <div style="text-align:right"><div class="price" style="font-size:22px">${U.fmtMoney(r.budget)}</div><div class="ic-meta">${r.pricingModel} pricing · ${r.type === "microtask" ? "Microtask" : "Project"}</div></div>
        </div>
        <div class="mt-2">${(r.skills || []).map(s => `<span class="tag">${U.escape(s)}</span>`).join("")} <span class="badge ${r.urgency === "high" ? "badge-danger" : "badge-warning"}">${r.urgency} urgency</span></div>
        <p class="mt-2" style="font-size:14px;white-space:pre-wrap">${U.escape(r.description)}</p>
        ${r.attachments?.length ? `<div class="mt-2"><b style="font-size:13px">Attachments</b><div class="flex gap-1 wrap mt-1">${r.attachments.map(a => `<span class="tag">${U.fileIcon(a.name)} ${U.escape(a.name)} (${a.size})</span>`).join("")}</div></div>` : ""}
        <div class="form-row-3 mt-2" style="font-size:13px">
          <div><span class="muted">Duration:</span> <b>${U.escape(r.duration || "—")}</b></div>
          <div><span class="muted">Deadline:</span> <b>${r.deadline ? U.fmtDate(r.deadline) : "—"}</b></div>
          <div><span class="muted">Location:</span> <b>${r.remote ? "Remote" : U.escape(r.location || "—")}</b></div>
        </div>
      </div>

      ${project ? `<div class="card card-pad mb-2"><div class="card-title">Project Status <a class="link" href="#/myprojects/${project.id}">Manage →</a></div>
        <div class="flex between"><span>Status: <span class="badge ${project.status === "completed" ? "badge-success" : "badge-primary"}">${project.status}</span></span>
        <div style="flex:1;max-width:300px;margin-left:20px"><div class="progress"><div style="width:${project.progress}%"></div></div><span class="ic-meta">${project.progress}% complete</span></div></div></div>` : ""}

      <div class="card card-pad">
        <div class="card-title">${proposalTitle} ${!isOwner && r.status === "open" && !project ? `<button class="btn btn-primary btn-sm" id="prop-btn">+ Submit Proposal</button>` : ""}</div>
        ${myProp ? `<div class="badge badge-primary mb-2">Your proposal: ${myProp.status}</div>` : ""}
        ${proposals.length ? `<div class="mini-list">${proposals.map(p => {
          const f = DB.user(p.freelancerId), rat = DB.getUserRating(p.freelancerId);
          return `<div class="list-row" style="align-items:flex-start">
            ${U.avatar(f, "avatar-sm")}
            <div style="flex:1;min-width:0">
              <div class="flex between wrap"><b>${U.escape(f?.name || "?")}</b><div class="price">${p.price ? U.fmtMoney(p.price) : "—"} <small>${p.estimatedDays ? `· ${p.estimatedDays} days` : ""}</small></div></div>
              <div class="ic-meta">★ ${rat.avg ? rat.avg.toFixed(1) : "—"} · ${U.escape(f?.title || "")} · submitted ${U.fmtTimeAgo(p.createdAt)}</div>
              <p class="mt-1" style="font-size:13px">${U.escape(p.coverLetter)}</p>
              <div class="mt-1">${(p.skills || []).map(s => `<span class="tag">${U.escape(s)}</span>`).join("")}</div>
            </div>
            <div class="flex gap-1" style="flex-shrink:0">
              <span class="badge ${p.status === "accepted" ? "badge-success" : p.status === "rejected" ? "badge-danger" : p.status === "negotiating" ? "badge-warning" : "badge-neutral"}">${p.status}</span>
              ${isOwner && p.status === "pending" ? `<button class="btn btn-sm btn-success" data-accept="${p.id}">Accept</button><button class="btn btn-sm btn-outline" data-reject="${p.id}">Reject</button><button class="btn btn-sm btn-ghost" data-neg="${p.id}">Negotiate</button>` : ""}
              ${p.freelancerId === me.id && p.status === "pending" ? `<button class="btn btn-sm btn-ghost" data-withdraw="${p.id}">Withdraw</button>` : ""}
            </div>
          </div>`;
        }).join("")}</div>` : `<div class="empty-state"><div class="es-ico">📨</div><h3>No proposals yet</h3><p>${isOwner ? "Share this requirement to attract freelancers." : freelancerMode ? "Submit a proposal to get started." : "Be the first to submit a proposal!"}</p></div>`}
      </div>`;

    const propBtn = el.querySelector("#prop-btn");
    if (propBtn) propBtn.onclick = () => this.proposalForm(r);
    el.querySelectorAll("[data-accept]").forEach(b => b.onclick = () => this.acceptProposal(b.dataset.accept));
    el.querySelectorAll("[data-reject]").forEach(b => b.onclick = () => {
      DB.update("proposals", b.dataset.reject, { status: "rejected" });
      const p = DB.find("proposals", b.dataset.reject);
      DB.notify(p.freelancerId, "proposal", "Proposal not selected", `Your proposal for "${r.title}" wasn't selected.`, "#/projects");
      UI.toast("Proposal rejected", "info"); this.render(el, param); Router.renderApp();
    });
    el.querySelectorAll("[data-neg]").forEach(b => b.onclick = () => this.negotiationForm(b.dataset.neg));
    el.querySelectorAll("[data-withdraw]").forEach(b => b.onclick = () => {
      DB.update("proposals", b.dataset.withdraw, { status: "withdrawn" });
      UI.toast("Proposal withdrawn", "info"); this.render(el, param);
    });
  },

  proposalForm(r) {
    const me = Auth.currentUser();
    UI.prompt("Submit Proposal", [
      { name: "price", label: "Your price (INR)", type: "number", required: true, min: 1, value: "", hint: "Fixed total or estimated budget for this requirement" },
      { name: "days", label: "Estimated delivery (days)", type: "number", required: true, min: 1, value: "7" },
      { name: "cover", label: "Cover message", type: "textarea", required: true, placeholder: "Why should the client choose you? Describe your approach…" },
      { name: "skills", label: "Relevant skills", type: "text", value: (me.skills || []).join(", "), placeholder: "e.g. JavaScript, React, API Design", hint: "Comma-separated skills" },
      { name: "portfolio", label: "Portfolio references", type: "text", placeholder: "e.g. Project names or links (comma separated)" }
    ], data => {
      DB.insert("proposals", {
        requirementId: r.id, freelancerId: me.id,
        price: +data.price, estimatedDays: +data.days, coverLetter: data.cover,
        skills: data.skills ? data.skills.split(",").map(s => s.trim()).filter(Boolean) : [],
        portfolio: data.portfolio ? data.portfolio.split(",").map(s => s.trim()) : [],
        status: "pending"
      });
      DB.update("requirements", r.id, { proposalsCount: (r.proposalsCount || 0) + 1 });
      const client = DB.user(r.clientId);
      DB.notify(r.clientId, "proposal", "New proposal received", `${me.name} proposed $${data.price} for "${r.title}".`, "#/project/" + r.id);
      DB.logActivity(me.id, "submitted_proposal", `For "${r.title}"`);
      UI.toast("Proposal submitted!", "success");
      this.render(document.getElementById("content"), r.id);
    }, { size: "md", submitText: "Submit Proposal" });
  },

  acceptProposal(pid) {
    const p = DB.find("proposals", pid); if (!p) return;
    const r = DB.find("requirements", p.requirementId); if (!r) return;
    const me = Auth.currentUser();
    UI.confirm("Accept Proposal", `Accept <b>${U.escape(DB.user(p.freelancerId)?.name || "?")}</b>'s proposal at <b>${U.fmtMoney(p.price)}</b>? This will create a project.`, () => {
      // reject other pending proposals
      DB.updateWhere("proposals", x => x.requirementId === r.id && x.id !== pid && x.status === "pending", { status: "rejected" });
      DB.update("proposals", pid, { status: "accepted" });
      DB.update("requirements", r.id, { status: "in_progress" });
      // create project with milestones
      const milestones = p.milestones?.length ? p.milestones : this.defaultMilestones(r);
      const proj = DB.insert("projects", {
        requirementId: r.id, clientId: me.id, freelancerId: p.freelancerId,
        title: r.title, budget: p.price || r.budget || 0, status: "active", progress: 0,
        pricingModel: r.pricingModel, milestones, deliverables: [],
        teamMembers: [], startedAt: U.now(), dueDate: r.deadline
      });
      DB.update("requirements", r.id, { milestones: milestones.map(m => m.title) });
      DB.notify(p.freelancerId, "proposal", "Proposal accepted!", `Your proposal for "${r.title}" was accepted. Project created.`, "#/myprojects/" + proj.id);
      DB.logActivity(me.id, "accepted_proposal", `${p.price} for "${r.title}"`);
      UI.toast("Proposal accepted — project created!", "success");
      Router.go("#/myprojects/" + proj.id);
    }, { confirmText: "Accept" });
  },

  defaultMilestones(r) {
    return [
      { id: U.uid("ms"), title: "Discovery & Planning", status: "pending", dueDate: U.daysAgo(-14) },
      { id: U.uid("ms"), title: "Development / Design", status: "pending", dueDate: U.daysAgo(-35) },
      { id: U.uid("ms"), title: "Review & Revisions", status: "pending", dueDate: U.daysAgo(-49) },
      { id: U.uid("ms"), title: "Final Delivery", status: "pending", dueDate: r.deadline }
    ];
  },

  negotiationForm(pid) {
    const p = DB.find("proposals", pid);
    const r = DB.find("requirements", p.requirementId);
    const client = DB.user(r.clientId);
    const me = Auth.currentUser();
    UI.prompt("Negotiate Price", [
      { name: "counter", label: "Your counter offer (INR)", type: "number", required: true, min: 1, value: p.price ? Math.round(p.price * 0.9) : "", hint: `Current offer: ${U.fmtMoney(p.price)}` },
      { name: "note", label: "Message to freelancer", type: "textarea", placeholder: "Explain your budget constraints or scope adjustments…" }
    ], data => {
      let neg = DB.findOne("negotiations", n => n.proposalId === pid);
      if (!neg) {
        neg = DB.insert("negotiations", { proposalId: pid, requirementId: r.id, clientId: me.id, freelancerId: p.freelancerId, offeredPrice: p.price, counterPrice: +data.counter, status: "open", messages: [] });
      } else {
        DB.update("negotiations", neg.id, { counterPrice: +data.counter, status: "open" });
      }
      DB.update("negotiations", neg.id, rec => { rec.messages.push({ by: me.id, text: data.note || `Counter offer: $${data.counter}`, at: U.now() }); return rec; });
      DB.update("proposals", pid, { status: "negotiating" });
      DB.notify(p.freelancerId, "negotiation", "Budget counter-offer", `${me.name} countered at $${data.counter} on "${r.title}".`, "#/project/" + r.id);
      DB.logActivity(me.id, "counter_offer", `$${data.counter} on "${r.title}"`);
      UI.toast("Counter-offer sent", "success");
      Router.go("#/project/" + r.id);
    }, { submitText: "Send Counter-Offer" });
  }
};
