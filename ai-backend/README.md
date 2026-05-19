# Sesli Müze Rehberi — AI Backend

AI mikro servisi. Yorum analizi, metin-konuşma (TTS) ve müze veri seti işlemlerini yönetir.

## Teknolojiler

- **Runtime:** Node.js + TypeScript
- **Framework:** Express.js
- **AI:** OpenRouter API
- **TTS:** Edge TTS / Google TTS
- **Veritabanı:** Supabase (Service Role)

## Kurulum

```bash
# Bağımlılıkları yükle
npm install

# .env dosyasını oluştur
cp .env.example .env
# .env dosyasını kendi anahtarlarınla düzenle

# Geliştirme modunda çalıştır
npm run dev

# Production build
npm run build
npm start
```

## API Endpoints

| Endpoint | Metod | Açıklama |
|----------|-------|----------|
| `/api/ai/analyze` | POST | Yorum analizi |
| `/api/tts/generate` | POST | Metin-konuşma dönüşümü |
| `/api/dataset/*` | GET/POST | Müze veri seti işlemleri |

## Ortam Değişkenleri

Gerekli ortam değişkenleri için `.env.example` dosyasına bakın.
