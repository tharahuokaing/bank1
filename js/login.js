/* ========================================================= 
   HUOKAING THARA BANKING SYSTEM 1
   AUTHENTICATION CONTROLLER v5.1 (Production Consolidation - Full Card Redirection)
========================================================= */

(() => {
    "use strict";

    /* =========================================================
       CONFIGURATION
    ========================================================= */
    const CONFIG = {
        SESSION_KEY: "HT_SESSION",
        ATTEMPT_KEY: "HT_ATTEMPTS",
        MAX_ATTEMPTS: 5,
        LOCKOUT_MINUTES: 5,
        SESSION_TIMEOUT_MINUTES: 30
    };

    /* =========================================================
       USERS DB (Hardcoded Mock)
    ========================================================= */
    const USERS = [
        { username: "huokaingthara", password: "huokaingthara", role: "Chief Cybersecurity Officer", requires2FA: false },
        { username: "huokaingthara1", password: "huokaingthara1", role: "Head of Marketing", requires2FA: false },
        { username: "huokaingtharoth", password: "huokaingtharoth", role: "VIP Customer", requires2FA: false },
        { username: "diamond", password: "diamond", role: "VIP Customer", requires2FA: false },
        { username: "nouvichaka", password: "nouvichaka", role: "Chief of Credit Officer", requires2FA: false },
        { username: "do", password: "do", role: "VIP Customer", requires2FA: false },
        { username: "sokrachana", password: "sokrachana", role: "VIP Customer", requires2FA: false },
        { username: "dimong", password: "dimong", role: "VIP Customer", requires2FA: false },
        { username: "bunleng", password: "bunleng", role: "VIP Customer", requires2FA: false },
        { username: "sokkhemera", password: "sokkhemera", role: "VIP Customer", requires2FA: false },
        { username: "dalin", password: "dalin", role: "VIP Customer", requires2FA: false },
        { username: "khouch", password: "khouch", role: "VIP Customer", requires2FA: false },
        { username: "dom", password: "dom", role: "Chief Executive Officer", requires2FA: false },
        { username: "kimmuy", password: "kimmuy", role: "Secretary", requires2FA: false },
        { username: "kimmuy1", password: "kimmuy1", role: "Chief of Customer Service", requires2FA: false },
        { username: "jav", password: "jav", role: "Chief of Security", requires2FA: false },
        { username: "men", password: "men", role: "Chief Executive Officer", requires2FA: false },
        { username: "len", password: "len", role: "Chief Executive Officer", requires2FA: false },
        { username: "nak", password: "nak", role: "Chief Executive Officer", requires2FA: false },
        { username: "man", password: "man", role: "VIP Customer", requires2FA: false },
        { username: "kuo", password: "kuo", role: "Director", requires2FA: false },
        { username: "mek", password: "mek", role: "Customer", requires2FA: false },
        { username: "b", password: "b", role: "Ah b (Vice President and Director)", requires2FA: false },
        { username: "test", password: "test", role: "Test User", requires2FA: false },
        { username: "thorn", password: "thorn", role: "Customer", requires2FA: false },
        { username: "sansopheata", password: "sansopheata", role: "Chief Executive Officer", requires2FA: false },
        { username: "chansamnang", password: "chansamnang", role: "Customer", requires2FA: false },
        { username: "huo", password: "huo", role: "Mr. Huo (Vice President)", requires2FA: false },
        { username: "raem", password: "raem", role: "Customer", requires2FA: false },
        { username: "sengviseynea", password: "sengviseynea", role: "Chief Executive Officer", requires2FA: false },
        { username: "somsodavin", password: "somsodavin", role: "Chief Executive Officer", requires2FA: false },
        { username: "svaymetrey", password: "svaymetrey", role: "Chief Executive Officer", requires2FA: false },
        { username: "chornrothanak", password: "chornrothanak", role: "Chief Executive Officer", requires2FA: true },
        { username: "longlain", password: "longlain", role: "Chief Executive Officer", requires2FA: true },
        { username: "chumchanrothanak", password: "chumchanrothanak", role: "Chief Executive Officer", requires2FA: true },
        { username: "phaychanrothana", password: "phaychanrothana", role: "Chief Executive Officer", requires2FA: true },
        { username: "vanneat", password: "vanneat", role: "Customer", requires2FA: true },
        { username: "mengly", password: "mengly", role: "Customer", requires2FA: true },
        { username: "leyu", password: "leyu", role: "Customer", requires2FA: true },
        { username: "huy", password: "huy", role: "Customer", requires2FA: true },
        { username: "sengchhat1", password: "sengchhat1", role: "VIP Customer", requires2FA: true },
        { username: "nita", password: "nita", role: "Secretary", requires2FA: true },
        { username: "khenlyda", password: "khenlyda", role: "Secretary", requires2FA: true },
        { username: "ban", password: "ban", role: "VIP Customer", requires2FA: true },
        { username: "hong", password: "hong", role: "VIP Customer", requires2FA: true },
        { username: "tong", password: "tong", role: "VIP Customer", requires2FA: true },
        { username: "mery", password: "mery", role: "VIP Customer", requires2FA: true },
        { username: "sengchhat", password: "sengchhat", role: "Director", requires2FA: true },
        { username: "nasloy", password: "nasloy", role: "VIP Customer", requires2FA: true },
        { username: "samet", password: "samet", role: "VIP Customer", requires2FA: true }
    ];
   
    /* =========================================================
       UTILITIES & SESSION HANDLING
    ========================================================= */
    function log(message) {
        console.log(`[AUTH ${new Date().toLocaleTimeString()}] ${message}`);
    }

    function saveSession(session) {
        sessionStorage.setItem(CONFIG.SESSION_KEY, JSON.stringify(session));
    }

    function loadSession() {
        const raw = sessionStorage.getItem(CONFIG.SESSION_KEY);
        if (!raw) return null;
        try { return JSON.parse(raw); } catch { return null; }
    }

    function destroySession() {
        sessionStorage.removeItem(CONFIG.SESSION_KEY);
    }

    /* =========================================================
       RATE LIMITER / LOCKOUT CONTROLLER
    ========================================================= */
    function getAttempts() {
        return JSON.parse(localStorage.getItem(CONFIG.ATTEMPT_KEY)) || { count: 0, lockUntil: null };
    }

    function saveAttempts(data) {
        localStorage.setItem(CONFIG.ATTEMPT_KEY, JSON.stringify(data));
    }

    function clearAttempts() {
        localStorage.removeItem(CONFIG.ATTEMPT_KEY);
    }

    function isLocked() {
        const data = getAttempts();
        if (!data.lockUntil) return false;
        if (Date.now() > data.lockUntil) {
            clearAttempts();
            return false;
        }
        return true;
    }

    /* =========================================================
       AUTHENTICATION CORE LOGIC
    ========================================================= */
    async function handleLogin(username, password) {
        const msg = document.getElementById("loginMessage");
        if (msg) msg.textContent = "";

        if (!username || !password) {
            if (msg) msg.textContent = "Please enter username and password.";
            return;
        }

        if (isLocked()) {
            if (msg) msg.textContent = "Account temporarily locked.";
            return;
        }

        const user = USERS.find(u => u.username === username && u.password === password);

        if (!user) {
            const data = getAttempts();
            data.count++;
            if (data.count >= CONFIG.MAX_ATTEMPTS) {
                data.lockUntil = Date.now() + (CONFIG.LOCKOUT_MINUTES * 60000);
                saveAttempts(data);
                if (msg) msg.textContent = "Too many failed logins.";
                return;
            }
            saveAttempts(data);
            if (msg) msg.textContent = `Invalid credentials (${data.count}/${CONFIG.MAX_ATTEMPTS})`;
            return;
        }

        clearAttempts();

        // 2FA Security check
        if (user.requires2FA && typeof start2FA === "function") {
            start2FA(() => finalizeLogin(user));
            return;
        }

        finalizeLogin(user);
    }

    function finalizeLogin(user) {
        const session = {
            username: user.username,
            role: user.role,
            token: crypto.randomUUID()
        };
        saveSession(session);
        renderDashboard(session);
    }
   
    /* =========================================================
       DASHBOARD & VIEW CONTROLLER
    ========================================================= */
    function renderDashboard(session) {
        const login = document.getElementById("loginContainer");
        const dashboard = document.getElementById("summaryBox");

        if (login) login.style.display = "none";
        if (dashboard) dashboard.style.display = "block";

        updateAIStatus(session);
        initializeDashboardData();
        renderDashboardCards();
        renderPhaseList();
    }

    function initializeDashboardData() {
        log("Dashboard active. Injecting financial records...");
        if (document.getElementById("accountCount")) {
            document.getElementById("accountCount").textContent = "$10,000,000.00";
            document.getElementById("depositTotal").textContent = "$45,000,000.00";
            document.getElementById("txCount").textContent = "$10,000,000.00";
        }
    }
   
    function updateAIStatus(session) {
        const bubble = document.getElementById("aiStatusBubble");
        if (!bubble) return;
        bubble.innerHTML = `AI CORE ONLINE • USER: ${session.username} • ROLE: ${session.role}`;
    }

    function renderDashboardCards() {
        const container = document.getElementById("searchContainer");
        if (!container) return;
        
        container.innerHTML = `
            <div class="dashboard-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 15px;">
                
                <!-- Card 1: Total Accounts -->
                <div class="dashboard-card">
                    <a href="https://tharahuokaing.github.io/bank_total_account1/" style="text-decoration: none; color: inherit; display: block; height: 100%; width: 100%;">
                        <img src="total_account.jpg" alt="Accounts Icon" class="card-icon" style="width:150px; height:150px;">
                        <h3 id="accountCount">$10,000,000.00</h3>
                        <p>Total Accounts</p>
                        <span class="card-link">View Details</span>
                    </a>
                </div>

                <!-- Card 2: Total Deposits -->
                <div class="dashboard-card">
                    <a href="https://tharahuokaing.github.io/bank_deposit1/" style="text-decoration: none; color: inherit; display: block; height: 100%; width: 100%;">
                        <img src="total_deposit.jpg" alt="Deposits Icon" class="card-icon" style="width:150px; height:150px;">
                        <h3 id="depositTotal">$45,000,000.00</h3>
                        <p>Total Deposits</p>
                        <span class="card-link">View Details</span>
                    </a>
                </div>

                <!-- Card 3: Transaction Volumes -->
                <div class="dashboard-card">
                    <a href="https://tharahuokaing.github.io/bank_transaction1/" style="text-decoration: none; color: inherit; display: block; height: 100%; width: 100%;">
                        <img src="transaction_volumn.jpg" alt="Transactions Icon" class="card-icon" style="width:150px; height:150px;">
                        <h3 id="txCount">$10,000,000.00</h3>
                        <p>Transactions Processed</p>
                        <span class="card-link">View Log</span>
                    </a>
                </div>

                <!-- Card 4: QR Code Scanner -->
                <div class="dashboard-card">
                    <a href="https://tharahuokaing.github.io/bank_scan_upload_qr1/" style="text-decoration: none; color: inherit; display: block; height: 100%; width: 100%;">
                        <img src="qr.jpg" alt="QR Scanner Icon" class="card-icon" style="width:150px; height:150px; object-fit: cover; border-radius: 50%;">
                        <h3>QR Code</h3>
                        <p>QR Scanner & Upload</p>
                        <span class="card-link">Open Module</span>
                    </a>
                </div>

                <!-- Card 5: Legend Cinema Portal -->
                <div class="dashboard-card">
                    <a href="https://tharahuokaing.github.io/bank_cinema1/" style="text-decoration: none; color: inherit; display: block; height: 100%; width: 100%;">
                        <img src="cinema.jpg" alt="Cinema Icon" class="card-icon" style="width:150px; height:150px; object-fit: cover; border-radius: 50%;">
                        <h3>Cinema</h3>
                        <p>Legend Booking & Pay</p>
                        <span class="card-link">Open Module</span>
                    </a>
                </div>

                <!-- Card 6: Withdrawal -->
                <div class="dashboard-card">
                    <a href="https://tharahuokaing.github.io/bank_withdrawal1/" style="text-decoration: none; color: inherit; display: block; height: 100%; width: 100%;">
                        <img src="withdrawal.jpg" alt="Withdrawal Icon" class="card-icon" style="width:150px; height:150px; object-fit: cover; border-radius: 50%;">
                        <h3>Withdrawal</h3>
                        <p>Secure Withdrawal</p>
                        <span class="card-link">Open Module</span>
                    </a>
                </div>

                <!-- Card 7: Cryptocurrency Market Overview -->
                <div class="dashboard-card">
                    <a href="https://tharahuokaing.github.io/bank_cryptocurrency1/" style="text-decoration: none; color: inherit; display: block; height: 100%; width: 100%;">
                        <img src="cryptocurrency.jpg" alt="Crypto Exchange Icon" class="card-icon" style="width:150px; height:150px; object-fit: cover; border-radius: 12px;">
                        <h3 style="color: #f0b90b;">Live Markets</h3>
                        <p>Crypto Exchange Overview</p>
                        <span class="card-link" style="color: #0ecb81;">View 31 Assets</span>
                    </a>
                </div>

                <!-- Card 8: Casino 2 Overview -->
                <div class="dashboard-card">
                    <a href="https://tharahuokaing.github.io/huokaingthara_casino2/" style="text-decoration: none; color: inherit; display: block; height: 100%; width: 100%;">
                        <img src="casino_2.jpg" alt="Casino 2 Icon" class="card-icon" style="width:150px; height:150px; object-fit: cover; border-radius: 12px;">
                        <h3 style="color: #f0b90b;">Casino 2</h3>
                        <p>Casino 2</p>
                        <span class="card-link" style="color: #0ecb81;">View 15 Assets</span>
                    </a>
                </div>

                <!-- Card 9: Citymall Discount Overview -->
                <div class="dashboard-card">
                    <a href="https://tharahuokaing.github.io/bank_citymall_discount_system/" style="text-decoration: none; color: inherit; display: block; height: 100%; width: 100%;">
                        <img src="citymall_discount.jpg" alt="Citymall Discount Icon" class="card-icon" style="width:150px; height:150px; object-fit: cover; border-radius: 12px;">
                        <h3 style="color: #f0b90b;">Citymall Discount - Citymall Promo</h3>
                        <p>Get 50% discount for all payments using Huokaing Thara Bank at Citymall Super Market!</p>
                        <span class="card-link" style="color: #0ecb81;">Citymall Super Market</span>
                    </a>
                </div>
                
                <!-- Card 10: Global Currency Calculator -->
                <div class="dashboard-card">
                    <a href="https://tharahuokaing.github.io/bank_calculator1/" style="text-decoration: none; color: inherit; display: block; height: 100%; width: 100%;">
                        <img src="calculator.jpg" alt="Calculator Icon" class="card-icon" style="width:150px; height:150px; object-fit: cover; border-radius: 50%;">
                        <h3>Calculator</h3>
                        <p>Global Rate Converter</p>
                        <span class="card-link">Open Module</span>
                    </a>
                </div>


                <!-- Card 11: System Phases -->
                <div class="dashboard-card">
                    <a href="https://tharahuokaing.github.io/bank_total_phase1/" style="text-decoration: none; color: inherit; display: block; height: 100%; width: 100%;">
                        <img src="system_phase.jpg" alt="Phases Icon" class="card-icon" style="width:150px; height:150px;">
                        <h3>21</h3>
                        <p>Total Phases</p>
                        <span class="card-link">View Phase Map</span>
                    </a>
                </div>

                <!-- Card 12: Financial Compliance -->
                <div class="dashboard-card">
                    <a href="https://tharahuokaing.github.io/bank_financial_compliance1/" style="text-decoration: none; color: inherit; display: block; height: 100%; width: 100%;">
                        <img src="financial_complaint.jpg" alt="Compliance Icon" class="card-icon" style="width:150px; height:150px;">
                        <h3>ISO 20022</h3>
                        <p>Compliance Status</p>
                        <span class="card-link">View Documents</span>
                    </a>
                </div>

                <!-- Card 13: Interbank Network -->
                <div class="dashboard-card">
                    <a href="https://tharahuokaing.github.io/bank_interbank_network1/" style="text-decoration: none; color: inherit; display: block; height: 100%; width: 100%;">
                        <img src="interbank_network.jpg" alt="Bakong Icon" class="card-icon" style="width:150px; height:150px;">
                        <h3>Bakong</h3>
                        <p>Connected Gateways</p>
                        <span class="card-link">Gateway Status</span>
                    </a>
                </div>

                <!-- Card 14: Security Architecture -->
                <div class="dashboard-card">
                    <a href="https://tharahuokaing.github.io/bank_security_architecture1/" style="text-decoration: none; color: inherit; display: block; height: 100%; width: 100%;">
                        <img src="security_architecture.jpg" alt="SOC Icon" class="card-icon" style="width:150px; height:150px;">
                        <h3>SOC</h3>
                        <p>Monitoring Nodes</p>
                        <span class="card-link">Live Alerts</span>
                    </a>
                </div>

                <!-- Card 15: Pending Clearings -->
                <div class="dashboard-card">
                    <a href="https://tharahuokaing.github.io/bank_pending_clearing1/" style="text-decoration: none; color: inherit; display: block; height: 100%; width: 100%;">
                        <img src="pending_clearing.jpg" alt="Clearing Icon" class="card-icon" style="width:150px; height:150px;">
                        <h3>0</h3>
                        <p>Pending Clearings</p>
                        <span class="card-link">Clear Queue</span>
                    </a>
                </div>

                <!-- Card 16: Active Audits -->
                <div class="dashboard-card">
                    <a href="https://tharahuokaing.github.io/bank_active_audit1/" style="text-decoration: none; color: inherit; display: block; height: 100%; width: 100%;">
                        <img src="active_audit.jpg" alt="Audits Icon" class="card-icon" style="width:150px; height:150px;">
                        <h3>Passed</h3>
                        <p>System Audits</p>
                        <span class="card-link">Report Vault</span>
                    </a>
                </div>
            </div>
        `;
    }

    function renderPhaseList() {
        const list = document.getElementById("phasesList");
        if (!list || !window.PhaseRegistry || !PhaseRegistry.getAll) {
            if (list) list.innerHTML = "<li>No phases loaded.</li>";
            return;
        }

        list.innerHTML = "";
        PhaseRegistry.getAll().forEach(phase => {
            const li = document.createElement("li");
            li.className = "phase-item";
            li.innerHTML = `${phase.name} <span>${phase.status}</span>`;
            li.onclick = () => {
                if (typeof phase.render === "function") phase.render();
            };
            list.appendChild(li);
        });
    }
   
    /* =========================================================
       SESSION MANAGEMENT & LIFE CYCLE
    ========================================================= */
    function logout() {
        destroySession();
        location.reload();
    }

    function restoreSession() {
        const session = loadSession();
        if (session) renderDashboard(session);
    }

    function startSessionTimer() {
        let timeout;
        const reset = () => {
            clearTimeout(timeout);
            timeout = setTimeout(() => {
                alert("Session expired.");
                logout();
            }, CONFIG.SESSION_TIMEOUT_MINUTES * 60000);
        };
        document.addEventListener("mousemove", reset);
        document.addEventListener("keypress", reset);
        reset();
    }

    /* =========================================================
       INITIALIZATION
    ========================================================= */
    document.addEventListener("DOMContentLoaded", () => {
        const form = document.getElementById("loginForm");
        if (form) {
            form.addEventListener("submit", (e) => {
                e.preventDefault();
                const userVal = document.getElementById("usernameInput")?.value.trim();
                const passVal = document.getElementById("passwordInput")?.value.trim();
                handleLogin(userVal, passVal);
            });
        }

        restoreSession();
        startSessionTimer();

        document.getElementById("logoutBtn")?.addEventListener("click", logout);
    });

    /* =========================================================
       GLOBALS
    ========================================================= */
    window.logout = logout;
    window.handleLogin = handleLogin;

})();
