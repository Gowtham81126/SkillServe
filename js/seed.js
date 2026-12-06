/* seed.js — demo data */
const Seed = {
  legacyDemoEmails: new Set([
    "bakery@demo.com", "student@demo.com", "dev@demo.com", "designer@demo.com",
    "marketer@demo.com", "enterprise@demo.com", "photo@demo.com", "accountant@demo.com",
    "tutor@demo.com", "uidesigner@demo.com", "writer@demo.com", "architect@demo.com",
    "translator@demo.com", "agri@demo.com", "realtor@demo.com"
  ]),

  isLegacyDemo(db) {
    const users = db.all("users");
    return users.length === this.legacyDemoEmails.size &&
      users.every(u => this.legacyDemoEmails.has((u.email || "").toLowerCase()));
  },

  seedIfEmpty(db) {
    if (db.all("users").length === 0 || this.isLegacyDemo(db)) this.seed(db);
  },

  seed(db) {
    db.collections.forEach(c => { db.data[c] = []; });
    const T = {
      now: Date.now(),
      d: n => Date.now() - n * 86400000,
      f: n => Date.now() + n * 86400000,
      h: n => Date.now() - n * 3600000
    };
    const users = [];
    const U_ = (id, name, email, role, extra = {}) => users.push({
      id, name, email, password: "2552255", role,
      displayName: name, title: extra.title || "", bio: extra.bio || "",
      location: extra.location || "Remote", city: extra.city || "",
      experience: extra.experience || "1-3 years", educationLevel: extra.educationLevel || "",
      availability: extra.availability || "Available now", online: extra.online !== false,
      languages: extra.languages || ["English"], skills: extra.skills || [],
      avatarColor: extra.avatarColor || "linear-gradient(135deg,#0ea5e9,#4f46e9)",
      joinedAt: T.d(60 + Math.floor(Math.random() * 120)), verified: extra.verified !== false,
      badges: extra.badges || [], showInDiscover: extra.showInDiscover === true
    });

    U_("u_gowtham", "Gowtham", "gowtham@demo.com", "client", {
      title: "QA Tester", bio: "Fresh SkillServe account for testing workflows end to end.",
      city: "Chennai", location: "Chennai, India", experience: "New", educationLevel: "Student",
      avatarColor: "linear-gradient(135deg,#64748b,#334155)", verified: false
    });
    U_("u_samuel", "Samuel", "samuel@demo.com", "freelancer", {
      title: "Full-Stack Developer", bio: "Builds web apps, APIs and internal tools with JavaScript, React, Node.js and PostgreSQL.",
      city: "Bengaluru", location: "Bengaluru, India", experience: "5+ years", educationLevel: "Bachelor's", online: true,
      avatarColor: "linear-gradient(135deg,#4f46e9,#0ea5e9)",
      skills: ["JavaScript", "React", "Node.js", "Python", "PostgreSQL", "API Design", "UI Design", "Bug Fixes", "Data Cleaning"],
      badges: ["Top Rated", "Fast Responder"], showInDiscover: true
    });
    U_("u_ajay", "Ajay", "ajay@demo.com", "client", {
      title: "Product Manager", bio: "Posts product and engineering projects for SkillServe testing.",
      city: "Mumbai", location: "Mumbai, India", educationLevel: "Master's", avatarColor: "linear-gradient(135deg,#f59e0b,#ef4444)"
    });
    U_("u_dan", "Dan", "dan@demo.com", "client", {
      title: "Operations Lead", bio: "Posts small operational and data microtasks for freelancers.",
      city: "Delhi", location: "Delhi NCR, India", educationLevel: "Bachelor's", avatarColor: "linear-gradient(135deg,#10b981,#0ea5e9)"
    });

    db.insertMany("users", users);

    users.forEach(u => db.insert("profiles", {
      userId: u.id, headline: u.title, about: u.bio, location: u.location, city: u.city,
      skills: u.skills, experience: u.experience, educationLevel: u.educationLevel,
      availability: u.availability, languages: u.languages,
      portfolio: u.id === "u_samuel" ? ["Restaurant booking dashboard", "Field service mobile app", "Logistics reporting API"] : [],
      responseTime: u.id === "u_samuel" ? "~1 hr" : "~1 day",
      completionRate: u.id === "u_samuel" ? 98 : u.id === "u_gowtham" ? 0 : 86,
      memberSince: u.joinedAt, education: [], certifications: [], social: {}
    }));

    const skillNames = [...new Set(users.flatMap(u => u.skills))].concat([
      "HTML", "CSS", "WordPress", "Mobile App Development", "ERP Systems", "Business Consulting",
      "Accounting", "Legal Documentation", "Home Services", "Tutoring", "Photography", "Digital Marketing Campaigns",
      "Promotional Posters", "Translations", "Visiting Card Design", "Image Editing", "Excel Corrections", "Logo Design",
      "Branding", "Content Writing", "SEO Writing", "Copywriting", "Editing", "Research", "Mathematics", "CBSE",
      "Homework Help", "Figma", "Prototyping", "UX Research", "Social Media Marketing", "Google Ads", "Analytics",
      "Content Strategy", "Video Editing", "Product Photography", "Photo Editing", "Drone Photography", "Lightroom",
      "Bookkeeping", "Tax Filing", "GST", "Tally", "Financial Analysis", "Architectural Design", "AutoCAD",
      "3D Rendering", "Construction Documentation", "Interior Design", "Agriculture Consulting", "Crop Planning",
      "Soil Testing", "Farm Management", "Translation", "English", "Tamil", "Hindi", "Document Translation",
      "Proofreading", "Real Estate", "Property Management", "Negotiation", "Data Entry", "Virtual Assistance",
      "Scheduling", "Dashboarding", "Reporting", "Poster Design", "Illustration", "Photoshop", "Excel", "Automation"
    ]);
    db.insertMany("skills", skillNames.map(n => ({ name: n })));

    const C = (id, name, icon, subs, skills, color) => ({ id, name, icon, subcategories: subs, skills, color });
    db.insertMany("categories", [
      C("cat_it", "IT & Software Development", "💻", ["Web Development", "Mobile Apps", "ERP & Enterprise", "Bug Fixes & Support"], ["JavaScript","React","Node.js","Python","API Design","Git","Mobile App Development","ERP Systems"], "#4f46e9"),
      C("cat_design", "Graphic Design", "🎨", ["Logo & Branding", "Print Design", "Social Media Graphics", "UI/UX"], ["Logo Design","Poster Design","Branding","Illustration","Photoshop","Figma","UI Design","UX Research"], "#ec4899"),
      C("cat_marketing", "Digital Marketing", "📈", ["SEO", "Social Media Marketing", "Paid Ads", "Content Strategy"], ["SEO","Social Media Marketing","Google Ads","Analytics","Copywriting","Content Strategy"], "#f97316"),
      C("cat_writing", "Content Writing", "✍️", ["Blog Posts", "Website Copy", "Technical Writing", "Editing"], ["Content Writing","SEO Writing","Copywriting","Editing","Research"], "#d97706"),
      C("cat_finance", "Accounting & Finance", "🧾", ["Bookkeeping", "Tax Filing", "Financial Analysis", "Invoicing"], ["Accounting","Bookkeeping","Tax Filing","GST","Tally","Financial Analysis"], "#059669"),
      C("cat_education", "Education & Tutoring", "🎓", ["Academic Tutoring", "Programming Help", "Exam Prep", "Homework Help"], ["Mathematics","Python","JavaScript","CBSE","Homework Help","Tutoring"], "#2563eb"),
      C("cat_consulting", "Business Consulting", "💼", ["Strategy", "Operations", "Financial Consulting", "HR"], ["Business Consulting","Financial Analysis","Strategy","Operations"], "#0f766e"),
      C("cat_arch", "Architecture & Construction", "🏗️", ["Architectural Design", "3D Rendering", "Construction Docs", "Interior Design"], ["Architectural Design","AutoCAD","3D Rendering","Construction Documentation","Interior Design"], "#57534e"),
      C("cat_photo", "Photography & Video", "📷", ["Product Photography", "Event Coverage", "Video Editing", "Drone"], ["Photography","Video Editing","Product Photography","Photo Editing","Drone Photography","Lightroom"], "#7c3aed"),
      C("cat_agri", "Agriculture Consulting", "🌾", ["Crop Planning", "Soil Health", "Farm Management", "Agri-tech"], ["Agriculture Consulting","Crop Planning","Soil Testing","Farm Management"], "#65a30d"),
      C("cat_legal", "Legal & Documentation", "⚖️", ["Contracts", "Company Registration", "Compliance", "Translation"], ["Legal Documentation","Contracts","Compliance","Translation","Proofreading"], "#b91c1c"),
      C("cat_admin", "Administrative Services", "🗂️", ["Data Entry", "Virtual Assistance", "Scheduling", "Research"], ["Data Entry","Excel","Virtual Assistance","Research","Scheduling"], "#64748b"),
      C("cat_data", "Data Entry & Excel", "📊", ["Excel Corrections", "Data Cleaning", "Reporting", "Dashboarding"], ["Excel","Data Entry","Data Cleaning","Reporting","Dashboarding"], "#0891b2"),
      C("cat_home", "Home & Local Services", "🏠", ["Repairs", "Cleaning", "Photography (local)", "Tutors (local)"], ["Home Services","Cleaning","Repairs","Local Photography"], "#ea580c")
    ]);

    const req = (id, clientId, title, desc, catId, type, budget, pricing, duration, deadline, remote, urgency, skills, status, extras = {}) => ({
      id, clientId, title, description: desc, categoryId: catId, type,
      budget, pricingModel: pricing, duration, deadline, location: remote ? "Remote" : "India", remote,
      urgency, skills, attachments: extras.attachments || [], status,
      createdAt: extras.createdAt || T.d(Math.floor(Math.random() * 5)),
      milestones: extras.milestones || [], proposalsCount: extras.proposalsCount || 0
    });
    db.insertMany("requirements", [
      req("req_ajay_app", "u_ajay", "Restaurant Booking Web App", "Need a responsive web app for a restaurant group: table booking, menu browsing, order-ahead and customer accounts. MVP with admin dashboard.", "cat_it", "project", 12000, "fixed", "8 weeks", T.f(35), true, "high", ["JavaScript","React","Node.js","PostgreSQL","API Design","UI Design"], "in_progress", { createdAt: T.d(6), proposalsCount: 1 }),
      req("req_ajay_store", "u_ajay", "E-commerce Store MVP", "Build a small e-commerce storefront with product catalog, cart, checkout and order management.", "cat_it", "project", 9000, "fixed", "6 weeks", T.f(40), true, "medium", ["JavaScript","React","Node.js","PostgreSQL","API Design"], "open", { createdAt: T.d(1), proposalsCount: 1 }),
      req("req_dan_bug", "u_dan", "Fix Checkout Bug on Booking Site", "Checkout intermittently fails on mobile Safari. Need reproduction, fix and regression check.", "cat_it", "microtask", 90, "fixed", "2 days", T.f(4), true, "high", ["JavaScript","Bug Fixes","API Design"], "open", { createdAt: T.d(1), proposalsCount: 1 }),
      req("req_dan_python", "u_dan", "Python Script for Sales Report", "Automate weekly sales report from CSV exports: clean data, calculate totals and output Excel.", "cat_it", "microtask", 75, "fixed", "1 day", T.d(8), true, "low", ["Python","Data Cleaning","Automation"], "completed", { createdAt: T.d(13), proposalsCount: 1 }),
      req("req_dan_landing", "u_dan", "Landing Page Conversion Fixes", "Improve hero CTA, form validation and mobile layout on our landing page.", "cat_it", "microtask", 150, "fixed", "3 days", T.f(6), true, "medium", ["HTML","CSS","JavaScript","UI Design"], "open", { createdAt: T.d(2), proposalsCount: 1 }),
      req("req_dan_api", "u_dan", "Small REST API Integration", "Connect our internal tool to a third-party scheduling API with sync and error handling.", "cat_it", "microtask", 200, "fixed", "4 days", T.f(8), true, "low", ["Node.js","API Design"], "open", { createdAt: T.d(3), proposalsCount: 1 })
    ]);

    const prop = (id, reqId, freelancerId, price, days, cover, skills, status, extras = {}) => ({
      id, requirementId: reqId, freelancerId, price, estimatedDays: days, coverLetter: cover,
      skills, portfolio: extras.portfolio || [], status,
      milestones: extras.milestones || [], createdAt: extras.createdAt || T.h(Math.floor(Math.random() * 30) + 2)
    });
    db.insertMany("proposals", [
      prop("prop_samuel_app", "req_ajay_app", "u_samuel", 12000, 56, "I can deliver the MVP in milestones: booking flow, ordering, accounts and admin dashboard. Available to start this week with weekly demos.", ["JavaScript","React","Node.js","PostgreSQL","API Design"], "accepted", { createdAt: T.d(5), portfolio: ["Restaurant booking dashboard"] }),
      prop("prop_samuel_store", "req_ajay_store", "u_samuel", 9000, 42, "Proposed phased delivery: catalog/cart first, then checkout and admin order views.", ["JavaScript","React","Node.js","PostgreSQL","API Design"], "pending", { createdAt: T.d(1) }),
      prop("prop_samuel_bug", "req_dan_bug", "u_samuel", 90, 2, "I will reproduce on mobile Safari, patch the checkout flow and add a short regression note.", ["JavaScript","Bug Fixes","API Design"], "pending", { createdAt: T.d(1) }),
      prop("prop_samuel_python", "req_dan_python", "u_samuel", 75, 1, "I can deliver a reusable Python script with clear instructions and sample output.", ["Python","Data Cleaning","Automation"], "accepted", { createdAt: T.d(12) }),
      prop("prop_samuel_landing", "req_dan_landing", "u_samuel", 150, 3, "I will tighten the CTA, fix validation and make the layout mobile-first.", ["HTML","CSS","JavaScript","UI Design"], "pending", { createdAt: T.d(2) }),
      prop("prop_samuel_api", "req_dan_api", "u_samuel", 200, 4, "I can implement the integration with retry logic, sync status and basic monitoring.", ["Node.js","API Design"], "pending", { createdAt: T.d(3) })
    ]);

    db.insertMany("negotiations", [
      { id: "neg_1", proposalId: "prop_samuel_store", requirementId: "req_ajay_store", clientId: "u_ajay", freelancerId: "u_samuel", offeredPrice: 9000, counterPrice: 8500, status: "open", messages: [
        { by: "u_samuel", text: "I can start at ₹8,500 if we keep the admin order view to the MVP scope.", at: T.h(8) },
        { by: "u_ajay", text: "Let me confirm the reduced scope with the team.", at: T.h(5) }
      ] }
    ]);

    const proj = (id, reqId, clientId, freelancerId, title, budget, status, progress, extras = {}) => ({
      id, requirementId: reqId, clientId, freelancerId, title, budget, status, progress,
      pricingModel: extras.pricingModel || "fixed",
      milestones: extras.milestones || [], deliverables: extras.deliverables || [], teamMembers: extras.teamMembers || [],
      startedAt: extras.startedAt || T.d(5), dueDate: extras.dueDate || null, createdAt: extras.createdAt || T.d(5)
    });
    const ms = (title, status, due) => ({ id: "ms_" + Math.random().toString(36).slice(2, 7), title, status, dueDate: due, submittedAt: status === "completed" ? T.d(3) : null });
    db.insertMany("projects", [
      proj("proj_ajay_app", "req_ajay_app", "u_ajay", "u_samuel", "Restaurant Booking Web App", 12000, "active", 35, {
        pricingModel: "fixed",
        milestones: [
          ms("UX Design & Wireframes", "completed", T.f(20)),
          ms("Core Booking Module", "in_progress", T.f(18)),
          ms("Order-ahead & Menu", "pending", T.f(35)),
          ms("Accounts, Testing & Launch", "pending", T.f(45))
        ],
        startedAt: T.d(8), dueDate: T.f(35), createdAt: T.d(6)
      }),
      proj("proj_dan_python", "req_dan_python", "u_dan", "u_samuel", "Python Script for Sales Report", 75, "completed", 100, {
        milestones: [ms("Script Delivery", "completed", T.d(7))],
        deliverables: [{ id: "del_dan_1", title: "sales_report.py + sample output", status: "approved", submittedAt: T.d(8) }],
        startedAt: T.d(11), dueDate: T.d(8), createdAt: T.d(12)
      })
    ]);
    db.insert("deliverables", { id: "del_ajay_1", projectId: "proj_ajay_app", milestoneId: null, title: "Booking module build", status: "pending_review", submittedAt: T.h(6), note: "Core booking flow ready for review" });

    const conv = (id, userA, userB, projectId, reqId) => ({ id, userA, userB, projectId: projectId || null, requirementId: reqId || null, createdAt: T.d(4) });
    db.insertMany("conversations", [
      conv("conv_ajay_samuel", "u_ajay", "u_samuel", "proj_ajay_app", "req_ajay_app"),
      conv("conv_dan_samuel", "u_dan", "u_samuel", "proj_dan_python", "req_dan_python")
    ]);
    const msg = (convId, senderId, text, at, extra = {}) => ({ id: U.uid("msg"), conversationId: convId, senderId, text, at, read: extra.read !== false, attachment: extra.attachment || null });
    db.insertMany("messages", [
      msg("conv_ajay_samuel", "u_ajay", "Samuel, milestone 1 looks great. Please focus on the booking flow next.", T.d(2)),
      msg("conv_ajay_samuel", "u_samuel", "Thanks Ajay — core booking module is in progress and I will share a build this week.", T.d(2) + 3600000),
      msg("conv_ajay_samuel", "u_ajay", "Can we add split-bill support in the ordering milestone?", T.h(10)),
      msg("conv_ajay_samuel", "u_samuel", "Yes, I will include it in the order-ahead scope.", T.h(8)),
      msg("conv_dan_samuel", "u_dan", "The sales report script worked perfectly. Thanks for the quick turnaround.", T.d(6)),
      msg("conv_dan_samuel", "u_samuel", "Glad it helped! I also documented the cleanup steps in the README.", T.d(6) + 3600000)
    ]);

    db.insertMany("reviews", [
      { id: U.uid("rev"), projectId: "proj_ajay_app", reviewerId: "u_ajay", revieweeId: "u_samuel", rating: 5, comment: "Samuel delivered the design milestone early and communication has been excellent.", createdAt: T.d(5) },
      { id: U.uid("rev"), projectId: "proj_dan_python", reviewerId: "u_dan", revieweeId: "u_samuel", rating: 5, comment: "Fast, clean script and clear instructions. Would hire again.", createdAt: T.d(7) }
    ]);

    db.insertMany("saved", [
      { id: U.uid("sv"), userId: "u_ajay", itemType: "freelancer", itemId: "u_samuel", createdAt: T.d(2) },
      { id: U.uid("sv"), userId: "u_dan", itemType: "freelancer", itemId: "u_samuel", createdAt: T.d(1) }
    ]);

    const notif = (userId, type, title, body, link, read = false, at = null) => ({
      id: U.uid("ntf"), userId, type, title, body, link, read, createdAt: at || T.h(Math.floor(Math.random() * 30))
    });
    db.insertMany("notifications", [
      notif("u_samuel", "proposal", "Proposal accepted", "Ajay accepted your Restaurant Booking Web App proposal.", "#/myprojects/proj_ajay_app", false, T.h(6)),
      notif("u_samuel", "project", "Milestone submitted", "Your core booking module build is pending review.", "#/myprojects/proj_ajay_app", false, T.h(4)),
      notif("u_ajay", "proposal", "New proposal received", "Samuel proposed ₹9,000 for the e-commerce store MVP.", "#/projects/req_ajay_store", false, T.h(3)),
      notif("u_ajay", "project", "Deliverable submitted", "Samuel submitted the booking module build for review.", "#/myprojects/proj_ajay_app", false, T.h(4)),
      notif("u_dan", "proposal", "New proposals", "Samuel proposed on your checkout bug and landing page microtasks.", "#/microtasks", false, T.h(2)),
      notif("u_dan", "project", "Project completed", "Python Script for Sales Report was marked completed.", "#/myprojects/proj_dan_python", true, T.d(7))
    ]);

    db.insertMany("activity", [
      { userId: "u_ajay", action: "posted_requirement", detail: "Restaurant Booking Web App", at: T.d(6) },
      { userId: "u_ajay", action: "posted_requirement", detail: "E-commerce Store MVP", at: T.d(1) },
      { userId: "u_dan", action: "posted_requirement", detail: "Fix Checkout Bug on Booking Site", at: T.d(1) },
      { userId: "u_dan", action: "posted_requirement", detail: "Python Script for Sales Report", at: T.d(13) },
      { userId: "u_samuel", action: "submitted_proposal", detail: "₹12,000 for Restaurant Booking Web App", at: T.d(5) },
      { userId: "u_samuel", action: "submitted_proposal", detail: "₹75 for Python sales report", at: T.d(12) },
      { userId: "u_samuel", action: "submitted_deliverable", detail: "booking module build", at: T.h(6) }
    ]);

    db.save();
  }
};
