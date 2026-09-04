/**
 * INTERACTIVE DEVELOPER TERMINAL & CODE PREVIEW COMPONENT
 * Provides interactive code snippets and a functional CLI prompt in the hero section.
 */

const TERMINAL_SNIPPETS = {
  gnn: {
    filename: "FlightGateGNN.py",
    language: "Python / PyTorch Geometric",
    code: `<span class="syn-comm"># Research: Flight Gate Assignment & Delay Prediction</span>
<span class="syn-kw">import</span> torch
<span class="syn-kw">import</span> torch.nn <span class="syn-kw">as</span> nn
<span class="syn-kw">from</span> torch_geometric.nn <span class="syn-kw">import</span> GCNConv

<span class="syn-kw">class</span> <span class="syn-type">GateDelayGNN</span>(nn.Module):
    <span class="syn-kw">def</span> <span class="syn-fn">__init__</span>(self, in_features, hidden_dim):
        super().<span class="syn-fn">__init__</span>()
        <span class="syn-comm"># Graph Convolution on Flight Conflict Graph</span>
        self.conv1 = GCNConv(in_features, hidden_dim)
        self.conv2 = GCNConv(hidden_dim, hidden_dim)
        self.regressor = nn.Linear(hidden_dim, <span class="syn-num">1</span>)
        
    <span class="syn-kw">def</span> <span class="syn-fn">forward</span>(self, x, edge_index):
        x = torch.relu(self.conv1(x, edge_index))
        x = torch.relu(self.conv2(x, edge_index))
        delay_prediction = self.regressor(x)
        <span class="syn-kw">return</span> delay_prediction`
  },

  cpp: {
    filename: "FastSolver.cpp",
    language: "C++20 / Competitive Programming",
    code: `<span class="syn-comm">// Competitive Programming: Fast I/O & Graph Traversal</span>
<span class="syn-kw">#include</span> <span class="syn-str">&lt;bits/stdc++.h&gt;</span>
<span class="syn-kw">using namespace</span> std;

<span class="syn-type">int</span> <span class="syn-fn">main</span>() {
    ios_base::sync_with_stdio(<span class="syn-kw">false</span>);
    cin.tie(<span class="syn-type">NULL</span>);
    
    <span class="syn-type">int</span> t;
    <span class="syn-kw">if</span> (!(cin >> t)) <span class="syn-kw">return</span> <span class="syn-num">0</span>;
    <span class="syn-kw">while</span> (t--) {
        <span class="syn-type">int</span> n, m;
        cin >> n >> m;
        vector&lt;vector&lt;<span class="syn-type">int</span>&gt;&gt; adj(n + <span class="syn-num">1</span>);
        <span class="syn-comm">// Solve under strict &lt; 1.0s limit</span>
        cout &lt;&lt; <span class="syn-str">"Optimal Solution Found\\n"</span>;
    }
    <span class="syn-kw">return</span> <span class="syn-num">0</span>;
}`
  },

  dotnet: {
    filename: "AgriService.cs",
    language: "C# / ASP.NET Core (.NET)",
    code: `<span class="syn-comm">// Currently Learning: Modern .NET Core RESTful API</span>
<span class="syn-kw">using</span> Microsoft.AspNetCore.Mvc;

<span class="syn-type">[ApiController]</span>
<span class="syn-type">[Route]</span>(<span class="syn-str">"api/[controller]"</span>)
<span class="syn-kw">public class</span> <span class="syn-type">AgriXpertController</span> : ControllerBase
{
    <span class="syn-kw">private readonly</span> IMarketService _marketService;

    <span class="syn-kw">public</span> <span class="syn-fn">AgriXpertController</span>(IMarketService service) =>
        _marketService = service;

    <span class="syn-type">[HttpGet(</span><span class="syn-str">"forecast"</span><span class="syn-type">)]</span>
    <span class="syn-kw">public async</span> Task&lt;IActionResult&gt; <span class="syn-fn">GetForecast</span>(<span class="syn-type">string</span> region)
    {
        <span class="syn-kw">var</span> data = <span class="syn-kw">await</span> _marketService.PredictCropPriceAsync(region);
        <span class="syn-kw">return</span> Ok(data);
    }
}`
  }
};

