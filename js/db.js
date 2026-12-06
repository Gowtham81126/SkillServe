/* db.js — localStorage database layer */
const DB_KEY = "skillserve_db_v1";
const SESSION_KEY = "skillserve_session";

const DB = {
  data: null,

  collections: ["users","profiles","skills","categories","services","requirements","proposals","negotiations","projects","milestones","deliverables","messages","conversations","teams","teamMembers","collaborations","reviews","notifications","saved","activity"],

  init() {
    try {
      const raw = localStorage.getItem(DB_KEY);
      if (raw) {
        this.data = JSON.parse(raw);
        // ensure all collections exist (schema migration)
        this.collections.forEach(c => { if (!Array.isArray(this.data[c])) this.data[c] = []; });
      } else {
        this.data = {};
        this.collections.forEach(c => { this.data[c] = []; });
      }
    } catch (e) {
      console.error("DB init failed", e);
      this.data = {};
      this.collections.forEach(c => { this.data[c] = []; });
    }
    if (typeof Seed !== "undefined") Seed.seedIfEmpty(this);
    this.removeSkillExchangeData();
  },

  removeSkillExchangeData() {
    delete this.data.exchanges;
    this.data.requirements = this.data.requirements.map(r => {
      const clean = { ...r };
      delete clean.isSkillExchange;
      delete clean.exchangeOffer;
      delete clean.exchangeNeed;
      if (["exchange", "hourly", "milestone"].includes(clean.pricingModel)) clean.pricingModel = "fixed";
      return clean;
    });
    this.data.users = (this.data.users || []).map(u => { const clean = { ...u }; delete clean.hourlyRate; if (clean.showInDiscover === undefined) clean.showInDiscover = clean.id === "u_samuel"; if (clean.id === "u_gowtham") { clean.city = "Chennai"; clean.location = "Chennai, India"; } return clean; });
    this.data.profiles = (this.data.profiles || []).map(p => { const clean = { ...p }; delete clean.hourlyRate; if (p.userId === "u_gowtham") { clean.city = "Chennai"; clean.location = "Chennai, India"; } return clean; });
    this.data.notifications = this.data.notifications.filter(n => !["exchange", "payment"].includes(n.type));
    this.data.collaborations = this.data.collaborations.map(c => c.type === "skill_swap" ? { ...c, type: "project_collab" } : c);
    this.data.services = [];
    this.data.proposals = this.data.proposals.map(p => { const clean = { ...p }; delete clean.serviceId; return clean; });
    delete this.data.wallets;
    delete this.data.transactions;
    this.data.projects = (this.data.projects || []).map(p => { const clean = { ...p }; delete clean.escrowed; if (clean.pricingModel === "milestone") clean.pricingModel = "fixed"; return clean; });
    this.data.teams = (this.data.teams || []).map(t => { const clean = { ...t }; delete clean.earningsSplit; return clean; });
    this.data.activity = (this.data.activity || []).filter(a => a.action !== "added_funds");
    this.save();
  },

  save() {
    try { localStorage.setItem(DB_KEY, JSON.stringify(this.data)); } catch (e) { console.error("DB save failed", e); }
  },

  all(name) { return this.data[name] || []; },

  find(name, id) { return this.all(name).find(r => r.id === id) || null; },

  findOne(name, pred) { return this.all(name).find(pred) || null; },

  filter(name, pred) { return this.all(name).filter(pred); },

  query(name, opts = {}) {
    let rows = this.all(name).slice();
    if (opts.where) rows = rows.filter(opts.where);
    if (opts.sort) {
      const [field, dir] = Array.isArray(opts.sort) ? opts.sort : [opts.sort, "asc"];
      rows.sort((a, b) => {
        let av = a[field], bv = b[field];
        if (typeof av === "string") { av = av.toLowerCase(); bv = (bv || "").toLowerCase(); }
        if (av == null) av = dir === "asc" ? Infinity : -Infinity;
        if (bv == null) bv = dir === "asc" ? Infinity : -Infinity;
        if (av < bv) return dir === "desc" ? 1 : -1;
        if (av > bv) return dir === "desc" ? -1 : 1;
        return 0;
      });
    }
    if (opts.limit) rows = rows.slice(0, opts.limit);
    return rows;
  },

  insert(name, record) {
    if (!record.id) record.id = U.uid(name.replace(/s$/, ""));
    record.createdAt = record.createdAt || U.now();
    record.updatedAt = U.now();
    this.data[name].push(record);
    this.save();
    return record;
  },

  insertMany(name, records) {
    records.forEach(r => this.insert(name, r));
    return records;
  },

  update(name, id, patch) {
    const rec = this.find(name, id);
    if (!rec) return null;
    Object.assign(rec, typeof patch === "function" ? patch(rec) : patch);
    rec.updatedAt = U.now();
    this.save();
    return rec;
  },

  updateWhere(name, pred, patch) {
    const recs = this.filter(name, pred);
    recs.forEach(r => this.update(name, r.id, patch));
    return recs;
  },

  remove(name, id) {
    const i = this.data[name].findIndex(r => r.id === id);
    if (i > -1) { this.data[name].splice(i, 1); this.save(); return true; }
    return false;
  },

  removeWhere(name, pred) {
    const before = this.data[name].length;
    this.data[name] = this.data[name].filter(r => !pred(r));
    if (this.data[name].length !== before) this.save();
  },

  count(name, pred) { return pred ? this.filter(name, pred).length : this.all(name).length; },

  reset() {
    this.data = {};
    this.collections.forEach(c => { this.data[c] = []; });
    if (typeof Seed !== "undefined") Seed.seed(this);
    this.save();
    return true;
  },

  // ---------- helpers ----------
  user(id) { return this.find("users", id); },
  profile(id) { return this.findOne("profiles", p => p.userId === id); },
  category(id) { return this.find("categories", id); },
  skill(id) { return this.find("skills", id); },

  getUserSkills(userId) {
    const prof = this.profile(userId);
    return (prof && prof.skills) || [];
  },

  getUserRating(userId) {
    const revs = this.filter("reviews", r => r.revieweeId === userId);
    if (!revs.length) return { avg: 0, count: 0 };
    return { avg: revs.reduce((s, r) => s + r.rating, 0) / revs.length, count: revs.length };
  },

  notify(userId, type, title, body, link) {
    this.insert("notifications", { userId, type, title, body, link: link || "#/notifications", read: false });
  },

  logActivity(userId, action, detail) {
    this.insert("activity", { userId, action, detail });
  },

  getSession() {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY)); } catch { return null; }
  },
  setSession(s) { localStorage.setItem(SESSION_KEY, JSON.stringify(s)); },
  clearSession() { localStorage.removeItem(SESSION_KEY); }
};

