export const toArabicDigits = text =>
 text.replace(/[\u0e50-\u0e59]/gu,digit=>String(digit.charCodeAt(0)-0x0e50));
