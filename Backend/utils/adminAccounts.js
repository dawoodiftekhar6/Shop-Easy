import Admin from "../models/AdminModel.js";
import SuperAdmin from "../models/SuperAdminModel.js";

export const normalizeAdminRole = (value) =>
  value === "super_admin" ? "super_admin" : "admin";

export const getAdminModelNameByRole = (role) =>
  normalizeAdminRole(role) === "super_admin" ? "SuperAdmin" : "Admin";

export const getAdminModelByRole = (role) =>
  normalizeAdminRole(role) === "super_admin" ? SuperAdmin : Admin;

export const buildAdminActorMeta = (account) => {
  if (!account?._id) {
    return null;
  }

  const role = normalizeAdminRole(account.role);

  return {
    id: account._id,
    role,
    model: getAdminModelNameByRole(role),
    firstName: String(account.firstName || "").trim(),
    lastName: String(account.lastName || "").trim(),
    email: String(account.email || "").trim().toLowerCase(),
  };
};

const toAccountRecord = (account) => {
  if (!account) {
    return null;
  }

  const role = normalizeAdminRole(account.role);

  return {
    account,
    role,
    model: getAdminModelByRole(role),
    modelName: getAdminModelNameByRole(role),
  };
};

let migrationPromise = null;

export const ensureLegacySuperAdminsMigrated = async () => {
  if (migrationPromise) {
    await migrationPromise;
    return;
  }

  migrationPromise = (async () => {
    const legacySuperAdmins = await Admin.find({ role: "super_admin" }).select(
      "+password"
    );

    for (const legacySuperAdmin of legacySuperAdmins) {
      const existingSuperAdmin =
        (await SuperAdmin.findById(legacySuperAdmin._id).select("+password")) ||
        (await SuperAdmin.findOne({ email: legacySuperAdmin.email }).select(
          "+password"
        ));

      if (!existingSuperAdmin) {
        const payload =
          typeof legacySuperAdmin.toObject === "function"
            ? legacySuperAdmin.toObject()
            : { ...legacySuperAdmin };

        delete payload.__v;

        await SuperAdmin.create({
          ...payload,
          _id: legacySuperAdmin._id,
          role: "super_admin",
          approvalStatus: "approved",
          approvedAt: payload.approvedAt || new Date(),
        });
      }

      await Admin.findByIdAndDelete(legacySuperAdmin._id);
    }
  })();

  try {
    await migrationPromise;
  } finally {
    migrationPromise = null;
  }
};

const applyPasswordSelection = (query, includePassword) =>
  includePassword ? query.select("+password") : query;

export const findAdminAccountByEmail = async (
  email,
  { includePassword = false } = {}
) => {
  await ensureLegacySuperAdminsMigrated();

  const normalizedEmail = String(email || "").trim().toLowerCase();

  if (!normalizedEmail) {
    return null;
  }

  const superAdmin = await applyPasswordSelection(
    SuperAdmin.findOne({ email: normalizedEmail }),
    includePassword
  );

  if (superAdmin) {
    return toAccountRecord(superAdmin);
  }

  const admin = await applyPasswordSelection(
    Admin.findOne({ email: normalizedEmail }),
    includePassword
  );

  return toAccountRecord(admin);
};

export const findAdminAccountById = async (
  id,
  { preferredRole = null, includePassword = false } = {}
) => {
  await ensureLegacySuperAdminsMigrated();

  const normalizedRole =
    preferredRole === "super_admin" || preferredRole === "admin"
      ? preferredRole
      : null;

  const lookupOrder =
    normalizedRole === "super_admin"
      ? [SuperAdmin, Admin]
      : normalizedRole === "admin"
      ? [Admin, SuperAdmin]
      : [SuperAdmin, Admin];

  for (const Model of lookupOrder) {
    const account = await applyPasswordSelection(Model.findById(id), includePassword);

    if (account) {
      return toAccountRecord(account);
    }
  }

  return null;
};

export const countAdminAccounts = async () => {
  await ensureLegacySuperAdminsMigrated();

  const [adminCount, superAdminCount] = await Promise.all([
    Admin.countDocuments(),
    SuperAdmin.countDocuments(),
  ]);

  return {
    adminCount,
    superAdminCount,
    totalCount: adminCount + superAdminCount,
  };
};

export const listAdminAccounts = async () => {
  await ensureLegacySuperAdminsMigrated();

  const [admins, superAdmins] = await Promise.all([
    Admin.find({}),
    SuperAdmin.find({}),
  ]);

  return [...superAdmins, ...admins].sort(
    (left, right) =>
      new Date(right?.createdAt || 0).getTime() -
      new Date(left?.createdAt || 0).getTime()
  );
};

export const findAdminEmailConflict = async ({
  email,
  excludeId = "",
} = {}) => {
  await ensureLegacySuperAdminsMigrated();

  const normalizedEmail = String(email || "").trim().toLowerCase();

  if (!normalizedEmail) {
    return null;
  }

  const [admin, superAdmin] = await Promise.all([
    Admin.findOne({ email: normalizedEmail }),
    SuperAdmin.findOne({ email: normalizedEmail }),
  ]);

  const records = [superAdmin, admin].filter(Boolean);

  for (const record of records) {
    if (excludeId && String(record._id) === String(excludeId)) {
      continue;
    }

    return toAccountRecord(record);
  }

  return null;
};

export const findAdminContactConflict = async ({
  contact,
  excludeId = "",
} = {}) => {
  await ensureLegacySuperAdminsMigrated();

  const normalizedContact = String(contact || "").trim();

  if (!normalizedContact) {
    return null;
  }

  const [admin, superAdmin] = await Promise.all([
    Admin.findOne({ contact: normalizedContact }),
    SuperAdmin.findOne({ contact: normalizedContact }),
  ]);

  const records = [superAdmin, admin].filter(Boolean);

  for (const record of records) {
    if (excludeId && String(record._id) === String(excludeId)) {
      continue;
    }

    return toAccountRecord(record);
  }

  return null;
};

export const moveAdminAccountToRole = async (accountRecord, nextRole) => {
  if (!accountRecord?.account?._id) {
    return null;
  }

  const targetRole = normalizeAdminRole(nextRole);

  if (accountRecord.role === targetRole) {
    accountRecord.account.role = targetRole;
    await accountRecord.account.save();
    return findAdminAccountById(accountRecord.account._id, {
      preferredRole: targetRole,
    });
  }

  const sourceModel = accountRecord.model;
  const targetModel = getAdminModelByRole(targetRole);
  const payload =
    typeof accountRecord.account.toObject === "function"
      ? accountRecord.account.toObject()
      : { ...accountRecord.account };

  delete payload.__v;

  const existingTarget = await targetModel.findById(accountRecord.account._id);

  if (existingTarget) {
    existingTarget.set({
      ...payload,
      role: targetRole,
    });
    await existingTarget.save();
  } else {
    await targetModel.create({
      ...payload,
      _id: accountRecord.account._id,
      role: targetRole,
    });
  }

  await sourceModel.findByIdAndDelete(accountRecord.account._id);

  return findAdminAccountById(accountRecord.account._id, {
    preferredRole: targetRole,
  });
};
