// The logo wordmark stays in Hebrew in every language.
export const LOGO_NAME = 'אלומיניום סרחאן';
export const LOGO_TAGLINE = 'מורשה קליל';

// WhatsApp number in international format without "+", e.g. 9725XXXXXXXX.
export const WHATSAPP_NUMBER = '';

export const whatsappLink = (message: string) => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
