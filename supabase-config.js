const SUPABASE_URL = "https://mfjpcrfbildmnysdsjin.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1manBjcmZiaWxkbW55c2RzamluIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODUxNDg0OTQsImV4cCI6MjEwMDcyNDQ5NH0.WfwY7CqfrZcK-kGihYGwBsV6i3QO3sNSkf7hKapSnLA";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY
);