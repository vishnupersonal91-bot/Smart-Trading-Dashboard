const $ = (id) => document.getElementById(id);
let currentUser = null;
let authMode = "login";
let allTrades = [];
let monthlyChart = null;
let outcomeChart = null;

function setMessage(id, message, isError = false) {
  const el = $(id);
  el.textContent = message;
  el.style.color = isError ? "#ff9aa8" : "";
}
function money(value) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(Number(value || 0));
}
function calculatePL(trade) {
  if (trade.status !== "CLOSED" || trade.exit_price == null) return null;
  const direction = trade.trade_type === "LONG" ? 1 : -1;
  return (Number(trade.exit_price) - Number(trade.entry_price)) *
    Number(trade.quantity) * direction - Number(trade.fees || 0);
}
function setConnected(connected) {
  const el = $("connectionStatus");
  el.classList.toggle("connected", connected);
  el.innerHTML = `<i></i> ${connected ? "Supabase connected" : "Not connected"}`;
}
function setAuthMode(mode) {
  authMode = mode;
  $("showLogin").classList.toggle("active", mode === "login");
  $("showSignup").classList.toggle("active", mode === "signup");
  $("authTitle").textContent = mode === "login" ? "Welcome back" : "Create your account";
  $("authSubtitle").textContent = mode === "login" ? "Log in to view your trading workspace." : "Create an account to start recording trades.";
  $("authSubmit").textContent = mode === "login" ? "Log in" : "Create account";
  $("password").autocomplete = mode === "login" ? "current-password" : "new-password";
  setMessage("authMessage", "");
}
$("showLogin").addEventListener("click", () => setAuthMode("login"));
$("showSignup").addEventListener("click", () => setAuthMode("signup"));

async function showDashboard() {
  $("authSection").hidden = true;
  $("dashboard").hidden = false;
  $("logoutBtn").hidden = false;
  $("userBadge").textContent = (currentUser.email || "U").slice(0, 2).toUpperCase();
  await loadTrades();
}
function showAuth() {
  $("authSection").hidden = false;
  $("dashboard").hidden = true;
  $("logoutBtn").hidden = true;
}
$("authForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!supabaseClient) return setMessage("authMessage", "Add your Supabase URL and publishable key in js/supabase.js first.", true);
  const email = $("email").value.trim();
  const password = $("password").value;
  $("authSubmit").disabled = true;
  try {
    if (authMode === "signup") {
      const { data, error } = await supabaseClient.auth.signUp({ email, password });
      if (error) throw error;
      if (data.session) {
        currentUser = data.user;
        await showDashboard();
      } else {
        setMessage("authMessage", "Account created. Check your email to confirm your address, then log in.");
      }
    } else {
      const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
      if (error) throw error;
      currentUser = data.user;
      await showDashboard();
    }
  } catch (error) {
    setMessage("authMessage", error.message || "Authentication failed.", true);
  } finally {
    $("authSubmit").disabled = false;
  }
});
$("logoutBtn").addEventListener("click", async () => {
  const { error } = await supabaseClient.auth.signOut();
  if (error) return alert(error.message);
  currentUser = null;
  showAuth();
});

$("tradeForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!currentUser) return setMessage("tradeMessage", "Please log in first.", true);
  const symbol = $("symbol").value.trim().toUpperCase();
  const tradeType = $("tradeType").value;
  const quantity = Number($("quantity").value);
  const entryPrice = Number($("entryPrice").value);
  const exitRaw = $("exitPrice").value.trim();
  const exitPrice = exitRaw === "" ? null : Number(exitRaw);
  const fees = Number($("fees").value);
  if (!symbol || !Number.isFinite(quantity) || quantity <= 0 ||
      !Number.isFinite(entryPrice) || entryPrice <= 0 ||
      (exitPrice !== null && (!Number.isFinite(exitPrice) || exitPrice <= 0)) ||
      !Number.isFinite(fees) || fees < 0) {
    return setMessage("tradeMessage", "Enter valid symbol, quantity, prices and fees.", true);
  }
  const trade = {
    user_id: currentUser.id, symbol, trade_type: tradeType, quantity,
    entry_price: entryPrice, exit_price: exitPrice, fees,
    status: exitPrice === null ? "OPEN" : "CLOSED",
    closed_at: exitPrice === null ? null : new Date().toISOString()
  };
  const button = event.submitter;
  button.disabled = true;
  try {
    const { error } = await supabaseClient.from("trades").insert(trade);
    if (error) throw error;
    $("tradeForm").reset();
    $("fees").value = "0";
    setMessage("tradeMessage", "Trade saved successfully.");
    await loadTrades();
  } catch (error) {
    setMessage("tradeMessage", error.message || "Could not save trade.", true);
  } finally {
    button.disabled = false;
  }
});

