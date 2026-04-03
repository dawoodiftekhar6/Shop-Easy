import React from "react";
import {
  CheckCircle2,
  Eye,
  Lock,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  Unlock,
  XCircle,
  X,
  Search,
  RefreshCw,
  Users,
  Clock,
  ChevronLeft,
  ChevronRight,
  Shield,
  ShieldBan,
} from "lucide-react";
import {
  type AdminAccount,
  type AdminMutationInput,
  useApproveAdminMutation,
  useBlockAdminMutation,
  useCreateAdminMutation,
  useDeleteAdminMutation,
  useGetAdminsQuery,
  useRejectAdminMutation,
  useUnblockAdminMutation,
  useUpdateAdminMutation,
} from "../store/adminPanelApi";

type ModalMode = "create" | "view" | "edit";

const initialForm: AdminMutationInput = {
  firstName: "",
  lastName: "",
  contact: "",
  address: "",
  pincode: "",
  email: "",
  role: "super_admin",
  password: "",
  confirmPassword: "",
};

const formatDate = (value?: string | null) => {
  if (!value) return "N/A";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "N/A";
  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const getVisiblePages = (currentPage: number, totalPages: number) => {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages: Array<number | string> = [1];
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);
  if (start > 2) pages.push("...");
  for (let p = start; p <= end; p += 1) pages.push(p);
  if (end < totalPages - 1) pages.push("...");
  pages.push(totalPages);
  return pages;
};

const getStatusDot = (status: string, blocked?: boolean) => {
  if (blocked) return "bg-gray-500";
  if (status === "approved") return "bg-emerald-500";
  if (status === "rejected") return "bg-red-500";
  return "bg-amber-500";
};

const getStatusBg = (status: string, blocked?: boolean) => {
  if (blocked) return "border-gray-200 bg-gray-50 text-gray-700";
  if (status === "approved")
    return "border-emerald-200 bg-emerald-50 text-emerald-700";
  if (status === "rejected") return "border-red-200 bg-red-50 text-red-700";
  return "border-amber-200 bg-amber-50 text-amber-700";
};

const getStatusLabel = (status: string, blocked?: boolean) => {
  if (blocked) return "Blocked";
  if (status === "approved") return "Approved";
  if (status === "rejected") return "Rejected";
  return "Pending";
};

const getRoleLabel = (role: string) =>
  role === "super_admin" ? "Admin" : "Seller";

const getInitials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("") || "AD";

