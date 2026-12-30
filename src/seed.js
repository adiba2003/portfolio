'use strict';

/**
 * Verified Portfolio Seed Data for Syeda Adiba Noshin.
 * Every single link, metric, paper, author, and achievement is sourced directly
 * from the owner's CV (main.tex), GitHub Profile README, and local repository READMEs.
 */

const PROFILE = {
  name: 'Syeda Adiba Noshin',
  shortName: 'Adiba Noshin',
  role: 'Final-Year CSE Undergraduate & Full-Stack Engineer',
  headline: 'Engineering real-time systems, mobile apps & trustworthy AI.',
  tagline: 'Full-Stack Developer • Competitive Programmer • ML & GNN Researcher',
  university: 'Bangladesh University of Business and Technology (BUBT)',
  universityShort: 'BUBT',
  department: 'Computer Science & Engineering',
  degree: 'B.Sc. in Computer Science & Engineering',
  cgpa: '3.77',
  cgpaNote: 'Up to 7th Semester',
  status: 'Final-Year Undergraduate',
  graduationYear: 'Jan 2027',
  location: 'Dhaka, Bangladesh',
  email: 'adibanoshin01@gmail.com',
  phone: '+88 01780368755',
  availability: 'Open to Internships, SWE Roles & Research Collaboration',
  bio: [
    "I'm a final-year B.Sc. in Computer Science & Engineering undergraduate at Bangladesh University of Business and Technology (BUBT), Dhaka (CGPA 3.77 up to 7th semester; expected graduation: Jan 2027).",
    "I build full-stack web and mobile applications with real-time backends (React, React Native Expo, Node.js, Express.js, MongoDB, SQLite, Socket.IO, SSE), compete in ICPC and national programming contests, and conduct reproducible machine learning research spanning Graph Neural Networks, trustworthy medical AI, and cross-project software vulnerability detection."
  ],
  socials: {
    github: 'https://github.com/adiba2003',
    linkedin: 'https://www.linkedin.com/in/syeda-adiba-noshin-a0b6793a5/',
    codeforces: 'https://codeforces.com/profile/Adiba123',
    codechef: 'https://www.codechef.com/users/adiba_noshin',
  },
  handles: {
    github: 'adiba2003',
    codeforces: 'Adiba123',
    codechef: 'adiba_noshin',
  },
};

