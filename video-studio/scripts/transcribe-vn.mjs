import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { downloadWhisperModel, installWhisperCpp, toCaptions, transcribe } from '@remotion/install-whisper-cpp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const studioRoot = path.resolve(__dirname, '..');
const whisperPath = path.join(studioRoot, 'whisper.cpp');
const model = 'small';
const whisperVersion = '1.5.5';

const inputPath = process.argv[2];
if (!inputPath || !fs.existsSync(inputPath)) {
  console.error('File WAV input tidak ditemukan.');
  process.exit(1);
}

async function main() {
  if (!fs.existsSync(path.join(whisperPath, 'main'))) {
    await installWhisperCpp({ to: whisperPath, version: whisperVersion });
  }
  const modelFile = path.join(whisperPath, `ggml-${model}.bin`);
  if (!fs.existsSync(modelFile)) {
    await downloadWhisperModel({ model, folder: whisperPath });
  }

  const whisperOutput = await transcribe({
    model,
    whisperPath,
    whisperCppVersion: whisperVersion,
    inputPath,
    language: 'id',
    tokenLevelTimestamps: true,
    printOutput: false,
  });

  const { captions } = toCaptions({ whisperCppOutput: whisperOutput });
  process.stdout.write(JSON.stringify({ ok: true, captions }));
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
