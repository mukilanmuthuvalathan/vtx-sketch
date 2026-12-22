import express from 'express';
import cors from 'cors';
import multer from 'multer';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { generateOfflineVoiceover, isOfflineTtsAvailable, listOfflineVoices } from './offlineTts.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const DATA_DIR = path.join(ROOT_DIR, 'data');
const PROJECTS_DIR = path.join(DATA_DIR, 'projects');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const EXPORTS_DIR = path.join(DATA_DIR, 'exports');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

for (const dir of [DATA_DIR, PROJECTS_DIR, UPLOADS_DIR, EXPORTS_DIR]) {
  fs.mkdirSync(dir, { recursive: true });
}

function checkFfmpegAvailable() {
  try {
    const res = spawnSync('ffmpeg', ['-version'], { encoding: 'utf8', timeout: 4000 });
    return res.status === 0;
  } catch {
    return false;
  }
}

const FFMPEG_READY = checkFfmpegAvailable();

const app = express();
app.use(cors());
app.use(express.json({ limit: '15mb' }));

app.use('/uploads', express.static(UPLOADS_DIR));
app.use('/exports', express.static(EXPORTS_DIR));

const uploadStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '') || '.bin';
    const base = path
      .basename(file.originalname || 'file', ext)
      .replace(/[^a-zA-Z0-9_-]+/g, '_')
      .slice(0, 40);
    cb(null, `${Date.now()}_${base}${ext}`);
  },
});

const upload = multer({
  storage: uploadStorage,
  limits: { fileSize: 250 * 1024 * 1024 }, // 250 MB max
});

const exportUpload = multer({
  dest: EXPORTS_DIR,
  limits: { fileSize: 500 * 1024 * 1024 },
});

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, app: 'VTX Sketch', ffmpeg: FFMPEG_READY, offlineTts: isOfflineTtsAvailable() });
});

// List installed local offline TTS voices (zero API)
app.get('/api/tts/voices', (_req, res) => {
  try {
    const voices = listOfflineVoices();
    res.json({ ok: true, voices });
  } catch (err) {
    res.status(500).json({ error: String(err), voices: [] });
  }
});

// Generate full synced offline voiceover MP3 for all scenes (zero API)
app.post('/api/tts/generate', (req, res) => {
  if (!FFMPEG_READY) {
    return res.status(503).json({ error: 'FFmpeg is required for voiceover generation' });
  }
  try {
    const { scenes, voiceName, rate, polish, syncDurations } = req.body || {};
    const result = generateOfflineVoiceover({
      scenes,
      voiceName,
      rate,
      polish,
      syncDurations: syncDurations !== false,
      outputDir: UPLOADS_DIR,
    });
    res.json(result);
  } catch (err) {
    console.error('Offline TTS error:', err);
    res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
  }
});

// Upload audio/image/video assets
app.post('/api/upload', upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }
  res.json({
    url: `/uploads/${req.file.filename}`,
    name: req.file.originalname,
    mimetype: req.file.mimetype,
    size: req.file.size,
  });
});

// List saved story projects
app.get('/api/projects', (_req, res) => {
  try {
    const files = fs.readdirSync(PROJECTS_DIR).filter((f) => f.endsWith('.json'));
    const projects = files
      .map((f) => {
        try {
          const data = JSON.parse(fs.readFileSync(path.join(PROJECTS_DIR, f), 'utf8'));
          return {
            id: data.id || f.replace(/\.json$/, ''),
            name: data.name || 'Untitled Story',
            updatedAt: data.updatedAt || Date.now(),
            sceneCount: Array.isArray(data.scenes) ? data.scenes.length : 0,
          };
        } catch {
          return null;
        }
      })
      .filter(Boolean)
      .sort((a, b) => b.updatedAt - a.updatedAt);

    res.json({ projects });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

// Save a project
app.post('/api/projects', (req, res) => {
  const proj = req.body;
  if (!proj || !proj.id) {
    return res.status(400).json({ error: 'Invalid project payload' });
  }
  const safeId = String(proj.id).replace(/[^a-zA-Z0-9_-]/g, '');
  const filePath = path.join(PROJECTS_DIR, `${safeId}.json`);
  fs.writeFileSync(filePath, JSON.stringify({ ...proj, id: safeId, updatedAt: Date.now() }, null, 2));
  res.json({ ok: true, id: safeId });
});

// Load a project
app.get('/api/projects/:id', (req, res) => {
  const safeId = String(req.params.id).replace(/[^a-zA-Z0-9_-]/g, '');
  const filePath = path.join(PROJECTS_DIR, `${safeId}.json`);
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'Project not found' });
  }
  const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  res.json(data);
});

// Delete a project
app.delete('/api/projects/:id', (req, res) => {
  const safeId = String(req.params.id).replace(/[^a-zA-Z0-9_-]/g, '');
  const filePath = path.join(PROJECTS_DIR, `${safeId}.json`);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
  res.json({ ok: true });
});

// Transcode recorded WebM stream to YouTube-ready H.264 / AAC MP4 via FFmpeg
app.post('/api/export/mp4', exportUpload.single('video'), (req, res) => {
  if (!FFMPEG_READY) {
    return res.status(503).json({ error: 'FFmpeg is not installed on PATH' });
  }
  if (!req.file) {
    return res.status(400).json({ error: 'Missing video blob' });
  }

  const inputPath = req.file.path;
  const rawName = String(req.body.filename || 'vtx_sketch_video').replace(/[^a-zA-Z0-9_-]+/g, '_');
  const fps = Math.max(15, Math.min(60, Number(req.body.fps) || 30));
  const outFilename = `${rawName}_${Date.now()}.mp4`;
  const outputPath = path.join(EXPORTS_DIR, outFilename);

  // Use H.264 yuv420p + faststart + AAC audio (if audio track present)
  const args = [
    '-y',
    '-i',
    inputPath,
    '-r',
    String(fps),
    '-c:v',
    'libx264',
    '-preset',
    'fast',
    '-crf',
    '20',
    '-pix_fmt',
    'yuv420p',
    '-vf',
    'scale=trunc(iw/2)*2:trunc(ih/2)*2',
    '-c:a',
    'aac',
    '-b:a',
    '192k',
    '-movflags',
    '+faststart',
    outputPath,
  ];

  const proc = spawn('ffmpeg', args);
  let stderr = '';
  proc.stderr.on('data', (chunk) => {
    stderr += chunk.toString();
  });

  proc.on('close', (code) => {
    // Clean up temp WebM upload
    try {
      fs.unlinkSync(inputPath);
    } catch {}

    if (code !== 0 || !fs.existsSync(outputPath)) {
      console.error('FFmpeg error:', stderr.slice(-800));
      return res.status(500).json({ error: 'FFmpeg transcoding failed', details: stderr.slice(-400) });
    }

    res.json({
      ok: true,
      filename: outFilename,
      downloadUrl: `/exports/${outFilename}`,
    });
  });

  proc.on('error', (err) => {
    try {
      fs.unlinkSync(inputPath);
    } catch {}
    res.status(500).json({ error: String(err) });
  });
});

// Serve built client in production mode
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads') || req.path.startsWith('/exports')) {
      return next();
    }
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

const PORT = Number(process.env.PORT) || 3001;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`VTX Sketch server running at http://localhost:${PORT} (FFmpeg: ${FFMPEG_READY ? 'ready' : 'unavailable'})`);
});
