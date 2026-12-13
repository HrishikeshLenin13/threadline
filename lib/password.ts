import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
function derive(password: string, salt: string) {
  return new Promise<Buffer>((resolve, reject) =>
    scrypt(
      password,
      salt,
      64,
      { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 },
      (err, key) => (err ? reject(err) : resolve(key)),
    ),
  );
}
export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  return salt + ":" + (await derive(password, salt)).toString("hex");
}
export async function verify(password: string, encoded?: string) {
  const [salt, key] = encoded?.split(":") ?? ["dummy", "00".repeat(64)];
  const candidate = await derive(password, salt);
  return timingSafeEqual(candidate, Buffer.from(key, "hex")) && !!encoded;
}
