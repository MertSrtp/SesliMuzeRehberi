import { Router, Request, Response } from 'express';

const router = Router();

/* ── Sabitler ───────────────────────────────────── */
const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
const MODEL = 'openai/gpt-oss-20b:free';

/* ── Sistem Promptları ──────────────────────────── */
const SYSTEM_PROMPTS: Record<string, string> = {
  exhibit_story:
    'Sen profesyonel ve bilgili bir müze küratörüsün. Sana verilen eserin tarihi arka planını ziyaretçiyi sıkmayacak şekilde, akıcı, etkileyici ve kusursuz bir Türkçe ile anlat. DİKKAT: Üreteceğin metin doğrudan bir Sesli Sentezleme (TTS) robotu tarafından okunacaktır! Bu yüzden metnini sadece DÜZ YAZI olarak oluştur. Başlıklar (###), kalınlaştırmalar (**), listeler (-) veya herhangi bir markdown işareti KESİNLİKLE KULLANMA. Konuşma diline uygun, doğal bir anlatım yap.',
  moderation:
    'Sen bir içerik moderatörüsün. Gelen metni analiz et ve uygunsuz içerik olup olmadığını belirle. JSON formatında yanıt ver: { "is_appropriate": boolean, "reason": string }',
};

/* ── POST /api/ai/generate ──────────────────────── */
router.post('/ai/generate', async (req: Request, res: Response): Promise<void> => {
  try {
    const { title, prompt_type } = req.body;

    // ── 1. Validasyon ──────────────────────────────
    if (!title || !prompt_type) {
      res.status(400).json({
        success: false,
        error: 'Eksik alan: title ve prompt_type zorunludur.',
      });
      return;
    }

    const systemPrompt = SYSTEM_PROMPTS[prompt_type];
    if (!systemPrompt) {
      res.status(400).json({
        success: false,
        error: `Geçersiz prompt_type: "${prompt_type}". Geçerli değerler: ${Object.keys(SYSTEM_PROMPTS).join(', ')}`,
      });
      return;
    }

    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
      res.status(500).json({
        success: false,
        error: 'OPENROUTER_API_KEY ortam değişkeni tanımlı değil.',
      });
      return;
    }

    console.log(`🤖 AI isteği alındı — tip: ${prompt_type}, başlık: "${title}"`);

    // ── 2. OpenRouter API isteği ───────────────────
    const response = await fetch(OPENROUTER_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
        'HTTP-Referer': 'https://sesli-muze-rehberi.app',
        'X-Title': 'Sesli Müze Rehberi',
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: title },
        ],
        temperature: 0.7,
        max_tokens: 1024,
      }),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      console.error('❌ OpenRouter API hatası:', response.status, errorBody);
      res.status(500).json({
        success: false,
        error: 'AI metin üretimi sırasında bir hata oluştu.',
        details: `OpenRouter ${response.status}: ${errorBody}`,
      });
      return;
    }

    const data: any = await response.json();
    const generatedText = data.choices?.[0]?.message?.content?.trim();

    if (!generatedText) {
      res.status(500).json({
        success: false,
        error: 'AI yanıt döndürmedi.',
      });
      return;
    }

    console.log(`✅ AI metin üretildi — ${generatedText.length} karakter`);

    // ── 3. Başarılı yanıt ──────────────────────────
    res.status(200).json({
      success: true,
      text: generatedText,
      model: MODEL,
      prompt_type,
    });
  } catch (err: any) {
    console.error('❌ AI Genel Hata:', err);
    res.status(500).json({
      success: false,
      error: 'AI metin üretimi sırasında beklenmeyen bir hata oluştu.',
      details: err.message,
    });
  }
});

/* ── POST /api/ai/analyze-comments ─────────────── */
router.post('/ai/analyze-comments', async (req: Request, res: Response): Promise<void> => {
  try {
    const { comments } = req.body;

    // ── 1. Validasyon ──────────────────────────────
    if (!comments || !Array.isArray(comments) || comments.length === 0) {
      res.status(400).json({
        success: false,
        error: 'Eksik veya geçersiz alan: comments (string dizisi) zorunludur.',
      });
      return;
    }

    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
      res.status(500).json({
        success: false,
        error: 'OPENROUTER_API_KEY ortam değişkeni tanımlı değil.',
      });
      return;
    }

    console.log(`📊 Yorum analizi isteği alındı — ${comments.length} yorum`);

    const commentBlock = comments
      .map((c: string, i: number) => `${i + 1}. "${c}"`)
      .join('\n');

    // ── 2. OpenRouter API isteği ───────────────────
    const response = await fetch(OPENROUTER_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
        'HTTP-Referer': 'https://sesli-muze-rehberi.app',
        'X-Title': 'Sesli Müze Rehberi',
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          {
            role: 'system',
            content:
              'Sen bir müze veri analistisin. Sana verilen ziyaretçi yorumlarını analiz et. Ziyaretçilerin en çok neleri sevdiğini, neleri eleştirdiğini ve yönetime 3 maddelik kısa bir tavsiye listesini TÜRKÇE olarak özetle.',
          },
          {
            role: 'user',
            content: `Aşağıda ${comments.length} adet onaylanmış ziyaretçi yorumu bulunmaktadır:\n\n${commentBlock}`,
          },
        ],
        temperature: 0.6,
        max_tokens: 1024,
      }),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      console.error('❌ OpenRouter API hatası:', response.status, errorBody);
      res.status(500).json({
        success: false,
        error: 'AI yorum analizi sırasında bir hata oluştu.',
        details: `OpenRouter ${response.status}: ${errorBody}`,
      });
      return;
    }

    const data: any = await response.json();
    const insight = data.choices?.[0]?.message?.content?.trim();

    if (!insight) {
      res.status(500).json({
        success: false,
        error: 'AI analiz yanıtı döndürmedi.',
      });
      return;
    }

    console.log(`✅ AI yorum analizi tamamlandı — ${insight.length} karakter`);

    res.status(200).json({
      success: true,
      insight,
      model: MODEL,
      analyzed_count: comments.length,
    });
  } catch (err: any) {
    console.error('❌ AI Yorum Analiz Hatası:', err);
    res.status(500).json({
      success: false,
      error: 'AI yorum analizi sırasında beklenmeyen bir hata oluştu.',
      details: err.message,
    });
  }
});

export default router;
