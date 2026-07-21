import settings from '../settings.js';
import { retryFetch } from '../utils/retryFetch.js';

export function setupCarbonCommands(bot) {
  bot.command('carbon', async (ctx) => {
    const text = ctx.message.text || '';
    const query = text.slice(8).trim();
    if (!query) return ctx.reply('Format: /carbon <text>');
    try {
      const api = `${settings.apiUrl}/maker/carbon?text=${encodeURIComponent(query)}&apikey=${settings.apiKey}`;
      const res = await retryFetch(api);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      await ctx.replyWithPhoto({ source: buf }, { caption: 'Carbon image' });
    } catch (e) {
      console.error('[TELE:CARBON] error', e);
      await ctx.reply(`Gagal: ${e.message}`);
    }
  });
}
