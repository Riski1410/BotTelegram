export function setupReadmoreCommands(bot) {
  bot.command('readmore', async (ctx) => {
    const text = ctx.message.text || '';
    const content = text.slice(9).trim();
    if (!content) return ctx.reply('Format: /readmore <teks>');
    // Zero-width joiner trick
    const rm = String.fromCharCode(8206).repeat(4001);
    await ctx.reply(`${content}\n\n${rm}`);
  });
}
