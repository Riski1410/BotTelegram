import settings from '../settings.js';
import { retryFetch } from '../utils/retryFetch.js';

async function sendVideo(ctx, url, caption) {
  try {
    await ctx.replyWithVideo({ url }, { caption });
  } catch {
    const res = await retryFetch(url);
    const buf = Buffer.from(await res.arrayBuffer());
    await ctx.replyWithVideo({ source: buf }, { caption });
  }
}

export function setupYtCommands(bot) {
  const handler = async (ctx) => {
    const text = ctx.message.text || '';
    const [cmd, link] = text.trim().split(/\s+/, 2);
    if (!link) return ctx.reply(`Format: /${cmd.replace('/', '')} <url>`);
    const isMp3 = cmd.includes('ytmp3');
    const endpoint = isMp3 ? 'ytmp3' : 'ytmp4';
    const api = `${settings.apiUrl}/downloader/${endpoint}?link=${encodeURIComponent(link)}&apikey=${settings.apiKey}`;
    await ctx.reply(`Mengunduh YouTube ${isMp3 ? 'audio' : 'video'}...`);
    try {
      const res = await retryFetch(api);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const j = await res.json();
      if (!j.success || j.status !== 200) throw new Error(j.message || 'API gagal');
      // Normalisasi struktur data untuk dua varian respons yang diberikan user.
      let title, thumb, durationText, upload, author, dlink;
      if (isMp3) {
        // Bentuk MP3: { title, thumbnail, duration, dlink }
        title = j.data.title;
        thumb = j.data.thumbnail;
        // Durasi MP3 bisa number detik, ubah ke mm:ss
        const secs = typeof j.data.duration === 'number' ? Math.round(j.data.duration) : null;
        if (secs != null) {
          const mm = Math.floor(secs / 60).toString().padStart(2, '0');
          const ss = (secs % 60).toString().padStart(2, '0');
          durationText = `${mm}:${ss}`;
        }
        author = j.author || undefined;
        dlink = j.data.dlink;
      } else {
        // Bentuk MP4: { metadata: { title, duration.timestamp, upload, author, thumbnail }, dlink }
        const md = j.data.metadata || {};
        title = md.title;
        thumb = md.thumbnail;
        durationText = md.duration?.timestamp;
        upload = md.upload;
        author = md.author;
        dlink = j.data.dlink;
      }

      // Kirim thumbnail + caption lengkap lebih dulu
      const lines = [
        `YouTube ${isMp3 ? 'MP3' : 'MP4'}`,
        `Judul: ${title || '-'}`,
        durationText ? `Durasi: ${durationText}` : null,
        upload ? `Upload: ${upload}` : null,
        author ? `Author: ${author}` : null,
      ].filter(Boolean).join('\n');

      if (thumb && /^https?:\/\//i.test(thumb)) {
        try {
          await ctx.replyWithPhoto({ url: thumb }, { caption: lines });
        } catch {
          // fallback image buffer
          try {
            const tr = await retryFetch(thumb);
            if (tr.ok) {
              const buf = Buffer.from(await tr.arrayBuffer());
              if (buf.length) await ctx.replyWithPhoto({ source: buf, filename: 'thumb.jpg' }, { caption: lines });
              else await ctx.reply(lines);
            } else {
              await ctx.reply(lines);
            }
          } catch { await ctx.reply(lines); }
        }
      } else {
        await ctx.reply(lines);
      }

      // Lanjut kirim media
      const caption = `${title || 'YouTube'}`;
      if (isMp3) {
        const filename = `${title || 'YouTube'}.mp3`;
        try {
          await ctx.replyWithAudio({ url: dlink }, { 
            caption,
            title: title || 'Unknown Title',
            performer: author || 'Unknown Artist',
            filename
          });
        } catch {
          const r = await retryFetch(dlink);
          const buf = Buffer.from(await r.arrayBuffer());
          await ctx.replyWithAudio({ source: buf }, { 
            caption,
            title: title || 'Unknown Title',
            performer: author || 'Unknown Artist',
            filename
          });
        }
      } else {
        await sendVideo(ctx, dlink, caption);
      }
    } catch (e) {
      console.error('[TELE:YTDL] error', e);
      await ctx.reply(`Gagal: ${e.message}`);
    }
  };

  bot.command('ytmp3', handler);
  bot.command('ytmp4', handler);
}
