import settings from '../settings.js';
import fetch from 'node-fetch';

export function setupQrCommands(bot) {
  bot.command('toqr', async (ctx) => {
    const text = ctx.message.text || '';
    const payload = text.slice(6).trim();
    if (!payload) return ctx.reply('Format: /toqr <text_atau_url>');
    await ctx.reply('Generating QR Code...');
    try {
      const url = `https://api.ferdev.my.id/tools/text2qr?text=${encodeURIComponent(payload)}&apikey=key-rendsmod`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      await ctx.replyWithPhoto({ source: buf }, { caption: `QR untuk: ${payload}` });
    } catch (e) {
      console.error('[TELE:TOQR] error', e);
      await ctx.reply(`Gagal: ${e.message}`);
    }
  });
}
