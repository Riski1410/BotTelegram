import fetch from 'node-fetch';
import settings from '../settings.js';

export function setupSswebCommands(bot) {
  bot.command('ssweb', async (ctx) => {
    const text = ctx.message.text || '';
    const url = text.split(' ').slice(1).join(' ').trim();
    if (!url) return ctx.reply('Format: /ssweb <url>');
    if (!/^https?:\/\//i.test(url)) return ctx.reply('URL harus mengandung http:// atau https://');

    await ctx.reply('Mengambil screenshot...');
    try {
      const base = settings.apiUrl?.trim();
      const key = settings.apiKey?.trim();
      const api = base
        ? `${base}/tools/ssweb?url=${encodeURIComponent(url)}&apikey=${encodeURIComponent(key || '')}`
        : `https://api.ferdev.my.id/tools/ssweb?url=${encodeURIComponent(url)}&apikey=key-rendsmod`;
      const res = await fetch(api);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      await ctx.replyWithPhoto({ source: buf }, { caption: `Screenshot: ${url}` });
    } catch (e) {
      console.error('[TELE:SSWEB] error', e);
      await ctx.reply(`Gagal: ${e.message}`);
    }
  });
}
