import settings from '../settings.js';
import { retryFetch } from '../utils/retryFetch.js';

export function setupPlayCommands(bot) {
  bot.command('play', async (ctx) => {
    const text = ctx.message.text || '';
    const query = text.split(' ').slice(1).join(' ').trim();
    if (!query) return ctx.reply('Format: /play <judul lagu lengkap>');
    await ctx.reply('Mencari lagu...');
    try {
      const api = `${settings.apiUrl2}?query=${encodeURIComponent(query)}`;
      const res = await retryFetch(api);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const j = await res.json();
      if (!j.status || !j.result.status) throw new Error(j.message || 'API gagal');
      const fullTitle = j.result.metadata.title;
      const audioUrl = j.result.download.url;

      // Parse title and artist
      let artist = 'Unknown Artist';
      let songTitle = fullTitle;
      if (fullTitle.includes(' - ')) {
        const parts = fullTitle.split(' - ');
        artist = parts[0].trim();
        songTitle = parts.slice(1).join(' - ').trim();
      }

      const filename = `${fullTitle}.mp3`;

      await ctx.replyWithAudio({ url: audioUrl }, { 
        caption: fullTitle,
        title: songTitle,
        performer: artist,
        filename: filename
      });
    } catch (e) {
      console.error('[TELE:PLAY] error', e);
      await ctx.reply(`Gagal: ${e.message}`);
    }
  });
}