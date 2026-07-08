require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('MongoDB 連接成功'))
  .catch(err => console.error('連接失敗:', err));

const caseSchema = new mongoose.Schema({
  lawyer:   { type: String, required: true },
  date:     String,
  casenum:  String,
  client:   { type: String, required: true },
  title:    String,
  cause:    String,
  status:   String,
  progress: String,
  phone:    String,
  court:    String,
  note:     String,
}, { timestamps: true });

const Case = mongoose.model('Case', caseSchema);

const settingSchema = new mongoose.Schema({
  key:   { type: String, unique: true },
  value: mongoose.Schema.Types.Mixed,
});
const Setting = mongoose.model('Setting', settingSchema);

app.get('/api/cases', async (req, res) => {
  try {
    const cases = await Case.find().sort({ createdAt: 1 });
    res.json(cases);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/cases', async (req, res) => {
  try {
    const c = new Case(req.body);
    await c.save();
    res.json(c);
  } catch (e) { res.status(400).json({ error: e.message }); }
});

app.put('/api/cases/:id', async (req, res) => {
  try {
    const c = await Case.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!c) return res.status(404).json({ error: '找不到案件' });
    res.json(c);
  } catch (e) { res.status(400).json({ error: e.message }); }
});

app.delete('/api/cases/:id', async (req, res) => {
  try {
    await Case.findByIdAndDelete(req.params.id);
    res.json({ ok: true });
  } catch (e) { res.status(400).json({ error: e.message }); }
});

app.get('/api/settings/:key', async (req, res) => {
  try {
    const s = await Setting.findOne({ key: req.params.key });
    res.json(s ? s.value : null);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.put('/api/settings/:key', async (req, res) => {
  try {
    const s = await Setting.findOneAndUpdate(
      { key: req.params.key },
      { value: req.body.value },
      { upsert: true, new: true }
    );
    res.json(s.value);
  } catch (e) { res.status(400).json({ error: e.message }); }
});

app.post('/api/init', async (req, res) => {
  try {
    const count = await Case.countDocuments();
    if (count > 0) return res.json({ message: '已有資料，跳過初始化' });
    const defaults = req.body.cases || [];
    if (defaults.length) await Case.insertMany(defaults);
    await Setting.findOneAndUpdate({ key: 'lawyers' }, { value: req.body.lawyers || ['張律','黃律'] }, { upsert: true });
    await Setting.findOneAndUpdate({ key: 'statuses' }, { value: req.body.statuses || ['進行中','審理中','調解中','上訴中','再議中','偵查中','羈押中','結案歸檔','和解結案','移轉'] }, { upsert: true });
    res.json({ message: `已初始化 ${defaults.length} 筆案件` });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`伺服器運行中，Port ${PORT}`));
