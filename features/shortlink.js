import { retryFetch } from '../utils/retryFetch.js';
import settings from '../settings.js';

export function setupShortlinkCommands(bot) {
  bot.command('shortlink', async (ctx) => {
    const text = (ctx.message.text || '').split(' ').slice(1).join(' ').trim();
    if (!text) return ctx.reply('Format: /shortlink <url>');
    const link = /^https?:\/\//i.test(text) ? text : `https://${text}`;
    await ctx.reply('Memendekkan tautan...');
    try {
      const base = (settings.apiUrl || 'https://api.ferdev.my.id').replace(/\/$/, '');
      const key = settings.apiKey || 'key-rendsmod';
      const url = `${base}/tools/shortlink?link=${encodeURIComponent(link)}&apikey=${encodeURIComponent(key)}`;
      const res = await retryFetch(url, {}, 3, 800);
      const data = await res.json();
      if (!res.ok || !data?.success) throw new Error(data?.message || `HTTP ${res.status}`);
      const shorted = data.result || data.short || data.url;
      if (!shorted) throw new Error('API tidak mengembalikan tautan');
      await ctx.reply(`Berhasil\nAsal: ${link}\nPendek: ${shorted}`);
    } catch (e) {
      await ctx.reply(`Gagal: ${e.message}`);
    }
  });
}

export default { setupShortlinkCommands };
