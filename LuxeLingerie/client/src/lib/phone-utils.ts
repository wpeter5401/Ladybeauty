/**
 * Phone number utilities for Kenyan phone numbers
 * Handles multiple formats: 0712345678, 712345678, 254712345678, +254712345678
 */

export function formatKenyanPhone(phone: string): string {
  // Remove all spaces, dashes, and parentheses
  const cleaned = phone.replace(/[\s\-\(\)]/g, '');
  
  // Handle different formats
  if (cleaned.startsWith('+254')) {
    return cleaned; // Already in correct format
  } else if (cleaned.startsWith('254')) {
    return `+${cleaned}`;
  } else if (cleaned.startsWith('0')) {
    return `+254${cleaned.slice(1)}`;
  } else if (cleaned.startsWith('7') || cleaned.startsWith('1')) {
    // Kenyan mobile numbers start with 7 (Safaricom, Airtel) or 1 (Telkom)
    return `+254${cleaned}`;
  }
  
  return cleaned; // Return as-is if format is unrecognized
}

export function validateKenyanPhone(phone: string): boolean {
  const cleaned = phone.replace(/[\s\-\(\)]/g, '');
  
  // Valid Kenyan phone patterns:
  // +254712345678 (9 digits after +254)
  // 254712345678 (9 digits after 254)
  // 0712345678 (10 digits starting with 0)
  // 712345678 (9 digits starting with 7 or 1)
  
  const patterns = [
    /^\+254[71]\d{8}$/, // +254712345678
    /^254[71]\d{8}$/, // 254712345678
    /^0[71]\d{8}$/, // 0712345678
    /^[71]\d{8}$/, // 712345678
  ];
  
  return patterns.some(pattern => pattern.test(cleaned));
}

export function formatPhoneDisplay(phone: string): string {
  // Format for display as: +254 712 345 678
  const formatted = formatKenyanPhone(phone);
  if (formatted.startsWith('+254')) {
    const number = formatted.slice(4);
    return `+254 ${number.slice(0, 3)} ${number.slice(3, 6)} ${number.slice(6)}`;
  }
  return formatted;
}

export const KENYAN_PHONE_PLACEHOLDER = "+254 7__ ___ ___";
export const KENYAN_PHONE_EXAMPLES = [
  "0712 345 678",
  "0722 345 678", 
  "0733 345 678",
  "0745 345 678",
  "0757 345 678",
  "0110 345 678"
];