const PROJECTS = [
  {
    id: 'agrixpert',
    title: 'AgriXpert — Smart Farming Assistant',
    category: 'Full-Stack',
    featured: true,
    year: '2026',
    tagline: 'Bengali-first mobile app empowering farmers with AI guidance, soil advice & direct marketplace.',
    description:
      'A full-stack mobile platform built with React Native (Expo SDK 54, Expo Router), Node.js, Express.js, and MongoDB featuring role-based flows (Guest, Farmer, Buyer), JWT authentication, a Bengali AI assistant, weather info, soil guidance, price prediction, learning hub, agricultural calendar, and direct farmer-to-buyer order lifecycle management.',
    problemSolved:
      'Helps bridge information gaps for farmers with localized crop guidance and direct market trade without intermediaries.',
    highlights: [
      'Role-based dashboards & JWT/bcryptjs authentication for Guest, Farmer, and Buyer',
      'Direct agri-marketplace with cart & full order lifecycle (Pending, Processing, Declined, Cancelled)',
      'AI assistant, Bengali-first UI, soil guidance, learning hub & farming calendar',
      'Full REST backend with Node.js (ES Modules), Express.js, MongoDB & Mongoose'
    ],
    tech: ['React Native', 'Expo', 'TypeScript', 'Node.js', 'Express.js', 'MongoDB', 'JWT'],
    github: 'https://github.com/adiba2003/AgriXpert',
    live: 'https://agrixpert-frontend.vercel.app/',
    repoName: 'AgriXpert',
    image: null,
    accent: '#10b981',
  },
  {
    id: 'cse-networking-portal',
    title: 'CSE Networking Portal',
    category: 'Full-Stack',
    featured: true,
    year: '2026',
    tagline: 'Real-time campus networking platform powered by a custom RFC 6455 WebSocket engine.',
    description:
      'A zero-dependency, full-stack campus platform for students, verified alumni, and faculty admins. Built with Node.js, custom WebSockets, scrypt + HMAC-SHA256 JWT auth, and atomic storage — delivering live messaging, typing indicators, read receipts, interactive force-directed skill graph, Pomodoro study rooms, forums, referrals, mentorship slots, and an admin command center.',
    problemSolved:
      'Connects students, alumni, and faculty in a unified real-time workspace for projects, mentoring, Q&A, and career referrals.',
    highlights: [
      'Pure Node.js RFC 6455 WebSocket engine for DMs, channels, typing indicators & presence',
      'Interactive HTML5 Canvas force-directed campus skill graph & live study rooms',
      'Technical Q&A forums with Accepted Solution XP, job referrals & mentorship booking',
      'Admin console with SVG analytics, alumni verification queue & live broadcasts'
    ],
    tech: ['Node.js', 'WebSocket', 'React', 'TypeScript', 'Express.js', 'Socket.IO', 'JWT'],
    github: 'https://github.com/adiba2003/CSE-Networking-Portal',
    live: 'https://cse-networking-portal.vercel.app/',
    repoName: 'CSE-Networking-Portal',
    image: null,
    accent: '#6e7bff',
  },
  {
    id: 'bank-management-system',
    title: 'PadmaTrust — Real-Time Bank Management',
    category: 'Full-Stack',
    featured: true,
    year: '2026',
    tagline: 'Zero-dependency digital banking system with node:sqlite, live SSE sync & PDF statement export.',
    description:
      'A full-stack banking application using Node.js, built-in SQLite (node:sqlite), and Server-Sent Events (SSE) for instant balance, transfer, loan, and admin audit sync without manual refreshes. Includes multi-account management, atomic double-entry transfers, EMI calculator, FDR/DPS wealth plans, real generated PDF 1.4 statements, and salted scrypt security.',
    problemSolved:
      'Demonstrates ACID-safe financial transactions, real-time cross-session synchronization, and role-based banking governance.',
    highlights: [
      'Live SSE stream updating sender, receiver & admin dashboards instantly',
      'Atomic double-entry transfers with live recipient name verification & beneficiaries',
      'Reducing-balance EMI calculator, FDR/DPS schemes & custom PDF 1.4 statement generator',
      'First-time admin setup wizard, loan approvals, audit trail & force-logout on suspend'
    ],
    tech: ['Node.js', 'SQLite', 'SSE', 'JavaScript', 'Docker', 'Render'],
    github: 'https://github.com/adiba2003/bank-management-system',
    live: 'https://padmatrust-bank-management.onrender.com/',
    repoName: 'bank-management-system',
    image: null,
    accent: '#22d3ee',
  },
  {
    id: 'womenshield',
    title: 'W-Shield (WomenShield)',
    category: 'Mobile',
    featured: true,
    year: '2026',
    tagline: 'Real-time Android safety app with Dual-PIN duress mode, calculator disguise & CI/CD APK builds.',
    description:
      'A pure Java + Android XML safety application (Material Design 3, Room DB v4, OSMDroid) built with strict multi-user isolation, real GPS tracking, SMS/call alerts, Walk With Me timer, Dual-PIN covert duress mode, working Calculator disguise, shake/volume SOS triggers, SHA-256 sealed audio evidence vault, Bangladesh helplines & laws, and automated GitHub Actions APK releases.',
    problemSolved:
      'Provides fast, discreet emergency alerting, covert duress signaling, and tamper-evident audio evidence for personal safety.',
    highlights: [
      '100% Pure Java + XML (86 layouts) with userId-scoped Room DB v4 & SHA-256 auth',
      'Dual-PIN Duress Mode (fake-cancel PIN silently streams GPS & audio alerts)',
      'Calculator disguise launcher, Shake-to-SOS, Volume 3× & Home Screen SOS widget',
      'GitHub Actions CI/CD automatically builds & releases signed APKs'
    ],
    tech: ['Java', 'Android XML', 'Room DB', 'OSMDroid', 'Material 3', 'GitHub Actions'],
    github: 'https://github.com/adiba2003/WomenShield_app',
    live: 'https://adiba2003.github.io/WomenShield_app/',
    extraLink: { label: 'Latest APK', url: 'https://github.com/adiba2003/WomenShield_app/releases/latest' },
    repoName: 'WomenShield_app',
    image: null,
    accent: '#f43f5e',
  },
  {
    id: 'cifar10-vision-studio',
    title: 'CIFAR-10 Vision Studio',
    category: 'AI/ML',
    featured: false,
    year: '2026',
    tagline: 'PyTorch benchmark & live Grad-CAM explainability studio comparing CNN, ResNet18 & MobileNetV2.',
    description:
      'An end-to-end computer vision benchmark with MD5 leakage audits, bootstrap 95% confidence intervals, ECE calibration analysis, brightness-slice error auditing, and a Flask web studio featuring drag-and-drop/paste image uploads, side-by-side model comparison, and pure-PyTorch Grad-CAM overlays.',
    problemSolved:
      'Moves beyond raw accuracy to audit model calibration, slice failures, and visual explanation faithfulness interactively.',
    highlights: [
      'ResNet18 Transfer: 77.75% Top-1 (95% CI 75.85–79.60%), 95.00% Top-3, 12.96 ms CPU',
      'MobileNetV2 Transfer: 73.95% Top-1, best calibrated (ECE 0.0297), 8.76 MB',
      'Custom CIFAR CNN: 308K params, 1.20 MB, fastest inference (6.86 ms)',
      'Interactive Flask dashboard with live Grad-CAM overlay/heatmap opacity slider'
    ],
    tech: ['Python', 'PyTorch', 'Flask', 'Grad-CAM', 'Computer Vision', 'Bootstrap CI'],
    github: 'https://github.com/adiba2003/cifar10-image-classifier',
    live: 'https://cifar10-image-classifier-seven.vercel.app',
    repoName: 'cifar10-image-classifier',
    image: '/assets/cifar10_gradcam.png',
    imageCaption: 'Real Grad-CAM visual attribution showcase across CIFAR-10 test samples',
    accent: '#a855f7',
  },
  {
    id: 'verilens-fake-news',
    title: 'VeriLens — Fake News Detection',
    category: 'AI/ML',
    featured: false,
    year: '2026',
    tagline: 'Explainable NLP fake news detector with word-level attribution & batch CSV classification.',
    description:
      'A zero-leakage NLP pipeline benchmarking 5 classifiers on 6,303 deduplicated articles using 5-fold Stratified CV, bootstrap CIs, ROC/PR curves, and length-slice analysis. Served via a Flask dashboard with live TF-IDF × linear weight word explanations, stylistic cue detection, and CSV batch scoring.',
    problemSolved:
      'Flags suspicious articles transparently by exposing the exact unigrams/bigrams pushing predictions toward REAL or FAKE.',
    highlights: [
      'Best model SGD (Modified Huber): 94.53% Accuracy, 0.9457 F1, 0.9861 ROC-AUC',
      'Calibrated Linear SVM: 94.13% Accuracy, 0.9863 ROC-AUC, 0.9875 PR-AUC',
      'Live word-level attribution bars & stylistic cue signals per article',
      'Batch CSV/multi-line classifier with exportable results & diagnostic plots'
    ],
    tech: ['Python', 'scikit-learn', 'NLP', 'TF-IDF', 'Flask', 'Explainable AI'],
    github: 'https://github.com/adiba2003/fake-news-detection',
    live: 'https://fake-news-detection-adiba5.vercel.app',
    repoName: 'fake-news-detection',
    image: '/assets/verifake_chart.png',
    imageCaption: 'Held-out test benchmark comparison across 5 classifiers (n=6,303 unique articles)',
    accent: '#f59e0b',
  },
  {
    id: 'student-management-system',
    title: 'Student Management System (Real-Time)',
    category: 'Full-Stack',
    featured: false,
    year: '2026',
    tagline: 'Flask + 3NF SQLite academic portal with RBAC, 4.00 UGC CGPA, attendance & fee receipts.',
    description:
      'A full-stack academic administration system with Student, Teacher, and Admin roles, CSRF protection, parameterized SQL, live 5-second dashboard KPI sync via /api/live/stats, bulk daily attendance tracking with 75% warning reports, automated 4.00 UGC CGPA transcripts, and bKash/Nagad/Bank fee invoice tracking.',
    problemSolved:
      'Digitizes enrollments, attendance, grading, and fee payments with clean relational integrity and printable transcripts.',
    highlights: [
      'Normalized 3NF SQLite schema with foreign keys & ON DELETE CASCADE',
      'Strict RBAC (Admin / Teacher / Student), werkzeug hashing & CSRF protection',
      'Component-wise marks (Att 10 + Assign 20 + Mid 30 + Final 40) & printable transcripts',
      'Fee invoicing with partial payments (bKash, Nagad, Bank, Card, Cash) & receipts'
    ],
    tech: ['Python', 'Flask', 'SQLite', 'HTML/CSS', 'JavaScript', 'RBAC'],
    github: 'https://github.com/adiba2003/student-management-system',
    live: 'https://student-management-system-adiba5.vercel.app',
    repoName: 'student-management-system',
    image: null,
    accent: '#38bdf8',
  },
  {
    id: 'skypulse-weather',
    title: 'SkyPulse v2 — Weather Studio',
    category: 'Web & Graphics',
    featured: false,
    year: '2026',
    tagline: 'Zero-dependency atmospheric weather studio with Leaflet map, live rain radar & EN/বাংলা toggle.',
    description:
      'Powered by Open-Meteo, OpenStreetMap Nominatim, Leaflet, and RainViewer (no API key required). Features a directory of 80+ Bangladesh districts/areas & global cities, animated rain radar, 24-hour sky mood scrubber, wind compass, moon phase, custom alert rules, city comparison, Web Audio ambient soundscapes, and PNG snapshot export.',
    problemSolved:
      'Combines rich hyper-local Bangladesh weather telemetry with instant bilingual UX and offline graceful fallback.',
    highlights: [
      '80+ Bangladesh locations & global city search with Bangla & legacy spellings',
      'Click-anywhere Leaflet world map with animated RainViewer precipitation radar',
      '24h SVG temperature/rain curve, Air Quality (PM2.5/PM10/O₃) & Golden Hour arc',
      'Custom Rain/Heat/AQI alert rules, city compare modal & PNG weather card export'
    ],
    tech: ['JavaScript', 'HTML5', 'CSS3', 'Leaflet', 'Open-Meteo', 'SVG'],
    github: 'https://github.com/adiba2003/weather-forecast-app',
    live: 'https://adiba2003.github.io/weather-forecast-app/',
    repoName: 'weather-forecast-app',
    image: null,
    accent: '#06b6d4',
  },
  {
    id: 'animated-aquarium',
    title: 'Animated Aquarium v2.0',
    category: 'Web & Graphics',
    featured: false,
    year: '2026',
    tagline: 'Interactive ecosystem in PyOpenGL + GLUT and HTML5 Canvas with boids schooling & predator AI.',
    description:
      'An interactive 2D underwater ecosystem featuring day/dawn/dusk/night cycles, bioluminescent jellyfish, predator shark panic AI, interactive treasure chest with golden pearls, hopping crab, boids-lite fish schooling, water currents, rain splashes, mouse dragging, and a live playable HTML5 Canvas web port.',
    problemSolved:
      'Demonstrates real-time graphics rendering, steering behaviors, state machines, and interactive physics in both OpenGL and browser Canvas.',
    highlights: [
      'Dual implementation: Python PyOpenGL/GLUT desktop app & HTML5 Canvas web app',
      'Day/night cycle with underwater light shafts, caustics & glowing jellyfish',
      'Predator shark AI, boids-lite schooling, hunger/growth mechanics & scoring HUD',
      'Full mouse drag-and-drop & keyboard controls for spawning creatures & weather'
    ],
    tech: ['Python', 'PyOpenGL', 'GLUT', 'HTML5 Canvas', 'JavaScript'],
    github: 'https://github.com/adiba2003/animated-aquarium',
    live: 'https://adiba2003.github.io/animated-aquarium/',
    repoName: 'animated-aquarium',
    image: null,
    accent: '#14b8a6',
  },
];

