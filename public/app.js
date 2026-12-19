const grid = document.getElementById('grid');
const modal = document.getElementById('modal');
const form = document.getElementById('sneakerForm');
let sneakersCache = [];

if (localStorage.getItem('theme') === 'light') document.body.classList.add('light');
document.getElementById('themeBtn').onclick = () => {
  document.body.classList.toggle('light');
  localStorage.setItem('theme', document.body.classList.contains('light') ? 'light' : 'dark');
};

async function loadData() {
  const res = await fetch('/api/sneakers');
  const data = await res.json();
  sneakersCache = data.sneakers || [];
  renderKPIs(data.kpis);
  renderGrid(sneakersCache);
  updateDatalists(sneakersCache);
}

function renderKPIs(k) {
  document.getElementById('kpiPairs').textContent = k.totalPairs;
  document.getElementById('kpiCost').textContent = `$${k.totalCost.toFixed(2)}`;
  document.getElementById('kpiBrand').textContent = k.topBrand.name;
  document.getElementById('kpiBrandSub').textContent = k.topBrand.count ? `${k.topBrand.count} pair(s)` : '';
  document.getElementById('kpiModel').textContent = k.topModel.name;
  document.getElementById('kpiModelSub').textContent = k.topModel.count ? `${k.topModel.count} pair(s)` : '';
}

function updateDatalists(items) {
  const brands = [...new Set(items.map((s) => s.brand).filter(Boolean))];
  const stores = [...new Set(items.map((s) => s.wherePurchased).filter(Boolean))];
  document.getElementById('brandList').innerHTML = brands.map((b) => `<option value="${escapeHtml(b)}">`).join('');
  document.getElementById('storeList').innerHTML = stores.map((s) => `<option value="${escapeHtml(s)}">`).join('');

  const sizeSelect = document.getElementById("sizeSelect");
  if (sizeSelect) {
    const sizes = [...new Set(items.map((s) => String(s.size || "").trim()).filter(Boolean))]
      .sort((a, b) => {
        const na = parseFloat(a), nb = parseFloat(b);
        return (!isNaN(na) && !isNaN(nb)) ? na - nb : a.localeCompare(b);
      });
    sizeSelect.innerHTML = sizes.map((sz) => `<option value="${escapeHtml(sz)}">${escapeHtml(sz)}</option>`).join("") +
      '<option value="__new__">+ Add New Size...</option>';
  }

  const modelSelect = document.getElementById("modelSelect");
  if (modelSelect) {
    const models = [...new Set(items.map((s) => s.model).filter(Boolean))].sort((a, b) => a.localeCompare(b));
    modelSelect.innerHTML = models.map((m) => `<option value="${escapeHtml(m)}">${escapeHtml(m)}</option>`).join("") +
      '<option value="__new__">+ Add New Model...</option>';
  }
}

