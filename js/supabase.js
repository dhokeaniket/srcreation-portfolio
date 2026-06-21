// ===== SUPABASE CONFIG =====
// Replace these with your actual Supabase project URL and anon key
const SUPABASE_URL = 'https://uhzwbgjgxuydotozoysa.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_xNe2PXKi6zvbp19QFXwq5g_-Fsc8xvT';

const { createClient } = supabase;
const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ===== TABLE NAMES =====
// gallery        : id, title, category, media_url, media_type (image/video), featured, created_at
// services       : id, title, description, icon, price, sort_order
// testimonials   : id, name, role, avatar_url, message, stars
// contacts       : id, name, email, subject, service, message, created_at, read
// settings       : id, key, value  (about_title, about_bio, about_photo, email, phone, location, insta, youtube, facebook)
