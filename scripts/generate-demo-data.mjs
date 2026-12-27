import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WelshDictionary } from '../../ClicCymraeg/src/dictionary.ts';
import { splitSubtitleText } from '../../ClicCymraeg/src/tokenizer.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const siteDir = path.resolve(__dirname, '..');
const extDir = path.resolve(siteDir, '..', 'ClicCymraeg');
const dictDir = path.join(extDir, 'public', 'dict');

function parseTimestamp(ts) {
  const parts = ts.trim().split(':');
  if (parts.length === 3) {
    return Number(parts[0]) * 3600 + Number(parts[1]) * 60 + Number(parts[2]);
  }
  if (parts.length === 2) {
    return Number(parts[0]) * 60 + Number(parts[1]);
  }
  return 0;
}

function parseVtt(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8').replace(/\r\n/g, '\n');
  const blocks = raw.split(/\n{2,}/);
  const cues = [];

  for (const block of blocks) {
    const lines = block
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) continue;

    const timeIdx = lines.findIndex((l) => l.includes('-->'));
    if (timeIdx === -1) continue;

    const [startRaw, endRaw] = lines[timeIdx].split('-->');
    const start = parseTimestamp(startRaw);
    const end = parseTimestamp(endRaw.trim().split(/\s+/)[0]);
    const text = lines
      .slice(timeIdx + 1)
      .join(' ')
      .replace(/<[^>]+>/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    if (text) {
      cues.push({
        start: Math.round(start * 1000) / 1000,
        end: Math.round(end * 1000) / 1000,
        text,
      });
    }
  }

  return cues;
}

function loadDictionary() {
  const index = JSON.parse(
    fs.readFileSync(path.join(dictDir, 'index.json'), 'utf8'),
  );
  const lemmas = Object.create(null);
  const forms = Object.create(null);

  for (const rel of index.lemmas) {
    const full = path.join(extDir, 'public', rel);
    Object.assign(lemmas, JSON.parse(fs.readFileSync(full, 'utf8')));
  }
  for (const rel of index.forms) {
    const full = path.join(extDir, 'public', rel);
    Object.assign(forms, JSON.parse(fs.readFileSync(full, 'utf8')));
  }

  return new WelshDictionary({
    lemmas,
    forms,
    ...(index.queryPriorities ? { queryPriorities: index.queryPriorities } : {}),
  });
}

function findMatchingEnglish(cyCue, enCues) {
  let bestText = '';
  let bestOverlap = 0;

  for (const en of enCues) {
    const overlap = Math.min(cyCue.end, en.end) - Math.max(cyCue.start, en.start);
    if (overlap > bestOverlap) {
      bestOverlap = overlap;
      bestText = en.text;
    }
  }

  return bestText;
}

const cyCues = parseVtt(path.join(siteDir, 'src', 'data', 'demo.cy.vtt'));
const enCues = parseVtt(path.join(siteDir, 'src', 'data', 'demo.en.vtt'));
const dictionary = loadDictionary();

const dictMap = Object.create(null);
const sigToId = new Map();
let nextId = 0;

function registerLookup(result) {
  if (!result || result.entries.length === 0) return undefined;

  const compact = {
    q: result.query,
    e: result.entries.slice(0, 4).map((entry) => {
      const item = {
        w: entry.word,
        p: entry.pos,
        g: entry.glosses.slice(0, 4),
      };
      if (entry.inflectionNote) item.n = entry.inflectionNote;
      return item;
    }),
  };

  const sig = JSON.stringify(compact);
  let id = sigToId.get(sig);
  if (id === undefined) {
    id = String(nextId++);
    sigToId.set(sig, id);
    dictMap[id] = compact;
  }
  return id;
}

const cues = cyCues.map((cyCue) => {
  const tokens = splitSubtitleText(cyCue.text);
  const wordTexts = tokens.filter((t) => t.isWord).map((t) => t.text);
  let wordIdx = 0;

  const parts = tokens.map((tok) => {
    if (!tok.isWord) {
      return { t: tok.text };
    }

    const { result, spanLength } = dictionary.lookupWithContext(
      wordTexts,
      wordIdx,
    );
    wordIdx++;

    const part = { t: tok.text, w: 1 };
    const id = registerLookup(result);
    if (id !== undefined) part.k = id;
    if (spanLength > 1) part.s = spanLength;
    return part;
  });

  return {
    start: cyCue.start,
    end: cyCue.end,
    cy: cyCue.text,
    en: findMatchingEnglish(cyCue, enCues),
    parts,
  };
});

const outDir = path.join(siteDir, 'src', 'data');
fs.mkdirSync(outDir, { recursive: true });
const outPath = path.join(outDir, 'demo-data.json');
const payload = JSON.stringify({ cues, dict: dictMap });
fs.writeFileSync(outPath, payload, 'utf8');

console.log(
  `Generated ${outPath}: ${cues.length} cues, ${Object.keys(dictMap).length} unique lookups, ${(Buffer.byteLength(payload) / 1024).toFixed(1)} KiB`,
);
