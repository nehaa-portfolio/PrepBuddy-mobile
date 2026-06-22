export function validatePassword(pw: string): string | null {
  if (pw.length < 6) return "Password must be at least 6 characters.";
  if (!/[A-Z]/.test(pw)) return "Add at least one uppercase letter.";
  if (!/[a-z]/.test(pw)) return "Add at least one lowercase letter.";
  if (!/[0-9]/.test(pw)) return "Add at least one number.";
  if (!/[^A-Za-z0-9]/.test(pw)) return "Add at least one special character.";
  return null;
}

export const PASSWORD_HELP =
  "Min 6 chars with uppercase, lowercase, number and special character.";
