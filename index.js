import { Telegraf, Markup } from 'telegraf';
import chalk, { Chalk } from 'chalk';
import os from 'os';
import { exec as _exec } from 'child_process';
import { promisify } from 'util';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import settings from './settings.js';
import { setupInstagramCommands } from './features/instagram.js';
import { setupTiktokCommands } from './features/tiktok.js';
import { setupFacebookCommands } from './features/facebook.js';
import { setupPinterestCommands } from './features/pinterest.js';
import { setupQrCommands } from './features/toqr.js';
import { setupSswebCommands } from './features/ssweb.js';
import { setupShortlinkCommands } from './features/shortlink.js';
import { setupTwitterCommands } from './features/twitter.js';
import { setupReminiCommands } from './features/remini.js';
import { setupRemovebgCommands } from './features/removebg.js';
import { setupYtCommands } from './features/ytdl.js';
import { setupCarbonCommands } from './features/carbon.js';
import { setupIgstalkCommands } from './features/igstalk.js';
import { setupTiktokstalkCommands } from './features/tiktokstalk.js';
import { setupEPhotoCommands } from './features/ephoto.js';
import { setupBratvidCommands } from './features/bratvid.js';
import { setupHapusVokalCommands } from './features/hapusvokal.js';
import { setupPlayCommands } from './features/play.js';
import { setupBratCommands } from './features/brat.js';
import { setupIgSlideCommands } from './features/igslide.js';
import { setupSoundMemeCommands } from './features/soundmeme.js';
import { setupSholatCommands } from './features/sholat.js';
import { setupPelangganCommands } from './features/pelanggan.js';

if (!settings.botToken) {
  console.error('Bot token kosong. Isi di settings.js');
  process.exit(1);
}

const bot = new Telegraf(settings.botToken);

// ==== Paths (ESM-safe) ====
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OWNER_CACHE_PATH = path.join(__dirname, 'data', 'owner.json');
const USER_DATA_PATH = path.join(__dirname, 'data', 'users.json');
const TIME_ZONE = 'Asia/Jakarta';

// ---- Rainbow ASCII Banner on start ----
const START_BANNER = `
░█▀▄░█▀▀░█▀█░█▀▄░█▀▀░█▄█░█▀█░█▀▄
░█▀▄░█▀▀░█░█░█░█░▀▀█░█░█░█░█░█░█
░▀░▀░▀▀▀░▀░▀░▀▀░░▀▀▀░▀░▀░▀▀▀░▀▀░
`;

// Paksa warna terminal level tertinggi (Truecolor) agar rainbow selalu muncul
const color = new Chalk({ level: 3 });
const USE_EMOJI_BANNER = process.env.USE_EMOJI_BANNER === '1';

// Tidak perlu fungsi kompleks; kita warnai per-baris dengan chalk langsung

function emojiRainbow(width = 60, rows = 2) {
  const palette = ['🟥','🟧','🟨','🟩','🟦','🟪'];
  const line = Array.from({ length: width }, (_, i) => palette[i % palette.length]).join('');
  return Array.from({ length: rows }, () => line).join('\n');
}

// Cetak banner segera saat proses start
try {
  if (USE_EMOJI_BANNER) {
    const maxLen = Math.max(...START_BANNER.split('\n').map(l => l.length));
    console.log(emojiRainbow(Math.min(Math.max(maxLen, 40), 120), 2));
    console.log(START_BANNER);
  } else {
    const lines = START_BANNER.replace(/\s+$/, '').split('\n');
    const styles = [
      (s) => color.redBright.bold(s),
      (s) => color.magentaBright.bold(s),
      (s) => color.yellowBright.bold(s),
      (s) => color.greenBright.bold(s),
      (s) => color.cyanBright.bold(s),
      (s) => color.blueBright.bold(s),
    ];
    console.log(lines.map((l, i) => styles[i % styles.length](l)).join('\n'));
  }
} catch {
  console.log(START_BANNER);
}

// Info dukungan warna (untuk debug)
try {
  const sup = chalk.supportsColor;
  console.log(color.cyan(`Chalk level: ${color.level} | supportsColor: ${sup ? sup.level : 'none'} | TTY: ${process.stdout.isTTY ? 'yes' : 'no'}`));
} catch {}

// ==== Startup status to owner ====
const exec = promisify(_exec);

function sleep(ms) { return new Promise(res => setTimeout(res, ms)); }

function bytes(n) {
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let i = 0; let v = n;
  while (v >= 1024 && i < units.length - 1) { v /= 1024; i++; }
  return `${v.toFixed(v >= 10 ? 1 : 2)} ${units[i]}`;
}

