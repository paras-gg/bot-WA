import pkg from "whatsapp-web.js";
const { Client, LocalAuth, MessageMedia } = pkg;
import qrcode from "qrcode-terminal";
import axios from "axios";
import 'dotenv/config';

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

const client = new Client({
  authStrategy: new LocalAuth({ dataPath: "./session" }),
});

client.on("qr", (qr) => {
  qrcode.generate(qr, { small: true });
});

client.on("ready", () => {
  console.log("✅ Bot WhatsApp Gemini siap digunakan (versi 2.5 Flash)!");
});

client.on("message", async (message) => {
  if (!message.body.toLowerCase().includes("parac")) return;
  const all_message = message.body + "\ndari: " + message.from
  console.log("Pesan diterima:", all_message);

  try {
    if (message.hasMedia) {
      const media = await message.downloadMedia();
      const imageBase64 = media.data;

      console.log("📷 Gambar diterima, mengirim ke Gemini...");

      const response = await axios.post(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`,
        {
          contents: [
            {
              parts: [
                {
                  text: message.body || "Tolong analisis media ini.",
                },
                {
                  inline_data: {
                    mime_type: media.mimetype,
                    data: imageBase64,
                  },
                },
              ],
            },
          ],
        }
      );

      const reply = response.data.candidates?.[0]?.content?.parts?.[0]?.text || "Tidak ada respons dari Gemini.";
      await message.reply(reply);
      return;
    }

    if (message.body.toLowerCase().includes("vn")) {
      try {
        const response = await axios.post(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${GEMINI_API_KEY}`,
          {
            contents: [
              {
                parts: [{ text: message.body }],
              },
            ],
            responseModalities: ["AUDIO"],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: {
                  voiceName: "Leda",
                },
              },
            },
          }
        );

        const audioBase64 = response.data.candidates?.[0]?.content?.parts?.[0]?.inline_data?.data;

        if (!audioBase64) {
          await message.reply("⚠️ Tidak ada data audio dari Gemini. Periksa struktur respons API.");
          return;
        }

        const audioMedia = new MessageMedia("audio/mpeg", audioBase64, "voice.mp3");
        await message.reply(audioMedia);
      } catch (err) {
        console.error("Error TTS:", err.response?.data || err.message);
        await message.reply("⚠️ Terjadi kesalahan saat menghasilkan audio.");
      }

      return;
    }

    const response = await axios.post(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`,
      {
        contents: [
          {
            parts: [{
              text: `
Kamu adalah AI bernama Parac.
Tugasmu adalah membantu pengguna WhatsApp ini dengan sopan dan jelas.
Berikut pesan dari pengguna:
${message.body}
            `}],
          },
        ],
      }
    );

    const reply = response.data.candidates?.[0]?.content?.parts?.[0]?.text || "Tidak ada respons dari Gemini.";
    await message.reply(reply);
  } catch (err) {
    console.error("Error API:", err.response?.data || err.message);
    await message.reply("⚠️ Maaf, terjadi kesalahan saat memproses permintaan Anda.");
  }
});

client.initialize();
