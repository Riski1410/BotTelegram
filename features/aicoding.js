import settings from '../settings.js';
import { retryFetch } from '../utils/retryFetch.js';

export function setupAICodingCommands(bot) {
  bot.command('coding', async (ctx) => {
    const text = ctx.message.text || '';
    const prompt = text.split(' ').slice(1).join(' ').trim();
    if (!prompt) return ctx.reply('Format: /coding <pertanyaan>');
    try {
      const api = `${settings.apiUrl}/ai/aicoding?prompt=${encodeURIComponent(prompt)}&apikey=${settings.apiKey}`;
      const res = await retryFetch(api);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const j = await res.json();
      if (!j.success) throw new Error(j.message || 'API gagal');
      await ctx.reply(j.message);
    } catch (e) {
      console.error('[TELE:AICODING] error', e);
      await ctx.reply(`❌ Gagal: ${e.message}`);
    }
  });
}