function percent(part, total) {
  if (!total) return '0%';
  const p = (part / total) * 100;
  return `${p.toFixed(1)}%`;
}

function cpuTimes() {
  const cpus = os.cpus();
  let idle = 0, total = 0;
  for (const c of cpus) {
    const t = c.times;
    idle += t.idle;
    total += t.user + t.nice + t.sys + t.idle + t.irq;
  }
  return { idle, total };
}

async function cpuUsagePercent(sampleMs = 200) {
  const a = cpuTimes();
  await sleep(sampleMs);
  const b = cpuTimes();
  const idle = b.idle - a.idle;
  const total = b.total - a.total;
  if (total <= 0) return 0;
  return Math.max(0, Math.min(100, (1 - idle / total) * 100));
}

async function diskUsageRoot() {
  try {
    // -P (POSIX) untuk format konsisten; ukuran KB
    const { stdout } = await exec('df -kP /');
    const lines = stdout.trim().split(/\n+/);
    const row = lines[1]?.trim().split(/\s+/);
    if (row && row.length >= 6) {
      const totalKB = parseInt(row[1], 10) || 0;
      const usedKB = parseInt(row[2], 10) || 0;
      const availKB = parseInt(row[3], 10) || 0;
      const pcent = row[4];
      return {
        total: totalKB * 1024,
        used: usedKB * 1024,
        avail: availKB * 1024,
        percent: pcent,
        mount: row[5]
      };
    }
  } catch {}
  return null;
}

async function resolveOwnerChatId() {
  // 1) Coba dari cache
  try {
    const buf = await fs.readFile(OWNER_CACHE_PATH, 'utf8');
    const data = JSON.parse(buf);
    if (data && typeof data.chatId === 'number') return data.chatId;
  } catch {}

  // 2) Coba dari settings
  const raw = String(settings.ownerUsername || settings.ownerId || '').trim();
  if (!raw) return null;
  if (/^-?\d+$/.test(raw)) {
    const id = Number(raw);
    // Persist ke cache
    try {
      await fs.mkdir(path.dirname(OWNER_CACHE_PATH), { recursive: true });
      await fs.writeFile(OWNER_CACHE_PATH, JSON.stringify({ chatId: id }, null, 2));
    } catch {}
    return id;
  }
  const uname = raw.startsWith('@') ? raw : `@${raw}`;
  try {
    const chat = await bot.telegram.getChat(uname);
    const id = chat.id;
    try {
      await fs.mkdir(path.dirname(OWNER_CACHE_PATH), { recursive: true });
      await fs.writeFile(OWNER_CACHE_PATH, JSON.stringify({ chatId: id }, null, 2));
    } catch {}
    return id;
  } catch (e) {
    console.error('Gagal resolve owner dari username:', e.message);
    return null;
  }
}

async function sendOwnerConnectedMessage() {
  // Tunggu sebentar untuk memastikan bot sudah siap
  await sleep(2000);
  
  const raw = String(settings.ownerUsername || settings.ownerId || '').trim();
  if (!raw) {
    console.warn('Owner username tidak diset di settings.js');
    return;
  }
  
  let chatId = null;
  
  // Jika berupa angka, langsung gunakan sebagai chat ID
  if (/^-?\d+$/.test(raw)) {
    chatId = Number(raw);
  } else {
    // Jika username, coba resolve langsung
    const uname = raw.startsWith('@') ? raw : `@${raw}`;
    try {
      const chat = await bot.telegram.getChat(uname);
      chatId = chat.id;
      console.log(`Berhasil resolve username ${uname} ke chat ID: ${chatId}`);
    } catch (e) {
      console.error(`Gagal resolve username ${uname}:`, e.message);
      console.warn('PENTING: Owner harus /start ke bot terlebih dahulu agar bot bisa mengirim pesan!');
      return;
    }
  }
  
  if (!chatId) {
    console.warn('Tidak bisa mendapatkan chat ID owner');
    return;
  }
  
  try {
    const now = new Date();
    const waktu = now.toLocaleString('id-ID', { hour12: false, timeZone: TIME_ZONE });
    await bot.telegram.sendMessage(chatId, `Bot berhasil terhubung!\nWaktu: ${waktu}\n\nBot siap melayani Anda.`);
    console.log('Pesan terhubung berhasil dikirim ke owner');
  } catch (e) {
    console.error('Gagal kirim pesan terhubung ke owner:', e.message);
    if (e.message.includes('chat not found') || e.message.includes('Forbidden')) {
      console.warn('SOLUSI: Owner (@' + raw + ') harus mengirim /start ke bot terlebih dahulu!');
    }
  }
}