const RESEARCH_PAPERS = [
  {
    id: 'ieee-csde-2026-gnn',
    status: 'Accepted',
    venue: '11th IEEE Asia-Pacific Conference on Computer Science and Data Engineering (IEEE CSDE 2026)',
    venueShort: 'IEEE CSDE 2026',
    locationDate: "Cox's Bazar, Bangladesh • 1–3 November 2026",
    title:
      'Graph-Based Flight Gate Assignment and Arrival Delay Prediction using Machine Learning and Graph Neural Networks',
    authors: 'Syeda Adiba Noshin, Nusrat Kaniz Khan',
    summary:
      'Unified framework combining flight conflict graph modeling (500 ATL flights, 23,008 edges from the 7,079,081-record 2024 Flight Delay Dataset), graph-coloring gate assignment (Greedy & DSATUR), arrival-delay forecasting (Random Forest vs. Two-Layer GCN), and dynamic delay-aware gate reassignment.',
    metrics: [
      { label: 'Conflict Graph', value: '500 nodes / 23,008 edges' },
      { label: 'Greedy Coloring', value: '69 gates in 0.0064s' },
      { label: 'Random Forest MAE / RMSE', value: '9.56 / 14.90 min' },
      { label: 'Random Forest R²', value: '0.932' },
    ],
    tags: ['Graph Neural Networks', 'PyTorch Geometric', 'Graph Coloring', 'Random Forest', 'NetworkX'],
    github: 'https://github.com/adiba2003/Graph-Based-Flight-Gate-Assignment-and-Arrival-Delay-Prediction',
    images: [
      { src: '/assets/fig_conflict_graph_500.png', caption: '500-flight ATL conflict graph (23,008 edges)' },
      { src: '/assets/fig_rf_vs_gcn_prediction.png', caption: 'Random Forest vs. Two-Layer GCN arrival delay prediction' },
    ],
    accent: '#f5b841',
  },
  {
    id: 'chest-xray-trust-benchmark',
    status: 'Research Benchmark',
    venue: 'Department of CSE, BUBT • IEEE Two-Column Manuscript & Reproducible Suite',
    venueShort: 'Medical AI Benchmark',
    locationDate: '2026',
    title:
      'Towards Trustworthy Chest X-Ray AI: A Benchmark of Explanation Faithfulness, Calibration and Subgroup Fairness under Distribution Shift',
    authors: 'Syeda Adiba Noshin, Tanvir Ahmed Sifat, A.F.M. Nafi, Proshanta Saha',
    summary:
      'Reproducible PyTorch benchmark training 40 multi-seed models (ResNet50, DenseNet121, ConvNeXt-Tiny, Swin-Tiny) across 14,125 zero-leakage curated images (NIH ChestX-ray14 + external Kermany pediatric cohort) auditing post-hoc calibration, XAI faithfulness (Grad-CAM, Integrated Gradients, LayerCAM, XGrad-CAM), intersectional fairness, and shift robustness.',
    metrics: [
      { label: 'Curated Images', value: '14,125 (zero patient leak)' },
      { label: 'Models Trained', value: '40 (4 backbones × 5 seeds)' },
      { label: 'DenseNet121 Ensemble AUROC', value: '0.7499' },
      { label: 'Friedman XAI Test', value: 'χ² = 35.01, p = 1.5e-6' },
    ],
    tags: ['PyTorch', 'Explainable AI', 'Calibration', 'Fairness', 'Medical Imaging', 'Swin-Tiny'],
    github: 'https://github.com/adiba2003/chest-xray-trust-benchmark',
    images: [],
    accent: '#22d3ee',
  },
  {
    id: 'vuln-detection-codebert',
    status: 'Research Benchmark',
    venue: 'Department of CSE, BUBT • IEEE LaTeX Manuscript & VulnScope Studio',
    venueShort: 'Software Security AI',
    locationDate: '2026',
    title:
      'Improving Cross-Project Software Vulnerability Detection through Imbalance-Aware Training and Explainable Error Analysis',
    authors: 'Syeda Adiba Noshin, Proshanta Saha, Tanvir Ahmed Sifat',
    summary:
      'Investigates whether imbalance-aware objectives (Class-Weighted CE, Focal Loss) genuinely improve cross-project generalization of CodeBERT across DiverseVul (330,491 functions, 800 projects) and BigVul (188,636 functions, 310 projects) — paired with shortcut audits, Platt calibration, stacking, and the interactive VulnScope Gradio workspace.',
    metrics: [
      { label: 'DiverseVul / BigVul', value: '330K / 188K functions' },
      { label: 'Platt Scaling ECE', value: '0.2859 → 0.0146' },
      { label: 'Stacked DiverseVul PR-AUC', value: '0.153' },
      { label: 'Whitespace Audit (BigVul)', value: '0.732 → 0.176 PR-AUC' },
    ],
    tags: ['CodeBERT', 'PyTorch', 'Focal Loss', 'Gradio', 'Shortcut Audit', 'Calibration'],
    github: 'https://github.com/adiba2003/Cross-Project-Software-Vulnerability-Detection',
    images: [
      { src: '/assets/vulnscope_ui.png', caption: 'VulnScope interactive 3-checkpoint comparison studio' },
    ],
    accent: '#a855f7',
  },
];

