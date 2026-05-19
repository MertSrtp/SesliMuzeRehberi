import { Router, Request, Response } from 'express';
import { getSupabase } from '../lib/supabase';

const router = Router();

/* ── Types ───────────────────────────────────────── */
interface ExternalMuseum {
    osm_id: number;
    name: string;
    lat: number;
    lon: number;
    city: string;
    address: string | null;
}

/* ── Helpers ─────────────────────────────────────── */
function slugify(text: string): string {
    return text
        .toLowerCase()
        .replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's')
        .replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ç/g, 'c')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
}

/* ════════════════════════════════════════════════════
   POST /api/dataset/search-external
   Nominatim (geocode) + Overpass API (bbox) ile müze arar
   Body: { city: string }
   ════════════════════════════════════════════════════ */
router.post('/dataset/search-external', async (req: Request, res: Response): Promise<void> => {
    try {
        const { city } = req.body;

        if (!city || typeof city !== 'string') {
            res.status(400).json({
                success: false,
                error: 'Eksik alan: "city" zorunludur.',
            });
            return;
        }

        const trimmedCity = city.trim();
        console.log(`🔍 [Dataset] "${trimmedCity}" şehrinde müze araması başlıyor...`);

        // ── Adım 1: Nominatim ile şehri geocode et → bbox al ──
        const nominatimUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(trimmedCity)}&format=json&limit=1&addressdetails=0`;
        const nominatimRes = await fetch(nominatimUrl, {
            headers: { 'User-Agent': 'SesliMuzeRehberi/1.0' },
        });

        if (!nominatimRes.ok) {
            console.error('[Dataset] Nominatim hatası:', nominatimRes.status);
            res.status(502).json({ success: false, error: 'Geocoding servisi yanıt vermedi.' });
            return;
        }

        const nominatimData = (await nominatimRes.json()) as any[];
        if (!nominatimData || nominatimData.length === 0) {
            console.log(`[Dataset] "${trimmedCity}" için konum bulunamadı.`);
            res.json({ success: true, city: trimmedCity, count: 0, results: [] });
            return;
        }

        const place = nominatimData[0];
        const [south, north, west, east] = place.boundingbox.map(Number);
        console.log(`[Dataset] Nominatim bbox: S=${south} N=${north} W=${west} E=${east}`);

        // ── Adım 2: Overpass API — bbox içindeki müzeleri sorgula ──
        const overpassQuery = [
            '[out:json][timeout:30];',
            '(',
            `node["tourism"="museum"]["name"](${south},${west},${north},${east});`,
            `way["tourism"="museum"]["name"](${south},${west},${north},${east});`,
            `relation["tourism"="museum"]["name"](${south},${west},${north},${east});`,
            ');',
            'out center tags;',
        ].join('');

        const overpassUrl = `https://overpass-api.de/api/interpreter?data=${encodeURIComponent(overpassQuery)}`;
        const overpassRes = await fetch(overpassUrl, {
            headers: { 'User-Agent': 'SesliMuzeRehberi/1.0' },
        });

        if (!overpassRes.ok) {
            const errText = await overpassRes.text();
            console.error('[Dataset] Overpass API hatası:', overpassRes.status, errText.slice(0, 200));
            res.status(502).json({
                success: false,
                error: 'Müze verisi alınamadı. Lütfen tekrar deneyin.',
            });
            return;
        }

        const overpassData = (await overpassRes.json()) as { elements?: any[] };
        const elements: any[] = overpassData.elements || [];

        console.log(`[Dataset] Overpass'tan ${elements.length} ham sonuç döndü.`);

        // ── Veriyi temizle & dedup ──────────────────────
        const results: ExternalMuseum[] = [];
        const seenNames = new Set<string>();

        for (const el of elements) {
            const name = el.tags?.name;
            if (!name) continue;

            const nameKey = name.toLowerCase().trim();
            if (seenNames.has(nameKey)) continue;
            seenNames.add(nameKey);

            const lat = el.lat ?? el.center?.lat;
            const lon = el.lon ?? el.center?.lon;
            if (!lat || !lon) continue;

            const addrParts: string[] = [];
            if (el.tags?.['addr:street']) addrParts.push(el.tags['addr:street']);
            if (el.tags?.['addr:housenumber']) addrParts.push(el.tags['addr:housenumber']);
            if (el.tags?.['addr:district']) addrParts.push(el.tags['addr:district']);

            results.push({
                osm_id: el.id,
                name,
                lat: parseFloat(lat),
                lon: parseFloat(lon),
                city: trimmedCity,
                address: addrParts.length > 0 ? addrParts.join(', ') : null,
            });
        }

        console.log(`✅ [Dataset] ${results.length} müze bulundu: ${trimmedCity}`);

        res.json({
            success: true,
            city: trimmedCity,
            count: results.length,
            results,
        });
    } catch (err: any) {
        console.error('[Dataset] search-external hatası:', err.message);
        res.status(500).json({ success: false, error: err.message });
    }
});

/* ════════════════════════════════════════════════════
   POST /api/dataset/import-museums
   Seçilen müzeleri Supabase museums tablosuna aktarır
   Body: { museums: ExternalMuseum[], admin_id: string }
   ════════════════════════════════════════════════════ */
router.post('/dataset/import-museums', async (req: Request, res: Response): Promise<void> => {
    try {
        const { museums, admin_id } = req.body;

        if (!museums || !Array.isArray(museums) || museums.length === 0) {
            res.status(400).json({
                success: false,
                error: 'Eksik alan: "museums" dizisi zorunludur.',
            });
            return;
        }

        if (!admin_id) {
            res.status(400).json({
                success: false,
                error: 'Eksik alan: "admin_id" zorunludur.',
            });
            return;
        }

        const supabase = getSupabase();
        console.log(`📥 [Dataset] ${museums.length} müze aktarılıyor...`);

        let imported = 0;
        let skipped = 0;
        const importedNames: string[] = [];
        const errors: string[] = [];

        for (const m of museums) {
            const slug = slugify(m.name);

            // Slug çakışması kontrolü
            const { data: existing } = await supabase
                .from('museums')
                .select('id')
                .eq('slug', slug)
                .maybeSingle();

            if (existing) {
                skipped++;
                continue;
            }

            const { error: insertErr } = await supabase
                .from('museums')
                .insert({
                    admin_id,
                    name: m.name,
                    slug,
                    description: `${m.name} - ${m.city} şehrinde bulunan müze.`,
                    city: m.city || null,
                    address: m.address || null,
                    latitude: m.lat || 0,
                    longitude: m.lon || 0,
                    is_active: true,
                });

            if (insertErr) {
                errors.push(`${m.name}: ${insertErr.message}`);
                continue;
            }

            imported++;
            importedNames.push(m.name);
        }

        console.log(`✅ [Dataset] Aktarım tamamlandı: ${imported} eklendi, ${skipped} atlandı`);

        res.json({
            success: true,
            imported,
            skipped,
            importedNames,
            errors: errors.length > 0 ? errors : undefined,
        });
    } catch (err: any) {
        console.error('[Dataset] import-museums hatası:', err.message);
        res.status(500).json({ success: false, error: err.message });
    }
});

export default router;
