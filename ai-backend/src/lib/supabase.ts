import { createClient, SupabaseClient } from '@supabase/supabase-js';

let _supabase: SupabaseClient | null = null;
let _initialized = false;

/**
 * Supabase client'ı ilk çağrıda (lazy) başlatır.
 * Böylece dotenv.config() çalıştıktan sonra env değişkenleri okunur.
 */
function initSupabase(): SupabaseClient | null {
  if (_initialized) return _supabase;
  _initialized = true;

  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !supabaseServiceKey) {
    console.warn(
      '⚠️  SUPABASE_URL veya SUPABASE_SERVICE_ROLE_KEY tanımlı değil. Supabase gerektiren route\'lar çalışmayacaktır.'
    );
    return null;
  }

  _supabase = createClient(supabaseUrl, supabaseServiceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  console.log('✅ Supabase client başarıyla başlatıldı.');
  return _supabase;
}

/**
 * Supabase client'a güvenli erişim.
 * Yapılandırılmamışsa hata fırlatır (sadece kullanıldığında).
 */
export function getSupabase(): SupabaseClient {
  const client = initSupabase();
  if (!client) {
    throw new Error(
      'Supabase yapılandırılmamış. .env dosyasında SUPABASE_URL ve SUPABASE_SERVICE_ROLE_KEY tanımlayın.'
    );
  }
  return client;
}
