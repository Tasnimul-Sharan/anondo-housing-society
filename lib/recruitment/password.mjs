export async function changePassword(client, _user, values) {
  const { currentPassword, newPassword, confirmPassword } = values || {};
  if (!currentPassword) throw new Error("Enter your current password.");
  if (typeof newPassword !== "string" || newPassword.length < 12) {
    throw new Error("Use at least 12 characters for the new password.");
  }
  if (newPassword !== confirmPassword) {
    throw new Error("New passwords do not match.");
  }
  if (newPassword === currentPassword) {
    throw new Error("Choose a different new password.");
  }

  let result;
  try {
    result = await client.changePassword({
      currentPassword,
      newPassword,
      revokeOtherSessions: true,
    });
  } catch (thrown) {
    throw new Error(
      thrown?.error?.message ||
        thrown?.message ||
        "Current password could not be verified. Check it and try again."
    );
  }
  if (result?.error) {
    throw new Error(
      result.error.message ||
        "Current password could not be verified. Check it and try again."
    );
  }
}
