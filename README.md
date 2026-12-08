# 🚀 SkillServe

[![GitHub](https://img.shields.io/badge/GitHub-Gowtham81126%2FSkillServe-181717?logo=github)](https://github.com/Gowtham81126/SkillServe)


SkillServe is a peer-to-peer freelancing and services marketplace that connects clients who need work done with freelancers who offer their skills and expertise. Clients can publish projects and microtasks, discover talented professionals, review proposals, and manage projects through structured milestones and deliverables.

Freelancers can explore opportunities, submit proposals, collaborate with other professionals, communicate with clients, and build their reputation through ratings and reviews.

With a unified workspace, role-based modes, collaborative project teams, messaging, and transparent INR-based pricing, SkillServe makes freelancing more accessible, organized, and trustworthy.

---

## ✨ Features

### 👤 Client Features

- **Post Requirements** – Publish large projects or quick microtasks with budgets, deadlines, required skills, and location preferences.
- **Posted Requirements Management** – Edit, close, reopen, or delete published requirements through a dedicated dashboard.
- **Discover Freelancers** – Find talented professionals using skills, ratings, location, availability, and profile completeness filters.
- **Proposal Management** – Review, compare, accept, or reject freelancer proposals and negotiate project terms.
- **Milestone Reviews** – Review submitted work, approve deliverables, or request revisions through a dedicated review interface.
- **Deliverable History** – Track project submissions, milestone progress, notes, and file attachments.
- **Collaborative Projects** – Create team-based projects, review join requests, approve members, and manage project teams.
- **Ratings & Reviews** – Rate freelancers and evaluate their reputation based on completed projects.

### 💼 Freelancer Features

- **Discover Projects** – Explore available projects based on skills, ratings, location, and other relevant filters.
- **Microtasks Marketplace** – Browse quick jobs separately from larger projects to find short-term earning opportunities.
- **Proposal Submission** – Submit project proposals, communicate with clients, and negotiate terms.
- **My Projects** – Manage active projects, track progress, submit milestones, and upload deliverables.
- **My Teams** – Join collaborative projects, participate in team discussions, and communicate with other members.
- **Profile Management** – Showcase skills, education, portfolio, and professional experience.
- **Profile Completeness** – Improve profile visibility and credibility through a profile completeness score.
- **Ratings & Reputation** – Build professional credibility through client feedback and project reviews.

### 🤝 Collaborative Team Features

- **Team-Based Projects** – Allow freelancers to collaborate on larger projects.
- **Join Requests** – Freelancers can request to join open collaborative projects.
- **Team Management** – Project leads can approve or decline requests, manage members, and mark projects as completed.
- **Group Chat** – Each team gets a dedicated group conversation for project-related discussions.
- **Direct Messaging** – Enable communication between individual team members.
- **File Attachments** – Share project-related files and documents through conversations.
- **Team Notifications** – Keep members informed about messages and project activities.

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | HTML5 |
| Styling | CSS3 |
| Programming Language | Vanilla JavaScript |
| Architecture | Single-Page Application (SPA) |
| Navigation | Custom Hash-Based Routing |
| Data Persistence | Browser localStorage |
| Database Layer | Custom JavaScript Data Layer |
| Charts & Analytics | Inline SVG Charts |
| Build Tool | No Build Step Required |
| Dependencies | Zero External Runtime Dependencies |

---

## 📁 Project Structure

```text
SkillServe/
│
├── index.html
│
├── css/
│   └── styles.css
│
├── js/
│   ├── app.js                 # Application bootstrap
│   ├── auth.js                # Authentication and sessions
│   ├── charts.js              # SVG charts and analytics
│   ├── db.js                  # localStorage database and migrations
│   ├── match.js               # Matching and search logic
│   ├── router.js              # Hash routing and application navigation
│   ├── seed.js                # Demo data initialization
│   ├── ui.js                  # Shared UI components
│   ├── util.js                 # Utility and helper functions
│   │
│   └── views/
│       ├── collaborate.js     # Collaborative projects and teams
│       ├── dashboard.js       # Dashboard and activity charts
│       ├── discover.js        # Freelancer discovery
│       ├── messages.js        # Direct and group messaging
│       ├── microtasks.js      # Microtask marketplace
│       ├── myprojects.js      # Project details and deliverables
│       ├── myrequirements.js  # Posted requirements management
│       ├── notifications.js   # Notification center
│       ├── post.js            # Requirement posting form
│       ├── profile.js         # Profile management
│       ├── projects.js        # Project discovery and proposals
│       ├── reviews.js         # Ratings and reviews
│       └── settings.js        # Settings and demo reset
│
└── public/
    ├── app icon.png           # Application icon and favicon
    └── gowtham.jpg            # Developer photo
```

---

## 🔄 Project Lifecycle

SkillServe follows a structured project workflow to ensure transparency and organized collaboration between clients and freelancers.

```text
       REQUIREMENT POSTED
               |
               v
       PROPOSALS SUBMITTED
               |
               v
       PROPOSAL ACCEPTED
               |
               v
         PROJECT ACTIVE
               |
               v
      MILESTONES SUBMITTED
               |
               v
         CLIENT REVIEW
          /         \
         /           \
     APPROVED    REVISION REQUESTED
         |              |
         |              v
         |       WORK RESUBMITTED
         |              |
         |______________|
               |
               v
      FINAL DELIVERABLES
               |
               v
       PROJECT COMPLETED
               |
               v
        RATINGS & REVIEWS
```

Collaborative projects follow a parallel workflow:

1. A freelancer publishes an open collaborative project.
2. Other freelancers submit requests to join.
3. The project lead approves or declines requests.
4. Approved members collaborate through team messaging.
5. Members contribute to project deliverables.
6. The project lead manages the team and marks the project as completed.

---

## 💰 Pricing & Milestone Management

SkillServe provides flexible pricing options and structured project management.

### Pricing Models

- **Fixed Price** – Set a predefined budget for the entire project.
- **Negotiable Price** – Allow clients and freelancers to discuss and agree on project pricing.
- **Monthly Retainer** – Support recurring work with monthly payment arrangements.

### Milestone Management

Projects are organized into structured phases:

1. Discovery & Planning
2. Development
3. Review & Revisions
4. Final Delivery

Milestones provide clear progress checkpoints and help clients and freelancers coordinate project activities.

### Deliverable Tracking

- Submit deliverables against project milestones.
- Include notes and file attachments.
- Allow clients to approve submissions or request revisions.
- Maintain a submission history for project transparency.

---

## 💬 Messaging & Notifications

SkillServe provides communication features to simplify collaboration.

- **One-to-One Messaging** – Direct communication between clients and freelancers.
- **Team Group Chat** – Dedicated group conversations for collaborative projects.
- **File Sharing** – Attach and share project-related files.
- **Unread Message Indicators** – Identify unread conversations.
- **Activity Notifications** – Receive updates about proposals, messages, reviews, and team activities.

---

## 🚀 Getting Started

Follow these steps to run SkillServe locally.

### Prerequisites

Make sure you have:

- A modern web browser.
- [Node.js](https://nodejs.org/) (optional, for using a static development server).
- Git (for cloning the repository).

### 1. Clone the Repository

```bash
git clone https://github.com/Gowtham81126/SkillServe.git
```

### 2. Navigate to the Project Directory

```bash
cd SkillServe
```

### 3. Run the Application

**Option 1: Open directly**

Open the `index.html` file in your preferred web browser.

**Option 2: Using a static development server**

```bash
npx serve .
```

Alternatively, use Python:

```bash
python -m http.server 8000
```

### 4. Access the Application

If using the Python server, open:

```text
http://localhost:8000
```

If using `npx serve`, open the URL displayed in your terminal.

---

## 👥 Demo Accounts

SkillServe automatically initializes sample user accounts when the application is opened for the first time.

**Default Password:** `2552255`

| Name | Email | Role |
|---|---|---|
| Gowtham | gowtham@demo.com | Client |
| Samuel | samuel@demo.com | Freelancer |
| Ajay | ajay@demo.com | Client |
| Dan | dan@demo.com | Client |

**Testing Tip:**

- Log in using different demo accounts to explore both Client and Freelancer experiences.
- Use the Client ↔ Freelancer toggle in the top navigation to switch between roles.
- Open two separate browser windows to test interactions between clients and freelancers.

---

## 🌟 Key Highlights

- Peer-to-peer freelancing and services marketplace.
- Unified Workspace – Access project discovery, requirement posting, messaging, and project management in one application.
- Dual-Role Toggle – Switch seamlessly between Client and Freelancer modes with role-aware navigation.
- Profile-Based Discovery – Help clients discover freelancers using relevant professional information.
- Project and microtask discovery.
- Structured milestone-based project workflows.
- Collaborative project teams and group messaging.
- Ratings and professional reputation management.

---

## 🔮 Future Enhancements

- **Backend Integration** – Introduce a centralized backend with secure APIs and cloud database storage.
- **Online Payment Gateway** – Integrate secure payment options for seamless client-to-freelancer transactions.
- **AI-Based Freelancer Matching** – Recommend suitable freelancers based on project requirements, skills, experience, and ratings.
- **Skill Assessment System** – Introduce skill-based tests and verified professional badges.
- **Mobile Application** – Develop Android and iOS applications using React Native or Flutter.
- **Cloud File Storage** – Support secure project document and deliverable storage.
- **AI-Powered Project Assistance** – Help clients generate project descriptions, estimate budgets, and organize milestones.

---

## 📄 License

This project is available for educational and development purposes. Add a `LICENSE` file to the repository to specify its distribution and usage terms.

---

<p align="center">
  <b>SkillServe – Connecting Skills with Opportunities.</b>
  <br/>
  Discover Talent. Collaborate. Grow Together. 🚀
  <br/><br/>
  <a href="https://github.com/Gowtham81126/SkillServe">GitHub Repository</a>
  <br/><br/>
  <b>Developed with ❤️ by <a href="https://www.linkedin.com/in/gowtham81126/">Gowtham</a></b>
  <br/>
  © 2026 SkillServe. All Rights Reserved.
</p>
