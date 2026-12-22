import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

function hasCommand(cmd) {
  try {
    const res = spawnSync(cmd, ['--version'], { encoding: 'utf8', timeout: 4000 });
    return res.status === 0;
  } catch {
    return false;
  }
}

export function isOfflineTtsAvailable() {
  if (process.platform === 'win32') return true;
  return hasCommand('espeak-ng') || hasCommand('espeak');
}

/**
 * Lists installed offline voices (Windows System.Speech on Windows, espeak-ng on Linux/Cloud Run).
 */
export function listOfflineVoices() {
  if (process.platform === 'win32') {
    const psScript = `
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech
$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
$voices = @()
foreach ($v in $synth.GetInstalledVoices()) {
  if ($v.Enabled) {
    $info = $v.VoiceInfo
    $voices += [PSCustomObject]@{
      name = $info.Name
      culture = $info.Culture.Name
      gender = $info.Gender.ToString()
      description = $info.Description
    }
  }
}
$synth.Dispose()
ConvertTo-Json -InputObject $voices -Compress
`;
    const res = spawnSync(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', psScript],
      { encoding: 'utf8', timeout: 10000 }
    );
    if (res.status === 0 && res.stdout.trim()) {
      try {
        const parsed = JSON.parse(res.stdout.trim());
        return Array.isArray(parsed) ? parsed : [parsed];
      } catch {}
    }
    return [];
  }

  // Linux / Google Cloud Run offline voices via espeak-ng
  if (hasCommand('espeak-ng') || hasCommand('espeak')) {
    return [
      { name: 'en-us+m3', culture: 'en-US', gender: 'Male', description: 'VTX Narrator Male (US)' },
      { name: 'en-us+f3', culture: 'en-US', gender: 'Female', description: 'VTX Narrator Female (US)' },
      { name: 'en-gb+m2', culture: 'en-GB', gender: 'Male', description: 'VTX Storyteller (UK)' },
      { name: 'en-gb+f2', culture: 'en-GB', gender: 'Female', description: 'VTX Studio Female (UK)' },
    ];
  }
  return [];
}

function probeDurationSec(filePath) {
  const res = spawnSync(
    'ffprobe',
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', filePath],
    { encoding: 'utf8', timeout: 8000 }
  );
  const val = parseFloat((res.stdout || '').trim());
  return Number.isFinite(val) && val > 0 ? val : 0;
}

function getPolishFilter(polish) {
  switch (polish) {
    case 'deep-storyteller':
      return 'asetrate=44100*0.95,aresample=44100,atempo=1.0526,highpass=f=70,equalizer=f=160:width_type=o:width=1.2:g=3.5,acompressor=threshold=-18dB:ratio=3:attack=15:release=120,loudnorm=I=-16:TP=-1.5:LRA=11';
    case 'crisp-studio':
      return 'aresample=44100,highpass=f=85,equalizer=f=3800:width_type=o:width=1.4:g=2.8,acompressor=threshold=-16dB:ratio=2.5:attack=12:release=100,loudnorm=I=-16:TP=-1.5:LRA=11';
    case 'raw':
      return 'aresample=44100,loudnorm=I=-16:TP=-1.5:LRA=11';
    case 'warm-youtube':
    default:
      return 'aresample=44100,highpass=f=75,equalizer=f=185:width_type=o:width=1.2:g=2.6,equalizer=f=3100:width_type=o:width=1.3:g=2.0,acompressor=threshold=-18dB:ratio=3:attack=15:release=120,loudnorm=I=-16:TP=-1.5:LRA=11';
  }
}

/**
 * Generates a real offline voiceover MP3 synchronized to every scene using
 * Windows System.Speech (Windows) or espeak-ng (Linux / Google Cloud Run) + FFmpeg mastering.
 */
