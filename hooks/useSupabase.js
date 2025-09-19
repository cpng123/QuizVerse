import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://fdzkwagxxqgmklympaxv.supabase.co';
const SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZkemt3YWd4eHFnbWtseW1wYXh2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTI3MTY5MjQsImV4cCI6MjA2ODI5MjkyNH0.MuCH2lS44N7z8DbeSvVSV9o01JevSlcbrTjrzygbI64';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export default supabase;
