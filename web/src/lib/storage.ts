import { supabase } from './supabase'

/**
 * Upload a file to Supabase Storage and return its public URL.
 *
 * @param bucketName - "images" or "audio"
 * @param folderPath - e.g. "museums", "exhibits", or "" for root
 * @param file       - browser File object
 * @returns          public URL string
 */
export async function uploadFile(
    bucketName: string,
    folderPath: string,
    file: File,
): Promise<string> {
    // Unique file name: timestamp + random + original extension
    const ext = file.name.split('.').pop() ?? 'bin'
    const unique = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`
    const storagePath = folderPath ? `${folderPath}/${unique}` : unique

    const { error } = await supabase.storage
        .from(bucketName)
        .upload(storagePath, file, {
            cacheControl: '3600',
            upsert: false,
        })

    if (error) throw new Error(`Dosya yüklenemedi: ${error.message}`)

    const { data } = supabase.storage.from(bucketName).getPublicUrl(storagePath)
    return data.publicUrl
}
