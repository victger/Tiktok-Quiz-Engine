import { loadFont as loadBebasNeue, fontFamily as bebasFamily } from "@remotion/google-fonts/BebasNeue";
import { loadFont as loadPoppins,   fontFamily as poppinsFamily } from "@remotion/google-fonts/Poppins";

// Bebas Neue — badges, étiquettes, chiffres (condensé, display)
loadBebasNeue("normal", { weights: ["400"], subsets: ["latin"] });

// Poppins — questions, réponses, sous-titres (géométrique, moderne)
loadPoppins("normal", { weights: ["700", "800", "900"], subsets: ["latin"] });

export const FONT_DISPLAY = bebasFamily;  // "Bebas Neue"
export const FONT_BODY    = poppinsFamily; // "Poppins"
