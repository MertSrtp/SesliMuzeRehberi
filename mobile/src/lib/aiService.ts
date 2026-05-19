const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
const API_KEY = process.env.EXPO_PUBLIC_OPENROUTER_API_KEY || '';

const SYSTEM_PROMPT = `Sen profesyonel ve bilgili bir müze küratörüsün. Sana verilen eserin veya müzenin tarihi arka planını, ziyaretçiyi sıkmayacak şekilde, akıcı, etkileyici ve sorunun sorulduğu dille anlat. Yanıtlarında ÖNCELİKLE sana verilen arka plan metnini kullan; soru bu metnin dışına çıkarsa genel tarih bilgini devreye sok. Bilmediğin konularda uydurma yapma.`;

export interface ChatMessage {
    role: 'user' | 'assistant' | 'system';
    content: string;
}

interface OpenRouterResponse {
    choices?: {
        message: {
            content: string;
        };
    }[];
    error?: {
        message: string;
    };
}

export async function askToExhibit(
    question: string,
    context: string,
): Promise<string> {
    if (!API_KEY || API_KEY.trim().length === 0) {
        throw new Error('OpenRouter API anahtarı .env dosyasında tanımlı değil.');
    }

    if (!context || context.trim().length === 0) {
        throw new Error('Bu eser için açıklama metni bulunamadı.');
    }

    try {
        const response = await fetch(OPENROUTER_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${API_KEY}`,
                'HTTP-Referer': 'https://seslimuzerehberi.app',
                'X-Title': 'Sesli Müze Rehberi',
            },
            body: JSON.stringify({
                model: 'openai/gpt-oss-20b:free',
                messages: [
                    {
                        role: 'system',
                        content: `${SYSTEM_PROMPT}\n\nEser Metni:\n${context}`,
                    },
                    {
                        role: 'user',
                        content: question,
                    },
                ],
                max_tokens: 512,
                temperature: 0.7,
            }),
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`API Hatası (${response.status}): ${errorText}`);
        }

        const data: OpenRouterResponse = await response.json();

        if (data.error) {
            throw new Error(data.error.message);
        }

        if (!data.choices || data.choices.length === 0) {
            throw new Error('API yanıt döndürmedi.');
        }

        return data.choices[0].message.content;
    } catch (err: any) {
        if (err.message.includes('API')) {
            throw err;
        }
        throw new Error(`Bağlantı hatası: ${err.message}`);
    }
}