const AdminsManagementPage = () => {
  const { data, isLoading, isError, refetch } = useGetAdminsQuery();
  const [createAdmin, { isLoading: isCreating }] = useCreateAdminMutation();
  const [updateAdmin, { isLoading: isUpdating }] = useUpdateAdminMutation();
  const [deleteAdmin, { isLoading: isDeleting }] = useDeleteAdminMutation();
  const [approveAdmin, { isLoading: isApproving }] = useApproveAdminMutation();
  const [rejectAdmin, { isLoading: isRejecting }] = useRejectAdminMutation();
  const [blockAdmin, { isLoading: isBlocking }] = useBlockAdminMutation();
  const [unblockAdmin, { isLoading: isUnblocking }] =
    useUnblockAdminMutation();

  const [search, setSearch] = React.useState("");
  const [selectedAdmin, setSelectedAdmin] =
    React.useState<AdminAccount | null>(null);
  const [modalMode, setModalMode] = React.useState<ModalMode | null>(null);
  const [form, setForm] = React.useState<AdminMutationInput>(initialForm);
  const [feedback, setFeedback] = React.useState("");
  const [itemsPerPage, setItemsPerPage] = React.useState(10);
  const [currentPage, setCurrentPage] = React.useState(1);

  const admins = (data?.admins ?? []) as AdminAccount[];
  const adminRows = admins.filter((admin) => admin.role === "admin");
  const pendingCount = adminRows.filter(
    (a) => a.approvalStatus === "pending"
  ).length;
  const approvedCount = adminRows.filter(
    (a) => a.approvalStatus === "approved" && !a.blocked
  ).length;
  const rejectedCount = adminRows.filter(
    (a) => a.approvalStatus === "rejected"
  ).length;
  const blockedCount = adminRows.filter((a) => a.blocked).length;

  const filteredAdmins = adminRows.filter((admin: AdminAccount) => {
    const query = search.trim().toLowerCase();
    if (!query) return true;
    return (
      `${admin.firstName} ${admin.lastName}`.toLowerCase().includes(query) ||
      admin.email.toLowerCase().includes(query) ||
      admin.contact.toLowerCase().includes(query) ||
      getRoleLabel(admin.role).toLowerCase().includes(query) ||
      admin.approvalStatus.toLowerCase().includes(query) ||
      admin.pincode.toLowerCase().includes(query)
    );
  });

  const totalItems = filteredAdmins.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));

  React.useEffect(() => {
    setCurrentPage(1);
  }, [search, itemsPerPage]);

  React.useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  const paginatedAdmins = React.useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredAdmins.slice(start, start + itemsPerPage);
  }, [filteredAdmins, currentPage, itemsPerPage]);

  const visiblePages = React.useMemo(
    () => getVisiblePages(currentPage, totalPages),
    [currentPage, totalPages]
  );

  const startItem =
    totalItems === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;
  const endItem = Math.min(currentPage * itemsPerPage, totalItems);

  const openCreate = () => {
    setSelectedAdmin(null);
    setForm(initialForm);
    setFeedback("");
    setModalMode("create");
  };

  const openView = (admin: AdminAccount) => {
    setSelectedAdmin(admin);
    setFeedback("");
    setModalMode("view");
  };

  const openEdit = (admin: AdminAccount) => {
    setSelectedAdmin(admin);
    setForm({
      adminId: admin.id,
      firstName: admin.firstName,
      lastName: admin.lastName,
      contact: admin.contact,
      address: admin.address,
      pincode: admin.pincode,
      email: admin.email,
      role: admin.role,
      password: "",
      confirmPassword: "",
    });
    setFeedback("");
    setModalMode("edit");
  };

  const closeModal = () => {
    setModalMode(null);
    setSelectedAdmin(null);
    setFeedback("");
  };

  const handleFieldChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFeedback("");
    try {
      if (modalMode === "create") {
        await createAdmin(form).unwrap();
        closeModal();
        return;
      }
      if (modalMode === "edit" && form.adminId) {
        await updateAdmin(form).unwrap();
        closeModal();
      }
    } catch (error: any) {
      setFeedback(error?.data?.message || error?.message || "Request failed");
    }
  };

  const handleDelete = async (admin: AdminAccount) => {
    if (
      !window.confirm(
        `Delete ${admin.firstName} ${admin.lastName} (${admin.email})?`
      )
    )
      return;
    try {
      await deleteAdmin(admin.id).unwrap();
      if (modalMode === "view" && selectedAdmin?.id === admin.id) {
        closeModal();
      }
    } catch (error: any) {
      setFeedback(error?.data?.message || error?.message || "Delete failed");
    }
  };

  const handleApprove = async (admin: AdminAccount) => {
    try {
      await approveAdmin(admin.id).unwrap();
    } catch (error: any) {
      setFeedback(error?.data?.message || error?.message || "Approve failed");
    }
  };

  const handleReject = async (admin: AdminAccount) => {
    if (
      !window.confirm(
        `Reject ${admin.firstName} ${admin.lastName} (${admin.email})?`
      )
    )
      return;
    try {
      await rejectAdmin(admin.id).unwrap();
    } catch (error: any) {
      setFeedback(error?.data?.message || error?.message || "Reject failed");
    }
  };

  const handleBlock = async (admin: AdminAccount) => {
    if (!window.confirm(`Block ${admin.firstName} ${admin.lastName}?`)) return;
    try {
      await blockAdmin(admin.id).unwrap();
    } catch (error: any) {
      setFeedback(error?.data?.message || error?.message || "Block failed");
    }
  };

  const handleUnblock = async (admin: AdminAccount) => {
    if (!window.confirm(`Unblock ${admin.firstName} ${admin.lastName}?`))
      return;
    try {
      await unblockAdmin(admin.id).unwrap();
    } catch (error: any) {
      setFeedback(error?.data?.message || error?.message || "Unblock failed");
    }
  };

  const modalTitle =
    modalMode === "create"
      ? `Create ${getRoleLabel(form.role)}`
      : modalMode === "edit"
        ? `Update ${getRoleLabel(form.role)}`
        : selectedAdmin
          ? `${selectedAdmin.firstName} ${selectedAdmin.lastName}`.trim()
          : "";

  const submitLabel =
    isCreating || isUpdating
      ? "Saving..."
      : modalMode === "create"
        ? "Create"
        : "Save";

  const formFields = [
    { label: "First Name", name: "firstName", type: "text" },
    { label: "Last Name", name: "lastName", type: "text" },
    { label: "Mobile", name: "contact", type: "text" },
    { label: "Email", name: "email", type: "email" },
    { label: "Pincode", name: "pincode", type: "text" },
  ];

  const viewFields = selectedAdmin
    ? [
        { label: "Role", value: getRoleLabel(selectedAdmin.role) },
        {
          label: "Status",
          value: getStatusLabel(
            selectedAdmin.approvalStatus,
            selectedAdmin.blocked
          ),
        },
        { label: "Phone", value: selectedAdmin.contact },
        { label: "Pincode", value: selectedAdmin.pincode || "N/A" },
        { label: "Address", value: selectedAdmin.address || "N/A" },
        { label: "Created", value: formatDate(selectedAdmin.createdAt) },
        { label: "Approved", value: formatDate(selectedAdmin.approvedAt) },
        { label: "Last Login", value: formatDate(selectedAdmin.lastLoginAt) },
      ]
    : [];

  const statCards = [
    {
      label: "Total",
      value: adminRows.length,
      icon: Users,
      tone: "border-[#D5D9D9] bg-white text-[#0F1111]",
      iconBg: "bg-[#232F3E]/10 text-[#232F3E]",
    },
    {
      label: "Approved",
      value: approvedCount,
      icon: CheckCircle2,
      tone: "border-emerald-200 bg-gradient-to-br from-emerald-50 to-white text-emerald-700",
      iconBg: "bg-emerald-100 text-emerald-600",
    },
    {
      label: "Pending",
      value: pendingCount,
      icon: Clock,
      tone: "border-amber-200 bg-gradient-to-br from-amber-50 to-white text-amber-700",
      iconBg: "bg-amber-100 text-amber-600",
    },
    {
      label: "Rejected",
      value: rejectedCount,
      icon: XCircle,
      tone: "border-red-200 bg-gradient-to-br from-red-50 to-white text-red-700",
      iconBg: "bg-red-100 text-red-600",
    },
    {
      label: "Blocked",
      value: blockedCount,
      icon: ShieldBan,
      tone: "border-gray-200 bg-gradient-to-br from-gray-50 to-white text-gray-700",
      iconBg: "bg-gray-100 text-gray-600",
    },
  ];

  const tableHeaders = [
    { label: "Seller", width: "w-[24%]" },
    { label: "Role", width: "w-[9%]" },
    { label: "Status", width: "w-[10%]" },
    { label: "Contact", width: "w-[14%]" },
    { label: "Created", width: "w-[13%]" },
    { label: "Last Login", width: "w-[13%]" },
    { label: "Actions", width: "w-[17%]" },
  ];

  const renderActions = (admin: AdminAccount) => (
    <>
      {admin.approvalStatus === "pending" && (
        <>
          <button
            type="button"
            disabled={isApproving}
            onClick={() => void handleApprove(admin)}
            className="rounded-lg border border-emerald-200 p-2 text-emerald-600 transition hover:bg-emerald-50 disabled:opacity-50"
            title="Approve"
          >
            <CheckCircle2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            disabled={isRejecting}
            onClick={() => void handleReject(admin)}
            className="rounded-lg border border-red-200 p-2 text-red-600 transition hover:bg-red-50 disabled:opacity-50"
            title="Reject"
          >
            <XCircle className="h-4 w-4" />
          </button>
        </>
      )}
      {admin.approvalStatus === "approved" && !admin.blocked && (
        <button
          type="button"
          disabled={isBlocking}
          onClick={() => void handleBlock(admin)}
          className="rounded-lg border border-amber-200 p-2 text-amber-600 transition hover:bg-amber-50 disabled:opacity-50"
          title="Block"
        >
          <Lock className="h-4 w-4" />
        </button>
      )}
      {admin.blocked && (
        <button
          type="button"
          disabled={isUnblocking}
          onClick={() => void handleUnblock(admin)}
          className="rounded-lg border border-emerald-200 p-2 text-emerald-600 transition hover:bg-emerald-50 disabled:opacity-50"
          title="Unblock"
        >
          <Unlock className="h-4 w-4" />
        </button>
      )}
      <button
        type="button"
        onClick={() => openView(admin)}
        className="rounded-lg border border-[#D5D9D9] p-2 text-[#007185] transition hover:bg-[#007185]/10"
        title="View"
      >
        <Eye className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={() => openEdit(admin)}
        className="rounded-lg border border-[#D5D9D9] p-2 text-[#565959] transition hover:bg-[#F7F8FA]"
        title="Edit"
      >
        <Pencil className="h-4 w-4" />
      </button>
      <button
        type="button"
        disabled={isDeleting}
        onClick={() => void handleDelete(admin)}
        className="rounded-lg border border-red-200 p-2 text-red-600 transition hover:bg-red-50 disabled:opacity-50"
        title="Delete"
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </>
  );

  return (
    <div className="min-h-screen overflow-x-hidden bg-gradient-to-b from-[#F3F5F7] via-[#EAEDED] to-[#E7EBEF] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6 overflow-x-hidden">
        {/* Header */}
        <section className="relative overflow-hidden rounded-3xl border border-[#2E3A49] bg-gradient-to-r from-[#131921] via-[#1A2433] to-[#232F3E] shadow-[0_18px_40px_rgba(17,24,39,0.18)]">
          <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[#FFD814]/10 blur-3xl" />
          <div className="absolute bottom-0 right-1/4 h-32 w-32 rounded-full bg-sky-400/10 blur-2xl" />

          <div className="relative flex flex-col gap-6 px-6 py-7 sm:px-8 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex min-w-0 items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FFD814] to-[#F0C14B] shadow-lg">
                <Users className="h-7 w-7 text-[#131921]" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#FFD814]">
                  Seller Control
                </p>
                <h1 className="mt-1 text-2xl font-semibold text-white sm:text-3xl">
                  Manage Sellers
                </h1>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => void refetch()}
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-sm font-medium text-white backdrop-blur-sm transition hover:bg-white/20"
              >
                <RefreshCw className="h-4 w-4" />
                Refresh
              </button>
              <button
                type="button"
                onClick={openCreate}
                className="inline-flex items-center gap-2 rounded-xl border border-[#FCD200] bg-gradient-to-b from-[#F7DFA5] to-[#F0C14B] px-4 py-2.5 text-sm font-semibold text-[#0F1111] shadow-sm transition hover:from-[#F5D78E] hover:to-[#EEB933]"
              >
                <Plus className="h-4 w-4" />
                Add Admin
              </button>
            </div>
          </div>
        </section>

        {/* Stats */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {statCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className={`rounded-2xl border px-5 py-5 shadow-sm ${card.tone}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] opacity-70">
                      {card.label}
                    </p>
                    <p className="mt-3 text-3xl font-semibold">
                      {card.value.toLocaleString("en-IN")}
                    </p>
                  </div>
                  <div className={`rounded-2xl p-3 ${card.iconBg}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                </div>
              </div>
            );
          })}
        </section>

        {/* Controls */}
        <section className="rounded-2xl border border-[#D5D9D9] bg-white shadow-sm">
          <div className="flex flex-col gap-4 px-6 py-5 lg:flex-row lg:items-center lg:justify-between">
            <h2 className="text-lg font-semibold text-[#0F1111]">
              {adminRows.length} Seller{adminRows.length !== 1 && "s"}
            </h2>

            <div className="flex flex-col gap-3 md:flex-row md:items-center">
              <div className="relative w-full md:w-[300px]">
                <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#888]" />
                <input
                  type="text"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search..."
                  className="w-full rounded-xl border border-[#D5D9D9] bg-white py-3 pl-10 pr-4 text-sm text-[#0F1111] shadow-sm outline-none transition placeholder:text-[#999] focus:border-[#FF9900] focus:ring-4 focus:ring-[#FF9900]/10"
                />
              </div>

              <div className="flex items-center gap-2 rounded-xl border border-[#D5D9D9] bg-[#F7F8FA] px-3 py-3">
                <span className="text-sm font-medium text-[#565959]">
                  Show
                </span>
                <select
                  value={itemsPerPage}
                  onChange={(event) =>
                    setItemsPerPage(Number(event.target.value))
                  }
                  className="rounded-lg border border-[#D5D9D9] bg-white px-3 py-1.5 text-sm font-medium text-[#0F1111] outline-none focus:border-[#FF9900]"
                >
                  {[10, 20, 30].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {feedback && (
            <div className="px-6 pb-4">
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-700">
                {feedback}
              </div>
            </div>
          )}
        </section>

        {/* Listing */}
        <section className="overflow-hidden rounded-2xl border border-[#D5D9D9] bg-white shadow-sm">
          {isLoading ? (
            <div className="space-y-3 p-6">
              {Array.from({ length: 5 }).map((_, i) => (
                <div
                  key={i}
                  className="h-20 animate-pulse rounded-2xl bg-[#F3F4F6]"
                />
              ))}
            </div>
          ) : isError ? (
            <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-50">
                <XCircle className="h-7 w-7 text-red-500" />
              </div>
              <p className="mt-4 text-base font-semibold text-[#CC0C39]">
                Failed to load
              </p>
            </div>
          ) : totalItems === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#F3F4F6]">
                <Users className="h-7 w-7 text-[#565959]" />
              </div>
              <p className="mt-4 text-base font-semibold text-[#0F1111]">
                No sellers found
              </p>
            </div>
          ) : (
            <>
              {/* Mobile */}
              <div className="grid gap-4 p-4 lg:hidden">
                {paginatedAdmins.map((admin) => {
                  const fullName =
                    `${admin.firstName} ${admin.lastName}`.trim() ||
                    admin.email;

                  return (
                    <div
                      key={admin.id}
                      className="rounded-2xl border border-[#E7E7E7] bg-white p-4 shadow-sm"
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#232F3E] to-[#37475A] text-xs font-semibold text-white">
                          {getInitials(fullName)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <p className="truncate text-sm font-semibold text-[#0F1111]">
                              {fullName}
                            </p>
                            {admin.isCurrentUser && (
                              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700">
                                You
                              </span>
                            )}
                          </div>
                          <p className="truncate text-xs text-[#565959]">
                            {admin.email}
                          </p>
                        </div>
                      </div>

                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <div className="rounded-xl bg-[#F7F8FA] px-3 py-2">
                          <p className="text-xs font-medium text-[#0F1111]">
                            {getRoleLabel(admin.role)}
                          </p>
                        </div>
                        <div className="rounded-xl bg-[#F7F8FA] px-3 py-2">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`h-2 w-2 rounded-full ${getStatusDot(admin.approvalStatus, admin.blocked)}`}
                            />
                            <span className="text-xs font-medium text-[#0F1111]">
                              {getStatusLabel(
                                admin.approvalStatus,
                                admin.blocked
                              )}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-1.5">
                        {renderActions(admin)}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop */}
              <div className="hidden lg:block">
                <table className="w-full table-fixed text-left">
                  <thead>
                    <tr className="border-b border-[#E7E7E7] bg-gradient-to-b from-[#F8F9FB] to-[#F1F3F6]">
                      {tableHeaders.map((col) => (
                        <th
                          key={col.label}
                          className={`${col.width} px-5 py-4 text-xs font-semibold uppercase tracking-[0.16em] text-[#565959]`}
                        >
                          {col.label}
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#EEF0F2]">
                    {paginatedAdmins.map((admin) => {
                      const fullName =
                        `${admin.firstName} ${admin.lastName}`.trim() ||
                        admin.email;

                      return (
                        <tr
                          key={admin.id}
                          className="transition-colors hover:bg-[#FAFBFC]"
                        >
                          <td className="px-5 py-4 align-top">
                            <div className="flex items-center gap-3">
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#232F3E] to-[#37475A] text-xs font-semibold text-white shadow-sm">
                                {getInitials(fullName)}
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <p className="truncate text-sm font-semibold text-[#0F1111]">
                                    {fullName}
                                  </p>
                                  {admin.isCurrentUser && (
                                    <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700">
                                      You
                                    </span>
                                  )}
                                </div>
                                <p className="truncate text-xs text-[#565959]">
                                  {admin.email}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="px-5 py-4 align-top">
                            <span className="inline-flex rounded-full border border-[#232F3E]/10 bg-[#232F3E]/5 px-2.5 py-1 text-xs font-medium text-[#232F3E]">
                              {getRoleLabel(admin.role)}
                            </span>
                          </td>

                          <td className="px-5 py-4 align-top">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${getStatusBg(admin.approvalStatus, admin.blocked)}`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${getStatusDot(admin.approvalStatus, admin.blocked)}`}
                              />
                              {getStatusLabel(
                                admin.approvalStatus,
                                admin.blocked
                              )}
                            </span>
                          </td>

                          <td className="px-5 py-4 align-top">
                            <p className="text-sm text-[#0F1111]">
                              {admin.contact}
                            </p>
                            <p className="mt-0.5 truncate text-xs text-[#565959]">
                              {[admin.address, admin.pincode]
                                .filter(Boolean)
                                .join(" • ")}
                            </p>
                          </td>

                          <td className="px-5 py-4 align-top text-sm text-[#565959]">
                            {formatDate(admin.createdAt)}
                          </td>

                          <td className="px-5 py-4 align-top text-sm text-[#565959]">
                            {formatDate(admin.lastLoginAt)}
                          </td>

                          <td className="px-5 py-4 align-top">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {renderActions(admin)}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              <div className="flex flex-col gap-4 border-t border-[#E7E7E7] bg-gradient-to-b from-[#FCFCFD] to-[#F7F8FA] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="text-sm text-[#565959]">
                  <span className="font-semibold text-[#0F1111]">
                    {startItem}
                  </span>
                  {" – "}
                  <span className="font-semibold text-[#0F1111]">
                    {endItem}
                  </span>
                  {" of "}
                  <span className="font-semibold text-[#0F1111]">
                    {totalItems}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setCurrentPage((prev) => Math.max(prev - 1, 1))
                    }
                    disabled={currentPage === 1}
                    className="inline-flex items-center gap-1 rounded-xl border border-[#D5D9D9] bg-white px-3 py-2 text-sm font-medium text-[#0F1111] transition hover:bg-[#F7F8FA] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Prev
                  </button>

                  {visiblePages.map((page, index) =>
                    page === "..." ? (
                      <span
                        key={`ellipsis-${index}`}
                        className="px-2 text-sm font-medium text-[#888]"
                      >
                        ...
                      </span>
                    ) : (
                      <button
                        key={page}
                        type="button"
                        onClick={() => setCurrentPage(page as number)}
                        className={`min-w-[40px] rounded-xl px-3 py-2 text-sm font-semibold transition ${
                          currentPage === page
                            ? "border border-[#E6B400] bg-[#FFD814] text-[#0F1111] shadow-sm"
                            : "border border-[#D5D9D9] bg-white text-[#0F1111] hover:bg-[#F7F8FA]"
                        }`}
                      >
                        {page}
                      </button>
                    )
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      setCurrentPage((prev) =>
                        Math.min(prev + 1, totalPages)
                      )
                    }
                    disabled={currentPage === totalPages}
                    className="inline-flex items-center gap-1 rounded-xl border border-[#D5D9D9] bg-white px-3 py-2 text-sm font-medium text-[#0F1111] transition hover:bg-[#F7F8FA] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </>
          )}
        </section>

        {/* Modal */}
        {modalMode && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
            <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-[#D5D9D9] bg-white shadow-2xl">
              {/* Modal Header */}
              <div className="flex items-center justify-between border-b border-[#E7E7E7] bg-gradient-to-b from-[#F8F9FB] to-[#F1F3F6] px-6 py-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#232F3E]/10">
                    <Shield className="h-5 w-5 text-[#232F3E]" />
                  </div>
                  <h3 className="text-lg font-semibold text-[#0F1111]">
                    {modalTitle}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded-xl border border-[#D5D9D9] p-2 text-[#565959] transition hover:bg-[#F7F8FA]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Modal Body */}
              {modalMode === "view" && selectedAdmin ? (
                <div className="p-6">
                  <div className="mb-5 flex items-center gap-4 rounded-2xl bg-gradient-to-r from-[#F7F8FA] to-[#EEF0F3] p-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#232F3E] to-[#37475A] text-sm font-semibold text-white shadow-md">
                      {getInitials(
                        `${selectedAdmin.firstName} ${selectedAdmin.lastName}`.trim()
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-base font-semibold text-[#0F1111]">
                        {`${selectedAdmin.firstName} ${selectedAdmin.lastName}`.trim()}
                      </p>
                      <p className="text-sm text-[#565959]">
                        {selectedAdmin.email}
                      </p>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    {viewFields.map((item) => (
                      <div
                        key={item.label}
                        className="rounded-xl border border-[#E7E7E7] bg-[#FAFAFA] px-4 py-3"
                      >
                        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#565959]">
                          {item.label}
                        </p>
                        <p className="mt-1.5 text-sm font-medium text-[#0F1111]">
                          {item.value}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-[#E7E7E7] pt-5">
                    <button
                      type="button"
                      disabled={isDeleting}
                      onClick={() => void handleDelete(selectedAdmin)}
                      className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-600 transition hover:bg-red-100 disabled:opacity-50"
                    >
                      <Trash2 className="h-4 w-4" />
                      Delete
                    </button>
                    <button
                      type="button"
                      onClick={closeModal}
                      className="rounded-xl border border-[#D5D9D9] bg-white px-5 py-2.5 text-sm font-medium text-[#0F1111] transition hover:bg-[#F7F8FA]"
                    >
                      Close
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="p-6">
                  <div className="grid gap-4 sm:grid-cols-2">
                    {formFields.map((field) => (
                      <label key={field.name} className="space-y-1.5">
                        <span className="text-sm font-medium text-[#0F1111]">
                          {field.label}
                        </span>
                        <input
                          required
                          name={field.name}
                          type={field.type}
                          value={String(
                            form[field.name as keyof AdminMutationInput] || ""
                          )}
                          onChange={handleFieldChange}
                          className="w-full rounded-xl border border-[#D5D9D9] px-4 py-2.5 text-sm text-[#0F1111] shadow-sm outline-none transition focus:border-[#FF9900] focus:ring-4 focus:ring-[#FF9900]/10"
                        />
                      </label>
                    ))}
                  </div>

                  <label className="mt-4 block space-y-1.5">
                    <span className="text-sm font-medium text-[#0F1111]">
                      Address
                    </span>
                    <input
                      required
                      name="address"
                      value={form.address}
                      onChange={handleFieldChange}
                      className="w-full rounded-xl border border-[#D5D9D9] px-4 py-2.5 text-sm text-[#0F1111] shadow-sm outline-none transition focus:border-[#FF9900] focus:ring-4 focus:ring-[#FF9900]/10"
                    />
                  </label>

                  <div className="mt-4 grid gap-4 sm:grid-cols-3">
                    <div className="space-y-1.5">
                      <span className="text-sm font-medium text-[#0F1111]">
                        Role
                      </span>
                      <div className="w-full rounded-xl border border-[#D5D9D9] bg-[#F7F8FA] px-4 py-2.5 text-sm text-[#0F1111] shadow-sm">
                        {modalMode === "create"
                          ? getRoleLabel(form.role)
                          : getRoleLabel(form.role)}
                      </div>
                      <input type="hidden" name="role" value={form.role} />
                    </div>
                    <label className="space-y-1.5">
                      <span className="text-sm font-medium text-[#0F1111]">
                        Password
                      </span>
                      <input
                        name="password"
                        type="password"
                        value={form.password || ""}
                        onChange={handleFieldChange}
                        className="w-full rounded-xl border border-[#D5D9D9] px-4 py-2.5 text-sm text-[#0F1111] shadow-sm outline-none transition placeholder:text-[#999] focus:border-[#FF9900] focus:ring-4 focus:ring-[#FF9900]/10"
                      />
                    </label>
                    <label className="space-y-1.5">
                      <span className="text-sm font-medium text-[#0F1111]">
                        Confirm
                      </span>
                      <input
                        name="confirmPassword"
                        type="password"
                        value={form.confirmPassword || ""}
                        onChange={handleFieldChange}
                        className="w-full rounded-xl border border-[#D5D9D9] px-4 py-2.5 text-sm text-[#0F1111] shadow-sm outline-none transition placeholder:text-[#999] focus:border-[#FF9900] focus:ring-4 focus:ring-[#FF9900]/10"
                      />
                    </label>
                  </div>

                  {feedback && (
                    <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
                      {feedback}
                    </div>
                  )}

                  <div className="mt-5 flex items-center justify-end gap-3 border-t border-[#E7E7E7] pt-5">
                    <button
                      type="button"
                      onClick={closeModal}
                      className="rounded-xl border border-[#D5D9D9] bg-white px-5 py-2.5 text-sm font-medium text-[#0F1111] transition hover:bg-[#F7F8FA]"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isCreating || isUpdating}
                      className="inline-flex items-center gap-2 rounded-xl border border-[#FCD200] bg-gradient-to-b from-[#F7DFA5] to-[#F0C14B] px-5 py-2.5 text-sm font-semibold text-[#0F1111] shadow-sm transition hover:from-[#F5D78E] hover:to-[#EEB933] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <ShieldCheck className="h-4 w-4" />
                      {submitLabel}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminsManagementPage;