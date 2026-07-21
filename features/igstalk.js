import settings from '../settings.js';
import { retryFetch } from '../utils/retryFetch.js';

export function setupIgstalkCommands(bot) {
  bot.command('igstalk', async (ctx) => {
    const text = ctx.message.text || '';
    const username = text.split(' ')[1]?.replace(/^@/, '').trim();
    if (!username) return ctx.reply('Format: /igstalk <username>');
    try {
      const api = `${settings.apiUrl}/stalker/instagram?username=${encodeURIComponent(username)}&apikey=${settings.apiKey}`;
      const res = await retryFetch(api);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const j = await res.json();
      if (!j.success || !j.data) throw new Error('API gagal');
      const d = j.data;
      const caption = `<blockquote><b>Instagram Stalker</b>\n\n` +
        `Nama: ${d.name}\n` +
        `Username: @${d.username}\n` +
        `Followers: ${d.followers}\n` +
        `Following: ${d.following}\n` +
        `Post: ${d.posts}\n` +
        `Bio: ${d.bio || '-'}\n` +
        `Verified: ${d.isVerified ? 'Ya' : 'Tidak'}</blockquote>`;
      // Beberapa URL foto profil mengandung karakter yang tidak disukai Telegram.
      // Solusi: unduh ke buffer lalu kirim sebagai file binary.
      let sent = false;
      try {
        if (d.profilePic && /^https?:\/\//i.test(d.profilePic)) {
          const imgRes = await retryFetch(d.profilePic);
          if (imgRes.ok) {
            const ab = await imgRes.arrayBuffer();
            const buf = Buffer.from(ab);
            if (buf.length > 0) {
              await ctx.replyWithPhoto({ source: buf, filename: 'profile.jpg' }, { caption, parse_mode: 'HTML' });
              sent = true;
            }
          }
        }
      } catch {}
      if (!sent) {
        // Fallback: kirim teks saja jika foto gagal
        await ctx.reply(caption, { parse_mode: 'HTML' });
      }
    } catch (e) {
      console.error('[TELE:IGSTALK] error', e);
      await ctx.reply(`Gagal: ${e.message}`);
    }
  });
}
