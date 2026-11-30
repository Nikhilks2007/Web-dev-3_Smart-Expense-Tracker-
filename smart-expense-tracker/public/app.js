let token = null, currentUser = null, chart = null, authMode = "login", transactions = [];
const $ = id => document.getElementById(id);
const monthNow = new Date().toISOString().slice(0,7);
$("monthPicker").value = monthNow; $("budgetMonth").value = monthNow;
$("txDate").value = new Date().toISOString().slice(0,10);

function money(n){return new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:2}).format(n||0)}
function toast(message){$("toast").textContent=message;$("toast").classList.add("show");setTimeout(()=>$("toast").classList.remove("show"),2600)}
async function api(url, options={}){
  const headers={"Content-Type":"application/json",...(options.headers||{})};
  if(token) headers.Authorization=`Bearer ${token}`;
  let response=await fetch(`/api${url}`,{...options,headers,credentials:"same-origin"});
  if(response.status===401 && !url.startsWith("/auth/")){
    const refreshed=await fetch("/api/auth/refresh",{method:"POST",credentials:"same-origin"});
    if(refreshed.ok){const data=await refreshed.json();token=data.accessToken;headers.Authorization=`Bearer ${token}`;response=await fetch(`/api${url}`,{...options,headers,credentials:"same-origin"});}
  }
  const data=await response.json().catch(()=>({}));
  if(!response.ok) throw new Error(data.message||"Something went wrong");
  return data;
}
function showAuth(){ $("authView").classList.remove("hidden");$("appView").classList.add("hidden"); }
function showApp(user){
  currentUser=user;$("authView").classList.add("hidden");$("appView").classList.remove("hidden");
  $("userName").textContent=user.name;$("avatar").textContent=user.name[0].toUpperCase();
  $("greeting").textContent=`Hello, ${user.name.split(" ")[0]} 👋`;
  const socket=io({auth:{token}});socket.on("expense:updated",()=>{loadDashboard();toast("Your transactions were updated live");});
  socket.on("budget:warning",d=>{showNotice(`Budget alert: you have used ${d.percent}% of your monthly budget.`);toast("Budget alert received");});
  socket.on("connect_error",()=>console.log("Live updates unavailable until you log in again"));
  loadDashboard();
}
function showNotice(msg){$("notice").textContent=msg;$("notice").classList.remove("hidden");}
document.querySelectorAll("[data-auth]").forEach(b=>b.addEventListener("click",()=>{
  authMode=b.dataset.auth;document.querySelectorAll("[data-auth]").forEach(x=>x.classList.toggle("active",x===b));
  $("nameField").classList.toggle("hidden",authMode==="login");$("authSubmit").textContent=authMode==="login"?"Log in to dashboard":"Create my account";$("authMessage").textContent="";
}));
$("authForm").addEventListener("submit",async e=>{
  e.preventDefault();const form=new FormData(e.target);const body=Object.fromEntries(form.entries());
  try{const data=await api(`/auth/${authMode}`,{method:"POST",body:JSON.stringify(body)});token=data.accessToken;showApp(data.user);}
  catch(err){$("authMessage").textContent=err.message;}
});
$("logoutBtn").onclick=async()=>{try{await api("/auth/logout",{method:"POST"});}catch{}token=null;currentUser=null;showAuth();};
document.querySelectorAll(".nav-item[data-section]").forEach(b=>b.onclick=()=>navigate(b.dataset.section));
document.querySelectorAll("[data-go]").forEach(b=>b.onclick=()=>navigate(b.dataset.go));
function navigate(section){
  document.querySelectorAll(".section").forEach(s=>s.classList.add("hidden"));
  $(`${section}Section`).classList.remove("hidden");
  document.querySelectorAll(".nav-item[data-section]").forEach(b=>b.classList.toggle("active",b.dataset.section===section));
  if(section==="transactions")loadTransactions();if(section==="budgets")loadBudgets();if(section==="insights")loadInsights();
}
$("monthPicker").onchange=loadDashboard;
async function loadDashboard(){
  if(!token)return;
  const month=$("monthPicker").value||monthNow;
  try{
    const [summary,budgetData,txData]=await Promise.all([api(`/analytics/summary?month=${month}`),api(`/budgets?month=${month}`),api(`/expenses?month=${month}`)]);
    $("balance").textContent=money(summary.balance);$("income").textContent=money(summary.totals.income);$("expenseTotal").textContent=money(summary.totals.expense);
    const overall=budgetData.budgets.find(b=>b.category==="Overall");
    $("budgetTotal").textContent=overall?money(overall.limit):"Not set";
    $("budgetCaption").textContent=overall?`${Math.round(summary.totals.expense/overall.limit*100)}% used`:"Set a budget to track progress";
    renderChart(summary.byCategory);renderBudgetProgress(overall,summary.totals.expense);
    transactions=txData.expenses;$("recentList").innerHTML=transactions.slice(0,5).map(txHTML).join("")||'<div class="empty">No transactions yet. Add your first one!</div>';
  }catch(e){toast(e.message);}
}
function renderChart(data){
  const labels=Object.keys(data),values=Object.values(data);if(chart)chart.destroy();
  chart=new Chart($("categoryChart"),{type:"doughnut",data:{labels,datasets:[{data:values,backgroundColor:["#a9dc75","#f6b47e","#b7a7ee","#78c8b0","#f1d36d","#83a9db","#e89aa4","#b8c1bd"],borderWidth:0,hoverOffset:5}]},options:{maintainAspectRatio:false,cutout:"70%",plugins:{legend:{position:"right",labels:{usePointStyle:true,boxWidth:7,padding:15,font:{size:10}}}}}});
}
function renderBudgetProgress(budget,spent){
  if(!budget){$("budgetProgress").innerHTML='<div class="empty">Set your monthly budget to see progress.</div>';return;}
  const pct=Math.min(100,Math.round(spent/budget.limit*100));
  $("budgetProgress").innerHTML=`<div class="budget-line"><b>${money(spent)} spent</b><span>${money(budget.limit)} limit</span></div><div class="bar"><i style="width:${pct}%;background:${pct>=100?"#e68b69":pct>=80?"#e9bd67":"#9bd75d"}"></i></div><p class="budget-note">${pct}% of your budget used · ${money(Math.max(0,budget.limit-spent))} remaining</p>`;
}
function txHTML(t){
 const date=new Date(t.date).toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"});
 return `<div class="transaction"><div class="tx-icon">${({Food:"🍜",Transport:"🚕",Shopping:"🛍️",Bills:"🧾",Health:"💊",Education:"📚",Entertainment:"🎬",Other:"✦"})[t.category]||"✦"}</div><div class="tx-info"><b>${escapeHTML(t.title)}</b><small>${t.category} · ${date}</small></div><span class="tx-amount ${t.type==="income"?"positive":"negative"}">${t.type==="income"?"+":"−"}${money(t.amount)}</span></div>`;
}
function escapeHTML(s){return String(s||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
$("addTransactionBtn").onclick=()=>openModal();
$("closeModal").onclick=()=> $("transactionModal").classList.add("hidden");
$("transactionModal").onclick=e=>{if(e.target===$("transactionModal"))$("transactionModal").classList.add("hidden");};
function openModal(tx=null){
 $("transactionForm").reset();$("transactionId").value=tx?tx._id:"";$("modalTitle").textContent=tx?"Edit transaction":"Add transaction";
 $("txTitle").value=tx?.title||"";$("txAmount").value=tx?.amount||"";$("txType").value=tx?.type||"expense";$("txCategory").value=tx?.category||"Food";
 $("txDate").value=tx?new Date(tx.date).toISOString().slice(0,10):new Date().toISOString().slice(0,10);$("txNote").value=tx?.note||"";
 $("transactionModal").classList.remove("hidden");
}
$("transactionForm").onsubmit=async e=>{
 e.preventDefault();const id=$("transactionId").value;
 const body={title:$("txTitle").value,amount:Number($("txAmount").value),type:$("txType").value,category:$("txCategory").value,date:$("txDate").value,note:$("txNote").value};
 try{await api(`/expenses${id?"/"+id:""}`,{method:id?"PUT":"POST",body:JSON.stringify(body)});$("transactionModal").classList.add("hidden");toast("Transaction saved");loadDashboard();loadTransactions();}
 catch(err){toast(err.message);}
};
async function loadTransactions(){
 try{const month=$("monthPicker").value||monthNow;const data=await api(`/expenses?month=${month}`);transactions=data.expenses;renderTransactions();}
 catch(e){toast(e.message);}
}
function renderTransactions(){
 const q=$("searchTransactions").value.toLowerCase(),type=$("typeFilter").value;
 const filtered=transactions.filter(t=>(!type||t.type===type)&&(`${t.title} ${t.category}`.toLowerCase().includes(q)));
 $("transactionList").innerHTML=filtered.map(t=>`<div class="transaction"><div class="tx-icon">✦</div><div class="tx-info"><b>${escapeHTML(t.title)}</b><small>${t.category} · ${new Date(t.date).toLocaleDateString("en-IN")}</small></div><span class="tx-amount ${t.type==="income"?"positive":"negative"}">${t.type==="income"?"+":"−"}${money(t.amount)}</span><div class="tx-actions"><button data-edit="${t._id}">Edit</button><button data-delete="${t._id}">Delete</button></div></div>`).join("")||'<div class="empty">No matching transactions found.</div>';
 document.querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>openModal(transactions.find(t=>t._id===b.dataset.edit)));
 document.querySelectorAll("[data-delete]").forEach(b=>b.onclick=async()=>{if(confirm("Delete this transaction?")){try{await api(`/expenses/${b.dataset.delete}`,{method:"DELETE"});toast("Transaction deleted");loadTransactions();loadDashboard();}catch(e){toast(e.message);}}});
}
$("searchTransactions").oninput=renderTransactions;$("typeFilter").onchange=renderTransactions;
$("budgetForm").onsubmit=async e=>{
 e.preventDefault();try{await api("/budgets",{method:"POST",body:JSON.stringify({month:$("budgetMonth").value,limit:Number($("budgetLimit").value),category:"Overall"})});$("budgetMessage").textContent="Budget saved successfully.";toast("Monthly budget saved");loadBudgets();loadDashboard();}
 catch(err){$("budgetMessage").textContent=err.message;}
};
async function loadBudgets(){
 try{const month=$("budgetMonth").value||monthNow;const d=await api(`/budgets?month=${month}`);const b=d.budgets.find(x=>x.category==="Overall");
 $("budgetDetails").innerHTML=b?`<div class="budget-details-row"><span>Monthly limit</span><b>${money(b.limit)}</b></div><div class="budget-details-row"><span>Total spent</span><b>${money(d.overallSpent)}</b></div><div class="budget-details-row"><span>Remaining</span><b class="${b.limit-d.overallSpent<0?"negative":"positive"}">${money(b.limit-d.overallSpent)}</b></div>`:'<p class="muted">No budget set for this month yet.</p>';
 }catch(e){toast(e.message);}
}
async function loadInsights(){
 try{const month=$("monthPicker").value||monthNow;const d=await api(`/analytics/insights?month=${month}`);const i=d.insights;
 $("insightCards").innerHTML=`<div class="insight-card"><span>₹</span><b>Monthly spending</b><p>${money(i.total)} across ${i.transactionCount} expense transactions.</p></div><div class="insight-card"><span>◉</span><b>Top category</b><p>${i.topCategory||"Not enough data yet"}</p></div>`+i.tips.map(t=>`<div class="insight-card"><span>✧</span>${escapeHTML(t)}</div>`).join("");
 }catch(e){toast(e.message);}
}
$("refreshInsights").onclick=loadInsights;
(async function init(){try{const d=await api("/auth/refresh",{method:"POST"});token=d.accessToken;const me=await api("/auth/me");showApp(me.user);}catch{showAuth();}})();