async function sendOwnerStartupStatus() {
  const chatId = await resolveOwnerChatId();
  if (!chatId) {
    console.warn('Owner belum bisa dihubungi. Pastikan username benar dan owner sudah /start ke bot.');
    return;
  }
  try {
    const now = new Date();
    const waktu = now.toLocaleString('id-ID', { hour12: false, timeZone: TIME_ZONE });
    const cpuPct = await cpuUsagePercent(250);
    const totalMem = os.totalmem();
    const freeMem = os.freemem();
    const usedMem = totalMem - freeMem;
    const du = await diskUsageRoot();
    const procMem = process.memoryUsage();
    const up = os.uptime();
    const upMin = Math.floor(up / 60);
    const host = os.hostname();
    let lines = [];
    lines.push('Bot tersambung');
    lines.push(`Waktu: ${waktu}`);
    lines.push(`Host: ${host}`);
    lines.push(`Node: ${process.version}`);
    lines.push(`Uptime host: ${upMin} menit`);
    lines.push('');
    lines.push(`CPU: ${cpuPct.toFixed(1)}%`);
    lines.push(`RAM: ${bytes(usedMem)} / ${bytes(totalMem)} (${percent(usedMem, totalMem)})`);
    lines.push(`RAM Proses: ${bytes(procMem.rss)} RSS`);
    if (du) {
      lines.push(`Disk (/): ${bytes(du.used)} / ${bytes(du.total)} (${du.percent})`);
    }
    const text = lines.join('\n');
  await bot.telegram.sendMessage(chatId, text);
  } catch (e) {
    console.error('Gagal kirim status owner:', e.message);
  }
}

// === User Data Management ===
async function loadUserData() {
  try {
    const data = await fs.readFile(USER_DATA_PATH, 'utf8');
    return JSON.parse(data);
  } catch {
    return {}; // Return empty object if file doesn't exist
  }
}

async function saveUserData(users) {
  try {
    await fs.mkdir(path.dirname(USER_DATA_PATH), { recursive: true });
    await fs.writeFile(USER_DATA_PATH, JSON.stringify(users, null, 2));
  } catch (e) {
    console.error('Gagal simpan user data:', e.message);
  }
}

async function recordUser(ctx) {
  try {
    const user = ctx.from;
    const chat = ctx.chat;
    if (!user) return;
    
    const users = await loadUserData();
    const userId = user.id;
    const now = new Date();
    const timestamp = now.toLocaleString('id-ID', { timeZone: TIME_ZONE });
    
    // Update or create user record
    if (!users[userId]) {
      users[userId] = {
        id: userId,
        first_name: user.first_name || '',
        last_name: user.last_name || '',
        username: user.username || '',
        language_code: user.language_code || '',
        first_seen: timestamp,
        last_seen: timestamp,
        command_count: 1,
        chat_type: chat?.type || 'private'
      };
    } else {
      // Update existing user
      users[userId].first_name = user.first_name || users[userId].first_name;
      users[userId].last_name = user.last_name || users[userId].last_name;
      users[userId].username = user.username || users[userId].username;
      users[userId].language_code = user.language_code || users[userId].language_code;
      users[userId].last_seen = timestamp;
      users[userId].command_count = (users[userId].command_count || 0) + 1;
      users[userId].chat_type = chat?.type || users[userId].chat_type;
    }
    
    await saveUserData(users);
  } catch (e) {
    console.error('Gagal record user:', e.message);
  }
}// ----- Fancy /menu with categories -----
const CATS = {
  downloader: {
    icon: '', title: 'Downloader',
    items: [
      ['ig <url>', 'Download post/reel Instagram'],
      ['igslide <url>', 'Download slide Instagram'],
      ['soundmeme <query>', 'Cari & download sound meme'],
      ['tiktok <url>', 'Download video TikTok'],
      ['facebook <url>', 'Download video Facebook'],
      ['pinterest <url>', 'Download media Pinterest'],
      ['x <url> / twitter <url>', 'Download dari Twitter/X'],
      ['ytmp3 <url>', 'YouTube MP3'],
      ['ytmp4 <url>', 'YouTube MP4'],
      ['play <judul>', 'Download audio YouTube'],
    ],
  },
  tools: {
    icon: '', title: 'Tools',
    items: [
      ['toqr <text>', 'Generate QR Code'],
      ['ssweb <url>', 'Screenshot website'],
  ['shortlink <url>', 'Memendekkan tautan'],
      ['carbon <text>', 'Carbon image dari teks'],
      ['hapusvokal <audio_url>', 'Pisah vocal/instrumental'],
    ],
  },
  social: {
    icon: '', title: 'Social',
    items: [
      ['igstalk <username>', 'Stalk Instagram'],
      ['tiktokstalk <username>', 'Stalk TikTok'],
    ],
  },
  images: {
    icon: '', title: 'Images',
    items: [
      ['remini (reply foto)', 'Enhance foto (reply/caption)'],
      ['removebg (reply foto)', 'Hapus background (reply/caption)'],
      ['brat <text>', 'BRAT image (stiker)'],
      ['bratvid <text>', 'BRAT video (stiker video)'],
    ],
  },
  photo: {
    icon: '', title: 'Photo (EPhoto)',
    items: [
      ['pornhub <text1|text2>', 'EPhoto360 Pornhub logo'],
    ],
  },
};

