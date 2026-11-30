import test from "node:test";
import assert from "node:assert/strict";
import {
  ADMIN_ROLES,
  GRADES,
  PUBLIC_NAV,
  REFEREE_FUNCTIONS,
  SITE,
} from "../lib/constants.js";

test("l'identité institutionnelle est conforme", () => {
  assert.equal(SITE.shortName, "CRA Bingerville");
  assert.equal(SITE.slogan, "À Nous l’Excellence");
});

test("les seuils de grade publiés sont respectés", () => {
  assert.match(GRADES.regional.threshold, /14,5\/20/);
  assert.match(GRADES.ligue.threshold, /15,5\/20/);
  assert.match(GRADES.federal.threshold, /deux ans/);
  assert.doesNotMatch(GRADES.federal.threshold, /\d+[,.]\d+\/20/);
});

test("central et assistant sont des fonctions, pas des rôles de compte", () => {
  assert.deepEqual(Object.keys(REFEREE_FUNCTIONS).sort(), ["assistant", "central"]);
});

test("les quatre rôles administratifs sont présents", () => {
  assert.deepEqual(Object.keys(ADMIN_ROLES).sort(), [
    "communication",
    "designations",
    "members",
    "super_admin",
  ]);
});

test("la navigation publique ne contient pas les espaces privés", () => {
  const hrefs = PUBLIC_NAV.map((item) => item.href);
  assert.ok(hrefs.includes("/contact"));
  assert.ok(!hrefs.some((href) => href.startsWith("/admin")));
  assert.ok(!hrefs.some((href) => href.startsWith("/arbitre")));
});
