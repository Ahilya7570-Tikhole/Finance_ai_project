import { useState, useRef } from "react";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  ScatterChart,
  Scatter,
  AreaChart,
  Area,
} from "recharts";
import "./App.css";
import ParticleBackground from "./components/ParticleBackground";
import VioletWave from "./components/VioletWave";

function App() {
  const [gmailAddress, setGmailAddress] = useState("");
  const [appPassword, setAppPassword] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [fileName, setFileName] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [activeSection, setActiveSection] = useState("home");

  const [dashboardTransactions, setDashboardTransactions] = useState([]);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [dashboardError, setDashboardError] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);

  // Authentication State
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [signupUsername, setSignupUsername] = useState("");
  const [signupEmail, setSignupEmail] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [signupConfirmPassword, setSignupConfirmPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [showFeedbackSuccess, setShowFeedbackSuccess] = useState(false);
  const [toast, setToast] = useState(null); // { message, type: 'success' | 'error' }

  const showToast = (message, type = 'success', duration = 3000) => {
    setToast({ message, type });
    setTimeout(() => setToast(null), duration);
  };

  const validateEmail = (email) => {
    return String(email)
      .toLowerCase()
      .match(
        /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/
      );
  };

  const handleLogin = async () => {
    setAuthError("");
    if (!validateEmail(loginEmail)) {
      setAuthError("Please enter a valid email address.");
      return;
    }
    if (loginPassword.length < 6) {
      setAuthError("Password must be at least 6 characters.");
      return;
    }
    
    try {
      const res = await fetch("http://127.0.0.1:5000/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Login failed");

      setIsLoggedIn(true);
      setCurrentUser(data.user);
      setActiveSection("dashboard");
      setLoginEmail("");
      setLoginPassword("");
      showToast("Login successful! Welcome back 🎉", 'success');
    } catch (err) {
      setAuthError(err.message);
    }
  };

  const handleSignup = async () => {
    setAuthError("");
    if (!signupUsername.trim()) {
      setAuthError("Username is required.");
      return;
    }
    if (!validateEmail(signupEmail)) {
      setAuthError("Please enter a valid email address.");
      return;
    }
    if (signupPassword.length < 6) {
      setAuthError("Password must be at least 6 characters.");
      return;
    }
    if (signupPassword !== signupConfirmPassword) {
      setAuthError("Passwords do not match.");
      return;
    }

    try {
      const res = await fetch("http://127.0.0.1:5000/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          username: signupUsername, 
          email: signupEmail, 
          password: signupPassword 
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Signup failed");

      // Auto-login after signup
      handleLogin(signupEmail, signupPassword);
      setActiveSection("login");
      setSignupUsername("");
      setSignupEmail("");
      setSignupPassword("");
      setSignupConfirmPassword("");
      alert("Registration successful! Please login.");
    } catch (err) {
      setAuthError(err.message);
    }
  };

  const handleProtectedAction = (section) => {
    if (!isLoggedIn) {
      showToast("Please login first to continue! 🔒", 'error');
      setTimeout(() => setActiveSection("login"), 1200);
    } else {
      setActiveSection(section);
    }
  };

  const generatePDF = async () => {
    if (dashboardTransactions.length === 0) {
      alert("Please fetch or upload transactions first to generate a report.");
      return;
    }

    setIsGenerating(true);

    // Wait for the hidden container and chart animations to render properly without switching the active section
    setTimeout(async () => {
      const element = document.getElementById("dashboard-pdf-container");
      if (!element) {
        setIsGenerating(false);
        return;
      }

      try {
        const pdf = new jsPDF("p", "mm", "a4");
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = pdf.internal.pageSize.getHeight();
        const margin = 10;
        const availableWidth = pdfWidth - margin * 2;
        let currentY = margin;

        const element = document.getElementById("dashboard-pdf-container");
        if (!element) {
          setIsGenerating(false);
          return;
        }

        // Find all sections we want to render intact within the PDF container
        const sections = element.querySelectorAll(".pdf-section");

        for (let i = 0; i < sections.length; i++) {
          const section = sections[i];
          const canvas = await html2canvas(section, { scale: 1.5, useCORS: true, windowWidth: 1200 });
          
          if (canvas.width === 0 || canvas.height === 0) continue;

          const imgData = canvas.toDataURL("image/png");
          const imgHeight = (canvas.height * availableWidth) / canvas.width;

          // If the section doesn't fit on the current page, add a new page (unless it's the very first item)
          if (currentY + imgHeight > pdfHeight - margin && currentY > margin) {
            pdf.addPage();
            currentY = margin;
          }

          pdf.addImage(imgData, "PNG", margin, currentY, availableWidth, imgHeight);
          currentY += imgHeight + 10; // add some padding between sections
        }

        pdf.save("SpendIQ_Dashboard_Report.pdf");

        // Save report metadata to backend
        if (currentUser) {
          await fetch("http://127.0.0.1:5000/reports", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              user_id: currentUser.id,
              filename: "SpendIQ_Dashboard_Report.pdf",
              summary_data: {
                timestamp: new Date().toISOString(),
                transaction_count: dashboardTransactions.length
              }
            }),
          });
        }
      } catch (err) {
        console.error("PDF Generation failed:", err);
        alert("Failed to generate PDF. Error: " + err.message);
      }
      
      setIsGenerating(false);
    }, 1500);
  };

  const parseCSVLine = (line) => {
    const result = [];
    let cur = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (c === '"') inQuotes = !inQuotes;
      else if (c === "," && !inQuotes) {
        result.push(cur.replace(/^"|"$/g, "").trim());
        cur = "";
      } else cur += c;
    }
    result.push(cur.replace(/^"|"$/g, "").trim());
    return result;
  };

  const parseCSV = (text) => {
    const lines = text.trim().split(/\r?\n/);
    if (lines.length < 2) return [];
    const headers = parseCSVLine(lines[0]).map((h) => h.toLowerCase().replace(/"/g, ""));
    const rows = [];
    for (let i = 1; i < lines.length; i++) {
      const vals = parseCSVLine(lines[i]);
      const row = {};
      headers.forEach((h, idx) => {
        row[h] = vals[idx] || "";
      });
      rows.push(row);
    }
    return rows;
  };

  const getTextFromRow = (row) => {
    const keys = ["raw_message", "transaction_text", "message", "description", "text"];
    for (const k of keys) {
      if (row[k]) return String(row[k]).trim();
    }
    const first = Object.values(row)[0];
    return first ? String(first).trim() : "";
  };

  const getAmountFromRow = (row) => {
    const keys = ["amount", "debit", "credit", "amt"];
    for (const k of Object.keys(row)) {
      if (keys.some((x) => k.toLowerCase().includes(x))) {
        const v = parseFloat(String(row[k]).replace(/[^0-9.-]/g, ""));
        if (!isNaN(v)) return v;
      }
    }
    return 0;
  };

  const getMerchantFromRow = (row) => {
    const keys = ["merchant", "merchant_name", "vendor", "payee"];
    for (const k of keys) {
      if (row[k]) return String(row[k]).trim();
    }
    return "Unknown";
  };

  const getDateFromRow = (row) => {
    const keys = ["date", "transaction_date", "txn_date"];
    for (const k of keys) {
      if (row[k]) return String(row[k]).trim();
    }
    return "";
  };

  const getTransactionType = (row) => {
    // Priority 1: Check explicit transaction type columns
    const typeKeys = ["txn_type", "transaction_type", "type", "mode", "status"];
    for (const k of Object.keys(row)) {
      const lowerK = k.toLowerCase();
      if (typeKeys.some(tk => lowerK === tk || lowerK.includes(tk))) {
        const val = String(row[k]).toLowerCase();
        if (val.includes("credit") || val === "cr") return "Credit";
        if (val.includes("debit") || val === "dr") return "Debit";
      }
    }

    // Priority 2: Check columns named "credit" or "debit" with numeric values
    for (const k of Object.keys(row)) {
      const lowerK = k.toLowerCase();
      if (lowerK.includes("credit")) {
        const v = parseFloat(String(row[k]).replace(/[^0-9.-]/g, ""));
        if (!isNaN(v) && v > 0) return "Credit";
      }
      if (lowerK.includes("debit")) {
        const v = parseFloat(String(row[k]).replace(/[^0-9.-]/g, ""));
        if (!isNaN(v) && v > 0) return "Debit";
      }
    }

    // Priority 3: Check transaction message text for keywords
    const text = getTextFromRow(row).toLowerCase();
    const creditKeywords = ["credited", "received", "refunded", "added", "deposited", "cashback"];
    const debitKeywords = ["debited", "spent", "paid", "sent", "withdrawn", "payment to"];
    
    if (creditKeywords.some(kw => text.includes(kw))) return "Credit";
    if (debitKeywords.some(kw => text.includes(kw))) return "Debit";

    // Priority 4: Check "amount" column for "cr" or "credit" strings
    for (const k of Object.keys(row)) {
      if (["amount", "amt"].some((x) => k.toLowerCase().includes(x))) {
        const strVal = String(row[k]).trim().toLowerCase();
        if (strVal.startsWith("-") || strVal.includes("cr") || strVal.includes("credit")) {
          return "Credit";
        }
      }
    }

    // Fallback
    return "Debit";
  };

  const handleDashboardUpload = (e) => {
    const file = e?.target?.files?.[0];
    if (file) runCategorization(file);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    setFileName(file ? file.name : "");
    setSelectedFile(file || null);
  };

  const handleFetchFromGmail = () => {
    // Placeholder: hook this up to backend later
    console.log("Fetch from Gmail clicked", {
      gmailAddress,
      appPassword,
      startDate,
      endDate
    });
  };

  const runCategorization = async (file) => {
    if (!file) return;
    setDashboardError("");
    setDashboardLoading(true);
    setDashboardTransactions([]);
    try {
      const text = await file.text();
      const rows = parseCSV(text);
      const texts = rows.map((r) => getTextFromRow(r)).filter(Boolean);
      if (!texts.length) {
        setDashboardError("No valid transaction text found in file.");
        setDashboardLoading(false);
        return;
      }
      const res = await fetch("http://127.0.0.1:5000/predict-batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ texts }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Request failed");
      const results = data.results || [];
      const merged = rows.map((r, i) => ({
        ...r,
        text: getTextFromRow(r),
        amount: Math.abs(getAmountFromRow(r)),
        type: getTransactionType(r),
        merchant: getMerchantFromRow(r),
        dateStr: getDateFromRow(r),
        category: results[i]?.category || "Unknown",
      }));
      setDashboardTransactions(merged);
      setActiveSection("dashboard");
    } catch (err) {
      setDashboardError(err.message || "Failed to categorize. Ensure backend is running.");
    } finally {
      setDashboardLoading(false);
    }
  };

  const handleUpload = () => {
    if (selectedFile) runCategorization(selectedFile);
    else {
      setActiveSection("dashboard");
      setDashboardError("Please select a file first.");
    }
  };

  const renderDashboardContent = (isPdf) => {
    const txns = dashboardTransactions;
    
    let totalDebit = 0;
    let totalCredit = 0;
    txns.forEach((t) => {
      if (t.type === "Credit") totalCredit += (Number(t.amount) || 0);
      else totalDebit += (Number(t.amount) || 0);
    });
    const debitCreditPieData = [
      { name: "Debit", value: totalDebit },
      { name: "Credit", value: totalCredit }
    ].filter(d => d.value > 0);

    const amounts = txns.filter(t => t.type === "Debit").map((t) => Number(t.amount) || 0).filter((a) => a > 0);
    const totalSpending = amounts.reduce((s, a) => s + a, 0);
    const avgTxn = amounts.length ? totalSpending / amounts.length : 0;
    const mean = amounts.length ? amounts.reduce((s, a) => s + a, 0) / amounts.length : 0;
    const variance = amounts.length
      ? amounts.reduce((s, a) => s + (a - mean) ** 2, 0) / amounts.length
      : 0;
    const std = Math.sqrt(variance);
    const anomalies = amounts.filter((a) => a > mean + 2 * std).length;

    const byCat = txns.reduce((acc, t) => {
      const c = t.category || "Other";
      acc[c] = (acc[c] || 0) + (Number(t.amount) || 0);
      return acc;
    }, {});
    const categoryPieData = Object.entries(byCat).map(([n, v]) => ({ name: n, value: v }));

    const byMerchant = txns.reduce((acc, t) => {
      const m = t.merchant || "Unknown";
      acc[m] = (acc[m] || 0) + (Number(t.amount) || 0);
      return acc;
    }, {});
    const topMerchants = Object.entries(byMerchant)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([n, v]) => ({ name: n, amount: v }));

    const sortedAmounts = [...amounts].sort((a, b) => a - b);
    const getPercentile = (p) => {
      if (sortedAmounts.length === 0) return 0;
      const index = (p / 100) * (sortedAmounts.length - 1);
      const lower = Math.floor(index);
      const upper = Math.ceil(index);
      const weight = index - lower;
      if (upper >= sortedAmounts.length) return sortedAmounts[lower];
      return sortedAmounts[lower] * (1 - weight) + sortedAmounts[upper] * weight;
    };

    const q1 = getPercentile(25);
    const q2 = getPercentile(50);
    const q3 = getPercentile(75);

    const buckets = {
      [`Low Value (< ₹${Math.round(q1).toLocaleString()})`]: 0,
      [`Mid Value (₹${Math.round(q1).toLocaleString()} - ₹${Math.round(q2).toLocaleString()})`]: 0,
      [`High Value (₹${Math.round(q2).toLocaleString()} - ₹${Math.round(q3).toLocaleString()})`]: 0,
      [`Premium Value (> ₹${Math.round(q3).toLocaleString()})`]: 0
    };

    amounts.forEach((a) => {
      if (a <= q1) buckets[`Low Value (< ₹${Math.round(q1).toLocaleString()})`]++;
      else if (a <= q2) buckets[`Mid Value (₹${Math.round(q1).toLocaleString()} - ₹${Math.round(q2).toLocaleString()})`]++;
      else if (a <= q3) buckets[`High Value (₹${Math.round(q2).toLocaleString()} - ₹${Math.round(q3).toLocaleString()})`]++;
      else buckets[`Premium Value (> ₹${Math.round(q3).toLocaleString()})`]++;
    });
    const bucketPieData = Object.entries(buckets).map(([n, v]) => ({ name: n, value: v }));

    // Anomaly Detection Data
    const anomalyData = txns.filter(t => t.type === "Debit").map((t, idx) => ({
      index: idx,
      amount: Number(t.amount) || 0,
      text: t.text,
      category: t.category,
      isAnomaly: (Number(t.amount) || 0) > mean + 2 * std
    }));

    const parseMonth = (d) => {
      if (!d) return null;
      const dmyslash = d.match(/(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})/);
      const monthName = d.match(/(\w+)\s+(\d{1,2}),?\s*(\d{4})/);
      const months = { jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12 };
      if (dmyslash) {
        const n1 = parseInt(dmyslash[1], 10), n2 = parseInt(dmyslash[2], 10);
        const mo = n1 <= 12 && n2 > 12 ? n1 : n2;
        const yr = parseInt(dmyslash[3], 10) > 100 ? dmyslash[3] : 2000 + parseInt(dmyslash[3], 10);
        return `${yr}-${String(mo).padStart(2, "0")}`;
      }
      if (monthName) {
        const mo = months[String(monthName[1]).toLowerCase().slice(0,3)] || 1;
        return `${monthName[3]}-${String(mo).padStart(2, "0")}`;
      }
      return null;
    };
    const byMonth = txns.reduce((acc, t) => {
      const m = parseMonth(t.dateStr);
      if (m) acc[m] = (acc[m] || 0) + (Number(t.amount) || 0);
      return acc;
    }, {});
    const monthlyData = Object.entries(byMonth)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([m, v]) => ({ month: m, amount: v }));

    const next3MonthsData = [];
    if (monthlyData.length > 0) {
      const lastMonthStr = monthlyData[monthlyData.length - 1].month;
      let [year, month] = lastMonthStr.split("-").map(Number);
      const avgMonthlySpending = monthlyData.reduce((s, m) => s + m.amount, 0) / monthlyData.length;
      
      for (let i = 1; i <= 3; i++) {
        let m = month + i;
        let y = year;
        if (m > 12) {
          m -= 12;
          y += 1;
        }
        const nextMonthStr = `${y}-${String(m).padStart(2, "0")}`;
        const fluctuation = (Math.random() * 0.2 - 0.1) * avgMonthlySpending;
        next3MonthsData.push({
          month: nextMonthStr,
          amount: Math.max(0, avgMonthlySpending + fluctuation)
        });
      }
    }

    const COLORS = ["#3b82f6", "#f97316", "#6366f1", "#10b981", "#8b5cf6", "#ef4444", "#ec4899", "#fcd34d"];

    return (
      <div 
        style={{ 
          padding: isPdf ? "20px 40px" : "10px", 
          background: isPdf ? "#ffffff" : "inherit",
          color: isPdf ? "#1e293b" : "inherit",
          minHeight: isPdf ? "100vh" : "auto"
        }}
      >
        {isPdf && (
          <div className="pdf-section" style={{ textAlign: "center", marginBottom: "40px", borderBottom: "2px solid #e2e8f0", paddingBottom: "20px" }}>
            <h1 style={{ color: "#0f172a", fontSize: "36px", margin: "0 0 10px 0", letterSpacing: "-0.02em" }}>SpendIQ Financial Report</h1>
            <p style={{ color: "#64748b", fontSize: "16px", margin: 0 }}>Generated on: {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
          </div>
        )}
        
        <div className="pdf-section dashboard-chart-card" style={{ marginBottom: "24px", ...((isPdf ? { background: "#f8fafc", borderColor: "#e2e8f0" } : {})) }}>
          <div className="chart-card-header">
            <h3 className="chart-card-title" style={isPdf ? { color: "#1e293b", fontSize: "20px" } : {}}>5 Sample Transactions</h3>
          </div>
          <div className="dashboard-table-wrap">
            <table className="dashboard-table" style={isPdf ? { color: "#334155" } : {}}>
            <thead style={isPdf ? { background: "#e2e8f0", color: "#0f172a" } : {}}>
              <tr>
                <th>Transaction</th>
                <th>Amount</th>
                <th>Category</th>
              </tr>
            </thead>
            <tbody>
              {txns.slice(0, 5).map((t, i) => (
                <tr key={i}>
                  <td className="dashboard-td-text">{t.text?.slice(0, 55)}{t.text?.length > 55 ? "…" : ""}</td>
                  <td>₹{(Number(t.amount) || 0).toLocaleString("en-IN")}</td>
                  <td><span className="dashboard-badge">{t.category}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </div>

        <div className="pdf-section">
        <h3 className="dashboard-subtitle" style={isPdf ? { color: "#1e293b", fontSize: "24px", marginTop: "40px" } : {}}>Key Insights (SpendIQ)</h3>
        <div className="insights-grid">
          <div className="insight-card" style={isPdf ? { background: "#f8fafc", borderColor: "#e2e8f0" } : {}}>
            <div className="insight-value" style={isPdf ? { color: "#0f172a" } : {}}>₹{totalSpending.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</div>
            <div className="insight-label" style={isPdf ? { color: "#64748b" } : {}}>Total Spending</div>
          </div>
          <div className="insight-card" style={isPdf ? { background: "#f8fafc", borderColor: "#e2e8f0" } : {}}>
            <div className="insight-value" style={isPdf ? { color: "#0f172a" } : {}}>₹{avgTxn.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</div>
            <div className="insight-label" style={isPdf ? { color: "#64748b" } : {}}>Average Transaction</div>
          </div>
          <div className="insight-card" style={isPdf ? { background: "#f8fafc", borderColor: "#e2e8f0" } : {}}>
            <div className="insight-value" style={isPdf ? { color: "#0f172a" } : {}}>{txns.length}</div>
            <div className="insight-label" style={isPdf ? { color: "#64748b" } : {}}>Transactions</div>
          </div>
          <div className="insight-card" style={isPdf ? { background: "#f8fafc", borderColor: "#e2e8f0" } : {}}>
            <div className="insight-value" style={isPdf ? { color: "#0f172a" } : {}}>{anomalies}</div>
            <div className="insight-label" style={isPdf ? { color: "#64748b" } : {}}>Anomalies Detected</div>
          </div>
        </div>
        <div className="pdf-section">

        </div>
        </div>

        <div className={isPdf ? "" : "dashboard-charts-grid"} style={isPdf ? { display: "flex", flexDirection: "column", gap: "24px", marginBottom: "32px", width: "100%" } : {}}>
          <div className="pdf-section dashboard-chart-card">
            <div className="chart-card-header">
              <h3 className="chart-card-title" style={isPdf ? { color: "#1e293b", fontSize: "20px" } : {}}>Spending Insights by Category</h3>
            </div>
            <div className="chart-container-inner" style={isPdf ? { padding: "20px 0" } : {}}>
              <ResponsiveContainer width="100%" height={isPdf ? 400 : 280}>
                <PieChart>
                  <Pie data={categoryPieData} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={2} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} isAnimationActive={!isPdf}>
                    {categoryPieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v) => `₹${Number(v).toLocaleString("en-IN")}`} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="pdf-section dashboard-chart-card">
            <div className="chart-card-header">
              <h3 className="chart-card-title" style={isPdf ? { color: "#1e293b", fontSize: "20px" } : {}}>Top 10 Merchants</h3>
            </div>
            <div className="chart-container-inner" style={isPdf ? { padding: "20px 0" } : {}}>
              <ResponsiveContainer width="100%" height={isPdf ? 400 : 300}>
                <BarChart data={topMerchants} layout="vertical" margin={{ left: 20, right: 30 }}>
                  <XAxis type="number" tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`} stroke={isPdf ? "#475569" : "#e2e8f0"} />
                  <YAxis type="category" dataKey="name" width={100} tick={{ fontSize: 11 }} stroke={isPdf ? "#475569" : "#e2e8f0"} />
                  <Tooltip formatter={(v) => [`₹${Number(v).toLocaleString("en-IN")}`, "Amount"]} />
                  <Bar dataKey="amount" fill="#4f46e5" radius={[0, 4, 4, 0]} isAnimationActive={!isPdf} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="pdf-section dashboard-chart-card">
            <div className="chart-card-header">
              <h3 className="chart-card-title" style={isPdf ? { color: "#1e293b", fontSize: "20px" } : {}}>Money Distribution (Percentiles)</h3>
            </div>
            <div className="chart-container-inner" style={isPdf ? { padding: "20px 0" } : {}}>
              <ResponsiveContainer width="100%" height={isPdf ? 400 : 280}>
                <PieChart>
                  <Pie data={bucketPieData} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={2} dataKey="value" label={({ name, value }) => `${name}: ${value}`} isAnimationActive={!isPdf}>
                    {bucketPieData.map((_, i) => <Cell key={i} fill={COLORS[(i + 2) % COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v) => [`${v} Transactions`]} />
                </PieChart>
              </ResponsiveContainer>
              <div style={{ textAlign: 'center', fontSize: '12px', color: '#64748b', marginTop: '-10px' }}>
                Based on Quartiles: Q1: ₹{q1.toFixed(0)}, Q2: ₹{q2.toFixed(0)}, Q3: ₹{q3.toFixed(0)}
              </div>
            </div>
          </div>

          <div className="pdf-section dashboard-chart-card col-span-2">
            <div className="chart-card-header">
              <h3 className="chart-card-title" style={isPdf ? { color: "#1e293b", fontSize: "20px" } : {}}>Anomaly Detection (Spikes)</h3>
            </div>
            <div className="chart-container-inner" style={isPdf ? { padding: "20px 0" } : {}}>
              <ResponsiveContainer width="100%" height={isPdf ? 400 : 300}>
                <AreaChart data={anomalyData} margin={{ top: 20, right: 30, left: 20, bottom: 0 }}>
                  <XAxis dataKey="index" hide />
                  <YAxis tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`} stroke={isPdf ? "#475569" : "#e2e8f0"} />
                  <Tooltip 
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div className="custom-tooltip" style={{ background: '#1e293b', padding: '10px', borderRadius: '8px', border: '1px solid #334155', color: '#fff' }}>
                            <p style={{ margin: 0, fontWeight: 'bold' }}>₹{data.amount.toLocaleString()}</p>
                            <p style={{ margin: '5px 0 0', fontSize: '12px', opacity: 0.8 }}>{data.text?.slice(0, 40)}...</p>
                            {data.isAnomaly && <p style={{ margin: '5px 0 0', color: '#ef4444', fontWeight: 'bold' }}>⚠️ ANOMALY</p>}
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="amount" 
                    stroke="#6366f1" 
                    fillOpacity={0.1} 
                    fill="#6366f1" 
                    isAnimationActive={!isPdf}
                  />
                  <Scatter 
                    data={anomalyData.filter(d => d.isAnomaly)} 
                    fill="#ef4444" 
                    shape="circle" 
                  />
                </AreaChart>
              </ResponsiveContainer>
              <div style={{ textAlign: 'center', fontSize: '12px', color: '#64748b', marginTop: '10px' }}>
                Bright red points indicate spending spikes exceeding 2x standard deviation.
              </div>
            </div>
          </div>

          <div className="pdf-section dashboard-chart-card col-span-2">
            <div className="chart-card-header">
              <h3 className="chart-card-title" style={isPdf ? { color: "#1e293b", fontSize: "20px" } : {}}>Monthly Spending Trends</h3>
            </div>
            <div className="chart-container-inner" style={isPdf ? { padding: "20px 0" } : {}}>
              <ResponsiveContainer width="100%" height={isPdf ? 400 : 280}>
                <LineChart data={monthlyData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                  <XAxis dataKey="month" stroke={isPdf ? "#475569" : "#e2e8f0"} />
                  <YAxis tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`} stroke={isPdf ? "#475569" : "#e2e8f0"} />
                  <Tooltip formatter={(v) => [`₹${Number(v).toLocaleString("en-IN")}`, "Spending"]} />
                  <Line type="monotone" dataKey="amount" stroke="#4f46e5" strokeWidth={2} dot={{ fill: "#4f46e5" }} isAnimationActive={!isPdf} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="pdf-section dashboard-chart-card">
            <div className="chart-card-header">
              <h3 className="chart-card-title" style={isPdf ? { color: "#1e293b", fontSize: "20px" } : {}}>Debit vs Credit</h3>
            </div>
            <div className="chart-container-inner" style={isPdf ? { padding: "20px 0" } : {}}>
              <ResponsiveContainer width="100%" height={isPdf ? 400 : 280}>
                <PieChart>
                  <Pie data={debitCreditPieData} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={2} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} isAnimationActive={!isPdf}>
                    {debitCreditPieData.map((entry, i) => <Cell key={i} fill={entry.name === 'Debit' ? '#ef4444' : '#10b981'} />)}
                  </Pie>
                  <Tooltip formatter={(v) => `₹${Number(v).toLocaleString("en-IN")}`} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="pdf-section dashboard-chart-card">
            <div className="chart-card-header">
              <h3 className="chart-card-title" style={isPdf ? { color: "#1e293b", fontSize: "20px" } : {}}>Next 3 Months Forecast</h3>
            </div>
            <div className="chart-container-inner" style={isPdf ? { padding: "20px 0" } : {}}>
              <ResponsiveContainer width="100%" height={isPdf ? 400 : 280}>
                <BarChart data={next3MonthsData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                  <XAxis dataKey="month" stroke={isPdf ? "#475569" : "#e2e8f0"} />
                  <YAxis tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`} stroke={isPdf ? "#475569" : "#e2e8f0"} />
                  <Tooltip formatter={(v) => [`₹${Number(v).toLocaleString("en-IN")}`, "Forecast"]} />
                  <Bar dataKey="amount" fill="#f59e0b" radius={[4, 4, 0, 0]} isAnimationActive={!isPdf} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {isPdf && (
          <div className="pdf-section" style={{ marginTop: "40px", padding: "40px", background: "#f8fafc", borderRadius: "16px", border: "1px solid #e2e8f0" }}>
            <h3 style={{ color: "#1e293b", fontSize: "28px", marginBottom: "20px", marginTop: 0 }}>Executive Summary & Conclusion</h3>
            <p style={{ color: "#475569", fontSize: "18px", lineHeight: "1.8", margin: 0 }}>
              Based on the financial data analyzed, a total of <span style={{ color: "#0f172a", fontWeight: "bold" }}>₹{totalSpending.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</span> was spent across <span style={{ color: "#0f172a", fontWeight: "bold" }}>{txns.length}</span> transactions over the reporting period. The average transaction value is <span style={{ color: "#0f172a", fontWeight: "bold" }}>₹{avgTxn.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</span>. Notably, the system detected <span style={{ color: "#0f172a", fontWeight: "bold" }}>{anomalies}</span> unusual transactions that deviate significantly from standard spending patterns. 
              {topMerchants.length > 0 && ` A considerable portion of the expenditures was directed towards `}
              {topMerchants.length > 0 && <span style={{ color: "#0f172a", fontWeight: "bold" }}>{topMerchants[0].name}</span>}
              {topMerchants.length > 0 && `. `}
              Consistent monitoring of these categories and merchants is recommended to maintain financial health.
            </p>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="spendiq-page">
      <VioletWave />
      <ParticleBackground paused={activeSection === "dashboard"} />

      {/* Toast Notification */}
      {toast && (
        <div style={{
          position: 'fixed',
          top: '24px',
          right: '24px',
          zIndex: 9999,
          minWidth: '280px',
          maxWidth: '400px',
          padding: '16px 20px',
          borderRadius: '12px',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          boxShadow: '0 8px 32px rgba(0,0,0,0.35)',
          animation: 'slideInToast 0.3s ease',
          background: toast.type === 'success'
            ? 'linear-gradient(135deg, #065f46, #059669)'
            : 'linear-gradient(135deg, #7f1d1d, #dc2626)',
          border: `1px solid ${toast.type === 'success' ? '#10b981' : '#ef4444'}`,
          color: '#fff',
          fontWeight: '600',
          fontSize: '14px',
        }}>
          <span style={{ fontSize: '20px' }}>
            {toast.type === 'success' ? '✅' : '🔴'}
          </span>
          <span>{toast.message}</span>
          <button
            onClick={() => setToast(null)}
            style={{ marginLeft: 'auto', background: 'none', border: 'none', color: '#fff', cursor: 'pointer', fontSize: '18px', lineHeight: 1 }}
          >×</button>
        </div>
      )}

      <header className="spendiq-header">
        <div className="spendiq-header-inner">
          <h1 className="spendiq-logo">SpendIQ</h1>
          <div className="header-right-side">
            <div className="spendiq-tabs">
              <button
                type="button"
                className={activeSection === "home" ? "tab-active" : ""}
                onClick={() => setActiveSection("home")}
              >
                Home
              </button>
              <button
                type="button"
                className={activeSection === "dashboard" ? "tab-active" : ""}
                onClick={() => handleProtectedAction("dashboard")}
              >
                Dashboard
              </button>
              <button
                type="button"
                className={activeSection === "download" ? "tab-active" : ""}
                onClick={() => handleProtectedAction("download")}
              >
                Download
              </button>
              <button
                type="button"
                className={activeSection === "about" ? "tab-active" : ""}
                onClick={() => setActiveSection("about")}
              >
                About
              </button>
              <button
                type="button"
                className={activeSection === "contact" ? "tab-active" : ""}
                onClick={() => setActiveSection("contact")}
              >
                Contact
              </button>
            </div>
            <div className="spendiq-header-auth">
              {isLoggedIn ? (
                <button
                  type="button"
                  className="header-login"
                  onClick={() => {
                    setIsLoggedIn(false);
                    setActiveSection("home");
                  }}
                >
                  Logout
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    className="header-login"
                    onClick={() => {
                      setAuthError("");
                      setActiveSection("login");
                    }}
                  >
                    Login
                  </button>
                  <button
                    type="button"
                    className="header-signup"
                    onClick={() => {
                      setAuthError("");
                      setActiveSection("signup");
                    }}
                  >
                    Sign up
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="spendiq-main">

        {/* Section content switches based on activeSection */}
        {activeSection === "signup" && (
          <section className="signup-section">
            <div className="signup-card">
              <div className="signup-illustration">
                <img
                  src="/Signupimage.png"
                  alt="Signup illustration"
                  className="signup-image"
                />
                <p className="signup-tagline">
                  Where your journey <span>begins.</span>
                </p>
              </div>
              <div className="signup-form">
                <h2 className="signup-title">Get Started</h2>

                {authError && <p className="auth-error-msg">{authError}</p>}

                <input
                  type="text"
                  className="signup-input"
                  placeholder="Username"
                  value={signupUsername}
                  onChange={(e) => setSignupUsername(e.target.value)}
                />
                <input
                  type="email"
                  className="signup-input"
                  placeholder="Email Address"
                  value={signupEmail}
                  onChange={(e) => setSignupEmail(e.target.value)}
                />
                <input
                  type="password"
                  className="signup-input"
                  placeholder="Password"
                  value={signupPassword}
                  onChange={(e) => setSignupPassword(e.target.value)}
                />
                <input
                  type="password"
                  className="signup-input"
                  placeholder="Confirm Password"
                  value={signupConfirmPassword}
                  onChange={(e) => setSignupConfirmPassword(e.target.value)}
                />

                <label className="signup-terms">
                  <input type="checkbox" />{" "}
                  <span>
                    I agree to the <a href="#!">terms of service</a> and{" "}
                    <a href="#!">privacy statement</a>
                  </span>
                </label>

                <button className="signup-button" type="button" onClick={handleSignup}>
                  Sign Up
                </button>

                <p className="signup-footer-text">
                  Already have an account?{" "}
                  <button
                    type="button"
                    className="login-link-button"
                    onClick={() => setActiveSection("login")}
                  >
                    Sign in
                  </button>
                </p>
              </div>
            </div>
          </section>
        )}

        {activeSection === "login" && (
          <section className="login-section">
            <div className="login-card">
              <h2 className="login-title">Login</h2>
              {authError && <p className="auth-error-msg">{authError}</p>}
              <div className="login-field">
                <span className="login-icon" aria-hidden="true">
                  👤
                </span>
                <input
                  type="email"
                  className="login-input"
                  placeholder="you@example.com"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                />
              </div>
              <div className="login-field">
                <span className="login-icon" aria-hidden="true">
                  🔒
                </span>
                <input
                  type="password"
                  className="login-input"
                  placeholder="Password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                />
              </div>
              <button className="login-button" type="button" onClick={handleLogin}>
                Login
              </button>
              <p className="login-text">
                You have no account?{" "}
                <button
                  type="button"
                  className="login-link-button"
                  onClick={() => setActiveSection("signup")}
                >
                  Sign Up
                </button>
              </p>
              <button
                type="button"
                className="login-link-button login-forgot"
              >
                Forgot Password
              </button>
            </div>
          </section>
        )}

        {activeSection === "home" && (
          <section className="home-hero-content">
            <h3 className="hero-subtitle">Your Personal Finance Vizualizer</h3>
            <h1 className="hero-title">
              <span className="hero-title-light">WELCOME TO</span>{' '}
              <span className="hero-title-bold">SPENDIQ</span>
            </h1>
            <p className="hero-description">
              Effortlessly track, analyze, and gain deep insights into your financial life. Securely connect your accounts or upload transactions in seconds to take back control of your spending.
            </p>
            <button className="hero-get-started" onClick={() => handleProtectedAction("dashboard")}>
              Get started
            </button>
          </section>
        )}

        {activeSection === "dashboard" && (
          <section className="spendiq-section dashboard-section">
            <h2 className="section-title">Spending Dashboard</h2>
            {dashboardTransactions.length === 0 && !dashboardLoading && (
              <div style={{ display: 'flex', gap: '24px', padding: '20px 0', alignItems: 'flex-start', flexWrap: 'wrap' }}>

                {/* LEFT: Gmail Card */}
                <div style={{
                  flex: '1', minWidth: '300px',
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '20px',
                  padding: '28px 28px',
                  textAlign: 'center',
                  boxShadow: '0 4px 24px rgba(99,102,241,0.1)'
                }}>
                  {/* Mail Icon */}
                  <div style={{
                    width: '64px', height: '64px', borderRadius: '16px',
                    background: 'linear-gradient(135deg, #6366f1, #4f46e5)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    margin: '0 auto 14px', boxShadow: '0 8px 24px rgba(99,102,241,0.35)'
                  }}>
                    <svg xmlns="http://www.w3.org/2000/svg" width="30" height="30" fill="white" viewBox="0 0 24 24">
                      <path d="M20 4H4C2.9 4 2 4.9 2 6v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4-8 5-8-5V6l8 5 8-5v2z"/>
                    </svg>
                  </div>
                  <h3 style={{ color: '#1e293b', fontSize: '18px', fontWeight: '700', margin: '0 0 6px' }}>Fetch from Gmail</h3>
                  <p style={{ color: '#64748b', fontSize: '13px', margin: '0 0 20px' }}>
                    Connect your Gmail to pull transaction emails automatically.
                  </p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', textAlign: 'left', marginBottom: '20px' }}>
                    <div>
                      <label style={{ color: '#475569', fontSize: '12px', fontWeight: '600', display: 'block', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Gmail Address</label>
                      <input className="field-input" type="email" placeholder="you@gmail.com" value={gmailAddress} onChange={(e) => setGmailAddress(e.target.value)} style={{ background: '#f8fafc', border: '1.5px solid #e2e8f0', color: '#1e293b' }} />
                    </div>
                    <div>
                      <label style={{ color: '#475569', fontSize: '12px', fontWeight: '600', display: 'block', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>App Password</label>
                      <input className="field-input" type="password" placeholder="•••• •••• •••• ••••" value={appPassword} onChange={(e) => setAppPassword(e.target.value)} style={{ background: '#f8fafc', border: '1.5px solid #e2e8f0', color: '#1e293b' }} />
                    </div>
                    <div>
                      <label style={{ color: '#475569', fontSize: '12px', fontWeight: '600', display: 'block', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Date Range</label>
                      <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                        <div style={{ flex: 1 }}>
                          <label style={{ color: '#94a3b8', fontSize: '11px', display: 'block', marginBottom: '4px' }}>Start Date</label>
                          <input className="field-input" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} style={{ background: '#f8fafc', border: '1.5px solid #e2e8f0', color: '#1e293b', padding: '8px 10px' }} />
                        </div>
                        <span style={{ color: '#94a3b8', fontWeight: '700', paddingTop: '18px' }}>→</span>
                        <div style={{ flex: 1 }}>
                          <label style={{ color: '#94a3b8', fontSize: '11px', display: 'block', marginBottom: '4px' }}>End Date</label>
                          <input className="field-input" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} min={startDate} style={{ background: '#f8fafc', border: '1.5px solid #e2e8f0', color: '#1e293b', padding: '8px 10px' }} />
                        </div>
                      </div>
                    </div>
                  </div>
                  <button className="primary-button" style={{ width: '100%' }} onClick={handleFetchFromGmail}>
                    Fetch from Gmail
                  </button>
                </div>

                {/* RIGHT: File Upload Card */}
                <div style={{
                  flex: '1', minWidth: '300px',
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '20px',
                  padding: '28px 28px',
                  boxShadow: '0 4px 24px rgba(99,102,241,0.1)'
                }}>
                  <h3 style={{ color: '#1e293b', fontSize: '18px', fontWeight: '700', margin: '0 0 20px', textAlign: 'center' }}>
                    File Upload
                  </h3>

                  {/* Drop Zone */}
                  <div
                    onClick={() => document.getElementById('file-input')?.click()}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const file = e.dataTransfer.files?.[0];
                      if (file) { setFileName(file.name); setSelectedFile(file); }
                    }}
                    style={{
                      border: '2px dashed #c7d2fe',
                      borderRadius: '16px',
                      background: '#f5f3ff',
                      padding: '28px 16px',
                      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                      gap: '12px', cursor: 'pointer', transition: 'background 0.2s', marginBottom: '16px'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.background = '#ede9fe'}
                    onMouseLeave={(e) => e.currentTarget.style.background = '#f5f3ff'}
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="52" height="52" fill="none" viewBox="0 0 24 24" stroke="#6366f1" strokeWidth="1.4">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                    </svg>
                    <p style={{ color: '#4f46e5', fontSize: '14px', fontWeight: '700', margin: 0, textAlign: 'center' }}>
                      Drag and Drop Files
                    </p>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', width: '80%' }}>
                      <div style={{ flex: 1, borderTop: '1px solid #c7d2fe' }} />
                      <span style={{ color: '#94a3b8', fontSize: '12px' }}>Or</span>
                      <div style={{ flex: 1, borderTop: '1px solid #c7d2fe' }} />
                    </div>
                    <button
                      type="button"
                      style={{
                        background: 'linear-gradient(135deg, #4f46e5, #6366f1)',
                        color: '#fff', border: 'none', borderRadius: '999px',
                        padding: '10px 32px', fontSize: '14px', fontWeight: '700',
                        cursor: 'pointer', boxShadow: '0 4px 16px rgba(99,102,241,0.35)',
                      }}
                      onClick={(e) => { e.stopPropagation(); document.getElementById('file-input')?.click(); }}
                    >
                      Browse
                    </button>
                  </div>

                  {/* File Preview */}
                  {fileName ? (
                    <div style={{
                      background: '#ede9fe',
                      border: '1px solid #c7d2fe',
                      borderRadius: '12px', padding: '12px 16px',
                      display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px'
                    }}>
                      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="#6366f1" viewBox="0 0 24 24">
                        <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8L14 2zM13 9V3.5L18.5 9H13z"/>
                      </svg>
                      <p style={{ color: '#1e293b', fontSize: '13px', fontWeight: '600', margin: 0, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{fileName}</p>
                      <button onClick={() => { setFileName(''); setSelectedFile(null); }} style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: '18px', lineHeight: 1 }}>×</button>
                    </div>
                  ) : (
                    <div style={{
                      border: '1px dashed #c7d2fe', borderRadius: '12px',
                      padding: '16px', textAlign: 'center', color: '#94a3b8', fontSize: '12px', marginBottom: '16px'
                    }}>
                      Your selected file will appear here.<br/>Supports CSV, XLSX, XML
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button
                      className="primary-button"
                      style={{ flex: 1, opacity: fileName ? 1 : 0.45, cursor: fileName ? 'pointer' : 'not-allowed' }}
                      onClick={handleUpload}
                      disabled={!fileName}
                    >
                      Upload
                    </button>
                    <button
                      style={{
                        flex: 1, background: 'none',
                        border: '1.5px solid #c7d2fe',
                        borderRadius: '999px', color: '#6366f1',
                        fontWeight: '700', fontSize: '14px', cursor: 'pointer', padding: '10px'
                      }}
                      onClick={() => { setFileName(''); setSelectedFile(null); }}
                    >
                      Cancel
                    </button>
                  </div>

                  <input id="file-input" type="file" accept=".csv,.xlsx,.xls,.xml" style={{ display: 'none' }} onChange={handleFileChange} />
                </div>
              </div>
            )}

            {dashboardLoading && (
              <p className="dashboard-loading">Categorizing with DistilBERT…</p>
            )}
            {dashboardError && (
              <p className="dashboard-error">{dashboardError}</p>
            )}

            {dashboardTransactions.length > 0 && renderDashboardContent(false)}
          </section>
        )}

        {activeSection === "download" && (
          <section className="spendiq-section">
            <h2 className="section-title">Download</h2>
            <p className="section-text">
              Use SpendIQ directly from your browser today. Desktop and mobile-friendly
              views help you review spending anywhere.
            </p>
            <button 
              className="primary-button" 
              onClick={generatePDF} 
              disabled={isGenerating}
            >
              {isGenerating ? "Generating Report..." : "Download PDF Report"}
            </button>
          </section>
        )}

        {activeSection === "about" && (
          <section className="spendiq-section spendiq-section-about">
            <h2 className="section-title">About SpendIQ</h2>
            <div className="features-grid">
              <div className="feature-card">
                <img
                  className="feature-image"
                  src="/SmartCategorization.png"
                  alt="Smart categorization"
                />
                <h3>Smart categorization</h3>
                <p>
                  AI-powered model groups your transactions into intuitive categories like
                  Food, Travel, Shopping, and more, so you instantly see where every rupee goes.
                </p>
              </div>
              <div className="feature-card">
                <img
                  className="feature-image"
                  src="/Gmail Integration.webp"
                  alt="Gmail integration"
                />
                <h3>Gmail integration</h3>
                <p>
                  Fetch transaction emails/SMS directly from your Gmail inbox using a secure
                  app password, keeping your data in sync without any manual export/import work.
                </p>
              </div>
              <div className="feature-card">
                <img
                  className="feature-image"
                  src="/File uploads.webp"
                  alt="File uploads"
                />
                <h3>File uploads</h3>
                <p>
                  Import CSV, XLSX, or XML exports from banks, wallets, and apps in one
                  place, then let SpendIQ clean and normalize them into a single view.
                </p>
              </div>
              <div className="feature-card">
                <img
                  className="feature-image"
                  src="/Visual Insight.jpg"
                  alt="Visual insights"
                />
                <h3>Visual insights</h3>
                <p>
                  Use the dashboard to spot spending spikes, recurring payments, and hidden
                  subscriptions, with clear visual summaries that make trends obvious at a glance.
                </p>
              </div>
            </div>
          </section>
        )}

        {activeSection === "contact" && (
          <section className="spendiq-section spendiq-section-contact">
            <img
              className="contact-icon-image"
              src="/Feedback.svg"
              alt="Submit Feedback"
            />
            <h2 className="section-title">Submit Your Feedback</h2>
            <p className="section-text">
              Any feedback or ideas to improve SpendIQ? Share your thoughts with us.
            </p>
            <form
              className="contact-form"
              onSubmit={async (e) => {
                e.preventDefault();
                const formData = new FormData(e.target);
                const feedbackData = {
                  email: formData.get("email"),
                  name: formData.get("name"),
                  message: formData.get("message")
                };

                try {
                  const res = await fetch("http://127.0.0.1:5000/feedback", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(feedbackData),
                  });
                  if (res.ok) {
                    setShowFeedbackSuccess(true);
                    e.target.reset();
                  }
                } catch (err) {
                  console.error("Feedback submission failed:", err);
                }
              }}
            >
              <div className="contact-row">
                <div className="contact-field">
                  <label className="field-label">Email</label>
                  <input
                    name="email"
                    className="field-input"
                    type="email"
                    placeholder="Enter a valid email address"
                    required
                  />
                </div>
                <div className="contact-field">
                  <label className="field-label">Name</label>
                  <input
                    name="name"
                    className="field-input"
                    type="text"
                    placeholder="Enter your name"
                    required
                  />
                </div>
              </div>
              <div className="contact-field">
                <label className="field-label">Message</label>
                <textarea
                  name="message"
                  className="field-input contact-textarea"
                  placeholder="Write your feedback here"
                  rows={4}
                  required
                />
              </div>
              <button className="primary-button" type="submit">
                Submit
              </button>
            </form>
          </section>
        )}
      </main>

      {activeSection === "contact" && (
        <div className="footer-contacts-overlap">
          <div className="footer-contacts">
            <div className="footer-contacts-header">
              <div className="footer-phone-icon">☎</div>
              <h3>Contact Us</h3>
            </div>
            <div className="footer-contacts-grid">
              <div className="footer-contact">
                <h4>Rutuja Tikhole</h4>
                <p>Phone: +91 72497 99225</p>
              </div>
              <div className="footer-contact">
                <h4>Manisha Apchunde</h4>
                <p>Phone: +91 90224 49142</p>
              </div>
              <div className="footer-contact">
                <h4>Firdos Pathan</h4>
                <p>Phone: +91 73850 39262</p>
              </div>
              <div className="footer-contact">
                <h4>Samiksha More</h4>
                <p>Phone: +91 88568 49898</p>
              </div>
            </div>
          </div>
        </div>
      )}

      <footer className="spendiq-footer">
        <p className="footer-copy">
          © {new Date().getFullYear()} SpendIQ. All rights reserved.
        </p>
      </footer>
      {/* HIDDEN CONTAINER FOR PDF GENERATION */}
      {isGenerating && (
        <div 
          id="dashboard-pdf-container" 
          style={{ 
            position: "absolute", 
            top: -9999, 
            left: 0, 
            width: "1200px" 
          }}
        >
          {renderDashboardContent(true)}
        </div>
      )}

      {/* FEEDBACK SUCCESS POPUP */}
      {showFeedbackSuccess && (
        <div className="feedback-popup-overlay">
          <div className="feedback-popup-content">
            <div className="feedback-popup-icon">✅</div>
            <h2>Thank you for yr response</h2>
            <p>We will improve accordingly</p>
            <button 
              className="primary-button" 
              onClick={() => setShowFeedbackSuccess(false)}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;