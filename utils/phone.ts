/**
 * Phone number validation and formatting utilities for Cameroon
 */

/**
 * Validates if a phone number is a valid Cameroon phone number.
 * 
 * Rules:
 * - Local 9 digits starting with 6 (mobile: MTN, Orange, Nexttel, Camtel) or 2 (fixed/landline)
 * - International with +237, 237, or 00237 followed by 9 digits starting with 6 or 2
 * - Tolerates spaces, dashes, dots, and parentheses
 */
export function isValidCameroonPhone(phone: string): boolean {
    if (!phone) return false;
    const cleaned = phone.replace(/[\s\-\(\)\.]/g, '').replace(/^\+/, '');

    if (cleaned.startsWith('00237')) {
        const local = cleaned.slice(5);
        return /^(6|2)\d{8}$/.test(local);
    }
    if (cleaned.startsWith('237')) {
        const local = cleaned.slice(3);
        return /^(6|2)\d{8}$/.test(local);
    }

    return /^(6|2)\d{8}$/.test(cleaned);
}

/**
 * Normalizes a Cameroon phone number into standard 9 digits or standard E.164 (+2376XXXXXXXX)
 */
export function normalizeCameroonPhone(phone: string, includeCountryCode = false): string {
    if (!phone) return '';
    const cleaned = phone.replace(/[\s\-\(\)\.]/g, '').replace(/^\+/, '');
    let local = cleaned;

    if (cleaned.startsWith('00237')) {
        local = cleaned.slice(5);
    } else if (cleaned.startsWith('237')) {
        local = cleaned.slice(3);
    }

    if (includeCountryCode) {
        return `+237${local}`;
    }
    return local;
}
