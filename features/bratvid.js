import settings from '../settings.js';
import { retryFetch } from '../utils/retryFetch.js';

export function setupBratvidCommands(bot) {
  bot.command('bratvid', async (ctx) => {
    const text = ctx.message.text || '';
    const query = text.slice(8).trim();
    if (!query) return ctx.reply('Format: /bratvid <text>');
    try {
      const api = `${settings.apiUrl}/maker/bratvid?text=${encodeURIComponent(query)}&apikey=${settings.apiKey}`;
      const res = await retryFetch(api);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      await ctx.replyWithVideo({ source: buf }, { caption: 'BRATVID' });
    } catch (e) {
      console.error('[TELE:BRATVID] error', e);
      await ctx.reply(`Gagal: ${e.message}`);
    }
  });
}