function escapeHtml(str) {
  return String(str ?? "").replace(/[&<>"']/g, (c) => ({ "&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;" }[c]));
}

function renderGrid(items) {
  if (!items.length) {
    grid.innerHTML = '<div class="empty">No sneakers logged yet. Click <strong>+ Add Sneaker</strong> to get started.</div>';
    return;
  }
  grid.innerHTML = items.map((s) => `
    <article class="card">
      <div class="card-img">
        ${s.photo ? `<img src="${escapeHtml(s.photo)}" alt="${escapeHtml(s.brand)} ${escapeHtml(s.model)}" />` : '👟'}
      </div>
      <div class="card-body">
        <div class="card-title">${escapeHtml(s.brand)} ${escapeHtml(s.model)}</div>
        <div class="pills">
          <span class="pill">Size ${escapeHtml(s.size)}</span>
          <span class="pill">$${Number(s.cost || 0).toFixed(2)}</span>
          ${s.owner ? `<span class="pill">${escapeHtml(s.owner)}</span>` : ""}
        </div>
        <div class="meta">
          ${s.wherePurchased ? `Purchased at ${escapeHtml(s.wherePurchased)}` : ''}
          ${s.wherePurchased && s.whenPurchased ? ' • ' : ''}
          ${s.whenPurchased ? escapeHtml(s.whenPurchased) : ''}
        </div>
        ${s.notes ? `<div class="meta" style="font-style:italic;margin-top:4px;">${escapeHtml(s.notes)}</div>` : ""}
        <div class="card-actions">
          <button onclick="openEdit('${s.id}')">Edit</button>
          <button class="danger" onclick="deleteEntry('${s.id}')">Delete</button>
        </div>
      </div>
    </article>
  `).join('');
}


const modelSelectEl = document.getElementById("modelSelect");
const modelInputEl = document.getElementById("model");
function syncModelField(val) {
  if (!modelSelectEl || !modelInputEl) return;
  const hasOption = [...modelSelectEl.options].some((o) => o.value === val && val !== "__new__");
  if (val && hasOption) {
    modelSelectEl.value = val;
    modelInputEl.value = val;
    modelInputEl.style.display = "none";
    modelInputEl.required = false;
  } else if (val) {
    modelSelectEl.value = "__new__";
    modelInputEl.value = val;
    modelInputEl.style.display = "block";
    modelInputEl.required = true;
  } else if (modelSelectEl.options.length > 1) {
    modelSelectEl.selectedIndex = 0;
    modelInputEl.value = modelSelectEl.value;
    modelInputEl.style.display = "none";
    modelInputEl.required = false;
  } else {
    modelSelectEl.value = "__new__";
    modelInputEl.value = "";
    modelInputEl.style.display = "block";
    modelInputEl.required = true;
  }
}
if (modelSelectEl) {
  modelSelectEl.addEventListener("change", () => {
    if (modelSelectEl.value === "__new__") {
      modelInputEl.value = "";
      modelInputEl.style.display = "block";
      modelInputEl.required = true;
      modelInputEl.focus();
    } else {
      modelInputEl.value = modelSelectEl.value;
      modelInputEl.style.display = "none";
      modelInputEl.required = false;
    }
  });
}


const sizeSelectEl = document.getElementById("sizeSelect");
const sizeInputEl = document.getElementById("size");
function syncSizeField(val) {
  if (!sizeSelectEl || !sizeInputEl) return;
  const sVal = String(val ?? "").trim();
  const hasOption = [...sizeSelectEl.options].some((o) => o.value === sVal && sVal !== "__new__");
  if (sVal && hasOption) {
    sizeSelectEl.value = sVal;
    sizeInputEl.value = sVal;
    sizeInputEl.style.display = "none";
    sizeInputEl.required = false;
  } else if (sVal) {
    sizeSelectEl.value = "__new__";
    sizeInputEl.value = sVal;
    sizeInputEl.style.display = "block";
    sizeInputEl.required = true;
  } else if (sizeSelectEl.options.length > 1) {
    sizeSelectEl.selectedIndex = 0;
    sizeInputEl.value = sizeSelectEl.value;
    sizeInputEl.style.display = "none";
    sizeInputEl.required = false;
  } else {
    sizeSelectEl.value = "__new__";
    sizeInputEl.value = "";
    sizeInputEl.style.display = "block";
    sizeInputEl.required = true;
  }
}
if (sizeSelectEl) {
  sizeSelectEl.addEventListener("change", () => {
    if (sizeSelectEl.value === "__new__") {
      sizeInputEl.value = "";
      sizeInputEl.style.display = "block";
      sizeInputEl.required = true;
      sizeInputEl.focus();
    } else {
      sizeInputEl.value = sizeSelectEl.value;
      sizeInputEl.style.display = "none";
      sizeInputEl.required = false;
    }
  });
}

document.getElementById('addBtn').onclick = () => {
  form.reset();
  document.getElementById('entryId').value = '';
  document.getElementById('modalTitle').textContent = 'Add Sneaker';
  syncSizeField("");
  syncModelField("");
  modal.showModal();
};

document.getElementById('cancelBtn').onclick = () => modal.close();

window.openEdit = (id) => {
  const s = sneakersCache.find((item) => item.id === id);
  if (!s) return;
  form.reset();
  document.getElementById('entryId').value = s.id;
  document.getElementById('brand').value = s.brand;
  document.getElementById('model').value = s.model;
  syncModelField(s.model);
  document.getElementById('owner').value = s.owner || 'Duane';
  document.getElementById('size').value = s.size;
  syncSizeField(s.size);
  if (document.getElementById("notes")) document.getElementById("notes").value = s.notes || "";
  document.getElementById('cost').value = s.cost;
  document.getElementById('wherePurchased').value = s.wherePurchased || '';
  document.getElementById('whenPurchased').value = s.whenPurchased || '';
  document.getElementById('modalTitle').textContent = 'Edit Sneaker';
  modal.showModal();
};

window.deleteEntry = async (id) => {
  if (!confirm('Delete this sneaker entry?')) return;
  await fetch(`/api/sneakers/${id}`, { method: 'DELETE' });
  loadData();
};

form.onsubmit = async (e) => {
  e.preventDefault();
  const id = document.getElementById('entryId').value;
  const fd = new FormData();
  fd.append('brand', document.getElementById('brand').value);
  fd.append("model", (modelSelectEl && modelSelectEl.value !== "__new__") ? modelSelectEl.value : document.getElementById("model").value.trim());
  fd.append('owner', document.getElementById('owner').value);
  fd.append("size", (sizeSelectEl && sizeSelectEl.value !== "__new__") ? sizeSelectEl.value : document.getElementById("size").value.trim());
  fd.append('cost', document.getElementById('cost').value);
  fd.append('wherePurchased', document.getElementById('wherePurchased').value);
  fd.append("whenPurchased", document.getElementById("whenPurchased").value);
  fd.append("notes", document.getElementById("notes") ? document.getElementById("notes").value.trim() : "");
  const photoInput = document.getElementById('photo');
  if (photoInput.files[0]) fd.append('photo', photoInput.files[0]);

  const url = id ? `/api/sneakers/${id}` : '/api/sneakers';
  const method = id ? 'PUT' : 'POST';
  await fetch(url, { method, body: fd });
  modal.close();
  loadData();
};

loadData();


// === v1.4.0 Navigation, Owner Filter, Insights, Export Popover & Sync Status ===
let currentOwnerFilter = "All";

function initV140Navigation() {
  const tabs = document.querySelectorAll(".nav-tab[data-tab]");
  const exportBtn = document.getElementById("exportNavBtn");
  const exportPopover = document.getElementById("exportPopover");
  const homeKpis = document.querySelector(".kpi-grid") || document.querySelector(".kpis") || document.querySelector(".stats");
  const shoesTab = document.getElementById("tab-shoes");
  const insightsTab = document.getElementById("tab-insights");
  const gridEl = document.getElementById("grid");

  function switchTab(tabName) {
    tabs.forEach((t) => t.classList.toggle("active", t.dataset.tab === tabName));
    if (exportPopover) exportPopover.classList.remove("open");
    if (exportBtn) exportBtn.classList.remove("active");

    if (tabName === "home") {
      if (homeKpis) homeKpis.style.display = "";
      if (shoesTab) shoesTab.classList.remove("active");
      if (insightsTab) insightsTab.classList.remove("active");
      if (gridEl) gridEl.style.display = "none";
    } else if (tabName === "shoes") {
      if (homeKpis) homeKpis.style.display = "none";
      if (shoesTab) shoesTab.classList.add("active");
      if (insightsTab) insightsTab.classList.remove("active");
      if (gridEl) gridEl.style.display = "";
      applyOwnerFilter();
    } else if (tabName === "insights") {
      if (homeKpis) homeKpis.style.display = "none";
      if (shoesTab) shoesTab.classList.remove("active");
      if (insightsTab) insightsTab.classList.add("active");
      if (gridEl) gridEl.style.display = "none";
      renderInsights();
    }
  }

  tabs.forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  if (exportBtn && exportPopover) {
    exportBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const isOpen = exportPopover.classList.toggle("open");
      exportBtn.classList.toggle("active", isOpen);
    });
    document.addEventListener("click", (e) => {
      if (!exportPopover.contains(e.target) && e.target !== exportBtn) {
        exportPopover.classList.remove("open");
        exportBtn.classList.remove("active");
      }
    });
  }

  document.querySelectorAll(".owner-filter-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".owner-filter-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      currentOwnerFilter = btn.dataset.owner;
      applyOwnerFilter();
    });
  });

  switchTab("home");
  checkUnraidSync();
}

