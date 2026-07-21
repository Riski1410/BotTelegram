import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import settings from '../settings.js';
import { retryFetch } from '../utils/retryFetch.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ownerPath = path.join(__dirname, '../data/owner.json');

let currentJadwal = null;
let lastFetchDate = null;

async function fetchJadwal() {
  try {
    const res = await retryFetch(`${settings.apiUrlVreden}/api/v1/islamic/jadwalsholat?kota=Purwakarta`);
    const data = await res.json();
    if (data.status && data.result) {
      currentJadwal = data.result.timings;
      lastFetchDate = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
      return true;
    }
  } catch (e) {
    console.error('Gagal fetch jadwal:', e.message);
  }
  return false;
}

function getJakartaTime() {
  const now = new Date();
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });
  const parts = formatter.formatToParts(now);
  const timeObj = {};
  parts.forEach(({ type, value }) => {
    timeObj[type] = value;
  });
  return `${timeObj.hour}:${timeObj.minute}`;
}

function getJakartaFullDate() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
}

async function sendReminder(bot, type, time, isBefore) {
  let ownerId;
  try {
    const ownerData = JSON.parse(fs.readFileSync(ownerPath, 'utf-8'));
    ownerId = ownerData.chatId;
  } catch (e) {
    return;
  }

  if (!ownerId) return;

  const prayerNames = {
    Fajr: 'Subuh',
    Dhuhr: 'Dzuhur',
    Asr: 'Ashar',
    Maghrib: 'Maghrib',
    Isha: 'Isya'
  };

  const name = prayerNames[type] || type;
  let message = '';

  if (isBefore) {
    message = `<blockquote>Jangan lupa sholat ${name} ya kak @${settings.ownerUsername || 'Owner'}\nWaktunya jam <b>${time}</b></blockquote>`;
  } else {
    const creativeMessages = [
      `<blockquote>Panggilan Allah telah tiba! Waktunya sholat ${name} (<b>${time}</b>). Mari sejenak tinggalkan dunia untuk menghadap-Nya.</blockquote>`,
      `<blockquote>Tok tok tok! Waktunya sholat ${name} nih kak. Yuk ambil wudhu sekarang!</blockquote>`,
      `<blockquote>Sholat adalah tiang agama. Waktunya menegakkan tiang untuk sholat ${name} (<b>${time}</b>).</blockquote>`,
      `<blockquote>Sudah masuk waktu ${name} (<b>${time}</b>). Selamat menunaikan ibadah sholat ya kak!</blockquote>`
    ];
    message = creativeMessages[Math.floor(Math.random() * creativeMessages.length)];
  }

  try {
    await bot.telegram.sendMessage(ownerId, message, { parse_mode: 'HTML' });
  } catch (e) {
    console.error('[SHOLAT] Gagal kirim reminder:', e.message);
  }
}

export function setupSholatCommands(bot) {
  // Background loop
  setInterval(async () => {
    const today = getJakartaFullDate();
    const nowTime = getJakartaTime();

    // Refresh at 00:00 or if empty
    if (!currentJadwal || lastFetchDate !== today) {
      await fetchJadwal();
    }

    if (!currentJadwal) return;

    const prayers = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
    
    for (const p of prayers) {
      const pTime = currentJadwal[p];
      if (!pTime) continue;

      // Check exact time
      if (nowTime === pTime) {
        await sendReminder(bot, p, pTime, false);
      }

      // Check 5 minutes before
      const [h, m] = pTime.split(':').map(Number);
      let bh = h;
      let bm = m - 5;
      if (bm < 0) {
        bm += 60;
        bh -= 1;
      }
      const beforeTime = `${String(bh).padStart(2, '0')}:${String(bm).padStart(2, '0')}`;
      
      if (nowTime === beforeTime) {
        await sendReminder(bot, p, pTime, true);
      }
    }
  }, 60000); // Check every minute

  bot.command('testjadwal', async (ctx) => {
    const today = getJakartaFullDate();
    if (!currentJadwal || lastFetchDate !== today) {
      await fetchJadwal();
    }

    const nowTime = getJakartaTime();
    let nextPrayer = 'Tidak ditemukan';
    let nextTime = '';

    if (currentJadwal) {
      const prayers = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
      for (const p of prayers) {
        if (currentJadwal[p] > nowTime) {
          nextPrayer = p;
          nextTime = currentJadwal[p];
          break;
        }
      }
      // If all passed, next is Fajr tomorrow
      if (nextPrayer === 'Tidak ditemukan') {
        nextPrayer = 'Fajr (Besok)';
        nextTime = currentJadwal['Fajr'];
      }
    }

    const prayerNames = {
      Fajr: 'Subuh',
      Dhuhr: 'Dzuhur',
      Asr: 'Ashar',
      Maghrib: 'Maghrib',
      Isha: 'Isya',
      'Fajr (Besok)': 'Subuh (Besok)'
    };

    const text = `<blockquote><b>TEST JADWAL SHOLAT</b>\n\nJam Bot : ${nowTime}\nJam Sholat yang akan datang : ${prayerNames[nextPrayer] || nextPrayer} (${nextTime})</blockquote>`;
    await ctx.reply(text, { parse_mode: 'HTML' });
  });
}