function isOwner(ctx) {
  const user = ctx?.from || {};
  const chat = ctx?.chat || {};
  const candidateId = chat.id ?? user.id;
  const raw = String(settings.ownerUsername || settings.ownerId || '').trim();
  
  if (/^-?\d+$/.test(raw)) {
    // Owner didefinisikan sebagai angka
    return Number(raw) === candidateId;
  } else {
    // Owner didefinisikan sebagai username
    const norm = raw.replace(/^@/, '').toLowerCase();
    const uName = (user.username || '').toLowerCase();
    return !!uName && uName === norm;
  }
}

function mainMenuKeyboard(ctx) {
  const buttons = [
    [Markup.button.callback(CATS.downloader.title, 'menu:cat:downloader'), Markup.button.callback(CATS.tools.title, 'menu:cat:tools')],
    [Markup.button.callback(CATS.images.title, 'menu:cat:images'), Markup.button.callback(CATS.social.title, 'menu:cat:social')],
    [Markup.button.callback(CATS.photo.title, 'menu:cat:photo')],
    [Markup.button.callback('Cek ID', 'menu:id'), Markup.button.callback('Tentang Bot', 'menu:bio')]
  ];
  
  // Tambahkan button owner jika user adalah owner
  if (isOwner(ctx)) {
    buttons.push([Markup.button.callback('Owner Panel', 'menu:owner')]);
  }
  
  return Markup.inlineKeyboard(buttons);
}

function categoryText(key) {
  const cat = CATS[key];
  const header = `<b>${cat.title}</b>\n\n`;
  const escapeHtml = (s) => String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  const lines = cat.items
    .map(([cmd, desc]) => `<blockquote><b>${escapeHtml(desc)}</b>\n<code>/${escapeHtml(cmd)}</code></blockquote>`)
    .join('\n');
  return header + lines + '\n\n<i>Gunakan tombol di bawah untuk kembali.</i>';
}

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function greetingForHour(h) {
  if (h >= 4 && h < 10) return 'pagi';
  if (h >= 10 && h < 15) return 'siang';
  if (h >= 15 && h < 18) return 'sore';
  return 'malam';
}

function mainMenuText(ctx) {
  const now = new Date();
  const jam = now.toLocaleString('id-ID', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    timeZone: TIME_ZONE,
  });
  const nameParts = [ctx?.from?.first_name, ctx?.from?.last_name].filter(Boolean);
  const uname = ctx?.from?.username ? `@${ctx.from.username}` : null;
  const display = escapeHtml(nameParts.join(' ') || uname || 'Kak');
  const hourStr = new Intl.DateTimeFormat('id-ID', { hour: '2-digit', hour12: false, timeZone: TIME_ZONE }).format(now);
  const greet = greetingForHour(parseInt(hourStr, 10));
  return [
    '<b>╭───〔 MENU UTAMA 〕───╮</b>',
    '',
    `> <b>Halo, ${display}</b>`,
    `Selamat ${greet}!`,
    '',
    `<b>Hari:</b> ${jam.split(',')[0]}`,
    `<b>Waktu:</b> ${jam.split(',')[1]?.trim() || jam}`,
    '',
    'Pilih kategori di bawah untuk melihat daftar perintah.',
    '<b>╰────────────────────╯</b>',
  ].join('\n');
}

