import fetch from 'node-fetch';
import settings from '../settings.js';
import { retryFetch } from '../utils/retryFetch.js';
import { cacheGet, cacheSet } from '../utils/cache.js';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36';

export function setupInstagramCommands(bot) {
  // /ig <url>
  bot.command('ig', async (ctx) => {
    const text = ctx.message.text || '';
    const link = text.split(' ')[1];
    if (!link || !link.includes('instagram.com/')) {
      return ctx.reply('Format: /ig <url_instagram_post_atau_reels>');
    }
    await ctx.reply('Mengunduh media Instagram...');
    const apiEndpoint = `${settings.apiUrl}/downloader/instagram?link=${encodeURIComponent(link)}&apikey=${settings.apiKey}`;

    try {
      const cached = cacheGet(apiEndpoint);
      if (!cached) {
        const res = await retryFetch(apiEndpoint, { headers: { 'User-Agent': UA } });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const j = await res.json();
        if (!j.success || !j.data) throw new Error('API gagal');
        cacheSet(apiEndpoint, j.data, 60 * 1000);
      }
      const data = cacheGet(apiEndpoint);
      const md = data.metadata || {};
      const url = data.dlink;
      if (!url) return ctx.reply('Media tidak ditemukan.');

      const isVideo = url.toLowerCase().includes('.mp4');

      const info = `Instagram Media\n\n` +
        `Username: @${md.username || '-'}\n` +
        `Judul: ${md.title || '-'}\n` +
        `Sumber: ${md.source || link}`;

      // kirim dengan link (Telegram akan fetch sendiri). Untuk file besar, gunakan axios -> buffer
      try {
        if (isVideo) {
          await ctx.replyWithVideo({ url }, { caption: info });
        } else {
          await ctx.replyWithPhoto({ url }, { caption: info });
        }
      } catch (e) {
        // fallback download buffer
        const mediaRes = await retryFetch(url, { headers: { 'User-Agent': UA } });
        const buf = Buffer.from(await mediaRes.arrayBuffer());
        if (isVideo) await ctx.replyWithVideo({ source: buf }, { caption: info });
        else await ctx.replyWithPhoto({ source: buf }, { caption: info });
      }
    } catch (e) {
      console.error('[TELE:IG] error', e);
      await ctx.reply(`Gagal: ${e.message}`);
    }
  });
}
