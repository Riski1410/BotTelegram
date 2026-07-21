import fetch from 'node-fetch';
import settings from '../settings.js';
import { retryFetch } from '../utils/retryFetch.js';
import { cacheGet, cacheSet } from '../utils/cache.js';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36';

export function setupSoundMemeCommands(bot) {
  bot.command('soundmeme', async (ctx) => {
    const text = ctx.message.text || '';
    const query = text.split(' ').slice(1).join(' ');
    
    if (!query) {
      return ctx.reply('Format: /soundmeme <query>');
    }

    await ctx.reply(`Mencari sound meme: ${query}...`);
    const apiEndpoint = `${settings.apiUrlVreden}/api/v1/search/soundmeme?query=${encodeURIComponent(query)}`;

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

      const results = data.search_data || [];
      if (results.length === 0) {
        return ctx.reply('Tidak ditemukan sound meme untuk query tersebut.');
      }

      // Limit to avoid spamming too much, but user said "dikirim semua"
      // We'll send them all but with a small delay to avoid rate limits
      let successCount = 0;
      for (const item of results) {
        try {
          // Download buffer
          const audioRes = await retryFetch(item.sound_link, { headers: { 'User-Agent': UA } });
          if (!audioRes.ok) continue;
          const buffer = Buffer.from(await audioRes.arrayBuffer());

          await ctx.replyWithAudio({ source: buffer, filename: `${item.title}.mp3` }, {
            title: item.title,
            performer: 'SoundMeme'
          });
          successCount++;
          // Small delay
          await new Promise(resolve => setTimeout(resolve, 500));
        } catch (err) {
          console.error(`Gagal mengirim audio ${item.title}:`, err.message);
        }
      }

      await ctx.reply(`Berhasil mengirim ${successCount} audio sound meme.`);
    } catch (e) {
      console.error(e);
      ctx.reply('Gagal mencari sound meme. Silakan coba lagi nanti.');
    }
  });
}