bot.start(async (ctx) => {
  // Sambutan standar
  try {
    await ctx.reply('Halo! Gunakan /menu untuk membuka daftar fitur.');
  } catch {}

  // Auto-bind owner saat /start jika cocok dengan settings
  try {
    const raw = String(settings.ownerUsername || settings.ownerId || '').trim();
    if (!raw) return; // tidak ada owner terdefinisi

    const user = ctx.from || {};
    const chat = ctx.chat || {};
    const candidateId = chat.id ?? user.id;

    let isOwner = false;
    if (/^-?\d+$/.test(raw)) {
      // Owner didefinisikan sebagai angka
      isOwner = Number(raw) === candidateId;
    } else {
      // Owner didefinisikan sebagai username
      const norm = raw.replace(/^@/, '').toLowerCase();
      const uName = (user.username || '').toLowerCase();
      isOwner = !!uName && uName === norm;
    }

    if (isOwner && typeof candidateId === 'number') {
      let already = null;
      try {
        const buf = await fs.readFile(OWNER_CACHE_PATH, 'utf8');
        const data = JSON.parse(buf);
        already = data?.chatId;
      } catch {}
      if (already !== candidateId) {
        await fs.mkdir(path.dirname(OWNER_CACHE_PATH), { recursive: true });
        await fs.writeFile(OWNER_CACHE_PATH, JSON.stringify({ chatId: candidateId }, null, 2));
        try { await ctx.reply('Owner terhubung. Notifikasi startup akan dikirim ke chat ini.'); } catch {}
        // Kirim status startup segera setelah bind
        await sendOwnerStartupStatus();
      }
    }
  } catch {}
});
bot.help((ctx) => ctx.reply('Gunakan /menu untuk membuka daftar fitur.'));

// ====== Global Nav Buttons (Menu / Back) untuk semua respon ======
function buildNavKeyboard() {
  return Markup.inlineKeyboard([
    [
      Markup.button.callback('Kembali', 'nav:back'),
      Markup.button.callback('Menu', 'menu:open'),
    ],
  ]);
}

function mergeInline(existing, extra) {
  const a = Array.isArray(existing) ? existing : [];
  const b = Array.isArray(extra) ? extra : [];
  return [...a, ...b];
}

function augmentExtra(extra = {}) {
  // Jangan ganggu jika sudah pakai reply keyboard biasa
  if (extra.reply_markup && (extra.reply_markup.keyboard || extra.reply_markup.force_reply)) {
    return extra;
  }
  // Jangan tambahkan nav jika diminta untuk menonaktifkan pada pesan tertentu
  if (extra.__noNav || extra.disable_nav) {
    const out = { ...extra };
    delete out.__noNav;
    delete out.disable_nav;
    return out;
  }
  const nav = buildNavKeyboard();
  const out = { ...extra };
  if (out.reply_markup && out.reply_markup.inline_keyboard) {
    out.reply_markup = {
      ...out.reply_markup,
      inline_keyboard: mergeInline(out.reply_markup.inline_keyboard, nav.reply_markup.inline_keyboard),
    };
  } else {
    out.reply_markup = nav.reply_markup;
  }
  return out;
}

// Middleware untuk membungkus ctx.reply* agar otomatis menyertakan tombol Menu/Back
bot.use(async (ctx, next) => {
  // Record user activity
  await recordUser(ctx);
  
  const toWrap = [
    'reply',
    'replyWithPhoto',
    'replyWithVideo',
    'replyWithAudio',
    'replyWithDocument',
    'replyWithAnimation',
    'replyWithSticker',
  ];
  for (const name of toWrap) {
    const orig = ctx[name]?.bind(ctx);
    if (typeof orig === 'function') {
      ctx[name] = (...args) => {
        // extra selalu argumen terakhir untuk API reply*
        const idx = args.length - 1;
        if (idx >= 0 && typeof args[idx] === 'object' && args[idx] !== null) {
          args[idx] = augmentExtra(args[idx]);
        } else {
          args.push(augmentExtra({}));
        }
        return orig(...args);
      };
    }
  }
  return next();
});

// Bantu pemilik mendapatkan chat id mereka
bot.command('id', async (ctx) => {
  try {
    const u = ctx.from;
    const c = ctx.chat;
    const lines = [
      `👤 User ID: ${u?.id ?? '-'}`,
      `💬 Chat ID: ${c?.id ?? '-'}`,
      c?.type ? `📦 Chat Type: ${c.type}` : null,
      u?.username ? `@${u.username}` : null,
    ].filter(Boolean);
    await ctx.reply(lines.join('\n'));
  } catch (e) {
    await ctx.reply('Gagal mengambil ID.');
  }
});

