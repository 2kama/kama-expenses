import { emailPattern } from "./regex";

export function isValidEmail(value: string) {
  return emailPattern.test(value.trim());
}

export function sameEmail(left: string, right: string) {
  const normalized = right.trim().toLowerCase();

  return Boolean(normalized) && left.trim().toLowerCase() === normalized;
}