const ACHIEVEMENTS = [
  {
    id: 'icpc-2025-regional',
    title: 'ICPC Asia Dhaka Regional 2025',
    badge: '1st Runner-Up (Female Team)',
    rank: 'Rank 186 Overall • Honorable Mention',
    team: 'BUBT_Curly_Braces',
    year: '2025',
    highlight: true,
    detail: 'Onsite regional final — recognized as 1st Runner-Up among female teams competing nationally.',
  },
  {
    id: 'biupc-2025-spring',
    title: 'BIUPC 2025 Spring Preliminary (Senior)',
    badge: 'Top 25',
    rank: '24th Place',
    team: null,
    year: '2025',
    highlight: false,
    detail: 'Strong senior division standing at the BUBT Intra-University Programming Contest.',
  },
  {
    id: 'bdgpc-2026',
    title: 'BDGPC 2026 Preliminary Contest',
    badge: 'Top 50',
    rank: '43rd Place',
    team: null,
    year: '2026',
    highlight: false,
    detail: 'Ranked 43rd in the Bangladesh Girls Programming Contest preliminary round.',
  },
  {
    id: 'biucpc-2025',
    title: 'BIUCPC 2025',
    badge: 'Top 50',
    rank: '50th Place',
    team: 'BUBT_Curly_Braces',
    year: '2025',
    highlight: false,
    detail: 'BUBT Inter University Collaborative Programming Contest against national teams.',
  },
  {
    id: 'biupc-2024-senior',
    title: 'BIUPC 2024 Online Preliminary (Senior)',
    badge: 'Senior Division',
    rank: '66th Place',
    team: null,
    year: '2024',
    highlight: false,
    detail: 'Top 70 finish in the senior division preliminary contest.',
  },
  {
    id: 'icpc-2024-prelim',
    title: 'ICPC Asia Dhaka Regional Online Preliminary 2024',
    badge: 'Qualifier',
    rank: '938th Place',
    team: 'BUBT_AlgorithmAllies',
    year: '2024',
    highlight: false,
    detail: 'Represented BUBT in the nationwide ICPC Asia Dhaka online preliminary round.',
  },
  {
    id: 'icpc-2023-prelim',
    title: 'ICPC Asia Dhaka Regional Online Preliminary 2023',
    badge: 'Honorable Mention',
    rank: '2174th Place',
    team: 'BUBT_Coder_3',
    year: '2023',
    highlight: false,
    detail: 'First ICPC online preliminary appearance with Honorable Mention recognition.',
  },
  {
    id: 'nasa-space-apps-2024',
    title: 'NASA International Space Apps Challenge Bangladesh 2024',
    badge: 'Onsite Participant',
    rank: 'Oct 4–5, 2024 • AIUB',
    team: 'Team Avengers (Khulna)',
    year: '2024',
    highlight: false,
    detail: 'Local Team Member competing onsite at American International University-Bangladesh.',
  },
];