// Command info khusus owner
bot.command('info', async (ctx) => {
  if (!isOwner(ctx)) {
    await ctx.reply('❌ Command ini hanya untuk owner bot.');
    return;
  }
  
  try {
    // Kirim info status bot
    const now = new Date();
    const waktu = now.toLocaleString('id-ID', { hour12: false, timeZone: TIME_ZONE });
    const cpuPct = await cpuUsagePercent(250);
    const totalMem = os.totalmem();
    const freeMem = os.freemem();
    const usedMem = totalMem - freeMem;
    const du = await diskUsageRoot();
    const procMem = process.memoryUsage();
    const up = os.uptime();
    const upMin = Math.floor(up / 60);
    const host = os.hostname();
    
    let lines = [];
    lines.push('📊 <b>Status Bot</b>');
    lines.push('');
    lines.push(`🕒 Waktu: ${waktu}`);
    lines.push(`🖥️ Host: ${host}`);
    lines.push(`⚙️ Node: ${process.version}`);
    lines.push(`⏱️ Uptime host: ${upMin} menit`);
    lines.push('');
    lines.push(`🔥 CPU: ${cpuPct.toFixed(1)}%`);
    lines.push(`💾 RAM: ${bytes(usedMem)} / ${bytes(totalMem)} (${percent(usedMem, totalMem)})`);
    lines.push(`📦 RAM Proses: ${bytes(procMem.rss)} RSS`);
    if (du) {
      lines.push(`💿 Disk (/): ${bytes(du.used)} / ${bytes(du.total)} (${du.percent})`);
    }
    lines.push('');
    lines.push('✅ Bot berjalan normal');
    
    const text = lines.join('\n');
    await ctx.reply(text, { parse_mode: 'HTML' });
  } catch (e) {
    await ctx.reply(`❌ Gagal mengambil info: ${e.message}`);
  }
});

// Command user khusus owner
bot.command('user', async (ctx) => {
  if (!isOwner(ctx)) {
    await ctx.reply('❌ Command ini hanya untuk owner bot.');
    return;
  }
  
  try {
    // Load user data
    const users = await loadUserData();
    const userList = Object.values(users);
    
    if (userList.length === 0) {
      await ctx.reply('📊 <b>Data User</b>\n\nBelum ada user yang menggunakan bot.', { parse_mode: 'HTML' });
      return;
    }
    
    // Sort by last seen (newest first)
    userList.sort((a, b) => new Date(b.last_seen) - new Date(a.last_seen));
    
    let lines = [];
    lines.push('📊 <b>Data User Bot</b>');
    lines.push(`👥 Total: ${userList.length} user\n`);
    
    // Show first 20 users
    const displayUsers = userList.slice(0, 20);
    
    displayUsers.forEach((u, i) => {
      const name = [u.first_name, u.last_name].filter(Boolean).join(' ') || 'Tanpa Nama';
      const username = u.username ? `@${u.username}` : '';
      const displayName = username ? `${name} (${username})` : name;
      
      lines.push(`${i + 1}. <b>${escapeHtml(displayName)}</b>`);
      lines.push(`   ID: <code>${u.id}</code>`);
      lines.push(`   📊 ${u.command_count || 0} perintah`);
      lines.push(`   🕒 Terakhir: ${u.last_seen}`);
      if (i < displayUsers.length - 1) lines.push('');
    });
    
    if (userList.length > 20) {
      lines.push(`\n... dan ${userList.length - 20} user lainnya`);
    }
    
    const text = lines.join('\n');
    await ctx.reply(text, { parse_mode: 'HTML' });
  } catch (e) {
    await ctx.reply(`❌ Gagal mengambil data user: ${e.message}`);
  }
});

// AI Assistant feature removed per owner request

// Command bio/about bot
bot.command(['bio', 'about'], async (ctx) => {
  try {
    const now = new Date();
    const waktu = now.toLocaleString('id-ID', { hour12: false, timeZone: TIME_ZONE });
    
    let lines = [];
    lines.push('🤖 <b>Bot Multifungsi</b>');
    lines.push('');
    lines.push('📋 <b>Deskripsi:</b>');
    lines.push('Bot Telegram yang menyediakan berbagai fitur utility dan hiburan untuk membantu aktivitas sehari-hari Anda.');
    lines.push('');
    lines.push('✨ <b>Fitur Utama:</b>');
    lines.push('• 🆔 Cek ID Telegram');
    lines.push('• 📊 Informasi sistem (khusus owner)');
    lines.push('• 👥 Manajemen user (khusus owner)');
    lines.push('• 🕒 Waktu real-time zona Jakarta');
    lines.push('• 📱 Interface menu yang user-friendly');
    lines.push('');
    lines.push('⚡ <b>Status:</b>');
    lines.push('✅ Online dan siap melayani');
    lines.push(`🕒 ${waktu} WIB`);
    lines.push('');
    lines.push('👨‍💻 <b>Developer:</b>');
    lines.push(`@${settings.ownerUsername || 'weathershit'}`);
    lines.push('');
    lines.push('🐛 <b>Laporan Bug/Masalah:</b>');
    lines.push(`Kirim pesan ke @${settings.ownerUsername || 'weathershit'}`);
    lines.push('');
    lines.push('📝 <b>Penggunaan:</b>');
    lines.push('Ketik /menu untuk melihat semua fitur yang tersedia');
    lines.push('');
    lines.push('💡 <i>Bot ini dibuat untuk mempermudah aktivitas digital Anda</i>');
    
    const text = lines.join('\n');
    
    const keyboard = {
      inline_keyboard: [
        [
          { text: '📱 Menu Utama', callback_data: 'menu:main' },
          { text: '🆔 Cek ID', callback_data: 'menu:id' }
        ],
        [
          { text: '👨‍💻 Kontak Developer', url: `https://t.me/${settings.ownerUsername || 'weathershit'}` }
        ]
      ]
    };
    
    await ctx.reply(text, { 
      parse_mode: 'HTML',
      reply_markup: keyboard
    });
  } catch (e) {
    await ctx.reply(`❌ Gagal menampilkan bio: ${e.message}`);
  }
});

