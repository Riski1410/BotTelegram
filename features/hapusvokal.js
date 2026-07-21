import fetch from 'node-fetch';

export function setupHapusVokalCommands(bot) {
  // Hanya via URL karena Telegram upload parsing berbeda
  bot.command('hapusvokal', async (ctx) => {
    const text = ctx.message.text || '';
    const link = text.split(' ').slice(1).join(' ').trim();
    if (!link) return ctx.reply('Format: /hapusvokal <audio_url_mp3>');
    await ctx.reply('Memproses audio...');
    try {
      const api = `https://api.ferdev.my.id/tools/hapusvokal?link=${encodeURIComponent(link)}&apikey=key-rendsmod`;
      const res = await fetch(api);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const j = await res.json();
      if (!j.success || !j.data) throw new Error('API gagal');
      const { vocal, instrumental } = j.data;
      await ctx.replyWithAudio({ url: vocal }, { caption: 'Vocal' });
      await ctx.replyWithAudio({ url: instrumental }, { caption: 'Instrumental' });
    } catch (e) {
      console.error('[TELE:HAPUSVOKAL] error', e);
      await ctx.reply(`Gagal: ${e.message}`);
    }
  });
}
