# Syeda Adiba Noshin — Developer Portfolio

> **Computer Science & Engineering Student | Aspiring Software Engineer • Full-Stack Developer • Competitive Programmer • AI/ML Enthusiast**  
> *Final Year • BUBT (Bangladesh University of Business & Technology) • Class of 2026*

---

## 🌟 Highlights & Features

- **Modern Dark Developer Aesthetic**: Refined charcoal background (`#07090e`), subtle violet/cyan glows, glassmorphism (`backdrop-filter: blur(16px)`), clean borders, and high contrast readability.
- **Real Portrait Integration**: Incorporates Adiba's authentic portrait photo with a glowing gradient ring and live status pill (*Available for Internships & R&D*).
- **Interactive Developer Terminal**:
  - Live interactive CLI supporting commands: `help`, `about`, `skills`, `projects`, `icpc`, `cp`, `contact`, `clear`.
  - Code snippet tabs showcasing Python (Graph Neural Networks), C++ (Competitive Fast I/O), and C# (ASP.NET Core).
- **Hero Achievement Statistics**: Quick-scan counters for **602+ Codeforces problems**, **987+ CodeChef problems**, **186 ICPC Asia Dhaka Regional Rank**, and **50th BIUCPC 2025**.
- **Featured Real-World Project**: Special showcase for **AgriXpert** (Smart farming ecosystem, AI Bengali chatbot, crop price prediction, and marketplace).
- **Dedicated Research Showcase**: *"Graph-Based Flight Gate Assignment and Arrival Delay Prediction Using Machine Learning and Graph Neural Networks"*, complete with conflict graph modeling, GNN architecture, and academic transparency badges.
- **Competitive Programming Hub**: Dual platform breakdown for **Codeforces** (`Adiba123`) and **CodeChef** (`adiba_noshin`), featuring automated API fetch with silent fallback to static verified ratings.
- **ICPC Regional Spotlight**: Gold-trophy showcase for **1st Runner-Up — Female Team** at the **2025 ICPC Asia Dhaka Regional Contest** (Team `BUBT_Curly_Braces`, Rank 186, Honorable Mention).
- **Verified Achievements & Education**: Comprehensive timeline of preliminary contests, NASA Space Apps Challenge 2024, and BUBT academic roadmap without fabricated data.
- **Recruiter Optimized**:
  - 1-Click copy buttons for direct Email (`khatun.dilara711@gmail.com`) and Phone (`01780368755`) with toast notifications.
  - Client-side validated contact inquiry form.
- **Zero-Build Architecture**: 100% pure web standards (HTML5, CSS3 Custom Properties, Vanilla ES6+ JS). Can be run instantly without installing npm or Node.js.

---

## 📂 Project Architecture

```
c:\Users\Adibau\OneDrive\Desktop\prompt/
├── index.html                   # Master semantic document with SEO & JSON-LD
├── package.json                 # Project metadata and quick scripts
├── README.md                    # Documentation & deployment guide
└── assets/
    ├── css/
    │   ├── variables.css        # Color tokens, typography scale & transitions
    │   ├── base.css             # Resets, typography, scrollbars, focus rings
    │   ├── components.css       # Buttons, cards, badges, terminal window, forms
    │   ├── sections.css         # Section layouts & specialized showcases
    │   └── responsive.css       # Media queries for 320px to 1440px+
    ├── js/
    │   ├── data.js              # Single source of truth for portfolio content
    │   ├── terminal.js          # Interactive code tabs and CLI interpreter
    │   └── main.js              # ScrollSpy, filter tabs, copy-to-clipboard, forms
    └── images/
        └── profile.jpg          # User's uploaded portrait image
```

---

## 🚀 How to Run Locally

### Option 1: Instant Direct Open (No Installation Required)
Simply **double-click `index.html`** in your file manager, or right-click and choose **Open with > Google Chrome / Microsoft Edge / Firefox**.

### Option 2: Using VS Code Live Server
1. Open this folder in Visual Studio Code.
2. If installed, click **Go Live** at the bottom right toolbar (or right-click `index.html` and select **Open with Live Server**).
3. The site will open at `http://127.0.0.1:5500`.

### Option 3: Using Any Local Server (If Node or Python is installed)
```bash
# Using Node
npx serve .

# Using Python
python -m http.server 3000
```

---

## 🌐 Free Deployment Guide

### 1. Deploying to GitHub Pages (Recommended)
1. Initialize a git repository and push to GitHub:
   ```bash
   git init
   git add .
   git commit -m "Initial portfolio release"
   git branch -M main
   git remote add origin https://github.com/adiba2003/adiba2003.github.io.git
   git push -u origin main
   ```
2. In your repository settings on GitHub, go to **Pages**.
3. Under **Branch**, select `main` and root `/`, then click **Save**.
4. Your website will be live at `https://adiba2003.github.io/`!

### 2. Deploying to Vercel or Netlify
- Simply drag and drop the folder into [Netlify Drop](https://app.netlify.com/drop) or import your GitHub repository into [Vercel](https://vercel.com).
- Build command: *(leave empty)*
- Output directory: *(leave empty / root)*

---

## ✏️ How to Update Content

All profile information, project details, ratings, and achievements are organized in `assets/js/data.js`.  
To update ratings, add new projects, or modify bio details, simply edit the values inside `assets/js/data.js` without needing to modify HTML markup!