export function generateOfflineVoiceover({
  scenes,
  voiceName = '',
  rate = 0,
  polish = 'warm-youtube',
  syncDurations = true,
  outputDir,
}) {
  if (!Array.isArray(scenes) || scenes.length === 0) {
    throw new Error('No scenes provided for voiceover generation.');
  }

  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vtx_sketch_tts_'));
  try {
    const clampedRate = Math.max(-5, Math.min(5, Math.round(Number(rate) || 0)));
    const jobs = scenes.map((sc, idx) => ({
      index: idx,
      id: String(sc.id || `scene_${idx}`),
      text: String(sc.narration || '').replace(/\s+/g, ' ').trim(),
      requestedDuration: Math.max(1.5, Number(sc.duration) || 4.5),
      wavPath: path.join(workDir, `raw_${idx}.wav`),
    }));

    let usedVoice = voiceName || 'System Voice';

    if (process.platform === 'win32') {
      const manifestPath = path.join(workDir, 'manifest.json');
      fs.writeFileSync(
        manifestPath,
        JSON.stringify({ voiceName: String(voiceName || ''), rate: clampedRate, jobs }, null, 2),
        'utf8'
      );

      const psFile = path.join(workDir, 'synth.ps1');
      const psCode = `
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech
$data = Get-Content -Raw -Encoding UTF8 -Path '${manifestPath.replace(/'/g, "''")}' | ConvertFrom-Json
$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
$synth.Volume = 100
$synth.Rate = [int]$data.rate
if ($data.voiceName -and $data.voiceName.Length -gt 0) {
  try {
    $synth.SelectVoice($data.voiceName)
  } catch {}
}
$selectedVoice = $synth.Voice.Name
foreach ($job in $data.jobs) {
  if ($job.text -and $job.text.Length -gt 0) {
    $synth.SetOutputToWaveFile($job.wavPath)
    $synth.Speak($job.text)
    $synth.SetOutputToNull()
  }
}
$synth.Dispose()
Write-Output $selectedVoice
`;
      fs.writeFileSync(psFile, psCode, 'utf8');

      const psRes = spawnSync(
        'powershell.exe',
        ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', psFile],
        { encoding: 'utf8', timeout: 600000 }
      );
      if (psRes.status !== 0) {
        throw new Error(`Windows TTS synthesis failed: ${psRes.stderr || psRes.stdout || 'unknown error'}`);
      }
      usedVoice = (psRes.stdout || '').trim().split(/\r?\n/).pop() || usedVoice;
    } else {
      // Linux / Google Cloud Run synthesis using espeak-ng
      const bin = hasCommand('espeak-ng') ? 'espeak-ng' : hasCommand('espeak') ? 'espeak' : null;
      if (!bin) {
        throw new Error('Offline Linux TTS (espeak-ng) is not installed in this environment.');
      }
      const voiceArg = /^[a-zA-Z0-9_+-]+$/.test(voiceName) ? voiceName : 'en-us+m3';
      const wpm = Math.max(115, Math.min(220, 158 + clampedRate * 12));
      usedVoice = voiceArg;

      for (const job of jobs) {
        if (!job.text) continue;
        const r = spawnSync(
          bin,
          ['-v', voiceArg, '-s', String(wpm), '-w', job.wavPath, job.text],
          { encoding: 'utf8', timeout: 30000 }
        );
        if (r.status !== 0) {
          throw new Error(`espeak-ng failed on scene ${job.index + 1}: ${r.stderr || ''}`);
        }
      }
    }

    const paddedFiles = [];
    const sceneTimings = [];

    for (const job of jobs) {
      const paddedPath = path.join(workDir, `pad_${job.index}.wav`);
      const hasSpeech = fs.existsSync(job.wavPath) && fs.statSync(job.wavPath).size > 100;
      const spokenDur = hasSpeech ? probeDurationSec(job.wavPath) : 0;

      const finalDur = syncDurations
        ? Number(Math.max(2.4, spokenDur > 0 ? spokenDur + 0.48 : job.requestedDuration).toFixed(2))
        : Number(Math.max(1.5, job.requestedDuration).toFixed(2));

      sceneTimings.push({
        id: job.id,
        spokenDuration: Number(spokenDur.toFixed(2)),
        duration: finalDur,
      });

      if (hasSpeech) {
        const ff = spawnSync('ffmpeg', [
          '-y',
          '-i',
          job.wavPath,
          '-af',
          `adelay=120|120,aresample=44100,apad=whole_dur=${finalDur}`,
          '-t',
          String(finalDur),
          '-ar',
          '44100',
          '-ac',
          '1',
          paddedPath,
        ]);
        if (ff.status !== 0) {
          throw new Error(`FFmpeg padding failed on scene ${job.index + 1}`);
        }
      } else {
        const ff = spawnSync('ffmpeg', [
          '-y',
          '-f',
          'lavfi',
          '-i',
          'anullsrc=r=44100:cl=mono',
          '-t',
          String(finalDur),
          paddedPath,
        ]);
        if (ff.status !== 0) {
          throw new Error(`FFmpeg silence generation failed on scene ${job.index + 1}`);
        }
      }

      paddedFiles.push(paddedPath);
    }

    const concatListPath = path.join(workDir, 'concat.txt');
    const concatContent = paddedFiles
      .map((f) => `file '${f.replace(/\\/g, '/').replace(/'/g, "'\\''")}'`)
      .join('\n');
    fs.writeFileSync(concatListPath, concatContent, 'utf8');

    const outFilename = `voiceover_${Date.now()}.mp3`;
    const outPath = path.join(outputDir, outFilename);
    const filterChain = getPolishFilter(polish);

    const mixRes = spawnSync(
      'ffmpeg',
      [
        '-y',
        '-f',
        'concat',
        '-safe',
        '0',
        '-i',
        concatListPath,
        '-af',
        filterChain,
        '-c:a',
        'libmp3lame',
        '-b:a',
        '192k',
        outPath,
      ],
      { encoding: 'utf8', timeout: 600000 }
    );

    if (mixRes.status !== 0 || !fs.existsSync(outPath)) {
      throw new Error(`FFmpeg voiceover mastering failed: ${(mixRes.stderr || '').slice(-400)}`);
    }

    const totalDuration = Number(
      sceneTimings.reduce((acc, s) => acc + s.duration, 0).toFixed(2)
    );

    return {
      ok: true,
      url: `/uploads/${outFilename}`,
      name: `Offline Voice (${usedVoice.replace(/\s*Desktop$/i, '')}).mp3`,
      voice: usedVoice,
      totalDuration,
      sceneTimings,
    };
  } finally {
    try {
      fs.rmSync(workDir, { recursive: true, force: true });
    } catch {}
  }
}
