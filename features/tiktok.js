import settings from '../settings.js';
import { retryFetch } from '../utils/retryFetch.js';
import { cacheGet, cacheSet } from '../utils/cache.js';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36';

export function setupTiktokCommands(bot) {
  bot.command('tiktok', async (ctx) => {
    const text = ctx.message.text || '';
    const link = text.split(' ')[1];
    if (!link) return ctx.reply('Format: /tiktok <url>');

    await ctx.reply('Sedang mengunduh media TikTok...');

    const apiEndpoint = `${settings.apiUrl}/downloader/tiktok?link=${encodeURIComponent(link)}&apikey=${settings.apiKey}`;
    try {
      const cached = cacheGet(apiEndpoint);
      if (!cached) {
        const res = await retryFetch(apiEndpoint, { headers: { 'User-Agent': UA } });
        let j;
        try {
          j = await res.json();
        } catch (err) {
          console.error('[TELE:TIKTOK] JSON parse error', err);
          const raw = await res.text();
          await ctx.reply(`Gagal parsing JSON. Status: ${res.status}\nRaw: ${raw.slice(0, 500)}`);
          return;
        }
        if (j.status === 200) {
          console.log('[TELE:TIKTOK] Status: Rest API memberikan Respon');
        }
        if (!j.success || !j.data) {
          await ctx.reply(`API gagal. Status: ${res.status}\nBody: ${JSON.stringify(j).slice(0, 500)}`);
          return;
        }
        cacheSet(apiEndpoint, j.data, 60 * 1000);
      }
      const data = cacheGet(apiEndpoint);
      // Coba semua kemungkinan field video
      const videoFields = ['play', 'nowatermark', 'video', 'hd', 'sd', 'watermark'];
      let videoUrl = null;
      for (const field of videoFields) {
        if (data[field]) {
          videoUrl = data[field];
          try {
            await ctx.replyWithVideo({ url: videoUrl }, { caption: 'TikTok video' });
            return;
          } catch (err) {
            console.error(`[TELE:TIKTOK] Gagal upload video dari field ${field}:`, err);
          }
        }
      }
      // Jika semua gagal, kirim link video
      if (videoUrl) {
        await ctx.reply(`Video TikTok: ${videoUrl}`);
      } else {
        await ctx.reply('Media tidak ditemukan. Data: ' + JSON.stringify(data).slice(0, 500));
      }
    } catch (e) {
      console.error('[TELE:TIKTOK] error', e);
      await ctx.reply(`Gagal: ${e.message}`);
    }
  });
}
