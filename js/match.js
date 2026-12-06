/* match.js — deterministic skill matching algorithms */
const Match = {
  norm(s) { return String(s || "").toLowerCase().trim(); },

  overlap(a = [], b = []) {
    const setA = new Set(a.map(this.norm));
    const setB = new Set(b.map(this.norm));
    if (!setA.size && !setB.size) return 0;
    let inter = 0;
    setA.forEach(x => { if (setB.has(x)) inter++; });
    return inter / Math.max(setA.size, setB.size);
  },

  // match score 0-100 between a user's offered skills and a requirement's needed skills
  requirementScore(userSkills = [], reqSkills = []) {
    if (!reqSkills.length) return 50;
    const reqNorm = reqSkills.map(this.norm);
    let hits = 0, partial = 0;
    userSkills.forEach(s => {
      const ns = this.norm(s);
      if (reqNorm.includes(ns)) hits++;
      else if (reqNorm.some(r => r.includes(ns) || ns.includes(r))) partial++;
    });
    return Math.min(100, Math.round(((hits + partial * 0.5) / reqSkills.length) * 100));
  },

  // composite freelancer relevance for a requirement
  freelancerScore(user, req) {
    const uSkills = DB.getUserSkills(user.id);
    const skillScore = this.requirementScore(uSkills, req.skills || []);
    const rating = DB.getUserRating(user.id);
    const ratingScore = Math.min(100, rating.avg * 20);
    const onlineBonus = user.online ? 8 : 0;
    const expBonus = { "5+ years": 10, "3-5 years": 7, "1-3 years": 4 }[user.experience] || 2;
    const budgetFit = req.budget ? 5 : 0;
    return Math.round(skillScore * 0.45 + ratingScore * 0.2 + onlineBonus + expBonus + budgetFit * 0.5);
  },

  sortFreelancers(users, req, sortBy = "relevance") {
    const scored = users.map(u => ({ u, score: this.freelancerScore(u, req) }));
    if (sortBy === "rating") scored.sort((a, b) => DB.getUserRating(b.u.id).avg - DB.getUserRating(a.u.id).avg || b.score - a.score);
    else scored.sort((a, b) => b.score - a.score);
    return scored;
  },

  // simple token search across name/title/skills/bio
  searchUsers(users, query) {
    if (!query) return users;
    const q = this.norm(query);
    const terms = q.split(/\s+/);
    return users.filter(u => {
      const hay = [u.name, u.title, u.bio, u.city, ...(u.skills || [])].map(this.norm).join(" ");
      return terms.every(t => hay.includes(t));
    });
  },

  searchRequirements(reqs, query) {
    if (!query) return reqs;
    const terms = this.norm(query).split(/\s+/);
    return reqs.filter(r => {
      const cat = DB.category(r.categoryId);
      const hay = [r.title, r.description, cat && cat.name, ...(r.skills || [])].map(this.norm).join(" ");
      return terms.every(t => hay.includes(t));
    });
  }
};
