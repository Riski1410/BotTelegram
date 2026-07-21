import { retryFetch } from '../utils/retryFetch.js';
import settings from '../settings.js';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36';

export function setupTwitterCommands(bot) {
  const handler = async (ctx) => {
    const text = ctx.message.text || '';
    const link = text.split(' ').slice(1).join(' ').trim();
    if (!link) return ctx.reply('Format: /x <url>');
    if (!link.includes('twitter.com') && !link.includes('x.com')) {
      return ctx.reply('Link tidak valid. Gunakan link Twitter/X.');
    }
    await ctx.reply('Mengunduh dari Twitter/X...');
    try {
      const base = settings.apiUrl?.trim();
      const key = settings.apiKey?.trim();
      const api = base
        ? `${base}/downloader/twitter?link=${encodeURIComponent(link)}&apikey=${encodeURIComponent(key || '')}`
        : `https://api.ferdev.my.id/downloader/twitter?link=${encodeURIComponent(link)}&apikey=key-rendsmod`;
      const res = await retryFetch(api, { headers: { 'User-Agent': UA, 'Accept': 'application/json' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const j = await res.json();
      if (!j.success || !j.result) throw new Error('API gagal');
      const r = j.result;
      // Ambil URL terbaik dari struktur: { HD: { resolution, url }, ... }
      const pickUrl = (obj) => {
        if (!obj) return null;
        if (typeof obj === 'string') return obj;
        if (typeof obj.url === 'string') return obj.url;
        for (const v of Object.values(obj)) {
          if (typeof v === 'string' && /^https?:\/\//i.test(v)) return v;
          if (v && typeof v === 'object' && typeof v.url === 'string') return v.url;
        }
        return null;
      };
      const mediaUrl = pickUrl(r.HD) || pickUrl(r.SEMI_HD) || pickUrl(r.SD);
      if (!mediaUrl) return ctx.reply('Tidak ada media yang dapat diunduh.');
      try {
        await ctx.replyWithVideo({ url: mediaUrl }, { caption: 'Twitter/X video' });
      } catch (e) {
        const mRes = await retryFetch(mediaUrl, { headers: { 'User-Agent': UA } });
        const buf = Buffer.from(await mRes.arrayBuffer());
        await ctx.replyWithVideo({ source: buf }, { caption: 'Twitter/X video' });
      }
    } catch (e) {
      console.error('[TELE:TWITTER] error', e);
      await ctx.reply(`Gagal: ${e.message}`);
    }
  };

  bot.command('x', handler);
  bot.command('twitter', handler);

  // Command khusus video dengan pemilihan resolusi: /xvid <url>
  bot.command('xvid', async (ctx) => {
    const text = ctx.message.text || '';
    const link = text.split(' ').slice(1).join(' ').trim();
    if (!link) return ctx.reply('Format: /xvid <url>');
    if (!link.includes('twitter.com') && !link.includes('x.com')) {
      return ctx.reply('Link tidak valid. Gunakan link Twitter/X.');
    }
    await ctx.reply('Mengambil daftar resolusi video...');
    try {
      const base = settings.apiUrl?.trim();
      const key = settings.apiKey?.trim();
      const api = base
        ? `${base}/downloader/twitter?link=${encodeURIComponent(link)}&apikey=${encodeURIComponent(key || '')}`
        : `https://api.ferdev.my.id/downloader/twitter?link=${encodeURIComponent(link)}&apikey=key-rendsmod`;
      const res = await retryFetch(api, { headers: { 'User-Agent': UA, 'Accept': 'application/json' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const j = await res.json();
      if (!j.success || !j.result) throw new Error('API gagal');
      const r = j.result;
      // Kumpulkan opsi resolusi yang tersedia
      const options = [];
      for (const key of ['HD', 'SEMI_HD', 'SD']) {
        if (r[key]) {
          const obj = r[key];
          // Bentuk yang diberikan user: { resolution, url }
          const resolution = obj.resolution || key;
          const url = obj.url || null;
          if (url) options.push({ key, resolution, url });
        }
      }
      if (!options.length) return ctx.reply('Tidak ada video yang tersedia.');

      // Buat tombol dinamis untuk setiap resolusi
      const rows = options.map(o => [{ text: o.resolution, callback_data: `xvid:pick:${encodeURIComponent(o.url)}` }]);
      await ctx.reply('Pilih resolusi video:', {
        reply_markup: { inline_keyboard: rows }
      });
    } catch (e) {
      console.error('[TELE:XVID] error', e);
      await ctx.reply(`Gagal: ${e.message}`);
    }
  });

  // Handler tombol untuk mengirim video berdasarkan resolusi pilihan
  bot.action(/^xvid:pick:(.+)$/i, async (ctx) => {
    try {
      const enc = ctx.match[1];
      const mediaUrl = decodeURIComponent(enc);
      await ctx.answerCbQuery('Mengirim video...');
      try {
        await ctx.replyWithVideo({ url: mediaUrl }, { caption: 'Twitter/X video' });
      } catch (e) {
        const mRes = await retryFetch(mediaUrl, { headers: { 'User-Agent': UA } });
        const buf = Buffer.from(await mRes.arrayBuffer());
        await ctx.replyWithVideo({ source: buf }, { caption: 'Twitter/X video' });
      }
    } catch (e) {
      console.error('[TELE:XVID-SEND] error', e);
      await ctx.reply('Gagal mengirim video.');
    }
  });
}
