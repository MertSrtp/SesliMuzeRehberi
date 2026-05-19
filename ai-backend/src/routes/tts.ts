import { Router, Request, Response } from 'express';
import { UniversalEdgeTTS } from 'edge-tts-universal';
import { getSupabase } from '../lib/supabase';

const router = Router();

/* ── Türkçe ses ayarları ────────────────────────── */
const VOICE_NAME = 'tr-TR-EmelNeural'; // Türkçe kadın sesi (alternatif: tr-TR-AhmetNeural)
const STORAGE_BUCKET = 'audio';

/* ── POST /api/tts ──────────────────────────────── */
router.post('/tts', async (req: Request, res: Response): Promise<void> => {
  try {
    const { text, exhibit_id, title } = req.body;

    // ── 1. Validasyon ──────────────────────────────
    if (!text || !exhibit_id || !title) {
      res.status(400).json({
        error: 'Eksik alan: text, exhibit_id ve title zorunludur.',
      });
      return;
    }

    console.log(`🎙️  TTS isteği alındı — exhibit: ${exhibit_id}, başlık: "${title}"`);

    // ── 2. Edge TTS ile ses üretimi ────────────────
    const tts = new UniversalEdgeTTS(text, VOICE_NAME);
    const result = await tts.synthesize();

    // Blob → ArrayBuffer → Node.js Buffer
    const arrayBuffer = await result.audio.arrayBuffer();
    const audioBuffer = Buffer.from(arrayBuffer);

    console.log(`✅ Ses üretildi — ${(audioBuffer.length / 1024).toFixed(1)} KB`);

    // ── 3. Supabase Storage'a yükleme (upsert) ────
    const filePath = `${exhibit_id}.mp3`;

    const supabase = getSupabase();

    const { error: uploadError } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(filePath, audioBuffer, {
        contentType: 'audio/mpeg',
        upsert: true, // Varsa üzerine yaz
      });

    if (uploadError) {
      console.error('❌ Storage yükleme hatası:', uploadError);
      res.status(500).json({ error: 'Ses dosyası yüklenirken hata oluştu.', details: uploadError.message });
      return;
    }

    // ── 4. Public URL'yi al ────────────────────────
    const { data: urlData } = supabase.storage
      .from(STORAGE_BUCKET)
      .getPublicUrl(filePath);

    const audioUrl = urlData.publicUrl;
    console.log(`📎 Public URL: ${audioUrl}`);

    // ── 5. audio_files tablosuna kaydet ──
    // Tabloda (exhibit_id, language) için unique constraint olmadığı için manuel kontrol (Select -> Update/Insert) yapıyoruz.
    const { data: existingAudio } = await supabase
      .from('audio_files')
      .select('id')
      .eq('exhibit_id', exhibit_id)
      .eq('language', 'tr')
      .maybeSingle();

    let dbData, dbError;

    if (existingAudio) {
      // Varsa güncelle
      const result = await supabase
        .from('audio_files')
        .update({
          title,
          audio_url: audioUrl,
          file_size_bytes: audioBuffer.length,
        })
        .eq('id', existingAudio.id)
        .select()
        .single();
      dbData = result.data;
      dbError = result.error;
    } else {
      // Yoksa yeni kayıt ekle
      const result = await supabase
        .from('audio_files')
        .insert({
          exhibit_id,
          language: 'tr',
          title,
          audio_url: audioUrl,
          file_size_bytes: audioBuffer.length,
        })
        .select()
        .single();
      dbData = result.data;
      dbError = result.error;
    }

    if (dbError) {
      console.error('❌ Veritabanı hatası:', dbError);
      res.status(500).json({ error: 'Veritabanı kaydı sırasında hata oluştu.', details: dbError.message });
      return;
    }

    console.log(`🗄️  Veritabanı kaydı tamamlandı — id: ${dbData.id}`);

    // ── 6. Başarılı yanıt ──────────────────────────
    res.status(200).json({
      message: 'Ses dosyası başarıyla oluşturuldu ve kaydedildi.',
      data: {
        id: dbData.id,
        exhibit_id,
        language: 'tr',
        title,
        audio_url: audioUrl,
        file_size_kb: (audioBuffer.length / 1024).toFixed(1),
      },
    });
  } catch (err: any) {
    console.error('❌ TTS Genel Hata:', err);
    res.status(500).json({
      error: 'Ses üretimi sırasında beklenmeyen bir hata oluştu.',
      details: err.message,
    });
  }
});

export default router;
