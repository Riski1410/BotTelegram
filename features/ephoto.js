import { retryFetch } from '../utils/retryFetch.js';

const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';

async function textToForm(texts) {
  const params = new URLSearchParams();
  // EPhoto expects multiple text fields as text[]
  for (const t of texts) params.append('text[]', t);
  return params;
}

async function ephotoGenerate(templateUrl, texts = []) {
  // 1) Load template page to extract tokens (capture cookies)
  const res = await retryFetch(templateUrl, { headers: { 'user-agent': UA } }, 3, 800);
  if (!res.ok) throw new Error(`Template HTTP ${res.status}`);
  const html = await res.text();

  // Cookie jar
  let cookie = '';
  try {
    const setCookies = res.headers.raw?.()['set-cookie'] || [];
    cookie = setCookies
      .map(sc => sc.split(';')[0])
      .filter(Boolean)
      .join('; ');
  } catch {}

  const token = /name=\"token\"\s+value=\"([^\"]+)\"/i.exec(html)?.[1];
  const buildServer = /name=\"build_server\"\s+value=\"([^\"]+)\"/i.exec(html)?.[1];
  const buildServerId = /name=\"build_server_id\"\s+value=\"([^\"]+)\"/i.exec(html)?.[1];
  const submitVal = /name=\"submit\"\s+value=\"([^\"]*)\"/i.exec(html)?.[1];
  if (!token || !buildServer || !buildServerId) {
    throw new Error('Gagal mengambil token template');
  }

  // Resolve action endpoint correctly (absolute URL)
  const origin = new URL(templateUrl).origin;
  const actionMatch = /<form[^>]*action=\"([^\"]+)\"/i.exec(html)?.[1];
  const effectUrl = actionMatch
    ? new URL(actionMatch, origin).href
    : new URL('/effect/create-image', origin).href;

  // Ensure the number of text fields matches template's expectation
  const textFieldCount = (html.match(/name=\"text\[\]\"/gi) || []).length || texts.length || 1;
  const padded = Array.from({ length: textFieldCount }, (_, i) => texts[i] ?? '');

  const form = await textToForm(padded);
  form.set('token', token);
  form.set('build_server', buildServer);
  form.set('build_server_id', buildServerId);
  form.set('lang', 'en');
  if (typeof submitVal === 'string') form.set('submit', submitVal);

  const gen = await retryFetch(effectUrl, {
    method: 'POST',
    headers: {
      'user-agent': UA,
  'content-type': 'application/x-www-form-urlencoded; charset=UTF-8',
      'x-requested-with': 'XMLHttpRequest',
  'accept': 'application/json, text/javascript, */*; q=0.01',
  'accept-language': 'en-US,en;q=0.9,id;q=0.8',
  'sec-fetch-site': 'same-origin',
  'sec-fetch-mode': 'cors',
  'sec-fetch-dest': 'empty',
      'origin': origin,
      'referer': templateUrl,
      ...(cookie ? { cookie } : {}),
    },
    body: form.toString(),
  }, 3, 800);
  if (!gen.ok) throw new Error(`Generate HTTP ${gen.status}`);

  // Response could be JSON or HTML with JSON string
  const raw = await gen.text();
  let json;
  try {
    json = JSON.parse(raw);
  } catch {}
  if (!json) {
    const m = raw.match(/\{\s*\"(image|fullsize_image|url)\"\s*:\s*\"([^\"]+)\"[^}]*\}/);
    if (m) json = { image: m[2] };
  }
  if (!json) throw new Error('Respon generate tidak diketahui');

  const imagePath = json.fullsize_image || json.image || json.url;
  if (!imagePath) throw new Error('Gagal menemukan URL gambar');
  const imageUrl = imagePath.startsWith('http') ? imagePath : `${buildServer}${imagePath}`;

  const imgRes = await retryFetch(imageUrl, {
    headers: { 'user-agent': UA, ...(cookie ? { cookie } : {}) },
  }, 3, 800);
  if (!imgRes.ok) throw new Error(`Image HTTP ${imgRes.status}`);
  const buf = Buffer.from(await imgRes.arrayBuffer());
  return { buffer: buf, url: imageUrl };
}

function parseTwoTexts(input) {
  // Prefer delimiter |
  if (input.includes('|')) {
    const [a, b] = input.split('|').map(s => s.trim());
    return [a || '', b || ''];
  }
  // Fallback: single text becomes first, second empty
  return [input.trim(), ''];
}

export function setupEPhotoCommands(bot) {
  // Pornhub logo template
  const TEMPLATES = {
    pornhub: 'https://ephoto360.com/create-pornhub-style-logos-online-free-549.html',
  };

  bot.command('pornhub', async (ctx) => {
    const text = (ctx.message.text || '').split(' ').slice(1).join(' ').trim();
    if (!text) return ctx.reply('Format: /pornhub <text1|text2>\nContoh: /pornhub Rends|Mod');
    const [t1, t2] = parseTwoTexts(text);
    await ctx.reply('Membuat gambar...');
    try {
      const { buffer } = await ephotoGenerate(TEMPLATES.pornhub, [t1, t2]);
      await ctx.replyWithPhoto({ source: buffer }, { caption: `EPhoto Pornhub\n- Teks1: ${t1 || '-'}\n- Teks2: ${t2 || '-'}` });
    } catch (e) {
      await ctx.reply(`Gagal: ${e.message}`);
    }
  });
}

export default {
  setupEPhotoCommands,
};