const CERTIFICATIONS = [
  { title: 'Advanced Prompt Engineering', issuer: 'Code Arena X', date: 'September 2026' },
  { title: 'ML Starter Camp', issuer: 'Shohoj Coding', date: 'June 15 – July 2, 2026' },
  { title: 'Introduction to Python Programming', issuer: 'Kryzotech', date: 'September 2025' },
  { title: 'AI Career Management: Skills, Trends & Opportunities Workshop', issuer: 'BUBT & Nokkhotro Space', date: 'February 23, 2025' },
  { title: 'Machine Learning Mastery — Unveiling the Power of AI', issuer: 'IEEE DIU Student Branch', date: 'July 2024' },
];

const EDUCATION = [
  {
    degree: 'B.Sc. in Computer Science & Engineering',
    institution: 'Bangladesh University of Business and Technology (BUBT)',
    location: 'Dhaka, Bangladesh',
    period: 'Final-Year Undergraduate • Expected Jan 2027',
    meta: 'CGPA 3.77 (Up to 7th Sem)',
    note: 'Core focus: Algorithms, Data Structures, Software Engineering, DBMS, AI/ML & Computer Networks.',
  },
  {
    degree: 'Higher Secondary Certificate (HSC)',
    institution: "Dhaka Cantonment Girls' Public School & College (DCGPSC)",
    location: 'Science Group',
    period: '2021',
    meta: null,
    note: 'Mathematics, Physics, Chemistry, and Information & Communication Technology.',
  },
  {
    degree: 'Secondary School Certificate (SSC)',
    institution: 'Nahar Academy High School',
    location: 'Science Group',
    period: '2019',
    meta: null,
    note: 'Foundational STEM education and analytical problem solving.',
  },
];

