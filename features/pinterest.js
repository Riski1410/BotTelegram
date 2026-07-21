import settings from '../settings.js';
import { retryFetch } from '../utils/retryFetch.js';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36';

export function setupPinterestCommands(bot) {
  bot.command('pinterest', async (ctx) => {
    const text = ctx.message.text || '';
    const link = text.split(' ')[1];
    if (!link) return ctx.reply('Format: /pinterest <url>');

    try {
      const res = await retryFetch(`${settings.apiUrl}/downloader/pinterest?link=${encodeURIComponent(link)}&apikey=${settings.apiKey}`, { headers: { 'User-Agent': UA } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const j = await res.json();
      if (!j.success || !j.data) throw new Error('API gagal');
      const data = j.data;
      if (data.image && data.image !== 'Tidak Ada Gambar!') {
        await ctx.replyWithPhoto({ url: data.image }, { caption: 'Pinterest image' });
      } else if (data.video) {
        await ctx.replyWithVideo({ url: data.video }, { caption: 'Pinterest video' });
      } else {
        await ctx.reply('Media tidak ditemukan.');
      }
    } catch (e) {
      console.error('[TELE:PINTEREST] error', e);
      await ctx.reply(`Gagal: ${e.message}`);
    }
  });
}
