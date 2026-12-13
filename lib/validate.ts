export function validateAccount(
  mode: "login" | "signup",
  name: string,
  email: string,
  password: string,
): string | null {
  if (
    mode === "signup" &&
    (name.trim().length < 2 ||
      name.trim().length > 60 ||
      /[\u0000-\u001f]/.test(name))
  )
    return "Enter a name between 2 and 60 characters.";
  if (
    email.trim().length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
    email.includes("\0")
  )
    return "Enter a valid email address.";
  if (!password) return "Enter your password.";
  if (mode === "signup" && password.length < 8)
    return "Use at least 8 characters for your password.";
  if (password.length > 128)
    return "Use a password with 128 characters or fewer.";
  return null;
}
