// Supabase 연결 — 모든 페이지가 이 db 하나만 쓴다.
// publishable 키(sb_publishable_)만 넣는다. secret 키는 절대 쓰지 않는다.

const SUPABASE_URL = 'https://lygquzfupqlwspvajfws.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_6DGBgxhvXCvOtTC3j6_TYA_9A7gRDrG';

const db = supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
