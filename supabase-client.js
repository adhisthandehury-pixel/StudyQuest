
"use strict";

// StudyQuest Supabase connection
const SUPABASE_URL = "https://ropzdnomifrqgzdbctjr.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_9p9AlyL3ZfDinDpFnz22Cg_gvGhTNyg";


if (
  !SUPABASE_URL.startsWith("https://") ||
  SUPABASE_URL.includes("PASTE_") ||
  SUPABASE_PUBLISHABLE_KEY.includes("PASTE_")
) {
  throw new Error("StudyQuest Supabase credentials are not configured.");
}


if (!window.supabase) {
  throw new Error("Supabase library failed to load.");
}

const { createClient } = window.supabase;

window.studyQuestSupabase = createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true
    }
  }
);

console.log("StudyQuest Supabase client initialized.");
