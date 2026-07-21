import { retryFetch } from '../utils/retryFetch.js';

const sizes = {
  persegi: { w: 1024, h: 1024, label: '1:1 (1024x1024)' },
  landscape: { w: 1280, h: 720, label: '16:9 (1280x720)' },
  potrait: { w: 720, h: 1280, label: '9:16 (720x1280)' },
};

function register(bot, name) {
  bot.command(name, async (ctx) => {
    const text = ctx.message.text || '';
    const prompt = text.slice(name.length + 2).trim();
    if (!prompt) return ctx.reply(`Format: /${name} <prompt>`);
    const { w, h, label } = sizes[name];
    await ctx.reply(`🎨 Membuat gambar ${label}...`);
    const seed = Math.floor(Math.random() * 2147483647);
    const url = `https://pollinations.ai/p/${encodeURIComponent(prompt)}?width=${w}&height=${h}&seed=${seed}&model=flux&enhance=true&nologo=true&private=false`;
    try {
      const res = await retryFetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      await ctx.replyWithPhoto({ source: buf }, { caption: `✅ Generated (${label})` });
    } catch (e) {
      console.error(`[TELE:IMAGEAI:${name}] error`, e);
      await ctx.reply(`❌ Gagal: ${e.message}`);
    }
  });
}

export function setupImageAiCommands(bot) {
  register(bot, 'persegi');
  register(bot, 'landscape');
  register(bot, 'potrait');
}
