/**
 * Vérifie la clé modulo 10 d'un code GTIN.
 * Formats acceptés : GTIN-8, GTIN-12, GTIN-13 et GTIN-14.
 *
 * Les positions sont pondérées 3, 1, 3, 1...
 * en partant de la droite, hors chiffre de contrôle.
 */
export function isValidGtin(value: string): boolean {
  if (!/^(?:\d{8}|\d{12}|\d{13}|\d{14})$/.test(value)) {
    return false;
  }

  const digits = value.split("").map(Number);
  const check = digits.pop();

  let sum = 0;

  for (let i = digits.length - 1, weight = 3; i >= 0; i--) {
    sum += digits[i] * weight;
    weight = weight === 3 ? 1 : 3;
  }

  return (10 - (sum % 10)) % 10 === check;
}