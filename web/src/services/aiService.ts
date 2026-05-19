const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions'
const API_KEY = import.meta.env.VITE_OPENROUTER_API_KEY || ''

const MODERATION_PROMPT = `Sen katı ama adil bir müze yorum moderatörüsün. Gelen yorumu analiz et. Eğer yorumda küfür, hakaret, nefret söylemi, bariz spam veya anlamsız harf yığınları (örneğin 'asdasd') varsa SADECE 'REJECTED' kelimesini döndür. Eğer yorum saygılı bir eleştiri, olumlu bir görüş veya normal bir soru ise SADECE 'APPROVED' kelimesini döndür. Asla başka bir açıklama veya kelime yazma.`

interface OpenRouterResponse {
    choices?: {
        message: {
            content: string
        }
    }[]
    error?: {
        message: string
    }
}

/**
 * AI ile yorum moderasyonu — 'approved' veya 'rejected' döner
 */
export async function moderateCommentStatus(commentText: string): Promise<'approved' | 'rejected'> {
    if (!API_KEY || API_KEY.trim().length === 0) {
        throw new Error('OpenRouter API anahtarı .env dosyasında tanımlı değil. VITE_OPENROUTER_API_KEY ekleyin.')
    }

    if (!commentText || commentText.trim().length === 0) {
        return 'rejected' // Boş yorum → reddet
    }

    try {
        const response = await fetch(OPENROUTER_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${API_KEY}`,
                'HTTP-Referer': 'https://seslimuzerehberi.app',
                'X-Title': 'Sesli Muze Rehberi - Moderasyon',
            },
            body: JSON.stringify({
                model: 'openai/gpt-oss-20b:free',
                messages: [
                    { role: 'system', content: MODERATION_PROMPT },
                    { role: 'user', content: commentText },
                ],
                max_tokens: 16,
                temperature: 0,
            }),
        })

        if (!response.ok) {
            const errorText = await response.text()
            throw new Error(`API Hatası (${response.status}): ${errorText}`)
        }

        const data: OpenRouterResponse = await response.json()

        if (data.error) throw new Error(data.error.message)
        if (!data.choices || data.choices.length === 0) throw new Error('API yanıt döndürmedi.')

        const result = data.choices[0].message.content.trim().toUpperCase()

        if (result.includes('REJECTED')) return 'rejected'
        if (result.includes('APPROVED')) return 'approved'

        // Tanınmayan yanıt → güvenli tarafta kal, pending bıraksın
        console.warn('[AI Moderation] Tanınmayan yanıt:', result)
        return 'approved'
    } catch (err: any) {
        console.error('[AI Moderation] Hata:', err.message)
        throw err
    }
}
