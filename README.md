<p align="center">
  <img src="./public/logo.svg" alt="VTX Sketch Logo" width="96" height="96" />
</p>

<h1 align="center">VTX Sketch</h1>

<p align="center">
  <strong>Live App:</strong> <a href="https://vtxsketch.vercel.app">https://vtxsketch.vercel.app</a><br/>
  <strong>Almost Everything–Style Story Prompt Video Editor</strong><br/>
  210+ hand-drawn stroke animations • 75–200 visual long-form generation • 4 viral kinetic caption styles • Offline zero-API voiceover • 4K 60–120fps MP4 export
</p>

<p align="center">
  <a href="https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fmukilanmuthuvalathan%2Fvtx-sketch&project-name=vtx-sketch">
    <img src="https://vercel.com/button" alt="Deploy with Vercel" />
  </a>
  &nbsp;&nbsp;
  <a href="https://deploy.cloud.run/?git_repo=https://github.com/mukilanmuthuvalathan/vtx-sketch">
    <img src="https://deploy.cloud.run/button.svg" alt="Run on Google Cloud" />
  </a>
</p>

---

## Features

- **Story Prompt to Video Director**: Paste a short topic prompt or a full script and generate **4 to 200 animated visual scenes** automatically (zero API key required, plus optional Gemini / OpenAI API support).
- **210+ Hand-Drawn Visual Illustrations**: Progressive stroke-by-stroke artist-inked sketches with watercolor halos, sparkles, animated marker pen, and anti-repeat matching across 8 categories.
- **4 High-Retention Kinetic Caption Styles**: *Pop Badge*, *Bold Outline*, *Karaoke Bar*, and *Sketch Ribbon*.
- **Offline Zero-API Voiceover**: Built-in narrator voiceover using Windows `System.Speech` locally or `espeak-ng` on Linux/Google Cloud Run, mastered with FFmpeg studio EQ and auto-synced to scene timings — plus browser mic recording.
- **YouTube-Ready MP4 Export**: Full 1080p/720p `16:9` YouTube and `9:16` Shorts/Reels export via FFmpeg (`H.264 / AAC`), plus WebM, SRT subtitles, and JSON storyboard export.

---

## Host on Google (Cloud Run + Custom Domain)

### Option 1: 1-Click Deploy to Google Cloud Run (Recommended — includes FFmpeg MP4 Export & Offline Voiceover)

Click the **Run on Google Cloud** button above, or run in Google Cloud Shell / terminal with `gcloud`:

```bash
gcloud run deploy vtx-sketch \
  --source . \
  --region us-central1 \
  --allow-unauthenticated \
  --memory 2Gi \
  --cpu 2
```

Google Cloud Run immediately assigns a live HTTPS domain (`https://vtx-sketch-<hash>-uc.a.run.app`).

### Map Your Own Custom Domain on Google Cloud Run

1. Open **Google Cloud Console → Cloud Run → `vtx-sketch` → Manage Custom Domains** (or run `gcloud beta run domain-mappings create --service vtx-sketch --domain vtxsketch.com --region us-central1`).
2. Verify your domain ownership and add the displayed DNS `A` / `AAAA` / `CNAME` records at your domain registrar.
3. Google automatically provisions a free managed SSL certificate for your domain.

### Option 2: Firebase Hosting + Cloud Run

This repository includes [firebase.json](./firebase.json) preconfigured to route `/api/**`, `/uploads/**`, and `/exports/**` to your Cloud Run `vtx-sketch` service while serving the frontend on Google's global CDN (`https://<your-project>.web.app` + custom domain support in Firebase Console).

---

## Run Locally

```powershell
cd A:\ae
npm.cmd install
npm.cmd run build
node server/index.js
```

Open **http://localhost:3001** in your browser.

---

## Continue This App in Antigravity (`agy`)

```powershell
cd A:\ae; agy -r 8d20212c-8307-40d5-a9d9-a1381750d7c5
```