const SKILLS = [
  {
    id: 'languages',
    group: 'Languages',
    items: [
      { name: 'C', learning: false },
      { name: 'C++', learning: false },
      { name: 'Python', learning: false },
      { name: 'JavaScript', learning: false },
      { name: 'TypeScript', learning: false },
      { name: 'Java', learning: false },
      { name: 'SQL', learning: false },
      { name: 'C#', learning: true },
    ],
  },
  {
    id: 'web-mobile',
    group: 'Web, Mobile & Realtime',
    items: [
      { name: 'React', learning: false },
      { name: 'React Native', learning: false },
      { name: 'Expo Router', learning: false },
      { name: 'Android (XML)', learning: false },
      { name: 'Node.js', learning: false },
      { name: 'Express.js', learning: false },
      { name: 'Socket.IO / SSE', learning: false },
      { name: 'HTML5 / CSS3', learning: false },
      { name: '.NET / ASP.NET Core', learning: true },
    ],
  },
  {
    id: 'data-ai',
    group: 'Databases, AI & ML',
    items: [
      { name: 'MongoDB', learning: false },
      { name: 'SQLite', learning: false },
      { name: 'MySQL', learning: false },
      { name: 'PyTorch', learning: false },
      { name: 'PyTorch Geometric', learning: false },
      { name: 'Graph Neural Networks', learning: false },
      { name: 'scikit-learn', learning: false },
      { name: 'Flask', learning: false },
      { name: 'Grad-CAM / XAI', learning: false },
      { name: 'Pandas', learning: false },
    ],
  },
  {
    id: 'tools',
    group: 'Tools & Practices',
    items: [
      { name: 'Git & GitHub', learning: false },
      { name: 'GitHub Actions', learning: false },
      { name: 'Docker', learning: false },
      { name: 'JWT & Security', learning: false },
      { name: 'Linux', learning: false },
      { name: 'UI Design', learning: false },
      { name: 'Prompt Engineering', learning: false },
    ],
  },
];

