/* views/profile.js — profile view & edit */
Router.routes["/profile"] = {
  render(el, param) {
    const me = Auth.currentUser();
    const prof = DB.profile(me.id);
    const rat = DB.getUserRating(me.id);
    const reviews = DB.filter("reviews", r => r.revieweeId === me.id).sort((a, b) => b.createdAt - a.createdAt);
    const projects = DB.filter("projects", p => p.clientId === me.id || p.freelancerId === me.id || (p.teamMembers || []).includes(me.id));
    const completed = projects.filter(p => p.status === "completed");
    const allSkills = [...new Set(DB.all("skills").map(s => s.name))].sort();

    el.innerHTML = `
      <div class="page-head"><div><h1>My Profile</h1><p>This is how clients and freelancers see you.</p></div>
      <button class="btn btn-primary" id="edit-profile">✏️ Edit Profile</button></div>
      <div class="two-col">
        <div>
          <div class="card card-pad">
            <div class="flex gap-3">
              ${U.avatar(me, "avatar-lg")}
              <div style="flex:1">
                <div class="flex between"><h2 style="font-size:20px">${U.escape(me.name)}</h2>${me.verified ? '<span class="badge badge-success">✓ Verified</span>' : '<span class="badge badge-neutral">Unverified</span>'}</div>
                <div class="muted">${U.escape(prof?.headline || me.title || "Member")}</div>
                <div class="mt-1">📍 ${U.escape(me.city || me.location || "Remote")} · 🗓 Member since ${U.fmtDate(me.joinedAt)}</div>
                <div class="mt-1">${U.ratingBadge(rat.avg, rat.count)} · ${completed.length} projects completed</div>
                ${(me.badges || []).length ? `<div class="mt-1">${me.badges.map(b => `<span class="badge badge-warning">🏅 ${U.escape(b)}</span>`).join(" ")}</div>` : ""}
              </div>
            </div>
            ${prof?.about ? `<p class="mt-2" style="font-size:14px">${U.escape(prof.about)}</p>` : `<p class="mt-2 muted">No bio yet — <a href="#" id="add-bio">add one</a>.</p>`}
            <div class="form-row-3 mt-2" style="font-size:13px">
              <div><span class="muted">Experience</span><div style="font-weight:700">${U.escape(me.experience || "—")}</div></div>
              <div><span class="muted">Availability</span><div style="font-weight:700">${U.escape(me.availability || "—")}</div></div>
              <div><span class="muted">Education</span><div style="font-weight:700">${U.escape(me.educationLevel || prof?.educationLevel || "—")}</div></div>
            </div>
          </div>

          <div class="card card-pad mt-2"><div class="card-title">Skills <button class="btn btn-sm btn-outline" id="edit-skills">Edit</button></div>
            <div class="uc-skills">${(me.skills || []).map(s => `<span class="tag">${U.escape(s)}</span>`).join("") || '<span class="muted">No skills added</span>'}</div></div>

          <div class="card card-pad mt-2"><div class="card-title">Discoverability</div>
            <div class="flex between"><div><b style="font-size:13.5px">Show in Discover Freelancers</b><div class="ic-meta">When enabled, clients can find your profile in Discover Freelancers.</div></div>
            <label class="toggle"><input type="checkbox" id="discover-toggle" ${me.showInDiscover ? "checked" : ""}><span class="slider"></span></label></div></div>

          <div class="card card-pad mt-2"><div class="card-title">Recent Reviews</div>
            <div class="mini-list">${reviews.slice(0, 5).map(r => { const rev = DB.user(r.reviewerId); const proj = DB.find("projects", r.projectId);
              return `<div class="list-row" style="cursor:default"><div style="flex:1"><div class="flex gap-1">${U.stars(r.rating)} <b style="font-size:12.5px">${U.escape(rev?.name || "?")}</b></div>
              ${proj ? `<div class="ic-meta">on ${U.escape(proj.title)}</div>` : ""}<div class="ic-meta">${U.escape(r.comment || "")}</div></div></div>`;
            }).join("") || '<p class="muted">No reviews yet.</p>'}</div></div>
        </div>
        <div>
          <div class="card card-pad mb-2"><div class="card-title">Portfolio</div>
            ${(prof?.portfolio || []).length ? `<div class="uc-skills">${prof.portfolio.map(p => `<span class="tag">🏆 ${U.escape(p)}</span>`).join("")}</div>` : '<p class="muted">No portfolio items yet.</p>'}
            <button class="btn btn-outline btn-sm mt-2" id="add-portfolio">+ Add Portfolio Item</button></div>
          <div class="card card-pad mb-2"><div class="card-title">Languages</div>
            <div class="uc-skills">${(me.languages || ["English"]).map(l => `<span class="tag">${U.escape(l)}</span>`).join("")}</div></div>
          <div class="card card-pad"><div class="card-title">Quick Stats</div>
            <div class="mini-list">
              <div class="list-row" style="cursor:default"><span class="muted">Projects (all)</span><b style="margin-left:auto">${projects.length}</b></div>
              <div class="list-row" style="cursor:default"><span class="muted">Completed</span><b style="margin-left:auto">${completed.length}</b></div>
            </div></div>
        </div>
      </div>`;

    el.querySelector("#edit-profile").onclick = () => this.editForm();
    el.querySelector("#add-bio")?.addEventListener("click", e => { e.preventDefault(); this.editForm(); });
    el.querySelector("#edit-skills").onclick = () => this.skillsForm();
    el.querySelector("#discover-toggle").onchange = e => {
      DB.update("users", me.id, { showInDiscover: e.target.checked });
      DB.logActivity(me.id, e.target.checked ? "enabled_discover" : "disabled_discover", "Discover Freelancers visibility");
      UI.toast(e.target.checked ? "Profile is now visible in Discover Freelancers" : "Profile hidden from Discover Freelancers", "info");
    };
    el.querySelector("#add-portfolio").onclick = () => UI.prompt("Add Portfolio Item", [
      { name: "item", label: "Portfolio item", required: true, placeholder: "e.g. E-commerce site for RetailCo" },
      { name: "url", label: "Link (optional)", type: "url", placeholder: "https://…" }
    ], d => {
      DB.update("profiles", prof.id, rec => { rec.portfolio = [...(rec.portfolio || []), d.url ? `${d.item} (${d.url})` : d.item]; return rec; });
      UI.toast("Portfolio updated", "success"); this.render(el);
    });
  },

  editForm() {
    const me = Auth.currentUser();
    const prof = DB.profile(me.id);
    UI.prompt("Edit Profile", [
      { name: "name", label: "Display Name", required: true, value: me.name },
      { name: "title", label: "Professional Title", value: me.title, placeholder: "e.g. Full-Stack Developer" },
      { name: "bio", label: "Bio", type: "textarea", value: prof?.about || me.bio, placeholder: "Tell clients about yourself…" },
      { name: "city", label: "City", value: me.city },
      { name: "location", label: "Location", value: me.location },
      { name: "experience", label: "Experience", type: "select", value: me.experience, options: ["New","1-3 years","3-5 years","5+ years","10+ years"].map(e => ({ v: e, t: e })) },
      { name: "educationLevel", label: "Education Level", type: "select", value: me.educationLevel || prof?.educationLevel || "", options: ["", "High School", "Diploma", "Bachelor's", "Master's", "Doctorate", "Other"].map(e => ({ v: e, t: e || "Select" })) },
      { name: "availability", label: "Availability", type: "select", value: me.availability, options: ["Available now","Busy — 1 week","Busy — 2 weeks","Not available"].map(a => ({ v: a, t: a })) },
      { name: "languages", label: "Languages (comma separated)", value: (me.languages || []).join(", ") },
      { name: "responseTime", label: "Typical response time", value: prof?.responseTime }
    ], d => {
      DB.update("users", me.id, { name: d.name, displayName: d.name, title: d.title, bio: d.bio, city: d.city, location: d.location, experience: d.experience, educationLevel: d.educationLevel, availability: d.availability, languages: d.languages.split(",").map(s => s.trim()).filter(Boolean), online: d.availability === "Available now" });
      if (prof) DB.update("profiles", prof.id, { headline: d.title, about: d.bio, location: d.location, city: d.city, experience: d.experience, educationLevel: d.educationLevel, availability: d.availability, languages: d.languages.split(",").map(s => s.trim()).filter(Boolean), responseTime: d.responseTime });
      DB.logActivity(me.id, "updated_profile", "Profile updated");
      UI.toast("Profile updated", "success");
      this.render(document.getElementById("content")); Router.renderApp();
    }, { size: "lg", submitText: "Save Profile" });
  },

  skillsForm() {
    const me = Auth.currentUser();
    const allSkills = [...new Set(DB.all("skills").map(s => s.name))].sort();
    UI.prompt("Edit Skills", [
      { name: "skills", label: "Your skills", type: "chips", options: allSkills, value: me.skills || [], hint: "Select all that apply — these power matching and recommendations" }
    ], d => {
      DB.update("users", me.id, { skills: d.skills || [] });
      const prof = DB.profile(me.id);
      if (prof) DB.update("profiles", prof.id, { skills: d.skills || [] });
      DB.logActivity(me.id, "updated_skills", `${(d.skills || []).length} skills`);
      UI.toast("Skills updated", "success");
      this.render(document.getElementById("content"));
    });
  }
};
