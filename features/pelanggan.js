import fetch from 'node-fetch';
import * as xlsx from 'xlsx';

const waitingForExcel = new Map();

export function setupPelangganCommands(bot) {
  bot.command('pelanggan', async (ctx) => {
    waitingForExcel.set(ctx.from.id, true);
    await ctx.reply('Silakan kirimkan file Excel (.xlsx) untuk diproses.', {
      reply_markup: {
        force_reply: true,
        selective: true
      }
    });
  });

  bot.on('document', async (ctx, next) => {
    const isWaiting = waitingForExcel.get(ctx.from.id);
    if (!isWaiting) {
      return next(); // Lanjut ke handler lain jika tidak sedang menunggu file dari user ini
    }

    const doc = ctx.message.document;
    if (!doc.file_name.endsWith('.xlsx') && !doc.file_name.endsWith('.xls')) {
      return ctx.reply('Mohon kirimkan file Excel dengan ekstensi .xlsx atau .xls');
    }

    try {
      await ctx.reply('Sedang memproses data Excel, mohon tunggu...');
      waitingForExcel.delete(ctx.from.id);

      const fileLink = await ctx.telegram.getFileLink(doc.file_id);
      
      const res = await fetch(fileLink.href);
      if (!res.ok) throw new Error('Gagal mengunduh file dari Telegram');
      const arrayBuffer = await res.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      const workbook = xlsx.read(buffer, { type: 'buffer' });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const data = xlsx.utils.sheet_to_json(worksheet);

      // Grup berdasarkan "SF Name"
      const groupedData = {};

      for (const row of data) {
        let pots = row['POTS'] ? String(row['POTS']).trim() : '-';
        if (pots === '') pots = '-'; // kalau gada nomornya jadi -

        const sfName = row['SF Name'] ? String(row['SF Name']).trim() : 'Tanpa SF Name';
        const ndem = row['NDEM'] ? String(row['NDEM']).trim() : 'Tanpa NDEM';
        const customerName = row['Customer Name'] ? String(row['Customer Name']).trim() : 'Tanpa Nama';

        if (!groupedData[sfName]) {
          groupedData[sfName] = [];
        }
        groupedData[sfName].push({ customerName, ndem, pots });
      }

      const sfNamesSorted = Object.keys(groupedData).sort((a, b) => a.localeCompare(b));

      if (sfNamesSorted.length === 0) {
        return ctx.reply('Tidak ada data pelanggan yang ditemukan di file Excel ini.');
      }

      let messageText = '';
      for (const sf of sfNamesSorted) {
        messageText += `┌──『 SF Name: <b>${sf}</b> 』\n`;
        const items = groupedData[sf];
        for (let i = 0; i < items.length; i++) {
          const item = items[i];
          const isLast = (i === items.length - 1);
          
          messageText += `├ Customer: ${item.customerName}\n`;
          messageText += `├ NDEM: ${item.ndem}\n`;
          if (isLast) {
            messageText += `└ POTS: ${item.pots !== '-' ? `<code>${item.pots}</code>` : '-'}\n`;
          } else {
            messageText += `├ POTS: ${item.pots !== '-' ? `<code>${item.pots}</code>` : '-'}\n│\n`;
          }
        }
        messageText += `\n`;
      }

      // Pesan bisa sangat panjang, Telegram max 4096 chars per message. 
      // Kita split jika kepanjangan.
      const MAX_LENGTH = 4000;
      let currentMsg = '';
      
      const lines = messageText.split('\n');
      for (let i = 0; i < lines.length; i++) {
        if (currentMsg.length + lines[i].length + 1 > MAX_LENGTH) {
          await ctx.reply(currentMsg, { parse_mode: 'HTML' });
          currentMsg = '';
        }
        currentMsg += lines[i] + '\n';
      }
      
      if (currentMsg.trim().length > 0) {
        await ctx.reply(currentMsg, { parse_mode: 'HTML' });
      }

    } catch (e) {
      console.error('[TELE:PELANGGAN] Error:', e);
      await ctx.reply(`Terjadi kesalahan saat memproses file: ${e.message}`);
      waitingForExcel.delete(ctx.from.id); // pastikan state dibersihkan
    }
  });
}