const ENDORSE_TOPICS = [
  { id: 'fullstack', label: 'Full-Stack Engineering' },
  { id: 'cp', label: 'Competitive Programming' },
  { id: 'ml-gnn', label: 'AI / ML & GNN Research' },
  { id: 'mobile', label: 'Mobile & Android' },
  { id: 'realtime', label: 'Real-Time Backends' },
];

const STATIC_CP = {
  codeforces: {
    handle: 'Adiba123',
    profileUrl: 'https://codeforces.com/profile/Adiba123',
    rating: 905,
    maxRating: 1076,
    rank: 'newbie',
    maxRank: 'newbie',
    solvedCount: 602,
    history: [],
    source: 'verified-snapshot',
    fetchedAt: null,
  },
  codechef: {
    handle: 'adiba_noshin',
    profileUrl: 'https://www.codechef.com/users/adiba_noshin',
    rating: 1443,
    maxRating: 1443,
    stars: '2★',
    division: 'Div 3',
    solvedCount: 987,
    source: 'verified-profile',
    fetchedAt: null,
  },
};

const STATIC_GITHUB = {
  profile: {
    login: 'adiba2003',
    name: 'Syeda Adiba Noshin',
    bio: 'Final-Year CSE Student @ BUBT • Full-Stack Web & Mobile • Competitive Programming • AI/ML & GNN (IEEE CSDE 2026)',
    avatarUrl: '/assets/profile.jpg',
    htmlUrl: 'https://github.com/adiba2003',
    publicRepos: 13,
    followers: null,
    following: null,
    location: 'Dhaka, Bangladesh',
  },
  repos: PROJECTS.map((p) => ({
    name: p.repoName,
    description: p.tagline,
    htmlUrl: p.github,
    homepage: p.live,
    language: p.tech[0],
    stars: 0,
    forks: 0,
    updatedAt: null,
  })).concat(
    RESEARCH_PAPERS.map((r) => ({
      name: r.github.split('/').pop(),
      description: r.title,
      htmlUrl: r.github,
      homepage: null,
      language: 'Python',
      stars: 0,
      forks: 0,
      updatedAt: null,
    }))
  ),
  languages: [
    { name: 'Python', percent: 38, color: '#3b82f6' },
    { name: 'JavaScript', percent: 26, color: '#eab308' },
    { name: 'Java', percent: 14, color: '#f97316' },
    { name: 'TypeScript', percent: 10, color: '#06b6d4' },
    { name: 'C++', percent: 8, color: '#a855f7' },
    { name: 'C#', percent: 4, color: '#8b5cf6' },
  ],
  recentEvents: [],
  totalStars: 0,
  source: 'verified-snapshot',
  fetchedAt: null,
};

module.exports = {
  PROFILE,
  PROJECTS,
  RESEARCH_PAPERS,
  ACHIEVEMENTS,
  CERTIFICATIONS,
  EDUCATION,
  SKILLS,
  ENDORSE_TOPICS,
  STATIC_CP,
  STATIC_GITHUB,
};
