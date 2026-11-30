import test from "node:test";
import assert from "node:assert/strict";
import {
  hashPassword,
  hashToken,
  randomToken,
  verifyPassword,
} from "../lib/password.js";

test("un mot de passe est haché avec scrypt et vérifié", () => {
  const hash = hashPassword("MotDePasse123");
  assert.match(hash, /^scrypt\$[0-9a-f]+\$[0-9a-f]+$/);
  assert.equal(verifyPassword("MotDePasse123", hash), true);
  assert.equal(verifyPassword("MotDePasse124", hash), false);
  assert.equal(verifyPassword("MotDePasse123", "invalide"), false);
  assert.equal(verifyPassword("MotDePasse123", null), false);
});

test("deux hachages du même mot de passe diffèrent (sel aléatoire)", () => {
  assert.notEqual(hashPassword("MotDePasse123"), hashPassword("MotDePasse123"));
});

test("les jetons sont aléatoires et hachés de façon déterministe", () => {
  const first = randomToken();
  const second = randomToken();
  assert.notEqual(first, second);
  assert.match(hashToken(first), /^[0-9a-f]{64}$/);
  assert.equal(hashToken(first), hashToken(first));
  assert.notEqual(hashToken(first), hashToken(second));
});
