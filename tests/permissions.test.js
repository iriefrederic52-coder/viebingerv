import test from "node:test";
import assert from "node:assert/strict";
import {
  can,
  canAccessConversation,
  isAdmin,
  ADMIN_PERMISSIONS,
} from "../lib/permissions.js";

const superAdmin = { role: "admin", admin_role: "super_admin" };
const designations = { role: "admin", admin_role: "designations" };
const communication = { role: "admin", admin_role: "communication" };
const members = { role: "admin", admin_role: "members" };
const candidate = { role: "candidate", admin_role: null };
const referee = { role: "referee", admin_role: null };

test("un super-administrateur possède toutes les permissions", () => {
  assert.equal(isAdmin(superAdmin), true);
  assert.equal(can(superAdmin, "designations:write"), true);
  assert.equal(can(superAdmin, "members:write"), true);
  assert.equal(can(superAdmin, "audit:read"), true);
  assert.equal(can(superAdmin, "permission:inexistante"), true);
});

test("le rôle designations ne dépasse pas son domaine", () => {
  assert.equal(can(designations, "designations:read"), true);
  assert.equal(can(designations, "designations:write"), true);
  assert.equal(can(designations, "designations:publish"), true);
  assert.equal(can(designations, "scores:review"), true);
  assert.equal(can(designations, "members:read"), false);
  assert.equal(can(designations, "publications:write"), false);
  assert.equal(can(designations, "applications:review"), false);
});

test("le rôle communication gère les publications et le contact uniquement", () => {
  assert.equal(can(communication, "publications:write"), true);
  assert.equal(can(communication, "contact:write"), true);
  assert.equal(can(communication, "designations:read"), false);
  assert.equal(can(communication, "scores:read"), false);
  assert.equal(can(communication, "members:write"), false);
});

test("le rôle members gère les comptes et candidatures", () => {
  assert.equal(can(members, "applications:review"), true);
  assert.equal(can(members, "members:write"), true);
  assert.equal(can(members, "designations:read"), false);
  assert.equal(can(members, "scores:review"), false);
  assert.equal(can(members, "publications:write"), false);
});

test("les comptes candidats et arbitres n'ont aucune permission administrative", () => {
  for (const user of [candidate, referee, null, undefined, {}]) {
    assert.equal(isAdmin(user), false);
    assert.equal(can(user, "designations:read"), false);
    assert.equal(can(user, "members:read"), false);
  }
});

test("un rôle administratif inconnu est refusé", () => {
  const impostor = { role: "admin", admin_role: "root" };
  assert.equal(isAdmin(impostor), false);
  assert.equal(can(impostor, "designations:read"), false);
});

test("le cloisonnement des conversations suit la matrice de permissions", () => {
  assert.equal(canAccessConversation(superAdmin, "candidate"), true);
  assert.equal(canAccessConversation(designations, "referee"), true);
  assert.equal(canAccessConversation(designations, "candidate"), false);
  assert.equal(canAccessConversation(members, "candidate"), true);
  assert.equal(canAccessConversation(communication, "general"), true);
  assert.equal(canAccessConversation(communication, "referee"), false);
  assert.equal(canAccessConversation(candidate, "candidate"), false);
});

test("la matrice ne contient que des rôles connus", () => {
  assert.deepEqual(Object.keys(ADMIN_PERMISSIONS).sort(), [
    "communication",
    "designations",
    "members",
    "super_admin",
  ]);
});
