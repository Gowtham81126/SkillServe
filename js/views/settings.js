/* views/settings.js */
Router.routes["/settings"] = {
  render(el) {
    const me = Auth.currentUser();
    const prof = DB.profile(me.id);

    el.innerHTML = `
      <div class="page-head"><div><h1>Settings</h1><p>Account, preferences and demo data controls.</p></div></div>
      <div class="grid" style="grid-template-columns:1fr 1fr;align-items:start">
        <div>
          <div class="card card-pad mb-2"><div class="card-title">Account</div>
            <div class="mini-list">
              <div class="toggle-row"><span>Email</span><b>${U.escape(me.email)}</b></div>
              <div class="toggle-row"><span>Account type</span><b>${me.role === "both" ? "Client + Freelancer" : me.role === "client" ? "Client" : "Freelancer"}</b></div>
              <div class="toggle-row"><span>Member since</span><b>${U.fmtDate(me.joinedAt)}</b></div>
              <div class="toggle-row"><span>User ID</span><code style="font-size:11px">${me.id}</code></div>
            </div>
            <div class="flex gap-2 mt-2">
              <button class="btn btn-outline btn-sm" id="change-pw">Change Password</button>
              <button class="btn btn-outline btn-sm" id="export-data">Export My Data</button>
            </div>
          </div>

          <div class="card card-pad mb-2"><div class="card-title">Preferences</div>
            <div class="toggle-row"><div><div style="font-weight:600;font-size:13.5px">Email notifications</div><div class="ic-meta">Get notified about proposals & messages</div></div>
            <label class="toggle"><input type="checkbox" id="pref-email" ${me.prefs?.email !== false ? "checked" : ""}><span class="slider"></span></label></div>
            <div class="toggle-row"><div><div style="font-weight:600;font-size:13.5px">Public profile</div><div class="ic-meta">Let others discover your profile</div></div>
            <label class="toggle"><input type="checkbox" id="pref-public" ${me.prefs?.public !== false ? "checked" : ""}><span class="slider"></span></label></div>
            <div class="toggle-row"><div><div style="font-weight:600;font-size:13.5px">Online status</div><div class="ic-meta">Show as available to clients</div></div>
            <label class="toggle"><input type="checkbox" id="pref-online" ${me.online ? "checked" : ""}><span class="slider"></span></label></div>
          </div>
        </div>

        <div>
          <div class="card card-pad mb-2"><div class="card-title">Demo Data</div>
            <p class="muted" style="font-size:13px">SkillServe stores everything in your browser's localStorage. Reset to restore the original demo dataset, or export for backup.</p>
            <div class="flex gap-2 wrap mt-2">
              <button class="btn btn-outline btn-sm" id="export-db">⬇ Export Full Database (JSON)</button>
              <button class="btn btn-danger btn-sm" id="reset-db">↺ Reset Demo Data</button>
            </div>
            <div class="mt-2" style="font-size:12px" class="muted">Storage used: <b id="storage-size"></b></div>
          </div>

          <div class="card card-pad"><div class="card-title">Danger Zone</div>
            <p class="muted" style="font-size:13px">Deleting your account removes your profile, services and messages from local storage.</p>
            <button class="btn btn-danger btn-sm mt-2" id="delete-acct">Delete My Account</button>
          </div>
        </div>
      </div>`;

    el.querySelector("#change-pw").onclick = () => UI.prompt("Change Password", [
      { name: "current", label: "Current password", type: "password", required: true },
      { name: "new", label: "New password", type: "password", required: true, min: 6 },
      { name: "confirm", label: "Confirm new password", type: "password", required: true }
    ], d => {
      if (d.current !== me.password) { UI.toast("Current password incorrect", "error"); return false; }
      if (d.new !== d.confirm) { UI.toast("Passwords don't match", "error"); return false; }
      if (d.new.length < 6) { UI.toast("Min 6 characters", "error"); return false; }
      DB.update("users", me.id, { password: d.new });
      UI.toast("Password changed", "success");
    });
    el.querySelector("#export-data").onclick = () => {
      const data = { user: me, profile: prof, requirements: DB.filter("requirements", r => r.clientId === me.id), proposals: DB.filter("proposals", p => p.freelancerId === me.id), reviews: DB.filter("reviews", r => r.reviewerId === me.id || r.revieweeId === me.id) };
      U.downloadSim(`skillserve-my-data-${me.id}.json`, JSON.stringify(data, null, 2));
      UI.toast("Data exported", "success");
    };
    el.querySelector("#export-db").onclick = () => {
      U.downloadSim(`skillserve-database-${Date.now()}.json`, JSON.stringify(DB.data, null, 2));
      UI.toast("Full database exported", "success");
    };
    el.querySelector("#reset-db").onclick = () => {
      UI.confirm("Reset Demo Data?", "This restores all demo data to factory state and logs you out. Unsaved changes will be lost.", () => {
        DB.reset(); DB.clearSession(); location.hash = "#/login"; Auth.renderAuth();
      }, { danger: true, confirmText: "Reset Everything" });
    };
    el.querySelector("#delete-acct").onclick = () => {
      UI.confirm("Delete Account?", "This permanently removes your account and associated local data. This cannot be undone.", () => {
        DB.removeWhere("users", u => u.id === me.id);
        DB.removeWhere("profiles", p => p.userId === me.id);
        DB.removeWhere("services", s => s.userId === me.id);
        DB.clearSession(); location.hash = "#/login"; Auth.renderAuth();
        UI.toast("Account deleted", "info");
      }, { danger: true, confirmText: "Delete Forever" });
    };
    const savePref = (key, val) => { me.prefs = me.prefs || {}; me.prefs[key] = val; DB.save(); };
    el.querySelector("#pref-email").onchange = e => savePref("email", e.target.checked);
    el.querySelector("#pref-public").onchange = e => savePref("public", e.target.checked);
    el.querySelector("#pref-online").onchange = e => { me.online = e.target.checked; DB.save(); UI.toast(e.target.checked ? "You appear online" : "You appear offline", "info"); };
    el.querySelector("#storage-size").textContent = (JSON.stringify(DB.data).length / 1024).toFixed(1) + " KB";
  }
};