// AI middleware removed

bot.command('menu', async (ctx) => {
  await ctx.reply(mainMenuText(ctx), { parse_mode: 'HTML', __noNav: true, ...mainMenuKeyboard(ctx) });
});

bot.action('menu:open', async (ctx) => {
  try {
  await ctx.editMessageText(mainMenuText(ctx), { parse_mode: 'HTML', ...mainMenuKeyboard(ctx) });
  } catch (e) {
  await ctx.reply(mainMenuText(ctx), { parse_mode: 'HTML', __noNav: true, ...mainMenuKeyboard(ctx) });
  }
});

bot.action('nav:back', async (ctx) => {
  try {
    await ctx.deleteMessage();
  } catch (e) {
  await ctx.reply(mainMenuText(ctx), { parse_mode: 'HTML', __noNav: true, ...mainMenuKeyboard(ctx) });
  }
});

bot.action('menu:close', async (ctx) => {
  try { await ctx.deleteMessage(); } catch {}
});

// Owner Panel
bot.action('menu:owner', async (ctx) => {
  if (!isOwner(ctx)) {
    await ctx.answerCbQuery('Hanya owner yang bisa mengakses panel ini.');
    return;
  }

  const ownerText = [
    '<b>Owner Panel</b>',
    '',
    'Panel kontrol khusus owner',
    '',
    '- <code>/info</code> — Status sistem bot',
    '- <code>/user</code> — Data pengguna bot', 
    '- <code>/id</code> — Lihat chat/user ID',
    '',
    '<i>Gunakan tombol di bawah untuk navigasi.</i>',
  ].join('\n');
  
  try {
    await ctx.editMessageText(ownerText, { 
      parse_mode: 'HTML', 
      ...Markup.inlineKeyboard([
        [Markup.button.callback('« Kembali', 'menu:back'), Markup.button.callback('☰ Menu', 'menu:open')],
      ])
    });
  } catch (e) {
    await ctx.reply(ownerText, { 
      parse_mode: 'HTML', 
      __noNav: true,
      ...Markup.inlineKeyboard([
        [Markup.button.callback('« Kembali', 'menu:back'), Markup.button.callback('☰ Menu', 'menu:open')],
      ])
    });
  }
});

for (const key of Object.keys(CATS)) {
  bot.action(`menu:cat:${key}`, async (ctx) => {
    try {
      await ctx.editMessageText(categoryText(key), { parse_mode: 'HTML', ...Markup.inlineKeyboard([
        [Markup.button.callback('« Kembali', 'menu:back'), Markup.button.callback('☰ Menu', 'menu:open')],
      ]) });
    } catch (e) {
      await ctx.reply(categoryText(key), { parse_mode: 'HTML', __noNav: true, ...Markup.inlineKeyboard([
        [Markup.button.callback('« Kembali', 'menu:back'), Markup.button.callback('☰ Menu', 'menu:open')],
      ]) });
    }
  });
}

bot.action('menu:back', async (ctx) => {
  try {
  await ctx.editMessageText(mainMenuText(ctx), { parse_mode: 'HTML', ...mainMenuKeyboard(ctx) });
  } catch (e) {
  await ctx.reply(mainMenuText(ctx), { parse_mode: 'HTML', __noNav: true, ...mainMenuKeyboard(ctx) });
  }
});

