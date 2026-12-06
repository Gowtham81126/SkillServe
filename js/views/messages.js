/* views/messages.js — messaging system */
const MessagesView = {
  state: { convId: null },

  myConvs(me) {
    return DB.filter("conversations", c => c.userA === me.id || c.userB === me.id || (c.memberIds || []).includes(me.id)).sort((a, b) => {
      const la = DB.query("messages", { where: m => m.conversationId === a.id, sort: ["at", "desc"], limit: 1 })[0];
      const lb = DB.query("messages", { where: m => m.conversationId === b.id, sort: ["at", "desc"], limit: 1 })[0];
      return (lb?.at || 0) - (la?.at || 0);
    });
  },

  render(el, param) {
    const me = Auth.currentUser();
    const convs = this.myConvs(me);
    if (param && !this.state.convId) this.state.convId = param;
    if (!param) this.state.convId = convs[0]?.id || null;

    el.innerHTML = `<div class="page-head"><div><h1>Messages</h1><p>Chat with clients, freelancers and collaborators.</p></div></div>
      <div class="chat-layout">
        <div class="conv-list" id="conv-list"></div>
        <div class="chat-pane" id="chat-pane"></div>
      </div>`;

    this.paintConvs(el.querySelector("#conv-list"), convs, me);
    this.paintChat(el.querySelector("#chat-pane"), me);
  },

  otherUser(conv, me) { return DB.user(conv.userA === me.id ? conv.userB : conv.userA); },

  paintConvs(listEl, convs, me) {
    if (!convs.length) { listEl.innerHTML = UI.empty("💬", "No conversations", "Message a freelancer from their profile to start chatting."); return; }
    listEl.innerHTML = convs.map(c => {
      const team = c.teamId ? DB.find("teams", c.teamId) : null;
      const other = team ? null : this.otherUser(c, me);
      const label = team ? (team.projectTitle || team.name) : (other?.name || "?");
      const last = DB.query("messages", { where: m => m.conversationId === c.id, sort: ["at", "desc"], limit: 1 })[0];
      const unread = DB.count("messages", m => m.conversationId === c.id && m.senderId !== me.id && !m.read);
      const proj = c.projectId ? DB.find("projects", c.projectId) : null;
      return `<div class="conv-item ${this.state.convId === c.id ? "active" : ""}" data-conv="${c.id}">
        ${team ? `<div class="avatar avatar-sm" style="background:var(--primary-50);color:var(--primary)">👥</div>` : U.avatar(other, "avatar-sm")}
        <div style="flex:1;min-width:0"><div class="c-name truncate">${U.escape(label)}</div>
        <div class="c-last">${last ? (last.attachment ? "📎 " : "") + U.escape(last.text || "Attachment") : "No messages yet"}</div>
        ${team ? `<div class="c-last" style="color:var(--primary)">👥 ${(c.memberIds || []).length} members</div>` : ""}
        ${proj ? `<div class="c-last" style="color:var(--primary)">📁 ${U.escape(proj.title).slice(0, 24)}</div>` : ""}</div>
        <div class="c-time">${last ? U.fmtTimeAgo(last.at) : ""}</div>
        ${unread ? `<span class="unread">${unread}</span>` : ""}
      </div>`;
    }).join("");
    listEl.querySelectorAll("[data-conv]").forEach(item => item.onclick = () => {
      this.state.convId = item.dataset.conv;
      const conv = DB.find("conversations", this.state.convId);
      if (conv) {
        DB.updateWhere("messages", m => m.conversationId === conv.id && m.senderId !== me.id, { read: true });
      }
      this.paintConvs(listEl, this.myConvs(me), me);
      this.paintChat(document.getElementById("chat-pane"), me);
      Router.renderApp();
    });
  },

  paintChat(pane, me) {
    const conv = this.state.convId ? DB.find("conversations", this.state.convId) : null;
    if (!conv) { pane.innerHTML = `<div class="empty-state" style="height:100%"><div class="es-ico">💬</div><h3>Select a conversation</h3><p>Choose a chat from the list, or open one from a freelancer's profile.</p></div>`; return; }
    const team = conv.teamId ? DB.find("teams", conv.teamId) : null;
    const other = team ? null : this.otherUser(conv, me);
    const msgs = DB.query("messages", { where: m => m.conversationId === conv.id, sort: ["at", "asc"] });
    const proj = conv.projectId ? DB.find("projects", conv.projectId) : null;
    const chatName = team ? (team.projectTitle || team.name) : (other?.name || "?");

    pane.innerHTML = `
      <div class="chat-head">
        ${team ? `<div class="avatar avatar-sm" style="background:var(--primary-50);color:var(--primary)">👥</div>` : U.avatar(other, "avatar-sm")}
        <div style="flex:1"><div style="font-weight:700;font-size:14px">${U.escape(chatName)}</div>
        <div class="ic-meta">${team ? `👥 ${(conv.memberIds || []).length} members` : `${U.escape(other?.title || "")}${other?.online ? ' · <span style="color:var(--success)">● online</span>' : ""}`}</div></div>
        ${team ? `<a href="#/collaborate" class="btn btn-sm btn-outline">👥 Team</a>` : proj ? `<a href="#/myprojects/${proj.id}" class="btn btn-sm btn-outline">📁 ${U.escape(proj.title).slice(0, 22)}</a>` : `<button class="btn btn-sm btn-outline" id="invite-chat">🤝 Invite to Collaborate</button>`}
      </div>
      <div class="chat-body" id="chat-body">
        ${proj ? `<div class="msg recv" style="align-self:center;background:var(--primary-50);border-color:#c7d2fe;color:var(--primary-600);font-size:12px">📁 Project chat: ${U.escape(proj.title)}</div>` : ""}
        ${team ? `<div class="msg recv" style="align-self:center;background:var(--primary-50);border-color:#c7d2fe;color:var(--primary-600);font-size:12px">👥 Team chat: ${U.escape(team.projectTitle || team.name)}</div>` : ""}
        ${msgs.length ? msgs.map(m => `
          <div class="msg ${m.senderId === me.id ? "sent" : "recv"}">
            ${team && m.senderId !== me.id ? `<div class="ic-meta" style="font-size:11px;margin-bottom:2px">${U.escape(DB.user(m.senderId)?.name || "?")}</div>` : ""}
            ${m.attachment ? `<div class="attach-chip">${U.fileIcon(m.attachment.name)} ${U.escape(m.attachment.name)} <span style="opacity:.7">(${m.attachment.size})</span></div><br>` : ""}
            ${U.escape(m.text || "")}
            <div class="msg-time">${U.fmtDateTime(m.at)}${m.senderId === me.id ? (m.read ? " · read" : " · sent") : ""}</div>
          </div>`).join("") : `<div class="msg recv">👋 Say hello to ${U.escape(team ? "the team" : (other?.name?.split(" ")[0] || "them"))}!</div>`}
      </div>
      <div class="chat-input">
        <input type="file" id="chat-file" style="display:none">
        <button class="icon-btn" id="attach-btn" title="Attach file">📎</button>
        <input type="text" id="chat-text" placeholder="Type a message… (Enter to send)">
        <button class="btn btn-primary" id="send-btn">Send</button>
      </div>`;

    const body = pane.querySelector("#chat-body");
    body.scrollTop = body.scrollHeight;

    const send = () => {
      const inp = pane.querySelector("#chat-text");
      const fileInp = pane.querySelector("#chat-file");
      const text = inp.value.trim();
      if (!text && !fileInp.files.length) return;
      const attachment = fileInp.files.length ? { name: fileInp.files[0].name, size: (fileInp.files[0].size / 1024).toFixed(1) + " KB" } : null;
      DB.insert("messages", { conversationId: conv.id, senderId: me.id, text: text || "📎 Attachment", at: U.now(), read: false, attachment });
      const preview = (text || attachment?.name || "").slice(0, 60);
      if (team) {
        (conv.memberIds || []).forEach(id => { if (id !== me.id) DB.notify(id, "message", "New team message", `${me.name}: ${preview}`, "#/messages/" + conv.id); });
        DB.logActivity(me.id, "sent_message", `To ${chatName}`);
      } else {
        DB.notify(other.id, "message", "New message", `${me.name}: ${preview}`, "#/messages/" + conv.id);
        DB.logActivity(me.id, "sent_message", `To ${other?.name}`);
      }
      inp.value = ""; fileInp.value = "";
      // auto-reply for demo users (deterministic)
      if (other && other.id !== me.id) {
        const replies = ["Thanks for the message! I'll get back to you shortly.", "Sounds good — let me review the details and respond.", "Got it! Can you share more context on the timeline?", "Perfect, I'll send over the files today."];
        const reply = replies[me.id.length % replies.length];
        setTimeout(() => {
          DB.insert("messages", { conversationId: conv.id, senderId: other.id, text: reply, at: U.now() + 1, read: false });
          DB.notify(me.id, "message", "New message", `${other.name}: ${reply}`, "#/messages/" + conv.id);
          if (this.state.convId === conv.id) {
            this.paintConvs(document.getElementById("conv-list"), this.myConvs(me), me);
            this.paintChat(document.getElementById("chat-pane"), me);
          }
          Router.renderApp();
        }, 2500);
      }
      this.paintConvs(document.getElementById("conv-list"), this.myConvs(me), me);
      this.paintChat(pane, me);
      Router.renderApp();
    };
    pane.querySelector("#send-btn").onclick = send;
    pane.querySelector("#chat-text").onkeydown = e => { if (e.key === "Enter") send(); };
    pane.querySelector("#attach-btn").onclick = () => pane.querySelector("#chat-file").click();
    const inv = pane.querySelector("#invite-chat");
    if (inv) inv.onclick = () => {
      UI.prompt("Send Collaboration Request", [
        { name: "type", label: "Type", type: "select", value: "project_collab", options: [
          { v: "project_collab", t: "Project collaboration" }, { v: "team_invite", t: "Team invitation" }, { v: "advice", t: "Ask for advice" }] },
        { name: "message", label: "Message", type: "textarea", required: true }
      ], d => {
        DB.insert("collaborations", { fromUserId: me.id, toUserId: other.id, type: d.type, message: d.message, status: "pending", projectId: proj?.id || null });
        DB.notify(other.id, "collaboration", "Collaboration invite", `${me.name} sent a ${d.type.replace(/_/g," ")} request via chat.`, "#/collaborate");
        UI.toast("Collaboration request sent", "success");
      });
    };
  },

  openTeamChat(teamId) {
    const me = Auth.currentUser();
    const team = DB.find("teams", teamId);
    if (!team || !(team.memberIds || []).includes(me.id)) return;
    let conv = DB.findOne("conversations", c => c.teamId === team.id);
    if (!conv) conv = DB.insert("conversations", { teamId: team.id, memberIds: [...team.memberIds], userA: team.ownerId || me.id, userB: me.id === (team.ownerId || me.id) ? null : (team.ownerId || me.id) });
    this.state.convId = conv.id;
    Router.go("#/messages/" + conv.id);
  },

  openConversation(otherUserId) {
    const me = Auth.currentUser();
    let conv = DB.findOne("conversations", c => (c.userA === me.id && c.userB === otherUserId) || (c.userA === otherUserId && c.userB === me.id));
    if (!conv) conv = DB.insert("conversations", { userA: me.id, userB: otherUserId });
    this.state.convId = conv.id;
    Router.go("#/messages/" + conv.id);
  }
};

Router.routes["/messages"] = { render: (el, p) => MessagesView.render(el, p) };
Router.routes["/message"] = { render: (el, p) => MessagesView.render(el, p) };
