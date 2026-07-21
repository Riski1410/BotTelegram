import settings from '../settings.js';
import { retryFetch } from '../utils/retryFetch.js';

export function setupBratCommands(bot) {
  bot.command('brat', async (ctx) => {
    const text = ctx.message.text || '';
    const query = text.slice(6).trim();
    if (!query) return ctx.reply('Format: /brat <text>');
    try {
      const api = `${settings.apiUrl}/maker/brat?text=${encodeURIComponent(query)}&apikey=${settings.apiKey}`;
      const res = await retryFetch(api);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      await ctx.replyWithPhoto({ source: buf }, { caption: 'BRAT' });
    } catch (e) {
      console.error('[TELE:BRAT] error', e);
      await ctx.reply(`Gagal: ${e.message}`);
    }
  });
}