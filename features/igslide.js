import fetch from 'node-fetch';
import settings from '../settings.js';
import { retryFetch } from '../utils/retryFetch.js';
import { cacheGet, cacheSet } from '../utils/cache.js';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36';

export function setupIgSlideCommands(bot) {
  bot.command('igslide', async (ctx) => {
    const text = ctx.message.text || '';
    const link = text.split(' ')[1];
    if (!link || !link.includes('instagram.com/')) {
      return ctx.reply('Format: /igslide <url_instagram_slide>');
    }
    await ctx.reply('Mengunduh slide Instagram...');
    const apiEndpoint = `${settings.apiUrlVreden}/api/v1/download/instagram?url=${encodeURIComponent(link)}`;

    try {
      const cached = cacheGet(apiEndpoint);
      let data;
      if (!cached) {
        const res = await retryFetch(apiEndpoint, { headers: { 'User-Agent': UA } });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const j = await res.json();
        if (!j.status || !j.result) throw new Error('API gagal');
        data = j.result;
        cacheSet(apiEndpoint, data, 60 * 1000);
      } else {
        data = cached;
      }

      const images = data.data.filter(item => item.type === 'image');
      if (images.length === 0) return ctx.reply('Tidak ada slide foto ditemukan.');

      // Telegram media group limit is 10
      const limitedImages = images.slice(0, 10);

      const mediaGroup = limitedImages.map((img, index) => ({
        type: 'photo',
        media: img.url,
        caption: index === 0 ? `Instagram Slide\n\nUsername: @${data.profile.username || '-'}\nCaption: ${data.caption.text || '-'}` : ''
      }));

      await ctx.replyWithMediaGroup(mediaGroup);
    } catch (e) {
      console.error(e);
      ctx.reply('Gagal mengunduh slide Instagram. Pastikan link valid.');
    }
  });
}
