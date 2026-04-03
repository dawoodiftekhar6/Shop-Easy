export const hashPassword = (password) => String(password);

export const verifyPassword = async (plainPassword, storedPassword) => {
  const normalizedPlainPassword = String(plainPassword || "");
  const normalizedStoredPassword = String(storedPassword || "");

  return {
    isMatch:
      normalizedPlainPassword !== "" &&
      normalizedStoredPassword !== "" &&
      normalizedPlainPassword === normalizedStoredPassword,
    needsUpgrade: false,
  };
};
