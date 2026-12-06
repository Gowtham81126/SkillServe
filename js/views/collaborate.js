/* views/collaborate.js — freelancer collaboration workspace */
Router.routes["/collaborate"] = {
  state: { tab: "discover", teamId: null },

  render(el) {
    const me = Auth.currentUser();
    const tabs = [["discover", "Discover Freelancers"], ["collabprojects", "Discover Collaborative Projects"], ["teams", "My Teams"], ["requests", "Requests"], ["invites", "Invitations"]];
    const invites = DB.filter("collaborations", c => c.toUserId === me.id && c.status === "pending");

    el.innerHTML = `
      <div class="page-head"><div><h1>🤝 Collaborative Projects</h1><p>Discover freelancers and projects, send requests and manage your team.</p></div></div>
      <div class="tabs">${tabs.map(([k, t]) => `<button class="${this.state.tab === k ? "active" : ""}" data-tab="${k}">${t}${k === "invites" && invites.length ? ` (${invites.length})` : ""}</button>`).join("")}</div>
      <div id="col-body"></div>`;

    el.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => { this.state.tab = b.dataset.tab; this.state.teamId = null; this.render(el); });
    this.renderTab(el.querySelector("#col-body"), me);
  },

  renderTab(body, me) {
    const t = this.state.tab;
    if (t === "discover") return this.renderDiscoverWorkspace(body, me);
    if (t === "collabprojects") return this.renderCollabProjects(body, me);
    if (t === "requests") {
      const mine = DB.filter("collaborations", c => c.fromUserId === me.id).sort((a, b) => b.createdAt - a.createdAt);
      body.innerHTML = `<div class="card">${mine.length ? `<div class="mini-list">${mine.map(c => {
        const other = DB.user(c.fromUserId === me.id ? c.toUserId : c.fromUserId);
        return `<div class="list-row"><div style="flex:1"><div class="flex gap-2">${U.avatar(other, "avatar-sm")}<div><div style="font-weight:600;font-size:13.5px">${U.escape(other?.name || "?")}</div>
        <div class="ic-meta">${c.type.replace(/_/g, " ")} · ${U.escape(c.message || "")}</div></div></div></div>
        <span class="badge ${c.status === "accepted" ? "badge-success" : c.status === "pending" ? "badge-warning" : "badge-neutral"}">${c.status}</span>
        ${c.status === "pending" && c.fromUserId === me.id ? `<button class="btn btn-sm btn-ghost" data-cancel="${c.id}">Cancel</button>` : ""}
        ${c.status === "accepted" && c.projectId ? `<a href="#/myprojects/${c.projectId}" class="btn btn-sm btn-outline">Project</a>` : ""}</div>`;
      }).join("")}</div>` : UI.empty("📨", "No requests sent", "Invite collaborators from Discover Freelancers.")}</div>`;
      body.querySelectorAll("[data-cancel]").forEach(b => b.onclick = () => { DB.update("collaborations", b.dataset.cancel, { status: "cancelled" }); UI.toast("Request cancelled", "info"); this.render(document.getElementById("content")); });
    } else if (t === "invites") {
      const invites = DB.filter("collaborations", c => c.toUserId === me.id && c.status === "pending");
      body.innerHTML = `<div class="card">${invites.length ? `<div class="mini-list">${invites.map(c => {
        const from = DB.user(c.fromUserId);
        return `<div class="list-row"><div style="flex:1"><div class="flex gap-2">${U.avatar(from, "avatar-sm")}<div><div style="font-weight:600;font-size:13.5px">${U.escape(from?.name || "?")}</div>
        <div class="ic-meta">${c.type.replace(/_/g, " ")} — ${U.escape(c.message || "")}</div></div></div></div>
        <div class="flex gap-1"><button class="btn btn-sm btn-success" data-acc="${c.id}">Accept</button><button class="btn btn-sm btn-outline" data-dec="${c.id}">Decline</button></div></div>`;
      }).join("")}</div>` : UI.empty("📥", "No pending invitations", "When someone invites you to collaborate, it appears here.")}</div>`;
      body.querySelectorAll("[data-acc]").forEach(b => b.onclick = () => {
        const c = DB.find("collaborations", b.dataset.acc);
        DB.update("collaborations", c.id, { status: "accepted" });
        const joiningId = c.type === "join_project" ? c.fromUserId : me.id;
        if (c.teamId) {
          const team = DB.find("teams", c.teamId);
          if (team && !team.memberIds.includes(joiningId)) { team.memberIds.push(joiningId); DB.save(); }
        } else if (c.type === "team_invite") {
          const team = DB.insert("teams", { name: `${DB.user(c.fromUserId).name.split(" ")[0]} & ${me.name.split(" ")[0]}'s Team`, ownerId: c.fromUserId, memberIds: [c.fromUserId, me.id], description: "Ad-hoc collaboration team" });
          DB.update("collaborations", c.id, { teamId: team.id });
        }
        DB.notify(c.fromUserId, "collaboration", "Invitation accepted", `${me.name} accepted your collaboration request.`, "#/collaborate");
        DB.logActivity(me.id, "accepted_invite", c.type);
        UI.toast("Collaboration accepted!", "success"); this.render(document.getElementById("content"));
      });
      body.querySelectorAll("[data-dec]").forEach(b => b.onclick = () => { DB.update("collaborations", b.dataset.dec, { status: "declined" }); UI.toast("Declined", "info"); this.render(document.getElementById("content")); });
    } else {
      this.renderTeams(body, me);
    }
  },

  renderTeams(body, me) {
    if (this.state.teamId) return this.teamDetail(body, me, this.state.teamId);
    const teams = DB.filter("teams", t => t.memberIds.includes(me.id)).sort((a, b) => b.createdAt - a.createdAt);
    body.innerHTML = `<div class="card card-pad mb-2"><div><h3>My Teams</h3><p class="muted">Open a team to message members and manage the project.</p></div></div>
      ${teams.length ? `<div class="card-grid">${teams.map(t => this.teamManageCard(t, me)).join("")}</div>` : UI.empty("👥", "No teams yet", "Post a collaborative project or accept an invitation to get started.")}`;
    body.querySelectorAll("[data-open-team]").forEach(c => c.onclick = () => { this.state.teamId = c.dataset.openTeam; this.render(document.getElementById("content")); });
  },

  teamManageCard(t, me) {
    const isLead = t.ownerId === me.id;
    const pending = DB.count("collaborations", c => c.teamId === t.id && c.status === "pending");
    return `<div class="item-card" data-open-team="${t.id}" style="cursor:pointer">
      <div class="ic-head"><div style="flex:1;min-width:0"><h3 class="truncate">${U.escape(t.projectTitle || t.name)}</h3>
      <div class="ic-meta">${(t.memberIds || []).length} members · ${U.fmtDate(t.createdAt)}${pending ? ` · ${pending} pending` : ""}</div></div>
      <div class="flex gap-1"><span class="badge ${t.collabProject ? "badge-violet" : "badge-neutral"}">${t.collabProject ? "Project" : "Team"}</span>${t.status === "completed" ? '<span class="badge badge-success">Completed</span>' : ""}</div></div>
      ${t.details ? `<p class="ic-meta">${U.escape(t.details)}</p>` : ""}
      ${(t.skillsRequired || []).length ? `<div class="uc-skills">${t.skillsRequired.map(s => `<span class="tag">${U.escape(s)}</span>`).join("")}</div>` : ""}
      <div class="ic-foot"><span class="ic-meta">${isLead ? "You are the team lead" : "Team member"}</span><span class="btn btn-sm btn-outline">Open →</span></div>
    </div>`;
  },

  teamDetail(body, me, teamId) {
    const t = DB.find("teams", teamId);
    if (!t || !(t.memberIds || []).includes(me.id)) { this.state.teamId = null; return this.renderTeams(body, me); }
    const isLead = t.ownerId === me.id;
    const members = (t.memberIds || []).map(id => DB.user(id)).filter(Boolean);
    const reqs = isLead && t.collabProject ? DB.filter("collaborations", c => c.teamId === t.id && c.type === "join_project" && c.status === "pending").sort((a, b) => b.createdAt - a.createdAt) : [];
    body.innerHTML = `
      <button class="btn btn-ghost btn-sm mb-2" data-team-back>← Back to My Teams</button>
      <div class="two-col">
        <div>
          <div class="card card-pad mb-2">
            <div class="flex between wrap gap-2">
              <div><h1 style="font-size:20px">${U.escape(t.projectTitle || t.name)}</h1>
              <div class="ic-meta mt-1">${isLead ? "You are the team lead" : "Team member"} · ${U.fmtDate(t.createdAt)}</div></div>
              <div class="flex gap-1"><span class="badge ${t.status === "completed" ? "badge-success" : "badge-primary"}">${t.status || "active"}</span>${t.collabProject ? '<span class="badge badge-violet">Project</span>' : ""}</div>
            </div>
            ${t.details ? `<p class="mt-2" style="font-size:13.5px">${U.escape(t.details)}</p>` : ""}
            ${(t.skillsRequired || []).length ? `<div class="mt-1">${t.skillsRequired.map(s => `<span class="tag">${U.escape(s)}</span>`).join("")}</div>` : ""}
          </div>
          <div class="card card-pad"><div class="card-title">Team Members (${members.length})</div>
            <div class="mini-list">${members.map(u => {
              const isSelf = u.id === me.id;
              const isOwner = u.id === t.ownerId;
              return `<div class="list-row"><div style="flex:1;min-width:0;display:flex;gap:10px;align-items:center">${U.avatar(u, "avatar-sm")}<div><div style="font-weight:600;font-size:13.5px">${U.escape(u.name)} ${isSelf ? '<span class="badge badge-neutral">You</span>' : ""} ${isOwner ? '<span class="badge badge-primary">Team lead</span>' : ""}</div>
              <div class="ic-meta">${U.escape(u.title || "Freelancer")}</div></div></div>
              <div class="flex gap-1" style="flex-shrink:0">${!isSelf ? `<button class="btn btn-sm btn-outline" data-tmsg="${u.id}">Message</button>` : ""}
              ${isLead && !isSelf ? `<button class="btn btn-sm btn-ghost" style="color:var(--danger)" data-tremove="${u.id}">Remove</button>` : ""}</div></div>`;
            }).join("")}</div>
          </div>
        </div>
        <div>
          <div class="card card-pad mb-2"><div class="card-title">Team Actions</div>
            <button class="btn btn-outline btn-block mb-2" id="t-chat">💬 Open Group Chat</button>
            ${isLead
              ? (t.status === "completed"
                ? `<div class="ic-meta">This project is completed.</div>`
                : `<button class="btn btn-success btn-block" id="t-complete">✓ Mark Project Complete</button>`)
              : `<div class="ic-meta">Only the team lead can complete the project.</div>`}
          </div>
          ${isLead && t.collabProject ? `<div class="card card-pad"><div class="card-title">Join Requests (${reqs.length})</div>
            ${reqs.length ? `<div class="mini-list">${reqs.map(c => { const u = DB.user(c.fromUserId); return `<div class="list-row"><div style="flex:1"><div style="font-weight:600;font-size:13px">${U.escape(u?.name || "?")}</div><div class="ic-meta">${U.escape(c.message || "")}</div></div>
            <div class="flex gap-1"><button class="btn btn-sm btn-success" data-jacc="${c.id}">Approve</button><button class="btn btn-sm btn-outline" data-jdec="${c.id}">Decline</button></div></div>`; }).join("")}</div>` : `<p class="muted" style="font-size:13px">No pending join requests.</p>`}
          </div>` : ""}
        </div>
      </div>`;

    body.querySelector("[data-team-back]").onclick = () => { this.state.teamId = null; this.render(document.getElementById("content")); };
    const tchat = body.querySelector("#t-chat");
    if (tchat) tchat.onclick = () => MessagesView.openTeamChat(t.id);
    body.querySelectorAll("[data-tmsg]").forEach(b => b.onclick = () => MessagesView.openConversation(b.dataset.tmsg));
    body.querySelectorAll("[data-tremove]").forEach(b => b.onclick = () => {
      const u = DB.user(b.dataset.tremove);
      UI.confirm("Remove member?", `Remove <b>${U.escape(u?.name || "this member")}</b> from the team?`, () => {
        DB.update("teams", t.id, rec => { rec.memberIds = (rec.memberIds || []).filter(x => x !== u.id); return rec; });
        DB.notify(u.id, "collaboration", "Removed from team", `You were removed from "${t.projectTitle || t.name}".`, "#/collaborate");
        UI.toast("Member removed", "info"); this.render(document.getElementById("content"));
      }, { danger: true, confirmText: "Remove" });
    });
    const tc = body.querySelector("#t-complete");
    if (tc) tc.onclick = () => UI.confirm("Mark project complete?", `Mark <b>${U.escape(t.projectTitle || t.name)}</b> as completed? Team members will be notified.`, () => {
      DB.update("teams", t.id, { status: "completed" });
      (t.memberIds || []).forEach(id => { if (id !== me.id) DB.notify(id, "collaboration", "Project completed", `"${t.projectTitle || t.name}" was marked complete by ${me.name}.`, "#/collaborate"); });
      DB.logActivity(me.id, "completed_collab_project", t.projectTitle || t.name);
      UI.toast("Project marked complete", "success"); this.render(document.getElementById("content"));
    }, { confirmText: "Mark Complete" });
    body.querySelectorAll("[data-jacc]").forEach(b => b.onclick = () => {
      const c = DB.find("collaborations", b.dataset.jacc);
      DB.update("collaborations", c.id, { status: "accepted" });
      if (t && !(t.memberIds || []).includes(c.fromUserId)) { t.memberIds.push(c.fromUserId); DB.save(); }
      DB.notify(c.fromUserId, "collaboration", "Join request approved", `${me.name} approved your request to join "${t?.projectTitle || t?.name}".`, "#/collaborate");
      UI.toast("Join request approved", "success"); this.render(document.getElementById("content"));
    });
    body.querySelectorAll("[data-jdec]").forEach(b => b.onclick = () => {
      const c = DB.find("collaborations", b.dataset.jdec);
      DB.update("collaborations", c.id, { status: "declined" });
      DB.notify(c.fromUserId, "collaboration", "Join request declined", `Your request to join a collaborative project was declined.`, "#/collaborate");
      UI.toast("Join request declined", "info"); this.render(document.getElementById("content"));
    });
  },

  renderDiscoverWorkspace(body, me) {
    const freelancers = DB.all("users").filter(u => u.id !== me.id && u.showInDiscover);
    const myProject = DB.find("teams", t => t.collabProject && t.ownerId === me.id);
    body.innerHTML = `<div class="card card-pad"><div class="card-title">Discover Freelancers <span class="badge badge-neutral">${freelancers.length}</span></div>
      ${freelancers.length ? `<div class="card-grid">${freelancers.map(u => {
        const rat = DB.getUserRating(u.id);
        const completed = DB.count("projects", p => (p.freelancerId === u.id || (p.teamMembers || []).includes(u.id)) && p.status === "completed");
        const sharedTeam = DB.findOne("teams", tm => tm.memberIds.includes(u.id) && tm.memberIds.includes(me.id));
        return `<div class="item-card user-card">
          <div class="ic-head">${U.avatar(u)}<div style="flex:1;min-width:0">
            <div class="flex between wrap"><h3 class="truncate">${U.escape(u.name)}</h3>${u.online ? '<span class="online-dot" title="Online now"></span>' : '<span class="online-dot off" title="Offline"></span>'}</div>
            <div class="ic-meta truncate">${U.escape(u.title || "Freelancer")}</div>
            <div class="ic-meta">📍 ${U.escape(u.city || u.location || "Remote")}${u.experience ? ` · ${u.experience}` : ""}</div>
          </div></div>
          ${u.bio ? `<div class="ic-meta" style="display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${U.escape(u.bio)}</div>` : ""}
          <div class="uc-skills">${(u.skills || []).slice(0, 8).map(s => `<span class="tag">${U.escape(s)}</span>`).join("")}${(u.skills || []).length > 8 ? `<span class="tag">+${u.skills.length - 8}</span>` : ""}</div>
          <div class="ic-foot"><div>${U.ratingBadge(rat.avg, rat.count)}<div class="ic-meta">${completed} projects done</div></div>
          <div class="flex gap-1"><button class="btn btn-sm btn-outline" data-msg="${u.id}">Message</button>
          ${myProject ? `<button class="btn btn-sm btn-primary" data-invite="${u.id}" ${sharedTeam ? "disabled" : ""}>${sharedTeam ? "Teamed" : "Invite"}</button>` : ""}</div></div>
        </div>`;
      }).join("")}</div>` : UI.empty("🔍", "No discoverable freelancers", "Freelancers appear here when they enable Show in Discover Freelancers.")}</div>`;
    body.querySelectorAll("[data-msg]").forEach(b => b.onclick = () => MessagesView.openConversation(b.dataset.msg));
    body.querySelectorAll("[data-invite]").forEach(b => b.onclick = () => this.inviteForm(b.dataset.invite, myProject?.id));
  },

  teamCard(t, compact = false) {
    const members = (t.memberIds || []).map(id => { const u = DB.user(id); return u ? `<span class="tag">${U.escape(u.name.split(" ")[0])}</span>` : ""; }).join("");
    const skills = (t.skillsRequired || []).map(s => `<span class="tag">${U.escape(s)}</span>`).join("");
    const pending = DB.count("collaborations", c => c.teamId === t.id && c.status === "pending");
    return `<div class="item-card">
      <div class="ic-head"><div style="flex:1"><h3>${U.escape(t.projectTitle || t.name)}</h3><div class="ic-meta">${(t.memberIds || []).length} members · ${U.fmtDate(t.createdAt)}${pending ? ` · ${pending} pending` : ""}</div></div><span class="badge badge-violet">Team</span></div>
      ${t.details ? `<p class="ic-meta">${U.escape(t.details)}</p>` : ""}
      ${skills ? `<div class="uc-skills">${skills}</div>` : ""}
      <div class="uc-skills">${members}</div>
      ${!compact ? `<div class="ic-foot"><button class="btn btn-sm btn-outline" data-manage-team="${t.id}">Manage</button></div>` : ""}
    </div>`;
  },

  renderCollabProjects(body, me) {
    const projects = DB.filter("teams", t => t.collabProject).sort((a, b) => b.createdAt - a.createdAt);
    const others = projects.filter(t => t.ownerId !== me.id);
    const joined = others.filter(t => (t.memberIds || []).includes(me.id));
    const open = others.filter(t => !(t.memberIds || []).includes(me.id));
    const createCard = `<div class="item-card collab-create-card" data-post-collab>
      <div style="font-size:34px">🧩</div>
      <h3>Post Collaborative Project</h3>
      <p class="ic-meta">Create an open project and let freelancers request to join your team.</p>
      <span class="btn btn-primary btn-sm">+ Post Project</span>
    </div>`;
    body.innerHTML = `<div class="two-col">
      <div class="card card-pad"><div class="card-title">Open Projects <span class="badge badge-neutral">${open.length}</span></div>
        <div class="card-grid">${createCard}${open.map(t => this.collabProjectCard(t, me)).join("")}</div>
        ${!open.length ? `<div class="mt-2">${UI.empty("🧩", "No open projects", "Be the first to post one — your card will appear here for others to join.")}</div>` : ""}
      </div>
      <div class="card card-pad"><div class="card-title">Joined Projects <span class="badge badge-neutral">${joined.length}</span></div>
        ${joined.length ? `<div class="card-grid">${joined.map(t => this.collabProjectCard(t, me)).join("")}</div>` : `<p class="muted" style="font-size:13px">Projects you join will appear here.</p>`}
      </div>
    </div>`;
    body.querySelector("[data-post-collab]").onclick = () => this.projectCollabForm();
    body.querySelectorAll("[data-join-project]").forEach(b => b.onclick = () => this.joinProject(b.dataset.joinProject));
  },

  collabProjectCard(t, me) {
    const owner = DB.user(t.ownerId);
    const mine = t.ownerId === me.id;
    const joined = (t.memberIds || []).includes(me.id);
    const pending = DB.findOne("collaborations", c => c.teamId === t.id && c.fromUserId === me.id && c.type === "join_project" && c.status === "pending");
    const skills = (t.skillsRequired || []).map(s => `<span class="tag">${U.escape(s)}</span>`).join("");
    const members = (t.memberIds || []).map(id => { const u = DB.user(id); return u ? `<span class="tag">${U.escape(u.name.split(" ")[0])}</span>` : ""; }).join("");
    return `<div class="item-card">
      <div class="ic-head">${owner ? U.avatar(owner, "avatar-sm") : ""}<div style="flex:1;min-width:0"><h3 class="truncate">${U.escape(t.projectTitle || t.name)}</h3>
      <div class="ic-meta truncate">by ${U.escape(owner?.name || "?")} · ${U.fmtDate(t.createdAt)}</div></div>
      ${mine ? '<span class="badge badge-primary">Your post</span>' : '<span class="badge badge-violet">Open</span>'}</div>
      ${t.details ? `<p class="ic-meta">${U.escape(t.details)}</p>` : ""}
      ${skills ? `<div class="uc-skills">${skills}</div>` : ""}
      <div class="ic-meta">${(t.memberIds || []).length} member${(t.memberIds || []).length === 1 ? "" : "s"}</div>
      <div class="uc-skills">${members}</div>
      <div class="ic-foot">${mine ? `<span class="ic-meta">Manage this project from My Teams</span>` : joined ? `<span class="badge badge-success">Joined</span>` : pending ? `<button class="btn btn-sm btn-outline" disabled>Requested</button>` : `<button class="btn btn-sm btn-primary" data-join-project="${t.id}">Join</button>`}</div>
    </div>`;
  },

  projectCollabForm() {
    const me = Auth.currentUser();
    UI.prompt("Post Collaborative Project", [
      { name: "title", label: "Project Title", required: true, placeholder: "e.g. Open-source booking UI" },
      { name: "details", label: "Project Details", type: "textarea", placeholder: "What should collaborators build or contribute?" },
      { name: "skills", label: "Skills Required", placeholder: "e.g. React, UI Design, Node.js (comma separated)" }
    ], d => {
      const skills = (d.skills || "").split(",").map(s => s.trim()).filter(Boolean);
      DB.insert("teams", {
        name: d.title, ownerId: me.id, memberIds: [me.id], description: d.details,
        projectTitle: d.title, details: d.details, skillsRequired: skills,
        collabProject: true, status: "open", createdAt: U.now()
      });
      DB.logActivity(me.id, "posted_collab_project", d.title);
      UI.toast("Collaborative project posted", "success");
      this.state.tab = "collabprojects"; this.render(document.getElementById("content"));
    }, { submitText: "Post Project" });
  },

  joinProject(teamId) {
    const me = Auth.currentUser();
    const team = DB.find("teams", teamId);
    if (!team || team.ownerId === me.id || (team.memberIds || []).includes(me.id)) return;
    if (DB.findOne("collaborations", c => c.teamId === team.id && c.fromUserId === me.id && c.type === "join_project" && c.status === "pending")) {
      UI.toast("Join request already sent", "info"); return;
    }
    DB.insert("collaborations", {
      fromUserId: me.id, toUserId: team.ownerId, type: "join_project", teamId: team.id,
      message: `Requested to join "${team.projectTitle || team.name}"`, status: "pending"
    });
    DB.notify(team.ownerId, "collaboration", "Join request", `${me.name} requested to join "${team.projectTitle || team.name}".`, "#/collaborate");
    DB.logActivity(me.id, "requested_join_project", team.projectTitle || team.name);
    UI.toast("Join request sent", "success");
    this.render(document.getElementById("content"));
  },

  postedProjectCard(t) {
    const members = (t.memberIds || []).map(id => { const u = DB.user(id); return u ? `<span class="tag">${U.escape(u.name.split(" ")[0])}</span>` : ""; }).join("");
    const skills = (t.skillsRequired || []).map(s => `<span class="tag">${U.escape(s)}</span>`).join("");
    const reqs = DB.filter("collaborations", c => c.teamId === t.id && c.type === "join_project" && c.status === "pending").sort((a, b) => b.createdAt - a.createdAt);
    return `<div class="item-card">
      <div class="ic-head"><div style="flex:1"><h3>${U.escape(t.projectTitle || t.name)}</h3><div class="ic-meta">${(t.memberIds || []).length} members · ${U.fmtDate(t.createdAt)}</div></div><span class="badge badge-primary">Posted</span></div>
      ${t.details ? `<p class="ic-meta">${U.escape(t.details)}</p>` : ""}
      ${skills ? `<div class="uc-skills">${skills}</div>` : ""}
      <div class="uc-skills">${members}</div>
      ${reqs.length ? `<div class="mt-1"><b style="font-size:12.5px">Join requests (${reqs.length})</b><div class="mini-list">${reqs.map(c => {
        const u = DB.user(c.fromUserId);
        return `<div class="list-row"><div style="flex:1"><div style="font-weight:600;font-size:13px">${U.escape(u?.name || "?")}</div><div class="ic-meta">${U.escape(c.message || "")}</div></div>
        <div class="flex gap-1"><button class="btn btn-sm btn-success" data-jacc="${c.id}">Approve</button><button class="btn btn-sm btn-outline" data-jdec="${c.id}">Decline</button></div></div>`;
      }).join("")}</div></div>` : `<div class="ic-meta mt-1">No pending join requests.</div>`}
    </div>`;
  },

  inviteForm(uid, teamId) {
    const me = Auth.currentUser();
    const target = DB.user(uid);
    const team = DB.find("teams", teamId);
    if (!team) return;
    UI.prompt(`Invite ${target.name.split(" ")[0]} to "${team.projectTitle || team.name}"`, [
      { name: "message", label: "Message", type: "textarea", required: true, placeholder: "Why should they join this project?" }
    ], d => {
      DB.insert("collaborations", { fromUserId: me.id, toUserId: uid, type: "project_collab", teamId: team.id, message: d.message, status: "pending" });
      DB.notify(uid, "collaboration", "Project team invite", `${me.name} invited you to "${team.projectTitle || team.name}".`, "#/collaborate");
      DB.logActivity(me.id, "sent_invite", `To ${target.name}`);
      UI.toast("Invitation sent", "success");
      this.render(document.getElementById("content"));
    }, { submitText: "Send Invite" });
  },

};
