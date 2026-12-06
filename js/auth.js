/* auth.js — authentication */
const Auth = {
  view: "login", // login|register|forgot|demo

  currentUser() {
    const s = DB.getSession();
    return s ? DB.user(s.userId) : null;
  },
  roleMode() {
    const s = DB.getSession();
    return (s && s.roleMode) || "client";
  },
  isFreelancerMode() { return this.roleMode() === "freelancer"; },
  login(userId, roleMode) {
    const u = DB.user(userId);
    const mode = roleMode || (u.role === "freelancer" ? "freelancer" : "client");
    DB.setSession({ userId, roleMode: mode, loginAt: U.now() });
    DB.logActivity(userId, "login", "Logged in");
    UI.toast(`Welcome back, ${DB.user(userId).name.split(" ")[0]}!`, "success");
    Router.go("#/dashboard");
    Router.renderApp();
  },

  logout() {
    const u = this.currentUser();
    if (u) DB.logActivity(u.id, "logout", "Logged out");
    DB.clearSession();
    location.hash = "#/login";
    this.renderAuth();
  },

  switchRole(mode) {
    const s = DB.getSession();
    if (!s) return;
    s.roleMode = mode;
    DB.setSession(s);
    Router.handle();
    UI.toast(`Switched to ${mode === "freelancer" ? "Freelancer" : "Client"} mode`, "info");
  },

  renderAuth() {
    const root = document.getElementById("auth-view");
    document.getElementById("app-view").classList.add("hidden");
    root.classList.remove("hidden");
    root.innerHTML = this.shell();
    this.showForm(this.view);
    this.bind();
  },

  shell() {
    return `
    <div class="auth-layout">
      <div class="auth-hero">
        <div class="brand"><div class="brand-logo"><img src="public/app%20icon.png" alt="SkillServe"></div><div><div class="brand-name" style="color:#fff">SkillServe</div><div class="brand-tag" style="color:rgba(255,255,255,.7)">Services Marketplace</div></div></div>
        <h1>Find services. Build projects. Grow together.</h1>
        <p>The peer-to-peer marketplace where every user can be both a Client and a Freelancer — hire talent, collaborate on projects, and manage work end to end.</p>
        <ul>
          <li><span class="check">✓</span> Post requirements & hire freelancers</li>
          <li><span class="check">✓</span> Microtasks to enterprise projects</li>
          <li><span class="check">✓</span> Marketplace environment</li>
        </ul>
      </div>
      <div class="auth-panel"><div class="auth-card" id="auth-card"></div></div>
    </div>`;
  },

  showForm(view) {
    this.view = view;
    const card = document.getElementById("auth-card");
    if (view === "login") card.innerHTML = this.loginForm();
    else if (view === "register") card.innerHTML = this.registerForm();
    else if (view === "forgot") card.innerHTML = this.forgotForm();
    else if (view === "demo") card.innerHTML = this.demoForm();
    this.bind();
  },

  loginForm() {
    return `
      <h2>Welcome back</h2><div class="sub">Sign in to your SkillServe account</div>
      <div class="auth-tabs">
        <button class="active" data-v="login">Sign In</button>
        <button data-v="register">Create Account</button>
      </div>
      <details class="demo-box"><summary>🎭 Demo accounts — click to autofill</summary>
        <div class="demo-accounts">
          ${DB.all("users").slice(0, 8).map(u => `<div class="demo-account"><span>${U.escape(u.name)} <span class="muted-3">· ${u.role === "client" ? "Client" : u.role === "freelancer" ? "Freelancer" : "Both"}</span></span><button class="btn btn-sm btn-outline" data-fill="${u.email}">Use</button></div>`).join("")}
        </div>
        <div class="hint" style="margin-top:8px">Demo password: <code>2552255</code></div>
      </details>
      <form id="login-form" novalidate>
        <div class="field"><label>Email</label><input type="email" name="email" required placeholder="you@example.com"></div>
        <div class="field"><label>Password</label><input type="password" name="password" required placeholder="••••••••"></div>
        <div class="flex between mb-2" style="font-size:13px"><label class="check-row" style="padding:4px 0;border:none"><input type="checkbox" name="remember"><span>Remember me</span></label><a href="#" id="forgot-link" style="color:var(--primary);font-weight:600">Forgot password?</a></div>
        <button class="btn btn-primary btn-lg btn-block" type="submit">Sign In</button>
      </form>
      <div class="mt-2" style="text-align:center;font-size:13px"><button id="demo-login-btn" class="btn btn-ghost">Try a demo account →</button></div>`;
  },

  registerForm() {
    return `
      <h2>Create your account</h2><div class="sub">One account — act as Client AND Freelancer</div>
      <div class="auth-tabs">
        <button data-v="login">Sign In</button>
        <button class="active" data-v="register">Create Account</button>
      </div>
      <form id="reg-form" novalidate>
        <div class="form-row">
          <div class="field"><label>Full Name <span class="req">*</span></label><input type="text" name="name" required placeholder="Your name"></div>
          <div class="field"><label>Email <span class="req">*</span></label><input type="email" name="email" required placeholder="you@example.com"></div>
        </div>
        <div class="form-row">
          <div class="field"><label>Password <span class="req">*</span></label><input type="password" name="password" required minlength="6" placeholder="Min 6 characters"></div>
          <div class="field"><label>Confirm Password <span class="req">*</span></label><input type="password" name="cpassword" required placeholder="Repeat password"></div>
        </div>
        <div class="field"><label>City / Location</label><input type="text" name="city" placeholder="e.g. Bengaluru, India"></div>
        <button class="btn btn-primary btn-lg btn-block" type="submit">Create Account</button>
        <div class="hint" style="text-align:center;margin-top:10px">By registering you agree to the Terms of Service.</div>
      </form>`;
  },

  forgotForm() {
    return `
      <h2>Reset password</h2><div class="sub">Reset your password — a code will be shown (no real emails)</div>
      <form id="forgot-form" novalidate>
        <div class="field"><label>Email</label><input type="email" name="email" required placeholder="you@example.com"></div>
        <button class="btn btn-primary btn-lg btn-block" type="submit">Send Reset Code</button>
      </form>
      <div id="forgot-result" class="mt-2"></div>
      <div class="mt-2" style="text-align:center"><button class="btn btn-ghost" data-v="login">← Back to sign in</button></div>`;
  },

  demoForm() {
    const users = DB.all("users");
    return `
      <h2>Choose a demo account</h2><div class="sub">Explore preloaded scenarios instantly</div>
      <div style="display:grid;gap:8px;max-height:380px;overflow-y:auto;margin-bottom:16px">
        ${users.map(u => `
          <div class="check-row" data-demo="${u.id}" style="cursor:pointer">
            ${U.avatar(u, "avatar-sm")}
            <div style="flex:1"><div class="cr-title">${U.escape(u.name)}</div><div class="cr-desc">${U.escape(u.title || u.email)}</div></div>
            <span class="badge badge-neutral">${u.city || "Remote"}</span>
          </div>`).join("")}
      </div>
      <button class="btn btn-ghost btn-block" data-v="login">← Back to sign in</button>`;
  },

  bind() {
    const card = document.getElementById("auth-card");
    card.querySelectorAll(".auth-tabs button, [data-v]").forEach(b => {
      b.onclick = () => this.showForm(b.dataset.v);
    });
    card.querySelectorAll("[data-fill]").forEach(b => {
      b.onclick = () => {
        const email = b.dataset.fill;
        const u = DB.findOne("users", x => x.email === email);
        card.querySelector("[name=email]").value = email;
        card.querySelector("[name=password]").value = u ? u.password : "";
        card.querySelector("[name=password]").focus();
        if (u) UI.toast(`${u.name} selected — password filled`, "info");
      };
    });
    const lf = card.querySelector("#login-form");
    if (lf) lf.onsubmit = e => {
      e.preventDefault();
      const email = lf.email.value.trim().toLowerCase(), pw = lf.password.value;
      const u = DB.findOne("users", x => x.email.toLowerCase() === email);
      if (!u) return UI.toast("No account found with that email", "error");
      if (u.password !== pw) return UI.toast("Incorrect password", "error");
      this.login(u.id);
    };
    const forgot = card.querySelector("#forgot-link");
    if (forgot) forgot.onclick = e => { e.preventDefault(); this.showForm("forgot"); this.bind(); };
    const df = card.querySelector("#forgot-form");
    if (df) df.onsubmit = e => {
      e.preventDefault();
      const email = df.email.value.trim().toLowerCase();
      const u = DB.findOne("users", x => x.email.toLowerCase() === email);
      const res = document.getElementById("forgot-result");
      if (!u) { res.innerHTML = `<div class="field invalid"><div class="error-msg" style="display:block">No account found for that email.</div></div>`; return; }
      const code = Math.floor(100000 + Math.random() * 900000);
      res.innerHTML = `<div class="demo-box" style="background:var(--success-50);border-color:#bbf7d0"><b>Reset code:</b> <code style="font-size:16px">${code}</code><br><span class="muted">Enter it below:</span>
        <form id="reset-form" class="mt-1" style="display:flex;gap:8px"><input type="text" name="code" placeholder="6-digit code" style="flex:1;padding:8px;border:1px solid var(--border);border-radius:8px"><button class="btn btn-primary btn-sm">Verify</button></form></div>`;
      res.querySelector("#reset-form").onsubmit = ev => {
        ev.preventDefault();
        if (ev.target.code.value === String(code)) {
          u.password = "newpass1";
          DB.save();
          UI.toast("Password reset to 'newpass1'", "success");
          this.showForm("login"); this.bind();
        } else UI.toast("Invalid code", "error");
      };
    };
    const rf = card.querySelector("#reg-form");
    if (rf) {
      rf.onsubmit = e => {
        e.preventDefault();
        const name = rf.name.value.trim(), email = rf.email.value.trim().toLowerCase(), pw = rf.password.value, cpw = rf.cpassword.value;
        let ok = true;
        [[rf.name, name], [rf.email, email], [rf.password, pw], [rf.cpassword, cpw]].forEach(([inp, v]) => {
          const f = inp.closest(".field");
          if (!v) { f.classList.add("invalid"); ok = false; } else f.classList.remove("invalid");
        });
        if (pw.length < 6) { rf.password.closest(".field").classList.add("invalid"); UI.toast("Password must be at least 6 characters", "error"); ok = false; }
        if (pw !== cpw) { rf.cpassword.closest(".field").classList.add("invalid"); UI.toast("Passwords do not match", "error"); ok = false; }
        if (!ok) return;
        if (DB.findOne("users", u => u.email.toLowerCase() === email)) { UI.toast("An account with that email already exists", "error"); return; }
        const id = U.uid("u");
        const user = { id, name, email, password: pw, role: "both", displayName: name, title: "New member", bio: "", location: rf.city.value || "Remote", city: rf.city.value || "", experience: "New", educationLevel: "", availability: "Available now", online: true, languages: ["English"], skills: [], avatarColor: "linear-gradient(135deg,#0ea5e9,#6366f1)", joinedAt: U.now(), verified: false, badges: [], showInDiscover: false };
        DB.insert("users", user);
        DB.insert("profiles", { userId: id, headline: user.title, about: "", location: user.location, city: user.city, skills: [], experience: "New", educationLevel: "", availability: "Available now", languages: ["English"], portfolio: [], responseTime: "~1 day", completionRate: 100, memberSince: U.now(), education: [], certifications: [], social: {} });
        DB.logActivity(id, "register", "Created account");
        UI.toast("Account created! Complete your profile to get discovered.", "success");
        this.login(id);
      };
    }
    const demoBtn = card.querySelector("#demo-login-btn");
    if (demoBtn) demoBtn.onclick = () => this.showForm("demo"), this.bind();
    card.querySelectorAll("[data-demo]").forEach(row => {
      row.onclick = () => this.login(row.dataset.demo);
    });
  }
};
