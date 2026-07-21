import settings from '../settings.js';

export function setupTiktokstalkCommands(bot) {
  bot.command('tiktokstalk', async (ctx) => {
    const text = ctx.message.text || '';
    const username = text.split(' ')[1];
    if (!username) return ctx.reply('Format: /tiktokstalk <username>');
    try {
      const api = `${settings.apiUrl}/stalker/tiktok?username=${encodeURIComponent(username)}&apikey=${settings.apiKey}`;
      const res = await fetch(api);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const j = await res.json();
      if (!j.success) throw new Error('API gagal');
      const d = j.data;
      const info = `<blockquote><b>TikTok Stalker</b>\n\nUsername: ${d.username}\nFollowers: ${d.followers}\nFollowing: ${d.following}\nLikes: ${d.likes}</blockquote>`;
      await ctx.replyWithPhoto({ url: d.avatar }, { caption: info, parse_mode: 'HTML' });
    } catch (e) {
      console.error('[TELE:TIKTOKSTALK] error', e);
      await ctx.reply(`Gagal: ${e.message}`);
    }
  });
}
