/* views/discover.js — freelancer marketplace */
const DiscoverView = {
  state: { q: "", skill: "", cat: "", minRating: 0, online: "", sort: "relevance", loc: "" },

  render(el, param) {
    const q = new URLSearchParams(location.hash.split("?")[1] || "").get("q");
    if (q && this.state.q !== q) this.state.q = q;
    const me = Auth.currentUser();
    const freelancers = DB.all("users").filter(u => u.id !== me.id && u.showInDiscover);
    const categories = DB.all("categories");
    const allSkills = [...new Set(DB.all("users").flatMap(u => u.skills || []))].sort();

    el.innerHTML = `
      <div class="page-head"><div><h1>Discover Freelancers</h1><p>Find skilled professionals for your projects — filter by skills, rating, location and availability.</p></div></div>
      <div class="filter-bar">
        <input type="text" id="f-q" placeholder="Search name, skill, title…" value="${U.escape(this.state.q)}">
        <select id="f-skill"><option value="">All Skills</option>${allSkills.map(s => `<option ${this.state.skill === s ? "selected" : ""}>${U.escape(s)}</option>`).join("")}</select>
        <select id="f-cat"><option value="">All Categories</option>${categories.map(c => `<option value="${c.id}" ${this.state.cat === c.id ? "selected" : ""}>${c.icon} ${c.name}</option>`).join("")}</select>
        <select id="f-rating"><option value="0">Any rating</option>${[5,4,3].map(r => `<option value="${r}" ${this.state.minRating == r ? "selected" : ""}>${"★".repeat(r)}+</option>`).join("")}</select>
        <select id="f-online"><option value="">Any status</option><option value="online" ${this.state.online === "online" ? "selected" : ""}>Online now</option><option value="offline" ${this.state.online === "offline" ? "selected" : ""}>Offline</option></select>
        <select id="f-loc"><option value="">Any location</option>${[...new Set(DB.all("users").map(u => u.city).filter(Boolean))].sort().map(c => `<option ${this.state.loc === c ? "selected" : ""}>${U.escape(c)}</option>`).join("")}</select>
        <select id="f-sort"><option value="relevance">Sort: Relevance</option><option value="rating" ${this.state.sort === "rating" ? "selected" : ""}>Highest rated</option></select>
      </div>
      <div class="results-count" id="res-count"></div>
      <div class="card-grid" id="results"></div>`;

    const results = el.querySelector("#results");
    const apply = () => {
      this.state.q = el.querySelector("#f-q").value;
      this.state.skill = el.querySelector("#f-skill").value;
      this.state.cat = el.querySelector("#f-cat").value;
      this.state.minRating = +el.querySelector("#f-rating").value;
      this.state.online = el.querySelector("#f-online").value;
      this.state.loc = el.querySelector("#f-loc").value;
      this.state.sort = el.querySelector("#f-sort").value;
      this.renderResults(results, el.querySelector("#res-count"), freelancers);
    };
    ["f-q","f-skill","f-cat","f-rating","f-online","f-loc","f-sort"].forEach(id => {
      const inp = el.querySelector("#" + id);
      inp.oninput = U.debounce(apply, id === "f-q" ? 250 : 0);
      inp.onchange = apply;
    });
    apply();
  },

  renderResults(container, countEl, freelancers) {
    const s = this.state;
    let list = Match.searchUsers(freelancers, s.q);
    if (s.skill) list = list.filter(u => (u.skills || []).some(x => x.toLowerCase().includes(s.skill.toLowerCase())));
    if (s.cat) {
      const cat = DB.category(s.cat);
      list = list.filter(u => {
        const uSkills = (u.skills || []).map(x => x.toLowerCase());
        return (cat.skills || []).some(cs => uSkills.some(us => us.includes(cs.toLowerCase()) || cs.toLowerCase().includes(us)));
      });
    }
    if (s.minRating) list = list.filter(u => { const r = DB.getUserRating(u.id); return r.avg >= s.minRating; });
    if (s.online === "online") list = list.filter(u => u.online);
    if (s.online === "offline") list = list.filter(u => !u.online);
    if (s.loc) list = list.filter(u => (u.city || "").toLowerCase() === s.loc.toLowerCase());

    if (s.sort === "relevance" && s.q) {
      const terms = s.q.toLowerCase().split(/\s+/);
      list = list.map(u => {
        const hay = [u.name, u.title, u.bio, ...(u.skills || [])].join(" ").toLowerCase();
        return { u, sc: terms.filter(t => hay.includes(t)).length };
      }).sort((a, b) => b.sc - a.sc).map(x => x.u);
    } else if (s.sort === "rating") {
      list = list.slice().sort((a, b) => DB.getUserRating(b.id).avg - DB.getUserRating(a.id).avg);
    }

    countEl.textContent = `${list.length} freelancer${list.length === 1 ? "" : "s"} found`;
    if (!list.length) { container.innerHTML = UI.empty("🔍", "No freelancers found", "Try adjusting your filters or search terms."); return; }

    container.innerHTML = list.map(u => {
      const rat = DB.getUserRating(u.id);
      const prof = DB.profile(u.id);
      const completed = DB.count("projects", p => (p.freelancerId === u.id || (p.teamMembers || []).includes(u.id)) && p.status === "completed");
      return `<div class="item-card user-card" data-uid="${u.id}" style="cursor:pointer">
        <div class="ic-head">
          ${U.avatar(u)}
          <div style="flex:1;min-width:0">
            <div class="flex between"><h3 class="truncate">${U.escape(u.name)}</h3>${u.online ? '<span class="online-dot" title="Online now"></span>' : '<span class="online-dot off" title="Offline"></span>'}</div>
            <div class="ic-meta truncate">${U.escape(u.title || "Freelancer")}</div>
            <div class="ic-meta">📍 ${U.escape(u.city || u.location || "Remote")}${u.experience ? ` · ${u.experience}` : ""}</div>
          </div>
        </div>
        ${u.bio ? `<div class="ic-meta" style="display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${U.escape(u.bio)}</div>` : ""}
        <div class="uc-skills">${(u.skills || []).slice(0, 6).map(s => `<span class="tag">${U.escape(s)}</span>`).join("")}${(u.skills || []).length > 6 ? `<span class="tag">+${u.skills.length - 6}</span>` : ""}</div>
        <div class="ic-foot">
          <div>${U.ratingBadge(rat.avg, rat.count)}<div class="ic-meta">${completed} projects done</div></div>
          <div style="text-align:right"><span class="badge ${u.availability === "Available now" ? "badge-success" : "badge-neutral"}">${U.escape(u.availability || "Available")}</span></div>
        </div>
      </div>`;
    }).join("");

    container.querySelectorAll("[data-uid]").forEach(card => {
      card.onclick = () => this.profileModal(card.dataset.uid);
    });
  },

  profileModal(uid) {
    const u = DB.user(uid); if (!u) return;
    const prof = DB.profile(uid);
    const rat = DB.getUserRating(uid);
    const reviews = DB.filter("reviews", r => r.revieweeId === uid).sort((a, b) => b.createdAt - a.createdAt).slice(0, 5);
    const completed = DB.filter("projects", p => p.freelancerId === uid && p.status === "completed");
    const me = Auth.currentUser();
    const saved = DB.findOne("saved", s => s.userId === me.id && s.itemType === "freelancer" && s.itemId === uid);

    UI.modal({
      title: "Freelancer Profile", size: "lg",
      body: (body) => {
        body.innerHTML = `
          <div class="flex gap-3 mb-2">
            ${U.avatar(u, "avatar-lg")}
            <div style="flex:1">
              <div class="flex between"><h3 style="font-size:19px">${U.escape(u.name)}</h3>
              <button class="btn btn-sm ${saved ? "btn-primary" : "btn-outline"}" id="sv-btn">${saved ? "★ Saved" : "☆ Save"}</button></div>
              <div class="muted">${U.escape(u.title || "Freelancer")} · 📍 ${U.escape(u.city || u.location || "Remote")}</div>
              <div class="mt-1">${U.ratingBadge(rat.avg, rat.count)} · ${completed.length} projects completed · ${u.online ? '<span class="badge badge-success">Online now</span>' : '<span class="badge badge-neutral">Offline</span>'}</div>
              ${u.badges?.length ? `<div class="mt-1">${u.badges.map(b => `<span class="badge badge-warning">🏅 ${U.escape(b)}</span>`).join(" ")}</div>` : ""}
            </div>
          </div>
          ${u.bio ? `<p class="muted" style="font-size:13.5px;margin-bottom:14px">${U.escape(u.bio)}</p>` : ""}
          <div class="form-row-3" style="margin-bottom:14px">
            <div class="card card-pad" style="padding:12px"><div class="ic-meta">Experience</div><div style="font-weight:700">${U.escape(u.experience || "—")}</div></div>
            <div class="card card-pad" style="padding:12px"><div class="ic-meta">Availability</div><div style="font-weight:700">${U.escape(u.availability || "—")}</div></div>
          </div>
          <div class="mb-2"><b style="font-size:13px">Skills</b><div class="uc-skills mt-1">${(u.skills || []).map(s => `<span class="tag">${U.escape(s)}</span>`).join("") || '<span class="muted">None listed</span>'}</div></div>
          <div class="mb-1"><b style="font-size:13px">Recent Reviews</b></div>
          <div class="mini-list">${reviews.map(r => {
            const rev = DB.user(r.reviewerId);
            return `<div class="list-row" style="padding:10px 12px;cursor:default"><div style="flex:1"><div class="flex gap-1">${U.stars(r.rating)} <b style="font-size:12.5px">${rev ? U.escape(rev.name) : "Anonymous"}</b></div><div class="ic-meta">${U.escape(r.comment || "")}</div></div><span class="ic-meta">${U.fmtDate(r.createdAt)}</span></div>`;
          }).join("") || `<div class="muted" style="padding:10px;font-size:13px">No reviews yet.</div>`}</div>
          ${prof?.portfolio?.length ? `<div class="mb-1 mt-2"><b style="font-size:13px">Portfolio</b><div class="flex gap-1 wrap mt-1">${prof.portfolio.map(p => `<span class="tag">${U.escape(p)}</span>`).join("")}</div></div>` : ""}`;
      },
      footer: `<button class="btn btn-ghost" data-close-inline>Close</button>
        <button class="btn btn-outline" id="msg-btn">💬 Message</button>
        <button class="btn btn-primary" id="invite-btn">🤝 Send Collaboration Request</button>`
    });
    const modal = document.querySelector(".modal-overlay:last-child");
    modal.querySelector("#sv-btn").onclick = () => {
      if (saved) { DB.remove("saved", saved.id); } else DB.insert("saved", { userId: me.id, itemType: "freelancer", itemId: uid });
      UI.toast(saved ? "Removed from saved" : "Saved to your list", "info");
      this.profileModal(uid); Router.renderApp();
    };
    modal.querySelector("#msg-btn").onclick = () => {
      document.querySelector(".modal-overlay:last-child [data-close]").click();
      MessagesView.openConversation(u.id);
    };
    modal.querySelector("#invite-btn").onclick = () => {
      UI.prompt("Send Collaboration Request", [
        { name: "type", label: "Request type", type: "select", value: "project_collab", options: [
          { v: "project_collab", t: "Project collaboration" }, { v: "team_invite", t: "Team invitation" }, { v: "advice", t: "Ask for advice" }] },
        { name: "message", label: "Message", type: "textarea", required: true, placeholder: "Describe what you'd like to collaborate on…" }
      ], data => {
        DB.insert("collaborations", { fromUserId: me.id, toUserId: uid, type: data.type, message: data.message, status: "pending", projectId: null });
        DB.notify(uid, "collaboration", "Collaboration invite", `${me.name} sent you a ${data.type.replace(/_/g, " ")} request.`, "#/collaborate");
        DB.logActivity(me.id, "sent_invite", `To ${u.name}`);
        UI.toast("Collaboration request sent", "success");
      }, { submitText: "Send Request" });
    };
  }
};
Router.routes["/discover"] = DiscoverView;

/* views/freelancer profile route */
Router.routes["/freelancer"] = {
  render(el, param) { DiscoverView.profileModal(param); el.innerHTML = `<div class="card card-pad"><a href="#/discover" class="btn btn-outline btn-sm">← Back to Discover</a></div>`; }
};
