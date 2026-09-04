/**
 * PORTFOLIO DATA MODULE
 * Single Source of Truth for Syeda Adiba Noshin's Portfolio
 */

const PORTFOLIO_DATA = {
  profile: {
    name: "Syeda Adiba Noshin",
    title: "Computer Science & Engineering Student",
    subtitle: "Aspiring Software Engineer • Full-Stack Developer • Competitive Programmer • AI/ML Enthusiast",
    university: "BUBT — Bangladesh University of Business & Technology",
    department: "Computer Science & Engineering",
    academicStatus: "Final Year",
    graduationYear: "2026",
    location: "Dhaka, Bangladesh",
    email: "khatun.dilara711@gmail.com",
    phone: "01780368755",
    github: "https://github.com/adiba2003",
    linkedin: "https://www.linkedin.com/in/syeda-adiba-noshin-a0b6793a5/",
    codeforces: "https://codeforces.com/profile/Adiba123",
    codechef: "https://www.codechef.com/users/adiba_noshin",
    statusBadge: "Available for Internships & R&D"
  },

  heroStats: [
    { value: "602+", label: "Codeforces Solved", accent: "accent-cyan" },
    { value: "987+", label: "CodeChef Solved", accent: "accent-cyan" },
    { value: "186", label: "ICPC Regional Rank", accent: "accent-gold" },
    { value: "50th", label: "BIUCPC 2025 Rank", accent: "accent-cyan" }
  ],

  about: {
    lead: "I am a Computer Science and Engineering student at BUBT with a strong foundation in software development, artificial intelligence, and algorithmic problem solving.",
    description: "Driven by curiosity and engineering rigor, I actively build full-stack and Android applications while exploring machine learning paradigms such as Graph Neural Networks. My problem-solving discipline is rooted in consistent competitive programming across CodeChef and Codeforces, alongside competing in top-tier programming contests including the ICPC Asia Dhaka Regional and the NASA International Space Apps Challenge.",
    interests: [
      {
        title: "Software Engineering",
        desc: "Designing reliable, scalable, and user-centric web & mobile applications."
      },
      {
        title: "Competitive Programming",
        desc: "Solving complex algorithmic challenges under strict time & memory constraints."
      },
      {
        title: "AI & Machine Learning",
        desc: "Applying Deep Learning and Graph Neural Networks to real-world domain challenges."
      },
      {
        title: "Continuous Learning",
        desc: "Currently expanding backend mastery with C#, .NET, and ASP.NET Core."
      }
    ]
  },

  currentlyLearning: [
    { name: "C#", level: "Core Syntax & OOP" },
    { name: ".NET", level: "Framework Architecture" },
    { name: "ASP.NET Core", level: "RESTful Web APIs & Backend" }
  ],

  skills: [
    {
      category: "Programming Languages",
      icon: "code",
      items: ["C", "C++", "C# (Learning)", "Python", "Java", "JavaScript"]
    },
    {
      category: "Frontend Development",
      icon: "layout",
      items: ["HTML5", "CSS3", "JavaScript (ES6+)", "React"]
    },
    {
      category: "Backend & Systems",
      icon: "server",
      items: ["Node.js", "Express.js", ".NET (Learning)", "ASP.NET Core (Learning)"]
    },
    {
      category: "Mobile App Development",
      icon: "smartphone",
      items: ["Android Development", "React Native", "XML UI Design"]
    },
    {
      category: "Databases & Storage",
      icon: "database",
      items: ["MySQL", "MongoDB", "SQL"]
    },
    {
      category: "AI & Machine Learning",
      icon: "cpu",
      items: ["Machine Learning", "Deep Learning", "CNN", "Graph Neural Networks", "PyTorch", "PyTorch Geometric", "Pandas", "Data Visualization"]
    },
    {
      category: "Developer Tools & OS",
      icon: "terminal",
      items: ["Git", "GitHub", "Linux Environment", "VS Code", "Android Studio"]
    },
    {
      category: "Professional & Leadership",
      icon: "users",
      items: ["Problem Solving", "Software Architecture", "R&D", "Project Management", "Team Leadership", "UI/UX Design"]
    }
  ],

  projects: [
    {
      id: "agrixpert",
      title: "AgriXpert",
      category: "Full-Stack",
      tagline: "Smart Farming Platform & Agricultural Intelligence",
      isFeatured: true,
      description: "A comprehensive digital agriculture ecosystem engineered to empower farmers with timely market insights, automated weather updates, and AI-assisted crop guidance.",
      problemSolved: "Bridges the information asymmetry faced by rural farmers regarding crop pricing, seasonal forecasts, and disease control.",
      features: [
        "Agricultural marketplace for transparent trade",
        "AI Bengali chatbot for localized farmer queries",
        "Live weather forecast & automated price prediction",
        "Knowledge center & smart farming calendar",
        "Fertilizer recommendations & nearby service locator",
        "Secure role-based authentication"
      ],
      technologies: ["React", "Node.js", "Express", "MongoDB", "AI / ML Integration"],
      github: "https://github.com/adiba2003",
      githubStatus: "View on GitHub",
      demo: null,
      demoStatus: "Demo Available on Request"
    },
    {
      id: "student-management",
      title: "Student Management System",
      category: "Full-Stack",
      description: "A comprehensive academic management system facilitating streamlined student record management, course enrollments, attendance tracking, and administrative operations.",
      problemSolved: "Eliminates redundant manual paperwork and enhances institutional data integrity.",
      technologies: ["Java / Web", "SQL Database", "REST APIs"],
      github: "https://github.com/adiba2003",
      githubStatus: "View Repository",
      demo: null
    },
    {
      id: "weather-app",
      title: "Weather App",
      category: "Full-Stack",
      description: "A responsive dynamic weather forecast dashboard providing real-time meteorological metrics, hourly/daily forecasts, and intuitive condition visualizations.",
      problemSolved: "Delivers fast, lightweight, and accessible real-time weather intelligence across devices.",
      technologies: ["JavaScript", "HTML/CSS", "Weather APIs", "Asynchronous Fetch"],
      github: "https://github.com/adiba2003",
      githubStatus: "View Repository",
      demo: null
    },
    {
      id: "womenshield",
      title: "WomenShield",
      category: "Mobile",
      description: "A dedicated personal safety and emergency alert mobile solution designed to provide rapid SOS triggers, GPS tracking, and designated contact notifications during crises.",
      problemSolved: "Provides immediate, one-touch distress signaling and safety protocols for women in vulnerable situations.",
      technologies: ["Android Development", "Java / XML", "Location Services", "Mobile UI"],
      github: "https://github.com/adiba2003",
      githubStatus: "View Repository",
      demo: null
    },
    {
      id: "image-classifier",
      title: "Deep Learning Image Classifier",
      category: "AI/ML",
      description: "A computer vision model leveraging Convolutional Neural Networks (CNN) to categorize visual datasets with high accuracy, trained using PyTorch.",
      problemSolved: "Automates feature extraction and classification of complex multi-class image domains.",
      technologies: ["Python", "PyTorch", "CNN", "Data Preprocessing"],
      github: "https://github.com/adiba2003",
      githubStatus: "View Repository",
      demo: null
    },
    {
      id: "aquarium-simulation",
      title: "Animated Aquarium Simulation",
      category: "Graphics & UI",
      description: "An interactive computer graphics simulation featuring fluid motion algorithms, collision dynamics, and animated aquatic life behavior.",
      problemSolved: "Demonstrates practical algorithmic coordination of 2D/3D graphical rendering and physics-based movement.",
      technologies: ["Graphics / WebGL", "JavaScript", "Animation Physics"],
      github: "https://github.com/adiba2003",
      githubStatus: "View Repository",
      demo: null
    }
  ],

  research: {
    title: "Graph-Based Flight Gate Assignment and Arrival Delay Prediction Using Machine Learning and Graph Neural Networks",
    type: "Academic Research / Ongoing Study",
    description: "An investigative computational research project formulating airport flight gate assignments and arrival delay dynamics as complex graph structures. By framing flight interactions as conflict graphs and applying Graph Neural Networks (GNNs), the model captures spatial and temporal dependencies across terminal logistics.",
    keyAreas: [
      "Machine Learning & Deep Learning",
      "Graph Neural Networks (GNN)",
      "Conflict Graph Modeling",
      "Flight Delay Prediction",
      "Flight Gate Assignment Optimization",
      "PyTorch Geometric Architecture"
    ],
    status: {
      paper: "Paper in Progress / Academic Study",
      dataset: "Airport Flight Operations Dataset",
      code: "Research Repository Coming Soon"
    }
  },

  competitiveProgramming: {
    codeforces: {
      platform: "Codeforces",
      handle: "Adiba123",
      currentRating: 905,
      maxRating: 1076,
      problemsSolved: 602,
      profileUrl: "https://codeforces.com/profile/Adiba123"
    },
    codechef: {
      platform: "CodeChef",
      handle: "adiba_noshin",
      currentRating: 1417,
      maxRating: 1430,
      division: "Div 3",
      problemsSolved: 987,
      profileUrl: "https://codechef.com/users/adiba_noshin"
    }
  },

  icpcSpotlight: {
    contest: "2025 ICPC Asia Dhaka Regional Contest",
    team: "BUBT_Curly_Braces",
    rank: 186,
    achievement: "1st Runner-Up — Female Team",
    recognition: "Honorable Mention",
    summary: "Recognized as the 1st Runner-Up Female Team at the prestigious 2025 ICPC Asia Dhaka Regional Contest, demonstrating exemplary competitive problem solving and teamwork under rigorous international collegiate standards."
  },

  achievements: [
    {
      title: "2025 ICPC Asia Dhaka Regional Contest",
      year: "2025",
      team: "BUBT_Curly_Braces",
      badge: "1st Runner-Up Female Team",
      rank: "Rank 186 • Honorable Mention",
      desc: "Competed against top national university teams in the onsite regional final, solving algorithmic challenges under standard ICPC rules."
    },
    {
      title: "2025–2026 ICPC Asia Dhaka Regional Preliminary Contest",
      year: "2025–2026",
      team: "BUBT_Curly_Braces",
      badge: "Contestant",
      rank: "Qualified",
      desc: "Successfully competed as team contestant in the multi-stage regional preliminary qualifiers."
    },
    {
      title: "BIUCPC 2025 — Inter University Collaborative Contest",
      year: "2025",
      team: "BUBT_Curly_Braces",
      badge: "Top 50",
      rank: "Rank: 50th",
      desc: "Secured 50th place in the prestigious BUBT Inter University Collaborative Programming Contest."
    },
    {
      title: "NASA International Space Apps Challenge Bangladesh 2024",
      year: "2024",
      team: "Avengers (Khulna)",
      badge: "Onsite Participant",
      rank: "National Finalist Stage",
      desc: "Participated onsite at American International University-Bangladesh (AIUB), developing innovative space and earth science technology solutions."
    },
    {
      title: "2024–2025 ICPC Online Preliminary Contest",
      year: "2024–2025",
      team: "BUBT_AlgorithmAllies",
      badge: "Contestant",
      rank: "National Qualifier",
      desc: "Contested in the rigorous online preliminary round representing BUBT algorithm teams."
    },
    {
      title: "2023–2024 ICPC Asia Dhaka Regional Site Online Preliminary",
      year: "2023–2024",
      team: "BUBT_Coder_3",
      badge: "Honorable Mention",
      rank: "Rank: 2174",
      desc: "Earned Honorable Mention in the competitive national preliminary round."
    },
    {
      title: "ML Starter Camp — Shohoj Coding",
      year: "2024",
      team: "Certification",
      badge: "ML Certification",
      rank: "Comprehensive Training",
      desc: "Completed end-to-end training covering Data Science, Pandas, model evaluation, AI-generated audio classification, Gradio deployment, and Titanic survival prediction."
    },
    {
      title: "Introduction to Python Programming — Kryzotech",
      year: "2024",
      team: "Certification",
      badge: "Programming Logic",
      rank: "Core Foundation",
      desc: "Completed specialized training focused on Python fundamentals, programmatic logic, algorithm implementation, and practical coding exercises."
    },
    {
      title: "Machine Learning Mastery: Unveiling the Power of AI",
      year: "July 2024",
      team: "Webinar",
      badge: "Technical Workshop",
      rank: "AI Principles",
      desc: "Participated in an intensive technical webinar on modern machine learning paradigms and emerging neural architectures."
    },
    {
      title: "AI Career Management: Skills, Trends & Opportunities",
      year: "2024",
      team: "Workshop",
      badge: "Professional Training",
      rank: "Industry Trends",
      desc: "Completed an AI-focused career workshop exploring global industry trends, career pathways, and technical competencies."
    }
  ],

  education: [
    {
      institution: "BUBT — Bangladesh University of Business & Technology",
      degree: "Bachelor of Science in Computer Science & Engineering",
      status: "Final Year",
      expectedGraduation: "2026",
      details: "Focusing on Software Engineering, Algorithm Design, AI/ML, and Database Management."
    },
    {
      institution: "DCGPSC",
      degree: "Higher Secondary Certificate (HSC)",
      status: "Completed",
      year: "2021",
      details: "Science Curriculum: Mathematics, Physics, Chemistry, and Information Technology."
    },
    {
      institution: "Nahar Academy High School",
      degree: "Secondary School Certificate (SSC)",
      status: "Completed",
      year: "2019",
      details: "Science Group with strong foundations in foundational mathematics and analytical reasoning."
    }
  ]
};
