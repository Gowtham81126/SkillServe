/* router.js — hash router + app chrome */
const Router = {
  routes: {},
  current: null,

  register(path, viewObj) { this.routes[path] = viewObj; },

  init() {
    Object.keys(this.routes).forEach(p => {
      // routes registered by views/*.js as Router.routes entries below
    });
    window.addEventListener("hashchange", () => this.handle());
    this.handle();
  },

  parse() {
    const h = location.hash.replace(/^#/, "") || "/landing";
    const [path, query] = h.split("?");
    const segs = path.split("/").filter(Boolean);
    return { route: "/" + segs[0], param: segs[1] || null, query };
  },

  handle() {
    const u = Auth.currentUser();
    const { route, param } = this.parse();
    const isAuth = ["/login", "/register", "/forgot", "/demo"].includes(route);
    const isLanding = route === "/landing";
    const isAbout = route === "/about";
    const isContact = route === "/contact";
    const showLanding = isLanding || (!u && !isAuth);
    document.getElementById("app-view").classList.toggle("hidden", !u || isAuth || isLanding || isAbout || isContact);
    document.getElementById("auth-view").classList.toggle("hidden", !!u || !isAuth || isLanding || isAbout || isContact);
    document.getElementById("landing-view").classList.toggle("hidden", !showLanding || isAbout || isContact);
    document.getElementById("about-view").classList.toggle("hidden", !isAbout);
    document.getElementById("contact-view").classList.toggle("hidden", !isContact);
    if (isLanding) { this.renderLanding(); return; }
    if (isAbout) { this.renderAbout(); return; }
    if (isContact) { this.renderContact(); return; }
    if (!u) {
      if (isAuth) {
        Auth.view = route === "/register" ? "register" : route === "/forgot" ? "forgot" : route === "/demo" ? "demo" : "login";
        Auth.renderAuth();
      } else {
        this.renderLanding();
      }
      return;
    }
    if (isAuth) { location.hash = "#/dashboard"; return; }
    if (!this.routeAllowed(route)) { location.hash = "#/dashboard"; return; }
    this.renderApp();
    const view = this.routes[route] || this.routes["/dashboard"];
    this.current = route;
    const content = document.getElementById("content");
    UI.loading(content, 4);
    setTimeout(() => {
      try {
        view.render(content, param);
        window.scrollTo(0, 0);
      } catch (err) {
        console.error(err);
        content.innerHTML = `<div class="card card-pad"><h3 style="color:var(--danger)">Something went wrong</h3><p class="muted">${U.escape(err.message)}</p><button class="btn btn-primary mt-2" onclick="location.hash='#/dashboard'">Back to Dashboard</button></div>`;
      }
    }, 60);
  },

  go(hash) { if (location.hash === hash) this.handle(); else location.hash = hash; },

  routeAllowed(route) {
    const role = Auth.roleMode();
    const restricted = {
      "/discover": ["client"], "/post": ["client"], "/posted": ["client"],
      "/projects": ["freelancer"], "/microtasks": ["freelancer"],
      "/collaborate": ["freelancer"]
    };
    const roles = restricted[route];
    return !roles || roles.includes(role);
  },

  renderLanding() {
    const root = document.getElementById("landing-view");
    const demos = DB.all("users").slice(0, 4);
    root.innerHTML = `
      <div class="landing">
        <nav class="landing-nav">
          <div class="brand"><div class="brand-logo"><img src="public/app%20icon.png" alt="SkillServe"></div><div><div class="brand-name">SkillServe</div><div class="brand-tag">Services Marketplace</div></div></div>
          <div class="landing-nav-right">
            <div class="landing-nav-extra"><a href="#/about" class="btn btn-ghost">About</a><a href="#/contact" class="btn btn-ghost">Contact</a></div>
            <div class="flex gap-2"><a href="#/login" class="btn btn-ghost" data-auth="login">Sign in</a><a href="#/register" class="btn btn-primary" data-auth="register">Get started</a></div>
          </div>
        </nav>
        <header class="landing-hero">
          <div class="landing-hero-copy">
            <div class="landing-badge">Peer-to-peer services marketplace</div>
            <h1>Hire talent. Post projects. Collaborate in one place.</h1>
            <p>SkillServe connects clients and freelancers for requirements, microtasks, proposals, milestones, messaging and collaborative project teams — all in a clean unified workspace.</p>
            <div class="flex gap-2 wrap mt-3">
              <a href="#/register" class="btn btn-primary btn-lg" data-auth="register">Create free account</a>
              <a href="#/demo" class="btn btn-outline btn-lg" data-auth="demo">Explore demo</a>
            </div>
            <div class="landing-stats">
              <div><b>${DB.count("users") || 4}</b><span>Demo personas</span></div>
              <div><b>${DB.count("requirements") || 0}</b><span>Open requirements</span></div>
              <div><b>${DB.count("proposals") || 0}</b><span>Proposals</span></div>
            </div>
          </div>
        </header>
        <section class="landing-section" id="landing-features">
          <div class="landing-section-head"><span class="landing-kicker">Everything in one workspace</span><h2>From first brief to final delivery</h2><p>Post work, discover talent, send proposals, manage milestones and build teams without switching tools.</p></div>
          <div class="landing-grid">
            ${[
              ["🔍","Discover talent","Find freelancers by skills, rating, location, availability and discoverability."],
              ["💼","Projects & microtasks","Browse open requirements or quick microtasks and submit proposals."],
              ["🤝","Collaborative projects","Post open projects, invite freelancers and approve join requests."],
              ["📁","Milestones & delivery","Track progress, deliverables, reviews and project history."],
              ["💬","Messaging","Keep client and freelancer communication in one thread."],
              ["⭐","Ratings & profile","Build reputation with reviews, skills, education and portfolio."]
            ].map(([i,t,d]) => `<div class="landing-feature"><div class="landing-feature-ico">${i}</div><h3>${t}</h3><p>${d}</p></div>`).join("")}
          </div>
        </section>
        <section class="landing-section" id="landing-how">
          <div class="landing-section-head"><span class="landing-kicker">Simple flow</span><h2>How SkillServe works</h2></div>
          <div class="landing-steps">
            <div class="landing-step"><b>1</b><h3>Post or discover</h3><p>Clients post requirements and microtasks; freelancers discover open work and talent.</p></div>
            <div class="landing-step"><b>2</b><h3>Propose & collaborate</h3><p>Submit proposals, negotiate, form project teams and message directly.</p></div>
            <div class="landing-step"><b>3</b><h3>Deliver & review</h3><p>Manage milestones, deliverables, completion and reputation.</p></div>
          </div>
        </section>
        <section class="landing-section" id="landing-demo">
          <div class="landing-section-head"><span class="landing-kicker">Try instantly</span><h2>Demo personas</h2><p>All demo accounts use password <code>2552255</code>. Gowtham is a clean account for testing.</p></div>
          <div class="landing-demo-grid">
            ${demos.map(u => `<div class="landing-demo-card">${U.avatar(u)}<div><b>${U.escape(u.name)}</b><div class="ic-meta">${U.escape(u.title || u.email)}</div></div><button class="btn btn-sm btn-outline" data-demo-login="${u.id}">Open</button></div>`).join("")}
          </div>
        </section>
        <footer class="landing-footer"><div>© ${new Date().getFullYear()} SkillServe</div><div class="flex gap-2"><a href="#/about">About</a><a href="#/contact">Contact</a><a href="#/login">Sign in</a><a href="#/register">Create account</a></div></footer>
      </div>`;
    root.querySelectorAll("[data-auth]").forEach(a => a.onclick = () => { location.hash = "#/" + a.dataset.auth; });
    root.querySelectorAll("[data-demo-login]").forEach(b => b.onclick = () => Auth.login(b.dataset.demoLogin));
    root.querySelectorAll("[data-scroll]").forEach(a => a.onclick = () => document.getElementById(a.dataset.scroll)?.scrollIntoView({ behavior: "smooth", block: "start" }));
  },

  renderAbout() {
    const root = document.getElementById("about-view");
    const u = Auth.currentUser();
    root.innerHTML = `
      <div class="about">
        <nav class="about-nav">
          <a class="brand" href="#/landing"><div class="brand-logo"><img src="public/app%20icon.png" alt="SkillServe"></div><div><div class="brand-name">SkillServe</div><div class="brand-tag">Services Marketplace</div></div></a>
          <div class="about-nav-links"><a href="#/landing">Home</a><a href="#/about" class="active">About</a><a href="#/contact">Contact</a></div>
          <div class="flex gap-2">${u ? "" : `<a href="#/login" class="btn btn-ghost">Sign in</a><a href="#/register" class="btn btn-primary">Get started</a>`}</div>
        </nav>
        <header class="about-hero">
          <span class="landing-badge">About SkillServe</span>
          <h1>Built for cleaner freelance work</h1>
          <p>SkillServe is a peer-to-peer services marketplace that keeps requirements, microtasks, proposals, milestones, messaging, reviews and collaborative projects in one focused workspace.</p>
          <div class="flex gap-2 wrap mt-3">${u ? "" : `<a href="#/register" class="btn btn-primary btn-lg">Create free account</a><a href="#/demo" class="btn btn-outline btn-lg">Explore demo</a>`}</div>
        </header>
        <section class="landing-section">
          <div class="landing-section-head"><span class="landing-kicker">Why we built it</span><h2>The problem & solution</h2></div>
          <div class="landing-about-grid">
            <div class="landing-about-card">
              <div class="landing-about-illo"><svg viewBox="0 0 220 120" role="img" aria-label="Problem illustration"><rect x="18" y="18" width="52" height="34" rx="8" fill="#fff" stroke="#bae6fd" stroke-width="2"/><rect x="86" y="12" width="58" height="30" rx="8" fill="#fff" stroke="#bae6fd" stroke-width="2"/><rect x="34" y="66" width="66" height="34" rx="8" fill="#fff" stroke="#bae6fd" stroke-width="2"/><rect x="120" y="62" width="62" height="38" rx="8" fill="#fff" stroke="#bae6fd" stroke-width="2"/><path d="M132 34l10 10 18-20" fill="none" stroke="#0ea5e9" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" opacity=".9"/><circle cx="166" cy="30" r="7" fill="#fbbf24"/></svg></div>
              <h3>The problem</h3>
              <p>Freelance work is scattered across chats, spreadsheets, calls and separate tools. Clients struggle to trust profiles and compare proposals, while freelancers chase unclear requirements, slow replies and payment confusion.</p>
            </div>
            <div class="landing-about-card">
              <div class="landing-about-illo"><svg viewBox="0 0 220 120" role="img" aria-label="Solution illustration"><circle cx="110" cy="60" r="14" fill="#0ea5e9"/><circle cx="42" cy="34" r="10" fill="#2563eb"/><circle cx="178" cy="34" r="10" fill="#0ea5e9"/><circle cx="42" cy="88" r="10" fill="#38bdf8"/><circle cx="178" cy="88" r="10" fill="#2563eb"/><path d="M52 42 96 55M168 42 124 55M52 80 96 65M168 80 124 65" stroke="#7dd3fc" stroke-width="4" stroke-linecap="round"/><path d="M104 60l8 8 14-16" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
              <h3>The solution</h3>
              <p>SkillServe brings requirements, microtasks, proposals, milestones, messaging, reviews and collaborative teams into one clean marketplace with INR pricing and profile-controlled discovery.</p>
            </div>
          </div>
        </section>
        <section class="landing-section">
          <div class="landing-section-head"><span class="landing-kicker">What's new</span><h2>Different from existing marketplaces</h2><p>SkillServe keeps the workflow focused: discover talent, post work, collaborate and deliver without jumping between disconnected tools.</p></div>
          <div class="landing-new-grid">
            <div class="landing-new-card"><b>Unified workspace</b><p>Freelancing and requirement posting live in the same environment — clients post work while freelancers discover and deliver.</p></div>
            <div class="landing-new-card"><b>Collaborative projects</b><p>Post open projects, invite talent and approve join requests from My Teams.</p></div>
            <div class="landing-new-card"><b>Microtasks separated</b><p>Quick jobs stay out of Find Projects and live in their own marketplace.</p></div>
          </div>
        </section>
        <section class="landing-section">
          <div class="landing-founder">
            <img class="avatar avatar-lg about-founder-photo" src="public/gowtham.jpg" alt="Gowtham S">
            <div class="landing-founder-copy">
              <span class="landing-kicker">Built by Gowtham S</span>
              <h3>Pre-final year student · Anna University affiliated college · 2026</h3>
              <p>SkillServe was designed, developed, and deployed by Gowtham S — driven by a passion for building accessible marketplace tools through clean, practical technology.</p>
              <div class="landing-founder-actions"><a class="btn btn-primary" href="#/contact">Get in touch</a><a class="btn btn-outline" href="https://www.linkedin.com/in/gowtham81126/" target="_blank" rel="noopener">LinkedIn</a></div>
            </div>
          </div>
        </section>
        <footer class="landing-footer"><div>© ${new Date().getFullYear()} SkillServe</div><div class="flex gap-2"><a href="#/landing">Home</a><a href="#/login">Sign in</a><a href="#/contact">Contact</a></div></footer>
      </div>`;
  },

  renderContact() {
    const root = document.getElementById("contact-view");
    const u = Auth.currentUser();
    root.innerHTML = `
      <div class="about">
        <nav class="about-nav">
          <a class="brand" href="#/landing"><div class="brand-logo"><img src="public/app%20icon.png" alt="SkillServe"></div><div><div class="brand-name">SkillServe</div><div class="brand-tag">Services Marketplace</div></div></a>
          <div class="about-nav-links"><a href="#/landing">Home</a><a href="#/about">About</a><a href="#/contact" class="active">Contact</a></div>
          <div class="flex gap-2">${u ? "" : `<a href="#/login" class="btn btn-ghost">Sign in</a><a href="#/register" class="btn btn-primary">Get started</a>`}</div>
        </nav>
        <header class="about-hero">
          <span class="landing-badge">Contact Us</span>
          <h1>Get in touch</h1>
          <p>Have a question, suggestion, or partnership idea? We'd love to hear from you.</p>
        </header>
        <section class="landing-section">
          <div class="landing-about-grid">
            <div class="landing-about-card">
              <h3>Reach us directly</h3>
              <div class="contact-info">
                <div class="contact-info-row"><span class="contact-info-ico">✉️</span><div><b>Email</b><a href="mailto:gxwthxmoff@gmail.com">gxwthxmoff@gmail.com</a></div></div>
                <div class="contact-info-row"><span class="contact-info-ico">⏱️</span><div><b>Response time</b><span>Usually within 24 hours</span></div></div>
                <div class="contact-info-row"><span class="contact-info-ico">👤</span><div><b>Built by</b><span>Gowtham S · <a href="https://www.linkedin.com/in/gowtham81126/" target="_blank" rel="noopener">LinkedIn</a></span></div></div>
              </div>
            </div>
            <div class="landing-about-card">
              <h3>Send a message</h3>
              <form id="contact-form" novalidate>
                <div class="field"><label>Name <span class="req">*</span></label><input type="text" id="cf-name" required></div>
                <div class="field"><label>Email <span class="req">*</span></label><input type="email" id="cf-email" required></div>
                <div class="field"><label>Subject <span class="muted">(optional)</span></label><input type="text" id="cf-subject"></div>
                <div class="field"><label>Message <span class="req">*</span></label><textarea id="cf-message" required></textarea></div>
                <button class="btn btn-primary btn-block" type="submit">Send Message</button>
                <p class="contact-form-hint">This opens your email client with the message pre-filled.</p>
              </form>
            </div>
          </div>
        </section>
        <footer class="landing-footer"><div>© ${new Date().getFullYear()} SkillServe</div><div class="flex gap-2"><a href="#/landing">Home</a><a href="#/about">About</a><a href="#/login">Sign in</a></div></footer>
      </div>`;
    root.querySelector("#contact-form").onsubmit = e => {
      e.preventDefault();
      const name = root.querySelector("#cf-name").value.trim();
      const email = root.querySelector("#cf-email").value.trim();
      const subject = root.querySelector("#cf-subject").value.trim();
      const message = root.querySelector("#cf-message").value.trim();
      if (!name || !email || !message) { UI.toast("Please fill in all required fields", "error"); return; }
      const subj = subject || `SkillServe inquiry from ${name}`;
      const body = `Name: ${name}\nEmail: ${email}\n\n${message}`;
      location.href = `mailto:gxwthxmoff@gmail.com?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(body)}`;
    };
  },

  renderApp() {
    const u = Auth.currentUser();
    if (!u) return;
    this.renderNav();
    this.renderTopbar(u);
  },

  renderNav() {
    const { route } = this.parse();
    const u = Auth.currentUser();
    const role = Auth.roleMode();
    const sections = [
      { title: "Main", items: [
        { r: "/dashboard", t: "Dashboard", i: "📊" },
        { r: "/discover", t: "Discover Freelancers", i: "🔍", roles: ["client"] },
        { r: "/projects", t: "Find Projects", i: "💼", roles: ["freelancer"] },
        { r: "/microtasks", t: "Microtasks", i: "⚡", roles: ["freelancer"] }
      ]},
      { title: "Create", items: [
        { r: "/post", t: "Post Requirement", i: "➕", roles: ["client"] },
        { r: "/posted", t: "Posted Requirements", i: "📋", roles: ["client"] },
        { r: "/collaborate", t: "Collaborative Projects", i: "🤝", roles: ["freelancer"] }
      ]},
      { title: "Work", items: [
        { r: "/messages", t: "Messages", i: "💬" },
        { r: "/myprojects", t: "My Projects", i: "📁" }
      ]},
      { title: "Account", items: [
        { r: "/reviews", t: "Reviews", i: "⭐" },
        { r: "/notifications", t: "Notifications", i: "🔔" },
        { r: "/profile", t: "Profile", i: "👤" },
        { r: "/settings", t: "Settings", i: "⚙️" }
      ]}
    ];
    // badges
    const unreadNotif = u ? DB.count("notifications", n => n.userId === u.id && !n.read) : 0;
    const convs = u ? DB.filter("conversations", c => c.userA === u.id || c.userB === u.id || (c.memberIds || []).includes(u.id)) : [];
    let unreadMsg = 0;
    convs.forEach(c => {
      unreadMsg += DB.count("messages", m => m.conversationId === c.id && m.senderId !== u.id && !m.read);
    });
    const visibleSections = sections.map(section => ({
      ...section,
      items: section.items.filter(it => !it.roles || it.roles.includes(role))
    })).filter(section => section.items.length);
    const renderItem = it => {
      let badge = "";
      if (it.r === "/notifications" && unreadNotif) badge = `<span class="badge-count">${unreadNotif}</span>`;
      if (it.r === "/messages" && unreadMsg) badge = `<span class="badge-count">${unreadMsg}</span>`;
      const active = route === it.r || (it.r === "/projects" && route === "/project") ? ' class="nav-item active"' : ' class="nav-item"';
      return `<a href="#${it.r}"${active}><span class="nav-ico">${it.i}</span>${it.t}${badge}</a>`;
    };
    document.getElementById("nav").innerHTML = visibleSections.map(section => `<div class="nav-section">${section.title}</div>${section.items.map(renderItem).join("")}`).join("");
    // notif dot in topbar
    document.getElementById("notif-dot").classList.toggle("hidden", !unreadNotif);
  },

  renderTopbar(u) {
    const wrap = document.getElementById("avatar-wrap");
    wrap.innerHTML = U.avatar(u);
    wrap.querySelector(".avatar").onclick = e => {
      e.stopPropagation();
      UI.dropdown(wrap.querySelector(".avatar"), [
        { label: "My Profile", icon: "👤", onclick: () => this.go("#/profile") },
        { label: "Settings", icon: "⚙️", onclick: () => this.go("#/settings") },
        { divider: true },
        { label: "Sign Out", icon: "🚪", danger: true, onclick: () => Auth.logout() }
      ]);
    };
    document.querySelectorAll("#role-switch .role-btn").forEach(b => {
      b.classList.toggle("active", b.dataset.role === Auth.roleMode());
      b.onclick = () => Auth.switchRole(b.dataset.role);
    });
    document.getElementById("btn-notifications").onclick = () => this.go("#/notifications");
    document.getElementById("btn-menu").onclick = () => {
      document.getElementById("sidebar").classList.toggle("open");
      document.getElementById("sidebar-overlay").classList.toggle("show");
    };
    document.getElementById("sidebar-overlay").onclick = () => {
      document.getElementById("sidebar").classList.remove("open");
      document.getElementById("sidebar-overlay").classList.remove("show");
    };
    document.querySelectorAll("#nav a").forEach(a => a.onclick = () => {
      document.getElementById("sidebar").classList.remove("open");
      document.getElementById("sidebar-overlay").classList.remove("show");
    });
    document.getElementById("btn-reset-demo").onclick = () => {
      UI.confirm("Reset demo data?", "This will restore all demo data and log you out. Your custom changes will be lost.", () => {
        DB.reset(); DB.clearSession(); location.hash = "#/login"; Auth.renderAuth();
        UI.toast("Demo data reset", "success");
      }, { danger: true, confirmText: "Reset" });
    };
    // global search
    const gs = document.getElementById("global-search");
    gs.value = "";
    gs.onkeydown = e => {
      if (e.key === "Enter" && gs.value.trim()) {
        const q = encodeURIComponent(gs.value.trim());
        this.go((Auth.roleMode() === "freelancer" ? "#/projects?q=" : "#/discover?q=") + q);
      }
    };
  }
};