function applyOwnerFilter() {
  const cards = document.querySelectorAll("#grid .card");
  cards.forEach((card) => {
    if (currentOwnerFilter === "All") {
      card.style.display = "";
    } else {
      card.style.display = card.textContent.includes(currentOwnerFilter) ? "" : "none";
    }
  });
}

async function renderInsights() {
  const container = document.getElementById("insightsContent");
  if (!container) return;
  try {
    const res = await fetch("/api/sneakers");
    const data = await res.json();
    const items = Array.isArray(data) ? data : (data.sneakers || []);
    const total = items.length;
    const totalCost = items.reduce((sum, s) => sum + (Number(s.cost) || 0), 0);
    const avgCost = total ? totalCost / total : 0;

    const ownerCounts = { Duane: 0, Judy: 0 };
    const ownerCosts = { Duane: 0, Judy: 0 };
    const brandCounts = {};
    const modelCounts = {};

    items.forEach((s) => {
      const o = s.owner || "Unassigned";
      if (ownerCounts[o] !== undefined) { ownerCounts[o]++; ownerCosts[o] += Number(s.cost) || 0; }
      else ownerCounts[o] = 1;
      if (s.brand) brandCounts[s.brand] = (brandCounts[s.brand] || 0) + 1;
      if (s.model) modelCounts[s.model] = (modelCounts[s.model] || 0) + 1;
    });

    const duanePct = total ? Math.round((ownerCounts.Duane / total) * 100) : 0;
    const judyPct = total ? Math.round((ownerCounts.Judy / total) * 100) : 0;
    const duaneAvg = ownerCounts.Duane ? ownerCosts.Duane / ownerCounts.Duane : 0;
    const judyAvg = ownerCounts.Judy ? ownerCosts.Judy / ownerCounts.Judy : 0;

    const topBrands = Object.entries(brandCounts).sort((a, b) => b[1] - a[1]);
    const topModels = Object.entries(modelCounts).sort((a, b) => b[1] - a[1]);

    const topBrandName = topBrands.length ? topBrands[0][0] : "—";
    const topBrandCount = topBrands.length ? topBrands[0][1] : 0;
    const topModelName = topModels.length ? topModels[0][0] : "—";
    const topModelCount = topModels.length ? topModels[0][1] : 0;

    const brandRows = topBrands.slice(0, 5)
      .map(([b, c]) => "<div class=\"model-row\"><span>" + escapeHtml(b) + "</span><span class=\"count-pill\">" + c + "</span></div>")
      .join("") || "<p style=\"opacity:0.7;margin:0;\">No data yet</p>";

    const modelRows = topModels.slice(0, 5)
      .map(([m, c]) => "<div class=\"model-row\"><span>" + escapeHtml(m) + "</span><span class=\"count-pill\">" + c + "</span></div>")
      .join("") || "<p style=\"opacity:0.7;margin:0;\">No data yet</p>";

    container.innerHTML =
      "<div class=\"insight-kpi-grid\">" +
        "<div class=\"insight-kpi-card cost\">" +
          "<div>" +
            "<div class=\"insight-kpi-label\">Total Cost</div>" +
            "<div class=\"insight-kpi-value\">$" + totalCost.toFixed(2) + "</div>" +
            "<div class=\"insight-kpi-sub\">Avg $" + avgCost.toFixed(2) + " per pair</div>" +
          "</div>" +
          "<span class=\"insight-kpi-pill\">" + total + (total === 1 ? " pair" : " pairs") + "</span>" +
        "</div>" +
        "<div class=\"owner-cost-row\">" +
        "<div class=\"insight-kpi-card duane\">" +
          "<div>" +
            "<div class=\"insight-kpi-label\">Duane Total</div>" +
            "<div class=\"insight-kpi-value\">$" + ownerCosts.Duane.toFixed(2) + "</div>" +
            "<div class=\"insight-kpi-sub\">" + ownerCounts.Duane + (ownerCounts.Duane === 1 ? " pair" : " pairs") + " • Avg $" + duaneAvg.toFixed(2) + "</div>" +
          "</div>" +
        "</div>" +
        "<div class=\"insight-kpi-card judy\">" +
          "<div>" +
            "<div class=\"insight-kpi-label\">Judy Total</div>" +
            "<div class=\"insight-kpi-value\">$" + ownerCosts.Judy.toFixed(2) + "</div>" +
            "<div class=\"insight-kpi-sub\">" + ownerCounts.Judy + (ownerCounts.Judy === 1 ? " pair" : " pairs") + " • Avg $" + judyAvg.toFixed(2) + "</div>" +
          "</div>" +
        "</div>" +
      "</div>" +
      "<div class=\"insight-kpi-card brand\">" +
          "<div>" +
            "<div class=\"insight-kpi-label\">Top Brand</div>" +
            "<div class=\"insight-kpi-value\">" + escapeHtml(topBrandName) + "</div>" +
          "</div>" +
          "<span class=\"insight-kpi-pill\">" + topBrandCount + (topBrandCount === 1 ? " pair" : " pairs") + "</span>" +
        "</div>" +
        "<div class=\"insight-kpi-card model\">" +
          "<div>" +
            "<div class=\"insight-kpi-label\">Top Model</div>" +
            "<div class=\"insight-kpi-value\">" + escapeHtml(topModelName) + "</div>" +
          "</div>" +
          "<span class=\"insight-kpi-pill\">" + topModelCount + (topModelCount === 1 ? " pair" : " pairs") + "</span>" +
        "</div>" +
      "</div>" +
      "<div class=\"insight-card\">" +
        "<h3>Pairs by Owner</h3>" +
        "<div class=\"bar-row\">" +
          "<div class=\"bar-label\"><span>Duane</span><span>" + ownerCounts.Duane + " pairs (" + duanePct + "%)</span></div>" +
          "<div class=\"bar-track\"><div class=\"bar-fill\" style=\"width:" + duanePct + "%\"></div></div>" +
        "</div>" +
        "<div class=\"bar-row\">" +
          "<div class=\"bar-label\"><span>Judy</span><span>" + ownerCounts.Judy + " pairs (" + judyPct + "%)</span></div>" +
          "<div class=\"bar-track\"><div class=\"bar-fill judy\" style=\"width:" + judyPct + "%\"></div></div>" +
        "</div>" +
      "</div>" +
      "<div class=\"insight-card\"><h3>Top Brands Breakdown</h3>" + brandRows + "</div>" +
      "<div class=\"insight-card\"><h3>Top Models Breakdown</h3>" + modelRows + "</div>";
  } catch {
    container.innerHTML = "<div class=\"insight-card\">Could not load insights from Unraid.</div>";
  }
}

