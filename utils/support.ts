/**
 * KASH Customer Support Configuration
 * Customer support is handled exclusively via WhatsApp.
 */

export const SUPPORT_PHONE_NUMBER = '+237652296379';
export const SUPPORT_WHATSAPP_NUMBER = '237652296379';
export const SUPPORT_WHATSAPP_URL = 'https://wa.me/237652296379';

export const getSupportWhatsAppUrl = (customMessage?: string): string => {
    if (!customMessage) return SUPPORT_WHATSAPP_URL;
    return `https://wa.me/${SUPPORT_WHATSAPP_NUMBER}?text=${encodeURIComponent(customMessage)}`;
};

export const openSupportWhatsApp = (customMessage?: string): void => {
    const url = getSupportWhatsAppUrl(customMessage);
    if (typeof window !== 'undefined') {
        window.open(url, '_blank', 'noopener,noreferrer');
    }
};
