// The logo wordmark stays in Hebrew in every language.
export const LOGO_NAME = 'אלומיניום סרחאן';
export const LOGO_TAGLINE = 'מורשה קליל';

// WhatsApp number in international format without "+".
export const WHATSAPP_NUMBER = '972523309939';

// Contact details shown on the site and in the search-engine data in index.html.
export const CONTACT = {
  phone: '+972 52-330-9939',
  tel: 'tel:+972523309939',
  email: 'info@alumserhan.co.il',
  mapLink: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('al-Habayel 4, Yafa an-Naseriyye, Israel'),
};

export const whatsappLink = (message: string) => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