// Handler untuk menu:id
bot.action('menu:id', async (ctx) => {
  try {
    const user = ctx.from || {};
    const chat = ctx.chat || {};
    
    let lines = [];
    lines.push('<b>Informasi ID</b>');
    lines.push('');
    
    if (user.id) {
      lines.push(`<b>User ID:</b> <code>${user.id}</code>`);
    }
    
    if (chat.id) {
      lines.push(`<b>Chat ID:</b> <code>${chat.id}</code>`);
    }
    
    if (user.username) {
      lines.push(`<b>Username:</b> @${user.username}`);
    }
    
    if (user.first_name || user.last_name) {
      const name = [user.first_name, user.last_name].filter(Boolean).join(' ');
      lines.push(`<b>Nama:</b> ${escapeHtml(name)}`);
    }
    
    const text = lines.join('\n');
    
    const keyboard = {
      inline_keyboard: [
        [{ text: 'Kembali', callback_data: 'menu:back' }]
      ]
    };
    
    await ctx.editMessageText(text, { 
      parse_mode: 'HTML',
      reply_markup: keyboard
    });
  } catch (e) {
    await ctx.reply(`Gagal menampilkan ID: ${e.message}`);
  }
});

// Handler untuk menu:bio
bot.action('menu:bio', async (ctx) => {
  try {
    const now = new Date();
    const waktu = now.toLocaleString('id-ID', { hour12: false, timeZone: TIME_ZONE });
    
    let lines = [];
    lines.push('<b>Bot Multifungsi</b>');
    lines.push('');
    lines.push('<b>Deskripsi:</b>');
    lines.push('Bot Telegram yang menyediakan berbagai fitur utility dan hiburan untuk membantu aktivitas sehari-hari Anda.');
    lines.push('');
    lines.push('<b>Fitur Utama:</b>');
    lines.push('• Download media (Instagram, TikTok, YouTube)');
    lines.push('• Tools utility (QR Code, Screenshot, dll)');
    lines.push('• Edit foto dan gambar');
    lines.push('• Cek ID Telegram');
    lines.push('• Waktu real-time zona Jakarta');
    lines.push('');
    lines.push('<b>Status:</b>');
    lines.push('Online dan siap melayani');
    lines.push(`${waktu} WIB`);
    lines.push('');
    lines.push('<b>Developer:</b>');
    lines.push(`@${settings.ownerUsername || 'weathershit'}`);
    lines.push('');
    lines.push('<b>Laporan Bug/Masalah:</b>');
    lines.push(`Kirim pesan ke @${settings.ownerUsername || 'weathershit'}`);
    lines.push('');
    lines.push('<i>Bot ini dibuat untuk mempermudah aktivitas digital Anda</i>');
    
    const text = lines.join('\n');
    
    const keyboard = {
      inline_keyboard: [
        [
          { text: 'Kembali', callback_data: 'menu:back' },
          { text: 'Cek ID', callback_data: 'menu:id' }
        ],
        [
          { text: 'Kontak Developer', url: `https://t.me/${settings.ownerUsername || 'weathershit'}` }
        ]
      ]
    };
    
    await ctx.editMessageText(text, { 
      parse_mode: 'HTML',
      reply_markup: keyboard
    });
  } catch (e) {
    await ctx.reply(`Gagal menampilkan bio: ${e.message}`);
  }
});

setupInstagramCommands(bot);
setupTiktokCommands(bot);
setupFacebookCommands(bot);
setupPinterestCommands(bot);
setupQrCommands(bot);
setupSswebCommands(bot);
setupShortlinkCommands(bot);
setupTwitterCommands(bot);
setupReminiCommands(bot);
setupRemovebgCommands(bot);
setupYtCommands(bot);
setupCarbonCommands(bot);
setupIgstalkCommands(bot);
setupTiktokstalkCommands(bot);
setupEPhotoCommands(bot);
setupBratvidCommands(bot);
setupHapusVokalCommands(bot);
setupPlayCommands(bot);
setupBratCommands(bot);
setupIgSlideCommands(bot);
setupSoundMemeCommands(bot);
setupSholatCommands(bot);
setupPelangganCommands(bot);

bot.catch(async (err, ctx) => {
  console.error('Bot error:', err);
  try {
    const chatId = await resolveOwnerChatId();
    if (chatId) await ctx.telegram.sendMessage(chatId, `Error: ${err.message}`);
  } catch {}
});

bot.launch().then(async () => {
  console.log(color.bold.green('Telegram bot started'));
  // Kirim pesan terhubung ke owner segera saat bot aktif
  await sendOwnerConnectedMessage();
  // Kirim status detail ke owner (jika di-set)
  await sendOwnerStartupStatus();
}).catch((e) => {
  console.error('Failed to start bot:', e);
  process.exit(1);
});

process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
