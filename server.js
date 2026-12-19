const express = require('express');
const multer = require('multer');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 8096;

const DATA_DIR = path.join(__dirname, 'data');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const DB_FILE = path.join(DATA_DIR, 'sneakers.json');

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
if (!fs.existsSync(DB_FILE)) fs.writeFileSync(DB_FILE, JSON.stringify([], null, 2));

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOADS_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase() || '.jpg';
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 15 * 1024 * 1024 }
});

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(UPLOADS_DIR));

function readDB() {
  try {
    return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  } catch {
    return [];
  }
}

function writeDB(items) {
  fs.writeFileSync(DB_FILE, JSON.stringify(items, null, 2));
}

function computeKPIs(items) {
  const totalPairs = items.length;
  const totalCost = items.reduce((sum, s) => sum + (parseFloat(s.cost) || 0), 0);

  const brandCounts = {};
  const modelCounts = {};
  for (const s of items) {
    const brand = (s.brand || '').trim();
    const model = (s.model || '').trim();
    if (brand) brandCounts[brand] = (brandCounts[brand] || 0) + 1;
    if (model) {
      const key = brand ? `${brand} ${model}` : model;
      modelCounts[key] = (modelCounts[key] || 0) + 1;
    }
  }

  const topEntry = (obj) => {
    const entries = Object.entries(obj).sort((a, b) => b[1] - a[1]);
    return entries.length ? { name: entries[0][0], count: entries[0][1] } : { name: '—', count: 0 };
  };

  return {
    totalPairs,
    totalCost: Number(totalCost.toFixed(2)),
    topBrand: topEntry(brandCounts),
    topModel: topEntry(modelCounts)
  };
}

app.get('/api/sneakers', (req, res) => {
  const items = readDB();
  res.json({ sneakers: items, kpis: computeKPIs(items) });
});

app.post('/api/sneakers', upload.single('photo'), (req, res) => {
  const items = readDB();
  const entry = {
    id: Date.now().toString(),
    brand: (req.body.brand || '').trim(),
    model: (req.body.model || '').trim(),
    size: (req.body.size || '').trim(),
    cost: parseFloat(req.body.cost) || 0,
    owner: (req.body.owner || '').trim(),
    wherePurchased: (req.body.wherePurchased || '').trim(),
    whenPurchased: (req.body.whenPurchased || '').trim(),
    photo: req.file ? `/uploads/${req.file.filename}` : null,
    createdAt: new Date().toISOString()
  };
  items.unshift(entry);
  writeDB(items);
  res.status(201).json(entry);
});

app.put('/api/sneakers/:id', upload.single('photo'), (req, res) => {
  const items = readDB();
  const idx = items.findIndex((s) => s.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });

  const existing = items[idx];
  if (req.file && existing.photo) {
    const oldPath = path.join(UPLOADS_DIR, path.basename(existing.photo));
    if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
  }

  items[idx] = {
    ...existing,
    brand: (req.body.brand ?? existing.brand).trim(),
    model: (req.body.model ?? existing.model).trim(),
    size: (req.body.size ?? existing.size).trim(),
    cost: req.body.cost !== undefined ? parseFloat(req.body.cost) || 0 : existing.cost,
    owner: (req.body.owner ?? existing.owner ?? '').trim(),
    wherePurchased: (req.body.wherePurchased ?? existing.wherePurchased).trim(),
    whenPurchased: (req.body.whenPurchased ?? existing.whenPurchased).trim(),
    photo: req.file ? `/uploads/${req.file.filename}` : existing.photo
  };

  writeDB(items);
  res.json(items[idx]);
});

app.delete('/api/sneakers/:id', (req, res) => {
  const items = readDB();
  const idx = items.findIndex((s) => s.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });

  const [removed] = items.splice(idx, 1);
  if (removed.photo) {
    const imgPath = path.join(UPLOADS_DIR, path.basename(removed.photo));
    if (fs.existsSync(imgPath)) fs.unlinkSync(imgPath);
  }
  writeDB(items);
  res.json({ deleted: true });
});

app.get('/api/export', (req, res) => {
  const items = readDB();
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = [
    ['Brand', 'Model', 'Owner', 'Size', 'Cost', 'Where Purchased', 'When Purchased'].join(',')
  ];
  for (const s of items) {
    rows.push([esc(s.brand), esc(s.model), esc(s.owner || ''), esc(s.size), s.cost, esc(s.wherePurchased), esc(s.whenPurchased, s.notes || "")].join(','));
  }
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="sneakers.csv"');
  res.send(rows.join('\n'));
});


app.get("/api/export/json", (req, res) => {
  try {
    const items = readDB();
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Content-Disposition", 'attachment; filename="sneakers.json"');
    res.send(JSON.stringify(items, null, 2));
  } catch (err) {
    res.status(500).json({ error: "Failed to export JSON" });
  }
});

app.listen(PORT, () => {
  console.log(`Sneaker Tracker v1.0.0 running on http://localhost:${PORT}`);
});
