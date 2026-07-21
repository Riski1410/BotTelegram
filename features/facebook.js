import settings from '../settings.js';
import { retryFetch } from '../utils/retryFetch.js';
import { cacheGet, cacheSet } from '../utils/cache.js';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36';

export function setupFacebookCommands(bot) {
  bot.command('facebook', async (ctx) => {
    const text = ctx.message.text || '';
    const link = text.split(' ')[1];
    if (!link) return ctx.reply('Format: /facebook <url>');

    const apiEndpoint = `${settings.apiUrl}/downloader/facebook?link=${encodeURIComponent(link)}&apikey=${settings.apiKey}`;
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
      const url = data.hd || data.sd;
      if (!url) return ctx.reply('Media tidak ditemukan.');
      await ctx.replyWithVideo({ url }, { caption: `Facebook video\nJudul: ${data.title || '-'}` });
    } catch (e) {
      console.error('[TELE:FACEBOOK] error', e);
      await ctx.reply(`Gagal: ${e.message}`);
    }
  });
}