function initTerminal() {
  const tabs = document.querySelectorAll('.terminal-tab');
  const codeDisplay = document.getElementById('terminal-code-display');
  const inputEl = document.getElementById('terminal-cli-input');
  const outputEl = document.getElementById('terminal-cli-output');

  if (!tabs || !codeDisplay) return;

  // Tab switching
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');

      const snippetKey = tab.getAttribute('data-snippet');
      if (TERMINAL_SNIPPETS[snippetKey]) {
        codeDisplay.innerHTML = TERMINAL_SNIPPETS[snippetKey].code;
      }
    });
  });

  // Terminal interactive CLI input
  if (inputEl && outputEl) {
    inputEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const cmd = inputEl.value.trim().toLowerCase();
        inputEl.value = '';
        executeTerminalCommand(cmd, outputEl);
      }
    });
  }
}

function executeTerminalCommand(cmd, outputEl) {
  let response = '';

  switch (cmd) {
    case 'help':
      response = `Available commands:
• <span style="color:#60a5fa">about</span>       - Print candidate summary
• <span style="color:#60a5fa">skills</span>      - List core technology stack
• <span style="color:#60a5fa">projects</span>    - View key projects (AgriXpert, etc.)
• <span style="color:#60a5fa">icpc</span>        - View ICPC Regional achievement
• <span style="color:#60a5fa">cp</span>          - View Codeforces & CodeChef stats
• <span style="color:#60a5fa">contact</span>     - View contact methods
• <span style="color:#60a5fa">clear</span>       - Clear terminal window`;
      break;

    case 'about':
      response = `<span style="color:#34d399">Syeda Adiba Noshin</span> | Final Year CSE @ BUBT (Graduating 2026)
Software Engineering • Competitive Programming • AI/ML & Research`;
      break;

    case 'skills':
      response = `Core Languages: C, C++, Python, Java, JavaScript, C# (learning)
Frontend & Mobile: React, Android, HTML5/CSS3
AI / ML: Graph Neural Networks, PyTorch, CNN, Pandas`;
      break;

    case 'projects':
      response = `1. <span style="color:#fbbf24">AgriXpert</span> (Smart Farming, AI Bengali Chatbot, Forecast)
2. Student Management System
3. WomenShield (Emergency SOS Android App)
4. Deep Learning Image Classifier (CNN)
5. Weather App`;
      break;

    case 'icpc':
      response = `<span style="color:#fbbf24">★ 2025 ICPC Asia Dhaka Regional Contest</span>
Team: BUBT_Curly_Braces | Rank: 186
Award: 1st Runner-Up — Female Team | Honorable Mention`;
      break;

    case 'cp':
      response = `• Codeforces: Adiba123 (602+ solved, Max 1076)
• CodeChef: adiba_noshin (987+ solved, Div 3, Max 1430)`;
      break;

    case 'contact':
      response = `Email: khatun.dilara711@gmail.com
Phone: 01780368755
GitHub: https://github.com/adiba2003
LinkedIn: https://www.linkedin.com/in/syeda-adiba-noshin-a0b6793a5/`;
      break;

    case 'clear':
      outputEl.innerHTML = '';
      return;

    case '':
      return;

    default:
      response = `Command not recognized: "${cmd}". Type <span style="color:#60a5fa">help</span> for commands.`;
  }

  const logEntry = document.createElement('div');
  logEntry.style.marginBottom = '8px';
  logEntry.innerHTML = `<span style="color:#10b981">$</span> ${cmd}\n${response}`;
  outputEl.appendChild(logEntry);
  outputEl.scrollTop = outputEl.scrollHeight;
}

// Export for main initialization
window.initTerminal = initTerminal;
