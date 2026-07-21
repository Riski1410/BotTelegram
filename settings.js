// Simpan kredensial di sini. Jangan commit ke publik.
// Ganti nilai default sesuai kebutuhan Anda.

const settings = {
  // API backend yang sama seperti WA bot
  apiUrl: "https://api.ferdev.my.id",
  apiKey: "key-rendsmod",
  imgBbApiKey: "29c0a525686bd255c09daa6486c93543", 

  // API untuk download musik YouTube
  apiUrl2: "https://api.vreden.my.id/api/v1/download/play/audio",

  // API Vreden (untuk igslide, dll)
  apiUrlVreden: "https://api.vreden.my.id",

  // Bot Telegram
  botToken: "8099675301:AAGTHBuEwqLJUa4caONTd84q55Og7dNoCDI",
  ownerUsername: "weathershit", // username owner (tanpa @)

  // Optional: proxy untuk fetch media besar, kosongkan jika tidak perlu
  proxy: ""
};

export default settings;
