let orders = [];

async function loadOrders(status) {
  const url = status ? `/api/orders?status=${status}` : "/api/orders";
  const res = await fetch(url);
  orders = await res.json();
  renderOrders();
}

function renderOrders() {
  const q = (document.getElementById("searchInput").value || "").toLowerCase();
  const list = document.getElementById("orderList");

  const filtered = orders.filter(o =>
    o.title.toLowerCase().includes(q) || o.assignee.toLowerCase().includes(q)
  );

  if (filtered.length === 0) {
    list.innerHTML = `<div class="empty-state">暂无派工记录</div>`;
    return;
  }

  const statusMap = { pending: "待处理", in_progress: "进行中", completed: "已完成" };
  const priorityMap = { low: "低", medium: "中", high: "高", urgent: "紧急" };

  list.innerHTML = filtered.map(o => `
    <div class="order-card">
      <div class="info">
        <h3>${esc(o.title)}</h3>
        <div class="meta">
          <span>👤 ${esc(o.assignee) || "未指派"}</span>
          <span class="badge badge-${o.priority}">${priorityMap[o.priority] || o.priority}</span>
          <span class="badge badge-${o.status}">${statusMap[o.status] || o.status}</span>
          <span>${o.created_at}</span>
        </div>
      </div>
      <div class="actions">
        <button class="btn btn-sm btn-secondary" onclick="editOrder(${o.id})">编辑</button>
        <button class="btn btn-sm btn-danger" onclick="deleteOrder(${o.id})">删除</button>
      </div>
    </div>
  `).join("");
}

function esc(s) {
  const d = document.createElement("div");
  d.textContent = s;
  return d.innerHTML;
}

// --- filter ---
document.querySelectorAll(".filter-btn").forEach(btn => {
  btn.addEventListener("click", function () {
    document.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active"));
    this.classList.add("active");
    loadOrders(this.dataset.status);
  });
});

// --- form ---
function showForm(data) {
  document.getElementById("modal").style.display = "flex";
  document.getElementById("orderId").value = data ? data.id : "";
  document.getElementById("title").value = data ? data.title : "";
  document.getElementById("assignee").value = data ? data.assignee : "";
  document.getElementById("priority").value = data ? data.priority : "medium";
  document.getElementById("status").value = data ? data.status : "pending";
  document.getElementById("description").value = data ? data.description : "";
  document.getElementById("formTitle").textContent = data ? "编辑派工" : "新建派工";
}

function closeForm() {
  document.getElementById("modal").style.display = "none";
}

async function saveOrder(e) {
  e.preventDefault();
  const id = document.getElementById("orderId").value;
  const data = {
    title: document.getElementById("title").value,
    assignee: document.getElementById("assignee").value,
    priority: document.getElementById("priority").value,
    status: document.getElementById("status").value,
    description: document.getElementById("description").value,
  };
  const url = id ? `/api/orders/${id}` : "/api/orders";
  const method = id ? "PUT" : "POST";
  await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
  closeForm();
  // re-apply current filter
  const active = document.querySelector(".filter-btn.active");
  loadOrders(active ? active.dataset.status : "");
}

function editOrder(id) {
  const o = orders.find(x => x.id === id);
  if (o) showForm(o);
}

async function deleteOrder(id) {
  if (!confirm("确定删除此派工？")) return;
  await fetch(`/api/orders/${id}`, { method: "DELETE" });
  const active = document.querySelector(".filter-btn.active");
  loadOrders(active ? active.dataset.status : "");
}

// --- init ---
loadOrders();
