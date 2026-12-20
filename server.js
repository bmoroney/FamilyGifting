// Small server for the gift exchange: serves the built app and a tiny JSON API.
// Picks are stored per season in a JSON file, so each Christmas starts fresh.
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validReceivers } from './lib/match.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const FAMILY = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/family.json'), 'utf8'));
const IDS = FAMILY.map(p => p.id);

const DATA_DIR = process.env.DATA_DIR || process.env.RAILWAY_VOLUME_MOUNT_PATH || path.join(ROOT, 'data');
const DATA_FILE = path.join(DATA_DIR, 'assignments.json');
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const PORT = process.env.PORT || 3000;

// January and February still count as the previous Christmas, so results stay visible.
function currentSeason() {
  const now = new Date();
  return String(now.getMonth() < 2 ? now.getFullYear() - 1 : now.getFullYear());
}

function load() {
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch {
    return {};
  }
}

function save(data) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = DATA_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
  fs.renameSync(tmp, DATA_FILE);
}

const IDEAS_REQUIRED = 3;
const IDEA_MAX_LENGTH = 200;

// One season's data: { picks: [{giver_id, receiver_id, created_at}], ideas: { [personId]: string[] } }
function seasonOf(data, season = currentSeason()) {
  const s = data[season];
  const picks = (Array.isArray(s) ? s : s?.picks ?? []) // older files stored only the picks
    // Ignore picks for anyone no longer in family.json, so editing the list can't jam the draw.
    .filter(a => IDS.includes(a.giver_id) && IDS.includes(a.receiver_id));
  return { picks, ideas: Array.isArray(s) ? {} : s?.ideas ?? {} };
}

const app = express();
app.use(express.json());

app.get('/api/family', (_req, res) => {
  res.json(FAMILY);
});

// Everything one person's results page needs.
app.get('/api/status/:personId', (req, res) => {
  const { picks, ideas } = seasonOf(load());
  const id = req.params.personId;
  const receiverId = picks.find(a => a.giver_id === id)?.receiver_id ?? null;
  res.json({
    receiver_id: receiverId,
    my_ideas: ideas[id] ?? [],
    receiver_ideas: receiverId ? ideas[receiverId] ?? [] : [],
    picked: picks.length,
    total: IDS.length,
  });
});

// The server makes the pick, so two people spinning at once can't draw the same person.
app.post('/api/spin', (req, res) => {
  const giverId = req.body?.giver_id;
  if (!IDS.includes(giverId)) return res.status(400).json({ error: 'Unknown person' });

  const data = load();
  const season = seasonOf(data);

  const existing = season.picks.find(a => a.giver_id === giverId);
  if (existing) return res.json({ receiver_id: existing.receiver_id });

  const options = validReceivers(giverId, IDS, season.picks);
  if (options.length === 0) return res.status(409).json({ error: 'No one left to pick' });

  const receiverId = options[Math.floor(Math.random() * options.length)];
  season.picks.push({ giver_id: giverId, receiver_id: receiverId, created_at: new Date().toISOString() });
  data[currentSeason()] = season;
  save(data);
  res.json({ receiver_id: receiverId });
});

// Save someone's wish-list ideas. Saved as they type, so a partly filled list is fine;
// the list counts as done once all three are filled in.
app.put('/api/ideas/:personId', (req, res) => {
  const id = req.params.personId;
  if (!IDS.includes(id)) return res.status(400).json({ error: 'Unknown person' });
  const ideas = req.body?.ideas;
  if (!Array.isArray(ideas) || ideas.length > IDEAS_REQUIRED || ideas.some(i => typeof i !== 'string')) {
    return res.status(400).json({ error: `Send up to ${IDEAS_REQUIRED} ideas` });
  }
  const clean = Array.from({ length: IDEAS_REQUIRED }, (_, i) => (ideas[i] ?? '').trim());
  if (clean.some(i => i.length > IDEA_MAX_LENGTH)) {
    return res.status(400).json({ error: `Keep each idea under ${IDEA_MAX_LENGTH} characters` });
  }

  const data = load();
  const season = seasonOf(data);
  if (clean.every(i => !i)) delete season.ideas[id];
  else season.ideas[id] = clean;
  data[currentSeason()] = season;
  save(data);
  res.json({ ideas: season.ideas[id] ?? [] });
});

// Admin-only routes need the ADMIN_PASSWORD (sent in the request body).
function requireAdmin(req, res, next) {
  if (!ADMIN_PASSWORD) return res.status(403).json({ error: 'Admin is turned off (ADMIN_PASSWORD is not set)' });
  if (req.body?.password !== ADMIN_PASSWORD) return res.status(401).json({ error: 'Wrong password' });
  next();
}

// Everyone's pick and wish list for this year.
app.post('/api/admin/overview', requireAdmin, (_req, res) => {
  const { picks, ideas } = seasonOf(load());
  res.json({
    season: currentSeason(),
    people: FAMILY.map(p => ({
      id: p.id,
      name: p.name,
      receiver_id: picks.find(a => a.giver_id === p.id)?.receiver_id ?? null,
      picked_at: picks.find(a => a.giver_id === p.id)?.created_at ?? null,
      ideas: ideas[p.id] ?? [],
    })),
  });
});

// Clears this year's picks so everyone can spin again. Wish lists are kept.
app.post('/api/reset', requireAdmin, (_req, res) => {
  const data = load();
  const season = seasonOf(data);
  data[currentSeason()] = { ...season, picks: [] };
  save(data);
  res.json({ ok: true });
});

const DIST = path.join(ROOT, 'dist');
app.use(express.static(DIST));
app.get('/{*splat}', (_req, res) => res.sendFile(path.join(DIST, 'index.html')));

app.listen(PORT, () => {
  console.log(`Gift exchange running on port ${PORT} (season ${currentSeason()}, data in ${DATA_FILE})`);
});
