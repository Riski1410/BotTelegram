import settings from '../settings.js';
import { retryFetch } from '../utils/retryFetch.js';

async function getPhotoLinkFromMessage(ctx) {
  const msg = ctx.message;
  const target = msg.reply_to_message || msg;
  const photos = target.photo;
  if (Array.isArray(photos) && photos.length) {
    const best = photos[photos.length - 1];
    const url = await ctx.telegram.getFileLink(best.file_id);
    return url.href || String(url);
  }
  return null;
}

export function setupRemovebgCommands(bot) {
  bot.command('removebg', async (ctx) => {
    const text = ctx.message.text || ctx.message.caption || '';
    const argUrl = text.split(' ')[1];
    await ctx.reply('Menghapus background...');
    try {
      let link = argUrl || await getPhotoLinkFromMessage(ctx);
      if (!link) {
        await ctx.reply('Kirim/Reply foto dengan caption /removebg, atau gunakan: /removebg <image_url>');
        return;
      }
      const api = `${settings.apiUrl}/tools/removebg?link=${encodeURIComponent(link)}&apikey=${settings.apiKey}`;
      let res = await retryFetch(api);
      if (!res.ok && settings.imgBbApiKey) {
        const dl = await retryFetch(link);
        const buf = Buffer.from(await dl.arrayBuffer());
        const params = new URLSearchParams();
        params.append('image', buf.toString('base64'));
        const up = await fetch(`https://api.imgbb.com/1/upload?key=${encodeURIComponent(settings.imgBbApiKey)}`, { method: 'POST', body: params });
        if (up.ok) {
          const jUp = await up.json();
          const imageUrl = jUp?.data?.url;
          if (imageUrl) res = await retryFetch(`${settings.apiUrl}/tools/removebg?link=${encodeURIComponent(imageUrl)}&apikey=${settings.apiKey}`);
        }
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const j = await res.json();
      if (!j.success) throw new Error('API gagal');
      await ctx.replyWithPhoto({ url: j.data }, { caption: 'Background removed' });
    } catch (e) {
      console.error('[TELE:REMOVEBG] error', e);
      await ctx.reply(`Gagal: ${e.message}`);
    }
  });
}
