/* views/microtasks.js — microtask marketplace */
Router.routes["/microtasks"] = {
  render(el) {
    const me = Auth.currentUser();
    const blockedMicrotaskSkills = new Set(["Photography","Video Editing","Product Photography","Photo Editing","Drone Photography","Lightroom","Image Editing"]);
    const reqs = DB.all("requirements").filter(r => r.type === "microtask" && r.status === "open" && r.clientId !== me.id && r.categoryId !== "cat_photo" && !(r.skills || []).some(s => blockedMicrotaskSkills.has(s)));
    const cats = DB.all("categories").filter(c => c.id !== "cat_photo");
    el.innerHTML = `
      <div class="page-head"><div><h1>⚡ Microtasks</h1><p>Small, quick jobs — posters, Excel fixes, resumes and more. Fixed price or negotiated.</p></div>
      <div class="page-actions"><a href="#/projects" class="btn btn-outline">View All Projects</a></div></div>
      <div class="filter-bar">
        <input type="text" id="m-q" placeholder="Search microtasks…">
        <select id="m-cat"><option value="">All categories</option>${cats.map(c => `<option value="${c.id}">${c.icon} ${c.name}</option>`).join("")}</select>
        <select id="m-price"><option value="">Any price</option><option value="0-500">Under ₹500</option><option value="500-2000">₹500–₹2,000</option><option value="2000+">₹2,000+</option></select>
        <select id="m-sort"><option value="new">Newest</option><option value="price">Price: low→high</option><option value="priceDesc">Price: high→low</option><option value="deadline">Deadline</option></select>
      </div>
      <div class="results-count" id="m-count"></div>
      <div class="card-grid" id="m-results"></div>
      <div class="card card-pad mt-3"><div class="card-title">Popular Microtask Categories</div>
        <div class="flex wrap gap-2">${["Poster Design","Excel Corrections","Website Bug Fixes","Resume Creation","Visiting Card Design","Invoice Templates"].map(s => `<button class="chip" data-skill="${s}">${s}</button>`).join("")}</div>
      </div>`;

    const results = el.querySelector("#m-results"), countEl = el.querySelector("#m-count");
    const apply = () => {
      const q = el.querySelector("#m-q").value, cat = el.querySelector("#m-cat").value,
            price = el.querySelector("#m-price").value, sort = el.querySelector("#m-sort").value;
      let list = Match.searchRequirements(reqs, q);
      if (cat) list = list.filter(r => r.categoryId === cat);
      if (price === "0-500") list = list.filter(r => (r.budget || 0) <= 500);
      if (price === "500-2000") list = list.filter(r => (r.budget || 0) > 500 && (r.budget || 0) <= 2000);
      if (price === "2000+") list = list.filter(r => (r.budget || 0) > 2000);
      if (sort === "price") list = list.sort((a, b) => (a.budget || 0) - (b.budget || 0));
      if (sort === "priceDesc") list = list.sort((a, b) => (b.budget || 0) - (a.budget || 0));
      if (sort === "deadline") list = list.sort((a, b) => (a.deadline || 9e15) - (b.deadline || 9e15));
      else if (sort === "new") list = list.sort((a, b) => b.createdAt - a.createdAt);
      countEl.textContent = `${list.length} microtask${list.length === 1 ? "" : "s"}`;
      if (!list.length) { results.innerHTML = UI.empty("⚡", "No microtasks found", "Try different filters."); return; }
      results.innerHTML = list.map(r => {
        const cat = DB.category(r.categoryId), client = DB.user(r.clientId);
        const props = DB.count("proposals", p => p.requirementId === r.id && p.status !== "withdrawn");
        return `<div class="item-card" data-req="${r.id}" style="cursor:pointer">
          <div class="ic-head"><div style="flex:1"><h3 class="truncate">${U.escape(r.title)}</h3><div class="ic-meta">${cat ? `${cat.icon} ${cat.name}` : ""}</div></div>
          <div class="price">${U.fmtMoney(r.budget)}<br><small>${r.pricingModel}</small></div></div>
          <div class="ic-meta" style="display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${U.escape(r.description)}</div>
          <div>${(r.skills || []).slice(0, 4).map(s => `<span class="tag">${U.escape(s)}</span>`).join("")}</div>
          <div class="ic-foot"><span class="ic-meta">${U.escape(client?.name || "?")} · ${props} bids · ⏱ ${U.escape(r.duration || "—")}</span>
          <span class="badge ${r.urgency === "high" ? "badge-danger" : "badge-neutral"}">${r.urgency}</span></div>
        </div>`;
      }).join("");
      results.querySelectorAll("[data-req]").forEach(c => c.onclick = () => Router.go("#/project/" + c.dataset.req));
    };
    el.querySelectorAll("#m-q,#m-cat,#m-price,#m-sort").forEach(inp => { inp.oninput = U.debounce(apply, inp.id === "m-q" ? 250 : 0); inp.onchange = apply; });
    el.querySelectorAll("[data-skill]").forEach(b => b.onclick = () => { el.querySelector("#m-q").value = b.dataset.skill; apply(); });
    apply();
  }
};
