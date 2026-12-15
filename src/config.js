// Configuration lue depuis le fichier .env (voir .env.example)
const url = import.meta.env.VITE_SUPABASE_URL || "";

// Accepte l'adresse avec ou sans "/rest/v1/" à la fin
export const SB_URL = url.replace(/\/rest\/v1\/?$/, "").replace(/\/$/, "");
export const SB_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || "";