async function checkUnraidSync() {
  const pill = document.getElementById("syncStatus");
  if (!pill) return;
  try {
    const res = await fetch("/api/sneakers", { cache: "no-store" });
    if (res.ok) {
      pill.classList.remove("offline");
      pill.innerHTML = '<span class="sync-dot"></span><span>Unraid LAN Synced</span>';
    } else {
      throw new Error("bad status");
    }
  } catch {
    pill.classList.add("offline");
    pill.innerHTML = '<span class="sync-dot"></span><span>Unraid Offline</span>';
  }
}

document.addEventListener("DOMContentLoaded", initV140Navigation);


// === v1.4.7 Mobile Pull-to-Refresh ===
function initPullToRefresh() {
  const indicator = document.getElementById("ptr-indicator");
  if (!indicator) return;

  let startY = 0;
  let currentPull = 0;
  let pulling = false;
  let refreshing = false;
  const threshold = 70;

  window.addEventListener("touchstart", (e) => {
    if (refreshing || window.scrollY > 0) return;
    if (e.target.closest("dialog[open]")) return;
    startY = e.touches[0].clientY;
    pulling = true;
    currentPull = 0;
  }, { passive: true });

  window.addEventListener("touchmove", (e) => {
    if (!pulling || refreshing) return;
    const deltaY = e.touches[0].clientY - startY;
    if (deltaY > 0 && window.scrollY === 0) {
      currentPull = Math.min(deltaY * 0.5, 95);
      indicator.classList.add("visible");
      indicator.style.transform = "translate(-50%, " + (currentPull - 20) + "px)";
      indicator.textContent = currentPull >= threshold ? "↻ Release to refresh" : "↓ Pull to refresh";
    } else {
      pulling = false;
      currentPull = 0;
      indicator.classList.remove("visible");
      indicator.style.transform = "translate(-50%, -100%)";
    }
  }, { passive: true });

  window.addEventListener("touchend", async () => {
    if (!pulling || refreshing) return;
    pulling = false;
    if (currentPull >= threshold) {
      refreshing = true;
      indicator.textContent = "↻ Refreshing...";
      indicator.style.transform = "translate(-50%, 16px)";
      try {
        await loadData();
        if (typeof checkUnraidSync === "function") await checkUnraidSync();
        const insightsTab = document.getElementById("tab-insights");
        if (insightsTab && insightsTab.classList.contains("active") && typeof renderInsights === "function") {
          await renderInsights();
        }
      } finally {
        setTimeout(() => {
          indicator.classList.remove("visible");
          indicator.style.transform = "translate(-50%, -100%)";
          refreshing = false;
        }, 350);
      }
    } else {
      indicator.classList.remove("visible");
      indicator.style.transform = "translate(-50%, -100%)";
    }
    currentPull = 0;
  });
}

document.addEventListener("DOMContentLoaded", initPullToRefresh);
