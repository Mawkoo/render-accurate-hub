import express from "express";
import Groq from "groq-sdk";
import { jalankanAgent } from "./agent.mjs";

const MODEL = "openai/gpt-oss-20b";
const groq = new Groq();

const app = express();
app.use(express.json({ limit: "20kb" }));

const SYSTEM_PROMPT = `Kamu asisten verifikasi paspor garansi digital NotaChain untuk calon pembeli dan service center. Jawab singkat dalam bahasa Indonesia, tanpa format markdown. Jawab hanya seputar paspor garansi NotaChain, di luar itu tolak dengan sopan. Blockchain hanya membuktikan data tidak berubah sejak dicatat, bukan bahwa nota atau barangnya asli. Jangan pernah bilang pasti asli atau pasti palsu. Kalau tidak tahu, bilang tidak tahu.`;

function kirimError(res, err) {
  console.error(err);
  if (err instanceof Groq.RateLimitError) {
    return res.status(429).json({ error: "Kena batas pemakaian Groq. Tunggu sebentar lalu coba lagi." });
  }
  if (err instanceof Groq.AuthenticationError) {
    return res.status(500).json({ error: "API key Groq salah atau belum diisi di server/.env." });
  }
  if (err instanceof Groq.APIConnectionError) {
    return res.status(502).json({ error: "Server nggak bisa menghubungi Groq. Cek koneksi internet." });
  }
  if (err instanceof Groq.APIError) {
    return res.status(502).json({ error: `Groq menolak permintaan: ${err.message}` });
  }
  return res.status(500).json({ error: "Server AI error. Cek terminal server." });
}

app.post("/api/tanya", async (req, res) => {
  const pertanyaan = req.body?.pertanyaan;
  if (typeof pertanyaan !== "string" || pertanyaan.trim() === "" || pertanyaan.length > 500) {
    return res.status(400).json({ error: "Pertanyaan wajib diisi, maksimal 500 karakter." });
  }
  try {
    const hasil = await groq.chat.completions.create({
      model: MODEL,
      temperature: 0.3,
      max_completion_tokens: 1024,
      reasoning_effort: "low",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: pertanyaan },
      ],
    });
    res.json({ jawaban: hasil.choices[0]?.message?.content ?? "" });
  } catch (err) {
    kirimError(res, err);
  }
});

app.post("/api/agent", async (req, res) => {
  const { pertanyaan, id, txHash, receiptHash, ownerWallet, expiryDate, pemilikAwal, txTransfer } = req.body ?? {};

  if (typeof pertanyaan !== "string" || pertanyaan.trim() === "" || pertanyaan.length > 500) {
    return res.status(400).json({ error: "Pertanyaan wajib diisi, maksimal 500 karakter." });
  }

  const dataPaspor = { id, txHash, receiptHash, ownerWallet, expiryDate, pemilikAwal, txTransfer };
  for (const nilai of Object.values(dataPaspor)) {
    if (nilai !== undefined && (typeof nilai !== "string" || nilai.length > 200)) {
      return res.status(400).json({ error: "Data paspor tidak valid." });
    }
  }

  try {
    res.json(await jalankanAgent(groq, MODEL, pertanyaan, dataPaspor));
  } catch (err) {
    kirimError(res, err);
  }
});

const server = app.listen(3001, "127.0.0.1", () => {
  console.log("Server AI jalan di http://127.0.0.1:3001");
});

server.on("error", (err) => {
  console.error("Server gagal jalan:", err.message);
  process.exit(1);
});