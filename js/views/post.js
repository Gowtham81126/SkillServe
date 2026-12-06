/* views/post.js — Post Requirement form */
Router.routes["/post"] = {
  render(el) {
    const me = Auth.currentUser();
    if (Auth.isFreelancerMode()) { el.innerHTML = UI.empty("🔒", "Posting unavailable", "Switch to Client mode to post requirements or microtasks."); return; }
    const editing = new URLSearchParams(location.hash.split("?")[1] || "").get("edit");
    const r = editing ? DB.find("requirements", editing) : null;
    const allCats = DB.all("categories");
    const allSkills = [...new Set(DB.all("skills").map(s => s.name))].sort();
    const blockedMicrotaskCats = new Set(["cat_photo"]);
    const blockedMicrotaskSkills = new Set(["Photography","Video Editing","Product Photography","Photo Editing","Drone Photography","Lightroom","Image Editing"]);
    const catOptions = () => allCats.filter(c => !blockedMicrotaskCats.has(c.id));
    const skillOptions = () => allSkills.filter(s => !blockedMicrotaskSkills.has(s));
    let type = r?.type || "microtask";
    let remote = r ? !!r.remote : true;
    let selectedSkills = new Set(r?.skills || []);

    el.innerHTML = `
      <div class="page-head"><div><h1>${r ? "Edit Requirement" : "Post a Requirement"}</h1><p>Describe what you need — clients and freelancers will send proposals.</p></div></div>
      <form id="req-form" novalidate>
        <div class="card card-pad mb-2">
          <div class="card-title">Basics</div>
          <div class="field"><label>Requirement Title <span class="req">*</span></label><input type="text" name="title" required value="${U.escape(r?.title || "")}" placeholder="e.g. 3 Promotional Posters for Bakery"></div>
          <div class="field"><label>Description <span class="req">*</span></label><textarea name="description" required rows="5" placeholder="Describe the work, deliverables, style preferences, deadlines…">${U.escape(r?.description || "")}</textarea><div class="hint">Be specific — better descriptions attract better proposals.</div></div>
          <div class="form-row">
            <div class="field"><label>Category <span class="req">*</span></label><select name="categoryId" required>${catOptions(type).map(c => `<option value="${c.id}" ${r?.categoryId === c.id ? "selected" : ""}>${c.icon} ${c.name}</option>`).join("")}</select></div>
            <div class="field"><label>Requirement Type <span class="req">*</span></label>
              <div class="chip-select" id="type-chips">
                <span class="chip ${type === "microtask" ? "selected" : ""}" data-val="microtask">⚡ Microtask</span>
                <span class="chip ${type === "project" ? "selected" : ""}" data-val="project">💼 Large Project</span>
              </div></div>
          </div>
          <div class="field" id="cat-subs"></div>
        </div>

        <div class="card card-pad mb-2">
          <div class="card-title">Skills & Budget</div>
          <div class="field"><label>Required Skills</label><div class="chip-select" id="skill-chips" style="max-height:150px;overflow-y:auto;padding:8px;border:1px solid var(--border);border-radius:9px">
            ${skillOptions(type).map(s => `<span class="chip ${selectedSkills.has(s) ? "selected" : ""}" data-val="${U.escape(s)}">${U.escape(s)}</span>`).join("")}
          </div><div class="hint">Click to select skills freelancers must have.</div></div>
          <div class="form-row-3">
            <div class="field"><label>Budget (INR) <span class="req">*</span></label><input type="number" name="budget" min="0" step="1" required value="${r?.budget ?? ""}" placeholder="e.g. 150"></div>
            <div class="field"><label>Pricing Model</label><select name="pricingModel">${["fixed","negotiable","monthly"].map(p => `<option ${r?.pricingModel === p ? "selected" : ""}>${p}</option>`).join("")}</select></div>
            <div class="field"><label>Estimated Duration</label><input type="text" name="duration" value="${U.escape(r?.duration || "")}" placeholder="e.g. 3-5 days"></div>
          </div>
          <div class="form-row-3">
            <div class="field"><label>Deadline</label><input type="date" name="deadline" value="${r?.deadline ? new Date(r.deadline).toISOString().slice(0,10) : ""}"></div>
            <div class="field"><label>Location</label><input type="text" name="location" value="${U.escape(r?.location || me.city || "")}" placeholder="e.g. Bengaluru"></div>
            <div class="field"><label>Work Mode</label>
              <div class="chip-select"><span class="chip ${remote ? "selected" : ""}" data-val="remote" id="mode-remote">🌐 Remote</span><span class="chip ${!remote ? "selected" : ""}" data-val="local" id="mode-local">📍 Local</span></div></div>
          </div>
          <div class="form-row">
            <div class="field"><label>Urgency</label><select name="urgency">${["low","medium","high"].map(u2 => `<option ${r?.urgency === u2 ? "selected" : ""}>${u2}</option>`).join("")}</select></div>
            <div class="field"><label>Attachments</label><input type="file" name="files" multiple><div class="hint">Files stored as metadata only.</div></div>
          </div>
        </div>

        <div class="flex gap-2"><button type="submit" class="btn btn-primary btn-lg">${r ? "Save Changes" : "Publish Requirement"}</button><a href="#/projects" class="btn btn-outline btn-lg">Cancel</a></div>
      </form>`;

    const typeChips = el.querySelector("#type-chips");
    const catSel = el.querySelector("[name=categoryId]");
    const skillWrap = el.querySelector("#skill-chips");
    const bindSkillChips = () => skillWrap.querySelectorAll(".chip").forEach(c => c.onclick = () => {
      c.classList.toggle("selected");
      if (c.classList.contains("selected")) selectedSkills.add(c.dataset.val); else selectedSkills.delete(c.dataset.val);
    });
    const showSubs = () => { const c = DB.category(catSel.value); el.querySelector("#cat-subs").innerHTML = c ? `<label style="font-size:12px;font-weight:600;color:var(--text-2)">Subcategories</label><div>${c.subcategories.map(s => `<span class="tag">${U.escape(s)}</span>`).join("")}</div><div class="hint" style="margin-top:4px">Skills in this category: ${c.skills.slice(0, 6).map(U.escape).join(", ")}</div>` : ""; };
    const refreshTypeOptions = () => {
      const currentCat = catSel.value;
      const catsForType = catOptions(type);
      catSel.innerHTML = catsForType.map(c => `<option value="${c.id}" ${c.id === currentCat ? "selected" : ""}>${c.icon} ${c.name}</option>`).join("");
      if (![...catSel.options].some(o => o.value === currentCat)) catSel.value = catsForType[0]?.value || "";
      skillWrap.innerHTML = skillOptions(type).map(s => `<span class="chip ${selectedSkills.has(s) ? "selected" : ""}" data-val="${U.escape(s)}">${U.escape(s)}</span>`).join("");
      bindSkillChips();
      showSubs();
    };
    typeChips.querySelectorAll(".chip").forEach(c => c.onclick = () => {
      typeChips.querySelectorAll(".chip").forEach(x => x.classList.remove("selected")); c.classList.add("selected"); type = c.dataset.val; refreshTypeOptions();
    });
    el.querySelector("#mode-remote").onclick = () => { remote = true; el.querySelector("#mode-remote").classList.add("selected"); el.querySelector("#mode-local").classList.remove("selected"); };
    el.querySelector("#mode-local").onclick = () => { remote = false; el.querySelector("#mode-local").classList.add("selected"); el.querySelector("#mode-remote").classList.remove("selected"); };
    catSel.onchange = showSubs; bindSkillChips(); showSubs();

    el.querySelector("#req-form").onsubmit = e => {
      e.preventDefault();
      const form = e.target;
      const title = form.title.value.trim(), desc = form.description.value.trim(), budget = +form.budget.value || 0;
      if (!title || !desc || !budget) { UI.toast("Please fill title, description and budget", "error"); return; }
      const files = form.files.files.length ? [...form.files.files].map(f => ({ name: f.name, size: (f.size / 1024).toFixed(1) + " KB" })) : [];
      const skills = [...el.querySelectorAll("#skill-chips .chip.selected")].map(c => c.dataset.val);
      if (blockedMicrotaskCats.has(catSel.value) || skills.some(s => blockedMicrotaskSkills.has(s))) { UI.toast("Photo/video editing is not supported", "error"); return; }
      const data = {
        title, description: desc, categoryId: catSel.value, type,
        budget, pricingModel: form.pricingModel.value, duration: form.duration.value,
        deadline: form.deadline.value ? new Date(form.deadline.value).getTime() : null,
        location: form.location.value, remote, urgency: form.urgency.value,
        skills, attachments: files
      };
      if (r) {
        DB.update("requirements", r.id, data);
        DB.logActivity(me.id, "updated_requirement", title);
        UI.toast("Requirement updated", "success");
      } else {
        DB.insert("requirements", { ...data, clientId: me.id, status: "open", proposalsCount: 0 });
        DB.logActivity(me.id, "posted_requirement", title);
        DB.notify(me.id, "project", "Requirement published", `"${title}" is now visible to freelancers.`, "#/projects");
        UI.toast("Requirement published! Freelancers can now submit proposals.", "success");
      }
      Router.go("#/projects");
    };
  }
};