async function loadTrades() {
  const { data, error } = await supabaseClient.from("trades")
    .select("*").order("created_at", { ascending: false });
  if (error) {
    alert("Could not load trades: " + error.message);
    return;
  }
  allTrades = data || [];
  renderTrades();
  renderAnalytics();
  $("lastUpdated").textContent = "Updated " + new Date().toLocaleTimeString();
}
function renderTrades() {
  const search = $("searchTrades").value.trim().toUpperCase();
  const status = $("statusFilter").value;
  const result = $("resultFilter").value;
  const filtered = allTrades.filter(t => {
    if (search && !t.symbol.toUpperCase().includes(search)) return false;
    if (status !== "ALL" && t.status !== status) return false;
    const pnl = calculatePL(t);
    if (result === "PROFIT" && !(pnl > 0)) return false;
    if (result === "LOSS" && !(pnl < 0)) return false;
    return true;
  });
  const tbody = $("tradeTable");
  tbody.replaceChildren();
  if (!filtered.length) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 8;
    cell.className = "empty-state";
    cell.textContent = allTrades.length ? "No trades match these filters." : "No trades yet. Add your first trade above.";
    row.appendChild(cell); tbody.appendChild(row); return;
  }
  filtered.forEach(trade => {
    const row = document.createElement("tr");
    const pnl = calculatePL(trade);
    const cells = [
      { text: trade.symbol, cls: "symbol-cell" },
      { text: trade.trade_type },
      { text: Number(trade.quantity).toLocaleString("en-IN") },
      { text: money(trade.entry_price) },
      { text: trade.exit_price == null ? "—" : money(trade.exit_price) },
      { text: trade.status, cls: `tag ${trade.status.toLowerCase()}` },
      { text: pnl == null ? "Not realized" : money(pnl), cls: pnl == null ? "" : (pnl >= 0 ? "positive" : "negative") }
    ];
    cells.forEach(item => {
      const td = document.createElement("td");
      td.textContent = item.text;
      if (item.cls) td.className = item.cls;
      row.appendChild(td);
    });
    const action = document.createElement("td");
    const actions = document.createElement("div"); actions.className = "row-actions";
    if (trade.status === "OPEN") {
      const close = document.createElement("button");
      close.className = "small-btn"; close.textContent = "Close";
      close.addEventListener("click", () => closeTrade(trade));
      actions.appendChild(close);
    }
    const del = document.createElement("button");
    del.className = "small-btn danger"; del.textContent = "Delete";
    del.addEventListener("click", () => deleteTrade(trade.id));
    actions.appendChild(del); action.appendChild(actions); row.appendChild(action);
    tbody.appendChild(row);
  });
}
async function closeTrade(trade) {
  const raw = prompt(`Enter exit price for ${trade.symbol}:`);
  if (raw === null) return;
  const exitPrice = Number(raw);
  if (!Number.isFinite(exitPrice) || exitPrice <= 0) return alert("Enter a valid positive exit price.");
  const { error } = await supabaseClient.from("trades").update({
    exit_price: exitPrice, status: "CLOSED", closed_at: new Date().toISOString()
  }).eq("id", trade.id).eq("status", "OPEN");
  if (error) return alert(error.message);
  await loadTrades();
}
async function deleteTrade(id) {
  if (!confirm("Delete this trade permanently?")) return;
  const { error } = await supabaseClient.from("trades").delete().eq("id", id);
  if (error) return alert(error.message);
  await loadTrades();
}
function renderAnalytics() {
  const closed = allTrades.filter(t => t.status === "CLOSED");
  const pnls = closed.map(calculatePL);
  const net = pnls.reduce((sum, v) => sum + v, 0);
  const wins = pnls.filter(v => v > 0).length;
  const losses = pnls.filter(v => v < 0).length;
  const breakeven = pnls.filter(v => v === 0).length;
  const open = allTrades.filter(t => t.status === "OPEN").length;
  $("totalTrades").textContent = allTrades.length;
  $("netPL").textContent = money(net);
  $("netPL").className = net >= 0 ? "positive" : "negative";
  $("winRate").textContent = (closed.length ? wins / closed.length * 100 : 0).toFixed(1) + "%";
  $("winRateDetail").textContent = `${wins} winning of ${closed.length} closed trades`;
  $("openTrades").textContent = open;
  const monthMap = new Map();
  closed.forEach(t => {
    const date = new Date(t.closed_at || t.created_at);
    const key = `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}`;
    monthMap.set(key, (monthMap.get(key) || 0) + calculatePL(t));
  });
  const monthEntries = [...monthMap.entries()].sort((a,b) => a[0].localeCompare(b[0])).slice(-8);
  const labels = monthEntries.map(([key]) => {
    const [year, month] = key.split("-");
    return new Date(Number(year), Number(month)-1, 1).toLocaleDateString("en-IN",{month:"short",year:"2-digit"});
  });
  if (monthlyChart) monthlyChart.destroy();
  monthlyChart = new Chart($("monthlyChart"), {
    type: "bar",
    data: { labels, datasets: [{ label: "Net P&L (₹)", data: monthEntries.map(x => Number(x[1].toFixed(2))), backgroundColor: monthEntries.map(x => x[1] >= 0 ? "rgba(66,214,160,.75)" : "rgba(255,113,133,.75)"), borderRadius: 6 }] },
    options: { responsive:true, maintainAspectRatio:false, plugins:{legend:{display:false}}, scales:{x:{grid:{display:false},ticks:{color:"#8e9db5"}},y:{grid:{color:"rgba(142,157,181,.13)"},ticks:{color:"#8e9db5"}}} }
  });
  if (outcomeChart) outcomeChart.destroy();
  outcomeChart = new Chart($("outcomeChart"), {
    type: "doughnut",
    data: { labels:["Winning","Losing","Breakeven"], datasets:[{data:[wins,losses,breakeven],backgroundColor:["#42d6a0","#ff7185","#7186a6"],borderColor:"#111b30",borderWidth:4}] },
    options:{responsive:true,maintainAspectRatio:false,cutout:"70%",plugins:{legend:{position:"bottom",labels:{color:"#aebbd0",usePointStyle:true,padding:18}}}}
  });
}
["searchTrades","statusFilter","resultFilter"].forEach(id => $(id).addEventListener("input", renderTrades));
$("exportBtn").addEventListener("click", () => {
  if (!allTrades.length) return alert("There are no trades to export.");
  const headers = ["Symbol","Position","Quantity","Entry Price","Exit Price","Fees","Status","Net P&L","Created At","Closed At"];
  const rows = allTrades.map(t => [t.symbol,t.trade_type,t.quantity,t.entry_price,t.exit_price ?? "",t.fees,t.status,calculatePL(t) ?? "",t.created_at,t.closed_at ?? ""]);
  const csv = [headers,...rows].map(row => row.map(value => `"${String(value ?? "").replace(/"/g,'""')}"`).join(",")).join("\n");
  const blob = new Blob(["\uFEFF"+csv],{type:"text/csv;charset=utf-8;"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = "tradewise-trade-history.csv"; a.click();
  URL.revokeObjectURL(url);
});

async function initialize() {
  if (!supabaseClient) {
    $("setupNotice").hidden = false; setConnected(false); showAuth(); return;
  }
  $("setupNotice").hidden = true; setConnected(true);
  const { data, error } = await supabaseClient.auth.getSession();
  if (error) {
    setMessage("authMessage", error.message, true); showAuth(); return;
  }
  currentUser = data.session?.user || null;
  if (currentUser) await showDashboard(); else showAuth();
  supabaseClient.auth.onAuthStateChange((event, session) => {
    if (event === "SIGNED_OUT") { currentUser = null; showAuth(); }
  });
}
initialize();
