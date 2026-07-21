import fetch from 'node-fetch';
import { URLSearchParams } from 'url';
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

async function uploadToImgBB(buffer) {
  if (!settings.imgBbApiKey) return null;
  const params = new URLSearchParams();
  params.append('image', Buffer.from(buffer).toString('base64'));
  const up = await fetch(`https://api.imgbb.com/1/upload?key=${encodeURIComponent(settings.imgBbApiKey)}`, {
    method: 'POST',
    body: params
  });
  if (!up.ok) return null;
  const j = await up.json();
  return j?.data?.url || null;
}

export function setupReminiCommands(bot) {
  bot.command('remini', async (ctx) => {
    // Support: reply foto / kirim foto dg caption / URL argumen
    const text = ctx.message.text || ctx.message.caption || '';
    const argUrl = text.split(' ')[1];

    await ctx.reply('Memproses enhancing gambar...');
    try {
      let link = argUrl || await getPhotoLinkFromMessage(ctx);
      if (!link) {
        await ctx.reply('Kirim/Reply foto dengan caption /remini, atau gunakan: /remini <image_url>');
        return;
      }

      const callApi = async (imageUrl) => {
        const api = `${settings.apiUrl}/tools/remini?link=${encodeURIComponent(imageUrl)}&apikey=${settings.apiKey}`;
        const res = await retryFetch(api, { headers: { 'User-Agent': 'Remini' } });
        return res;
      };

      let res = await callApi(link);
      if (!res.ok && settings.imgBbApiKey) {
        // Fallback: download lalu upload ke ImgBB
        const dl = await retryFetch(link);
        const buf = Buffer.from(await dl.arrayBuffer());
        const imgbb = await uploadToImgBB(buf);
        if (imgbb) res = await callApi(imgbb);
      }

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const j = await res.json();
      if (!j.success && !j.status) throw new Error(j.message || 'API gagal');
      const outUrl = j.data || j.result;
      await ctx.replyWithPhoto({ url: outUrl }, { caption: 'Enhanced' });
    } catch (e) {
      console.error('[TELE:REMINI] error', e);
      await ctx.reply(`Gagal: ${e.message}`);
    }
  });
}
