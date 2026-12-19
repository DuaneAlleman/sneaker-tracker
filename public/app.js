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
