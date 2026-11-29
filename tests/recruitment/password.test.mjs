import test from "node:test";
import assert from "node:assert/strict";
import { changePassword } from "../../lib/recruitment/password.mjs";

test("password change validates confirmation, minimum length, and calls Neon Auth changePassword", async () => {
  const user = { id: "admin-id", email: "admin@example.test" };
  const values = {
    currentPassword: "old-password-123",
    newPassword: "new-password-123",
    confirmPassword: "new-password-123",
  };
  const calls = [];
  const client = {
    changePassword: async (payload) => {
      calls.push(payload);
      return { data: { status: true } };
    },
  };

  await assert.rejects(
    changePassword(client, user, { ...values, confirmPassword: "mismatch" }),
    /do not match/
  );
  await assert.rejects(
    changePassword(client, user, { ...values, newPassword: "short" }),
    /12 characters/
  );
  await assert.rejects(
    changePassword(client, user, {
      ...values,
      newPassword: values.currentPassword,
      confirmPassword: values.currentPassword,
    }),
    /different/
  );
  assert.equal(calls.length, 0);

  await changePassword(client, user, values);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].newPassword, values.newPassword);
  assert.equal(calls[0].revokeOtherSessions, true);

  client.changePassword = async () => ({
    error: { message: "Current password could not be verified." },
  });
  await assert.rejects(changePassword(client, user, values), /could not be verified/);
});
