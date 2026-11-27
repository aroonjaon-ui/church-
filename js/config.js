// Optional settings. Leave empty to use the built-in behaviour.
// GLM_AI_ENDPOINT: URL of your own server that calls an AI service and returns {"text": "..."}.
//   Default points to the included free Gemini + Bible API endpoint (api/ask.mjs).
// GLM_FORM_ENDPOINT: URL (for example a Formspree form) that receives registrations as JSON.
window.GLM_AI_ENDPOINT="/api/ask";
window.GLM_FORM_ENDPOINT="";

// Supabase (admin section + live content). Paste from Dashboard -> Project Settings -> API.
// The anon/public key is safe to use in a browser; admin rights are enforced by RLS policies.
window.GLM_SUPABASE_URL="https://nxwozupcssuvcgfjocxa.supabase.co";
window.GLM_SUPABASE_ANON_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im54d296dXBjc3N1dmNnZmpvY3hhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU3MDM1MjAsImV4cCI6MjExMTI3OTUyMH0.YmiVhBCTvhgKRfGsi1LhNxNb_d7fgvN6g_IJsos9lwI";
