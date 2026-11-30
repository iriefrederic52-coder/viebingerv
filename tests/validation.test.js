import test from "node:test";
import assert from "node:assert/strict";
import {
  ActionError,
  bool,
  choice,
  day,
  email,
  integerInRange,
  optionalText,
  password,
  phone,
  safePath,
  slugify,
  text,
} from "../lib/validation.js";

test("le texte obligatoire est nettoyé et borné", () => {
  assert.equal(text("  Bonjour  "), "Bonjour");
  assert.throws(() => text(""), ActionError);
  assert.throws(() => text("a", { min: 3 }), ActionError);
  assert.throws(() => text("abcdef", { max: 5 }), ActionError);
});

test("le texte facultatif vide devient null", () => {
  assert.equal(optionalText("   "), null);
  assert.equal(optionalText(null), null);
  assert.equal(optionalText(" note "), "note");
  assert.throws(() => optionalText("trop long", { max: 3 }), ActionError);
});

test("les adresses e-mail sont normalisées et vérifiées", () => {
  assert.equal(email("  Arbitre@Example.COM "), "arbitre@example.com");
  assert.throws(() => email("pas-un-email"), ActionError);
  assert.throws(() => email("a@b"), ActionError);
});

test("les mots de passe exigent longueur, lettre et chiffre", () => {
  assert.equal(password("MotDePasse123"), "MotDePasse123");
  assert.throws(() => password("court1"), ActionError);
  assert.throws(() => password("seulementdeslettres"), ActionError);
  assert.throws(() => password("1234567890"), ActionError);
});

test("les téléphones acceptent les formats usuels", () => {
  assert.equal(phone("+225 07 00 00 00 00"), "+225 07 00 00 00 00");
  assert.equal(phone(""), null);
  assert.throws(() => phone("abc"), ActionError);
});

test("les choix fermés rejettent les valeurs inconnues", () => {
  assert.equal(choice("central", ["central", "assistant"]), "central");
  assert.throws(() => choice("president", ["central", "assistant"]), ActionError);
  assert.throws(() => choice(undefined, ["central"]), ActionError);
});

test("les jours suivent le format AAAA-MM-JJ", () => {
  assert.equal(day("2026-12-07"), "2026-12-07");
  assert.throws(() => day("07/12/2026"), ActionError);
  assert.throws(() => day("2026-12-7"), ActionError);
});

test("les entiers sont bornés", () => {
  assert.equal(integerInRange("3", 0, 99, "Le score"), 3);
  assert.throws(() => integerInRange("3.5", 0, 99, "Le score"), ActionError);
  assert.throws(() => integerInRange("-1", 0, 99, "Le score"), ActionError);
  assert.throws(() => integerInRange("100", 0, 99, "Le score"), ActionError);
});

test("les chemins de retour restent internes", () => {
  assert.equal(safePath("/admin/designations"), "/admin/designations");
  assert.equal(safePath("//evil.example"), "/");
  assert.equal(safePath("https://evil.example"), "/");
  assert.equal(safePath("/a\\b"), "/");
  assert.equal(safePath("/ligne\nsuivante"), "/");
  assert.equal(safePath(null), "/");
});

test("les booléens de formulaire sont interprétés strictement", () => {
  assert.equal(bool("on"), true);
  assert.equal(bool("true"), true);
  assert.equal(bool("1"), true);
  assert.equal(bool("off"), false);
  assert.equal(bool(undefined), false);
});

test("les slugs sont sûrs", () => {
  assert.equal(slugify("Élection du bureau 2026 !"), "election-du-bureau-2026");
  assert.equal(slugify("  ---  "), "");
});
