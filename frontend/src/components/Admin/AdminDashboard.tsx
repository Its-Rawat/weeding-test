import {
  AlertCircle,
  BellRing,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Download,
  Edit,
  Heart,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  Music,
  Printer,
  QrCode,
  Save,
  Search,
  Send,
  Settings,
  Sparkles,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X,
  Calendar,
  Clock,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import React, { useEffect, useMemo, useState } from "react";
import { invalidateConfigCache } from "../../hooks/useConfig";
import InvitationManager from "../InvitationManager";
import QRCodeManager from "../QRCodeManager";
import MusicManager from "./MusicManager";
import GuestManager from "./GuestManager";

interface RSVP {
  id: number;
  guest_name: string;
  email?: string;
  phone?: string;
  attendance: "hadir" | "tidak_hadir" | "ragu";
  guest_count: number;
  message: string;
  token?: string;
  requested_events?: string[] | string;
  approved_events?: string[] | string;
  approval_status?: "PENDING_APPROVAL" | "APPROVED" | "DECLINED";
  reviewed_at?: string;
  created_at: string;
}

interface Wish {
  id: number;
  name: string;
  message: string;
  created_at: string;
}

const DataTable = <T extends { id: number }>({
  data,
  columns,
  onEdit,
  onDelete,
  onBulkDelete,
}: {
  data: T[];
  columns: {
    header: string;
    accessor: keyof T | ((item: T) => React.ReactNode);
    className?: string;
  }[];
  onEdit?: (item: T) => void;
  onDelete?: (id: number) => void;
  onBulkDelete?: (ids: number[]) => void;
}) => {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selected, setSelected] = useState<number[]>([]);

  const filteredData = useMemo(() => {
    return data.filter((item) =>
      Object.values(item).some((val) =>
        String(val).toLowerCase().includes(search.toLowerCase())
      )
    );
  }, [data, search]);

  useEffect(() => {
    setPage(1);
  }, [search]);
  useEffect(() => {
    setSelected([]);
  }, [data]);

  const totalPages = Math.ceil(filteredData.length / pageSize) || 1;
  const paginatedData = filteredData.slice(
    (page - 1) * pageSize,
    page * pageSize
  );

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelected(paginatedData.map((d) => d.id));
    } else {
      setSelected([]);
    }
  };

  const handleSelectOne = (id: number) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((pid) => pid !== id) : [...prev, id]
    );
  };

  const executeBulkDelete = () => {
    if (onBulkDelete && selected.length > 0) {
      if (confirm(`Are you sure you want to delete ${selected.length} selected items?`)) {
        onBulkDelete(selected);
        setSelected([]);
      }
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div className="flex items-center gap-2">
          <select
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
            className="rounded-xl border border-amber-900/15 bg-white px-3 py-2 text-xs font-medium text-amber-950 outline-none shadow-2xs focus:ring-2 focus:ring-amber-500/20"
          >
            {[5, 10, 25, 50].map((size) => (
              <option key={size} value={size}>
                {size} per page
              </option>
            ))}
          </select>
          {onBulkDelete && selected.length > 0 && (
            <button
              type="button"
              onClick={executeBulkDelete}
              className="flex items-center gap-1.5 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2 text-xs font-bold text-red-700 hover:bg-red-100 transition cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" /> Delete ({selected.length})
            </button>
          )}
        </div>
        <div className="relative w-full md:w-72">
          <Search className="absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search records..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-amber-900/15 bg-white py-2 pr-4 pl-9 text-xs text-slate-800 outline-none shadow-2xs focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20"
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-amber-900/10 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF7F2] text-[10px] font-bold text-amber-900/70 uppercase tracking-wider border-b border-amber-900/10">
              <tr>
                <th className="w-10 px-4 py-3.5">
                  <input
                    type="checkbox"
                    checked={
                      paginatedData.length > 0 &&
                      selected.length === paginatedData.length
                    }
                    onChange={handleSelectAll}
                    className="h-3.5 w-3.5 rounded accent-amber-700"
                  />
                </th>
                {columns.map((col, idx) => (
                  <th key={idx} className={`px-4 py-3.5 ${col.className || ""}`}>
                    {col.header}
                  </th>
                ))}
                {(onEdit || onDelete) && (
                  <th className="px-4 py-3.5 text-right">Actions</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-amber-900/5">
              {paginatedData.length === 0 ? (
                <tr>
                  <td
                    colSpan={columns.length + 2}
                    className="py-12 text-center text-slate-400"
                  >
                    No matching records found.
                  </td>
                </tr>
              ) : (
                paginatedData.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-amber-50/40 transition-colors"
                  >
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={selected.includes(item.id)}
                        onChange={() => handleSelectOne(item.id)}
                        className="h-3.5 w-3.5 rounded accent-amber-700"
                      />
                    </td>
                    {columns.map((col, idx) => (
                      <td key={idx} className="px-4 py-3">
                        {typeof col.accessor === "function"
                          ? col.accessor(item)
                          : (item[col.accessor] as any)}
                      </td>
                    ))}
                    {(onEdit || onDelete) && (
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {onEdit && (
                            <button
                              onClick={() => onEdit(item)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-amber-50 hover:text-amber-800 transition cursor-pointer"
                              title="Edit item"
                            >
                              <Edit className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {onDelete && (
                            <button
                              onClick={() => onDelete(item.id)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 transition cursor-pointer"
                              title="Delete item"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div className="flex items-center justify-between border-t border-amber-900/10 px-4 py-3 text-xs text-amber-900/70">
          <div>
            Showing{" "}
            {filteredData.length === 0
              ? 0
              : (page - 1) * pageSize + 1}{" "}
            to {Math.min(page * pageSize, filteredData.length)} of{" "}
            {filteredData.length} records
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="rounded-lg p-1 text-slate-400 hover:bg-amber-50 disabled:opacity-30 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-2 font-medium">
              Page {page} of {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="rounded-lg p-1 text-slate-400 hover:bg-amber-50 disabled:opacity-30 cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// -------------------------------------------------------------
// Human-Friendly Settings Tab (Zero Raw JSON Required)
// -------------------------------------------------------------

const SettingsTab: React.FC = () => {
  const [rawConfig, setRawConfig] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [jsonErrors, setJsonErrors] = useState<Record<string, string>>({});
  const [testEmailTo, setTestEmailTo] = useState("");
  const [testingEmail, setTestingEmail] = useState(false);
  const [testEmailResult, setTestEmailResult] = useState<{ ok: boolean; msg: string } | null>(null);

  useEffect(() => {
    const hdrs = { "X-Admin-Key": "wedding2027" };
    fetch("/api/config/full", { headers: hdrs, credentials: "include" })
      .then((r) => {
        if (!r.ok) throw new Error("Fallback");
        return r.json();
      })
      .then((full) => {
        setRawConfig(full || {});
        if (full?.ADMIN_NOTIFY_EMAIL) setTestEmailTo(full.ADMIN_NOTIFY_EMAIL);
        setLoading(false);
      })
      .catch(() => {
        fetch("/api/config", { headers: hdrs, credentials: "include" })
          .then((r) => r.json())
          .then((data) => {
            setRawConfig(data || {});
            setLoading(false);
          });
      });
  }, []);

  const handleChange = (key: string, value: string) => {
    setRawConfig((prev) => ({ ...prev, [key]: value }));
    if (jsonErrors[key]) {
      setJsonErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const validateJson = (key: string, value: string): boolean => {
    try {
      JSON.parse(value);
      return true;
    } catch {
      setJsonErrors((prev) => ({ ...prev, [key]: "Invalid JSON format" }));
      return false;
    }
  };

  const handleSave = async () => {
    const jsonFields = ["BANK_ACCOUNTS", "LOVE_STORY", "GALLERY_IMAGES", "PLAYLIST_TRACKS"];
    let hasError = false;
    for (const key of jsonFields) {
      if (rawConfig[key] && !validateJson(key, rawConfig[key])) {
        hasError = true;
      }
    }
    if (hasError) return;

    setSaving(true);
    setSaveError(null);
    try {
      const res = await fetch("/api/config", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Admin-Key": "wedding2027",
        },
        credentials: "include",
        body: JSON.stringify(rawConfig),
      });
      if (res.ok) {
        invalidateConfigCache();
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
      } else {
        const err = await res.json().catch(() => ({}));
        setSaveError(err.error || `Failed to save settings (${res.status})`);
      }
    } catch {
      setSaveError("Network error while saving settings.");
    } finally {
      setSaving(false);
    }
  };

  const handleSendTestEmail = async () => {
    const target = (testEmailTo || rawConfig.ADMIN_NOTIFY_EMAIL || "").trim();
    if (!target || !target.includes("@")) {
      setTestEmailResult({ ok: false, msg: "Enter a valid email address above to receive the test email." });
      return;
    }
    setTestingEmail(true);
    setTestEmailResult(null);
    try {
      // Save SMTP settings first so DB stays synced even if user tests directly
      await fetch("/api/config", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Admin-Key": "wedding2027",
        },
        credentials: "include",
        body: JSON.stringify({
          ADMIN_NOTIFY_EMAIL: rawConfig.ADMIN_NOTIFY_EMAIL ?? "",
          SMTP_HOST: rawConfig.SMTP_HOST ?? "",
          SMTP_PORT: rawConfig.SMTP_PORT ?? "",
          SMTP_USER: rawConfig.SMTP_USER ?? "",
          SMTP_PASS: rawConfig.SMTP_PASS ?? "",
          SMTP_FROM_EMAIL: rawConfig.SMTP_FROM_EMAIL ?? "",
        }),
      });
      const res = await fetch("/api/test-email", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Admin-Key": "wedding2027",
        },
        credentials: "include",
        body: JSON.stringify({
          to: target,
          SMTP_HOST: rawConfig.SMTP_HOST ?? "",
          SMTP_PORT: rawConfig.SMTP_PORT ?? "",
          SMTP_USER: rawConfig.SMTP_USER ?? "",
          SMTP_PASS: rawConfig.SMTP_PASS ?? "",
          SMTP_FROM_EMAIL: rawConfig.SMTP_FROM_EMAIL ?? "",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        setTestEmailResult({
          ok: true,
          msg: `Test email sent to ${target} via ${data.method === "smtp" ? "SMTP" : data.method || "server"}! Check Inbox/Spam.`,
        });
      } else {
        setTestEmailResult({
          ok: false,
          msg: data.error || "Email test failed. Verify your SMTP Host, Port (465), Username, and Password.",
        });
      }
    } catch {
      setTestEmailResult({ ok: false, msg: "Network error testing email." });
    } finally {
      setTestingEmail(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-amber-700" />
        <p className="mt-3 text-xs font-medium text-amber-900/60">Loading wedding details...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Banner & Save Action */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-3xl border border-amber-900/10 bg-white p-5 sm:p-6 shadow-xs">
        <div>
          <h2 className="font-serif text-xl font-bold italic text-[#231C18]">
            Wedding Details &amp; Schedule
          </h2>
          <p className="mt-1 text-xs text-amber-900/60">
            Edit couple information, ceremony times, and venue details. Changes take effect on the invitation immediately.
          </p>
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className={`flex items-center gap-2 rounded-xl px-6 py-2.5 text-xs font-bold text-white shadow-md transition-all cursor-pointer ${
            saved
              ? "bg-emerald-600 shadow-emerald-600/20"
              : "bg-gradient-to-r from-[#8C1D24] to-[#750D14] hover:from-[#750D14] hover:to-[#5E0A10] shadow-[#8C1D24]/20"
          }`}
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          {saved ? "Saved Successfully!" : "Save All Changes"}
        </button>
      </div>

      {/* Card 1: The Couple */}
      <div className="rounded-3xl border border-amber-900/10 bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2 border-b border-amber-900/10 pb-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-50 text-amber-800 border border-amber-200">
            <Heart className="h-3.5 w-3.5" />
          </span>
          <h3 className="font-serif text-lg font-bold italic text-[#231C18]">
            The Couple
          </h3>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-amber-900/70 mb-1">
              Bride Nickname / First Name
            </label>
            <input
              type="text"
              value={rawConfig.BRIDE_NICKNAME ?? ""}
              onChange={(e) => handleChange("BRIDE_NICKNAME", e.target.value)}
              placeholder="e.g. Chandrika"
              className="w-full rounded-xl border border-amber-900/15 bg-white p-3 text-xs text-slate-800 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-amber-900/70 mb-1">
              Bride Full Name
            </label>
            <input
              type="text"
              value={rawConfig.BRIDE_FULLNAME ?? ""}
              onChange={(e) => handleChange("BRIDE_FULLNAME", e.target.value)}
              placeholder="e.g. Chandrika Rawat"
              className="w-full rounded-xl border border-amber-900/15 bg-white p-3 text-xs text-slate-800 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-amber-900/70 mb-1">
              Groom Nickname / First Name
            </label>
            <input
              type="text"
              value={rawConfig.GROOM_NICKNAME ?? ""}
              onChange={(e) => handleChange("GROOM_NICKNAME", e.target.value)}
              placeholder="e.g. Xudong"
              className="w-full rounded-xl border border-amber-900/15 bg-white p-3 text-xs text-slate-800 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-amber-900/70 mb-1">
              Groom Full Name
            </label>
            <input
              type="text"
              value={rawConfig.GROOM_FULLNAME ?? ""}
              onChange={(e) => handleChange("GROOM_FULLNAME", e.target.value)}
              placeholder="e.g. Xudong Wang"
              className="w-full rounded-xl border border-amber-900/15 bg-white p-3 text-xs text-slate-800 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-amber-900/70 mb-1">
              Bride&apos;s Parents
            </label>
            <input
              type="text"
              value={rawConfig.BRIDE_PARENTS ?? ""}
              onChange={(e) => handleChange("BRIDE_PARENTS", e.target.value)}
              placeholder="e.g. Beloved daughter of Mr. &amp; Mrs. Sharma"
              className="w-full rounded-xl border border-amber-900/15 bg-white p-3 text-xs text-slate-800 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-amber-900/70 mb-1">
              Groom&apos;s Parents
            </label>
            <input
              type="text"
              value={rawConfig.GROOM_PARENTS ?? ""}
              onChange={(e) => handleChange("GROOM_PARENTS", e.target.value)}
              placeholder="e.g. Beloved son of Mr. &amp; Mrs. Wang"
              className="w-full rounded-xl border border-amber-900/15 bg-white p-3 text-xs text-slate-800 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-amber-900/70 mb-1">
              Bride Instagram (without @)
            </label>
            <input
              type="text"
              value={rawConfig.BRIDE_INSTAGRAM ?? ""}
              onChange={(e) => handleChange("BRIDE_INSTAGRAM", e.target.value)}
              placeholder="e.g. chandrika_r"
              className="w-full rounded-xl border border-amber-900/15 bg-white p-3 text-xs text-slate-800 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-amber-900/70 mb-1">
              Groom Instagram (without @)
            </label>
            <input
              type="text"
              value={rawConfig.GROOM_INSTAGRAM ?? ""}
              onChange={(e) => handleChange("GROOM_INSTAGRAM", e.target.value)}
              placeholder="e.g. xudong_w"
              className="w-full rounded-xl border border-amber-900/15 bg-white p-3 text-xs text-slate-800 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20"
            />
          </div>
        </div>
      </div>

      {/* Card 2: Venue & Location */}
      <div className="rounded-3xl border border-amber-900/10 bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2 border-b border-amber-900/10 pb-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-50 text-amber-800 border border-amber-200">
            <MapPin className="h-3.5 w-3.5" />
          </span>
          <h3 className="font-serif text-lg font-bold italic text-[#231C18]">
            Wedding Venue &amp; Location
          </h3>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-amber-900/70 mb-1">
              Venue Name
            </label>
            <input
              type="text"
              value={rawConfig.VENUE_NAME ?? ""}
              onChange={(e) => handleChange("VENUE_NAME", e.target.value)}
              placeholder="e.g. The Club International"
              className="w-full rounded-xl border border-amber-900/15 bg-white p-3 text-xs text-slate-800 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-amber-900/70 mb-1">
              Full Address
            </label>
            <textarea
              rows={2}
              value={rawConfig.VENUE_ADDRESS ?? ""}
              onChange={(e) => handleChange("VENUE_ADDRESS", e.target.value)}
              placeholder="e.g. Sector 109, Palam Vihar, Gurugram, Haryana 122017"
              className="w-full rounded-xl border border-amber-900/15 bg-white p-3 text-xs text-slate-800 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-amber-900/70 mb-1">
                Map Latitude
              </label>
              <input
                type="text"
                value={rawConfig.VENUE_LAT ?? ""}
                onChange={(e) => handleChange("VENUE_LAT", e.target.value)}
                placeholder="28.5134"
                className="w-full rounded-xl border border-amber-900/15 bg-white p-3 text-xs font-mono text-slate-800 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-amber-900/70 mb-1">
                Map Longitude
              </label>
              <input
                type="text"
                value={rawConfig.VENUE_LNG ?? ""}
                onChange={(e) => handleChange("VENUE_LNG", e.target.value)}
                placeholder="77.0275"
                className="w-full rounded-xl border border-amber-900/15 bg-white p-3 text-xs font-mono text-slate-800 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Card 3: Ceremony Schedule & Timings */}
      <div className="rounded-3xl border border-amber-900/10 bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2 border-b border-amber-900/10 pb-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-50 text-amber-800 border border-amber-200">
            <Clock className="h-3.5 w-3.5" />
          </span>
          <h3 className="font-serif text-lg font-bold italic text-[#231C18]">
            Ceremony Schedule &amp; Timings
          </h3>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-amber-900/70 mb-1">
              🌿 Mehendi Ceremony
            </label>
            <input
              type="text"
              value={rawConfig.TIME_MEHENDI ?? ""}
              onChange={(e) => handleChange("TIME_MEHENDI", e.target.value)}
              placeholder="e.g. 4:00 PM onwards"
              className="w-full rounded-xl border border-amber-900/15 bg-white p-3 text-xs text-slate-800 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-amber-900/70 mb-1">
              🌼 Haldi Ceremony
            </label>
            <input
              type="text"
              value={rawConfig.TIME_HALDI ?? ""}
              onChange={(e) => handleChange("TIME_HALDI", e.target.value)}
              placeholder="e.g. 9:00 AM onwards"
              className="w-full rounded-xl border border-amber-900/15 bg-white p-3 text-xs text-slate-800 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-amber-900/70 mb-1">
              👑 Wedding Ceremony
            </label>
            <input
              type="text"
              value={rawConfig.TIME_WEDDING ?? ""}
              onChange={(e) => handleChange("TIME_WEDDING", e.target.value)}
              placeholder="e.g. 3:00 PM – 10:00 PM"
              className="w-full rounded-xl border border-amber-900/15 bg-white p-3 text-xs text-slate-800 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-amber-900/70 mb-1">
              Wedding Day &amp; Date
            </label>
            <input
              type="text"
              value={rawConfig.AKAD_DATE ?? ""}
              onChange={(e) => handleChange("AKAD_DATE", e.target.value)}
              placeholder="e.g. 15 February 2027"
              className="w-full rounded-xl border border-amber-900/15 bg-white p-3 text-xs text-slate-800 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-amber-900/70 mb-1">
              Wedding Day Name
            </label>
            <input
              type="text"
              value={rawConfig.AKAD_DAY ?? ""}
              onChange={(e) => handleChange("AKAD_DAY", e.target.value)}
              placeholder="e.g. Monday"
              className="w-full rounded-xl border border-amber-900/15 bg-white p-3 text-xs text-slate-800 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20"
            />
          </div>
        </div>
      </div>

      {/* Card 4: Greetings & Love Quotes */}
      <div className="rounded-3xl border border-amber-900/10 bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2 border-b border-amber-900/10 pb-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-50 text-amber-800 border border-amber-200">
            <Sparkles className="h-3.5 w-3.5" />
          </span>
          <h3 className="font-serif text-lg font-bold italic text-[#231C18]">
            Greetings &amp; Blessing Quotes
          </h3>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-amber-900/70 mb-1">
              Opening Salutation
            </label>
            <input
              type="text"
              value={rawConfig.TEXT_SALAM_OPENING ?? ""}
              onChange={(e) => handleChange("TEXT_SALAM_OPENING", e.target.value)}
              placeholder="e.g. Together with our families, we cordially invite you"
              className="w-full rounded-xl border border-amber-900/15 bg-white p-3 text-xs text-slate-800 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-amber-900/70 mb-1">
              Love Quote / Blessing Text
            </label>
            <textarea
              rows={3}
              value={rawConfig.TEXT_QUOTE_AR_RUM ?? ""}
              onChange={(e) => handleChange("TEXT_QUOTE_AR_RUM", e.target.value)}
              placeholder="Two souls with but a single thought, two hearts that beat as one..."
              className="w-full rounded-xl border border-amber-900/15 bg-white p-3 text-xs text-slate-800 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-amber-900/70 mb-1">
                Quote Caption / Title
              </label>
              <input
                type="text"
                value={rawConfig.TEXT_QUOTE_SOURCE ?? ""}
                onChange={(e) => handleChange("TEXT_QUOTE_SOURCE", e.target.value)}
                placeholder="A Celebration of Love &amp; Unity"
                className="w-full rounded-xl border border-amber-900/15 bg-white p-3 text-xs text-slate-800 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-amber-900/70 mb-1">
                Family Signature Sign-Off
              </label>
              <input
                type="text"
                value={rawConfig.TEXT_FAMILY ?? ""}
                onChange={(e) => handleChange("TEXT_FAMILY", e.target.value)}
                placeholder="e.g. With Love &amp; Warm Regards"
                className="w-full rounded-xl border border-amber-900/15 bg-white p-3 text-xs text-slate-800 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-amber-900/70 mb-1">
              Invitation Note
            </label>
            <textarea
              rows={2}
              value={rawConfig.TEXT_INVITATION ?? ""}
              onChange={(e) => handleChange("TEXT_INVITATION", e.target.value)}
              placeholder="With immense joy and grateful hearts, we invite you to share in our happiness..."
              className="w-full rounded-xl border border-amber-900/15 bg-white p-3 text-xs text-slate-800 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-amber-900/70 mb-1">
              Closing Thank You Message
            </label>
            <textarea
              rows={2}
              value={rawConfig.TEXT_CLOSING ?? ""}
              onChange={(e) => handleChange("TEXT_CLOSING", e.target.value)}
              placeholder="Your blessings, presence, and prayers mean everything to us..."
              className="w-full rounded-xl border border-amber-900/15 bg-white p-3 text-xs text-slate-800 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20"
            />
          </div>
        </div>
      </div>

      {/* Card 5: Email Delivery & SMTP Setup (Prominent so RSVP confirmations deliver reliably) */}
      <div className="rounded-3xl border border-[#D4AF37]/40 bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2 border-b border-amber-900/10 pb-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#8C1D24]/10 text-[#8C1D24]">
            <Mail className="h-4 w-4" />
          </span>
          <div>
            <h3 className="font-serif text-base font-bold italic text-[#231C18]">
              Email Notification Setup (RSVP Acceptance &amp; Invitations)
            </h3>
            <p className="text-[11px] text-slate-500">
              For Hostinger mailbox <code>rsvp@chandrikawedsxudong.com</code>: use Host <code>smtp.hostinger.com</code>, Port <code>465</code>, Username <code>rsvp@chandrikawedsxudong.com</code>, and your mailbox password.
            </p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              Host Alert Emails (comma-separated for multiple)
            </label>
            <input
              type="text"
              value={rawConfig.ADMIN_NOTIFY_EMAIL ?? "adi2002rawat@gmail.com, rawatchandrika05@gmail.com"}
              onChange={(e) => handleChange("ADMIN_NOTIFY_EMAIL", e.target.value)}
              placeholder="adi2002rawat@gmail.com, rawatchandrika05@gmail.com"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 text-xs outline-none focus:border-amber-600 focus:bg-white"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              SMTP Host &amp; Port
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={rawConfig.SMTP_HOST ?? ""}
                onChange={(e) => handleChange("SMTP_HOST", e.target.value)}
                placeholder="smtp.hostinger.com"
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 text-xs font-mono outline-none focus:border-amber-600 focus:bg-white"
              />
              <input
                type="text"
                value={rawConfig.SMTP_PORT ?? ""}
                onChange={(e) => handleChange("SMTP_PORT", e.target.value)}
                placeholder="465"
                className="w-20 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 text-xs font-mono outline-none focus:border-amber-600 focus:bg-white"
              />
            </div>
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              SMTP Username / Email
            </label>
            <input
              type="text"
              value={rawConfig.SMTP_USER ?? ""}
              onChange={(e) => handleChange("SMTP_USER", e.target.value)}
              placeholder="rsvp@chandrikawedsxudong.com"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 text-xs font-mono outline-none focus:border-amber-600 focus:bg-white"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              SMTP Password
            </label>
            <input
              type="password"
              value={rawConfig.SMTP_PASS ?? ""}
              onChange={(e) => handleChange("SMTP_PASS", e.target.value)}
              placeholder="Mailbox password for rsvp@chandrikawedsxudong.com"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 text-xs font-mono outline-none focus:border-amber-600 focus:bg-white"
            />
          </div>
        </div>

        {/* Built-in Test Email Action */}
        <div className="pt-2 border-t border-amber-900/10 flex flex-col sm:flex-row gap-2 sm:items-center">
          <input
            type="text"
            value={testEmailTo}
            onChange={(e) => setTestEmailTo(e.target.value)}
            placeholder="adi2002rawat@gmail.com, rawatchandrika05@gmail.com"
            className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-amber-600"
          />
          <button
            type="button"
            disabled={testingEmail}
            onClick={handleSendTestEmail}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-900 hover:bg-amber-950 px-4 py-2 text-xs font-bold text-white shadow-xs transition cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            {testingEmail ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Mail className="h-3.5 w-3.5" />}
            <span>{testingEmail ? "Testing..." : "Save & Send Test Email"}</span>
          </button>
        </div>

        {testEmailResult && (
          <div
            className={`rounded-xl px-3.5 py-2.5 text-xs font-medium border ${
              testEmailResult.ok
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-rose-50 border-rose-200 text-rose-800"
            }`}
          >
            {testEmailResult.msg}
          </div>
        )}
      </div>

      {/* Card 6: Optional Advanced Settings (Collapsible) */}
      <div className="rounded-3xl border border-amber-900/10 bg-white overflow-hidden shadow-xs">
        <button
          type="button"
          onClick={() => setShowAdvanced(!showAdvanced)}
          className="w-full flex items-center justify-between p-6 text-left hover:bg-amber-50/40 transition cursor-pointer"
        >
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
              <Settings className="h-3.5 w-3.5" />
            </span>
            <div>
              <h3 className="font-serif text-base font-bold italic text-[#231C18]">
                Advanced Developer &amp; Automation Settings
              </h3>
              <p className="text-[11px] text-slate-400">
                Optional: Telegram notification bot tokens, raw JSON arrays, and ISO timestamps.
              </p>
            </div>
          </div>
          {showAdvanced ? (
            <ChevronUp className="h-4 w-4 text-slate-400" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-400" />
          )}
        </button>

        {showAdvanced && (
          <div className="p-6 pt-0 border-t border-amber-900/10 space-y-4">
            <div className="rounded-xl bg-amber-50/70 p-3.5 border border-amber-200/50 text-[11px] text-amber-800">
              Note: These fields configure background integrations and raw widgets.
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Telegram Bot Token
                </label>
                <input
                  type="text"
                  value={rawConfig.TELEGRAM_BOT_TOKEN ?? ""}
                  onChange={(e) => handleChange("TELEGRAM_BOT_TOKEN", e.target.value)}
                  placeholder="123456:ABC..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs font-mono outline-none focus:border-amber-600"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Telegram Chat ID
                </label>
                <input
                  type="text"
                  value={rawConfig.TELEGRAM_CHAT_ID ?? ""}
                  onChange={(e) => handleChange("TELEGRAM_CHAT_ID", e.target.value)}
                  placeholder="7671009829"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs font-mono outline-none focus:border-amber-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                Bank &amp; Registry Accounts (JSON)
              </label>
              <textarea
                rows={3}
                value={rawConfig.BANK_ACCOUNTS ?? ""}
                onChange={(e) => handleChange("BANK_ACCOUNTS", e.target.value)}
                placeholder="[]"
                className={`w-full rounded-xl border bg-slate-50 p-3 text-xs font-mono outline-none ${
                  jsonErrors.BANK_ACCOUNTS ? "border-red-400" : "border-slate-200"
                }`}
              />
              {jsonErrors.BANK_ACCOUNTS && (
                <p className="mt-1 text-[11px] text-red-600">{jsonErrors.BANK_ACCOUNTS}</p>
              )}
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                Love Story Timeline (JSON)
              </label>
              <textarea
                rows={3}
                value={rawConfig.LOVE_STORY ?? ""}
                onChange={(e) => handleChange("LOVE_STORY", e.target.value)}
                placeholder="[]"
                className={`w-full rounded-xl border bg-slate-50 p-3 text-xs font-mono outline-none ${
                  jsonErrors.LOVE_STORY ? "border-red-400" : "border-slate-200"
                }`}
              />
              {jsonErrors.LOVE_STORY && (
                <p className="mt-1 text-[11px] text-red-600">{jsonErrors.LOVE_STORY}</p>
              )}
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                Photo Gallery (JSON)
              </label>
              <textarea
                rows={3}
                value={rawConfig.GALLERY_IMAGES ?? ""}
                onChange={(e) => handleChange("GALLERY_IMAGES", e.target.value)}
                placeholder="[]"
                className={`w-full rounded-xl border bg-slate-50 p-3 text-xs font-mono outline-none ${
                  jsonErrors.GALLERY_IMAGES ? "border-red-400" : "border-slate-200"
                }`}
              />
              {jsonErrors.GALLERY_IMAGES && (
                <p className="mt-1 text-[11px] text-red-600">{jsonErrors.GALLERY_IMAGES}</p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Save Action */}
      {saveError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
          {saveError}
        </div>
      )}
      <div className="flex justify-end pt-2 pb-8">
        <button
          onClick={handleSave}
          disabled={saving}
          className={`flex items-center gap-2 rounded-xl px-8 py-3 text-xs font-bold text-white shadow-md transition-all cursor-pointer ${
            saved
              ? "bg-emerald-600 shadow-emerald-600/20"
              : "bg-gradient-to-r from-[#8C1D24] to-[#750D14] hover:from-[#750D14] hover:to-[#5E0A10] shadow-[#8C1D24]/20"
          }`}
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          {saved ? "Saved Successfully!" : "Save All Changes"}
        </button>
      </div>
    </div>
  );
};

// -------------------------------------------------------------
// Main Admin Dashboard Component (5 Human-Friendly Categories)
// -------------------------------------------------------------

const parseEventList = (val: string[] | string | undefined): string[] => {
  if (Array.isArray(val)) return val.map((x) => String(x).toUpperCase());
  if (!val) return ["MEHENDI", "HALDI", "WEDDING"];
  try {
    const dec = JSON.parse(val);
    if (Array.isArray(dec)) return dec.map((x) => String(x).toUpperCase());
  } catch {
    // comma separated fallback
  }
  return String(val)
    .split(",")
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean);
};

export const AdminDashboard = ({
  initialRsvps,
  initialWishes,
  siteUrl,
  onRsvpApproved,
}: {
  initialRsvps: RSVP[];
  initialWishes: Wish[];
  siteUrl: string;
  onRsvpApproved?: () => void;
}) => {
  const [activeTab, setActiveTab] = useState<
    "guests" | "wishes" | "music" | "print" | "settings"
  >("guests");

  const [guestSubTab, setGuestSubTab] = useState<"vip" | "public">("vip");
  const [printSubTab, setPrintSubTab] = useState<"qr" | "pdf">("qr");

  const [rsvps, setRsvps] = useState(initialRsvps);
  const [wishes, setWishes] = useState(initialWishes);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // RSVP Approval Workflow state
  const [reviewingId, setReviewingId] = useState<number | null>(null);
  const [selectedEventsMap, setSelectedEventsMap] = useState<Record<number, string[]>>({});
  const [emailWarning, setEmailWarning] = useState<string | null>(null);
  const [adminToast, setAdminToast] = useState<{ message: string; type: "success" | "error" } | null>(
    null
  );

  useEffect(() => {
    setRsvps(initialRsvps);
  }, [initialRsvps]);

  useEffect(() => {
    setWishes(initialWishes);
  }, [initialWishes]);

  const showToast = (message: string, type: "success" | "error" = "success") => {
    setAdminToast({ message, type });
    setTimeout(() => setAdminToast(null), 5000);
  };

  const pendingApprovals = useMemo(
    () => rsvps.filter((r) => r.approval_status === "PENDING_APPROVAL"),
    [rsvps]
  );

  const getSelectedEventsForRsvp = (item: RSVP): string[] => {
    if (selectedEventsMap[item.id]) return selectedEventsMap[item.id];
    if (item.approved_events) return parseEventList(item.approved_events);
    if (item.requested_events) return parseEventList(item.requested_events);
    return ["MEHENDI", "HALDI", "WEDDING"];
  };

  const toggleEventForApproval = (id: number, eventKey: string, current: string[]) => {
    const next = current.includes(eventKey)
      ? current.filter((e) => e !== eventKey)
      : [...current, eventKey];
    setSelectedEventsMap((prev) => ({ ...prev, [id]: next }));
  };

  const handleRsvpDecision = async (item: RSVP, decision: "APPROVED" | "DECLINED") => {
    const chosenEvents = getSelectedEventsForRsvp(item);
    if (decision === "APPROVED" && chosenEvents.length === 0) {
      showToast("Please select at least one celebration day to approve.", "error");
      return;
    }

    setReviewingId(item.id);
    try {
      const res = await fetch(`/api/rsvp/${item.id}/decision`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Admin-Key": "wedding2027",
        },
        credentials: "include",
        body: JSON.stringify({
          decision,
          approvedEvents: chosenEvents,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.success) {
        setRsvps((prev) =>
          prev.map((r) =>
            r.id === item.id
              ? {
                  ...r,
                  approval_status: decision,
                  approved_events: chosenEvents,
                  reviewed_at: new Date().toISOString(),
                }
              : r
          )
        );
        if (decision === "APPROVED") {
          if (item.email && !json.emailSent) {
            const errDetail =
              json.emailError || "Server mail() is blocked. Configure SMTP password in Wedding Details.";
            setEmailWarning(
              `${item.guest_name} was approved, but the confirmation email to ${item.email} failed: ${errDetail}`
            );
            showToast(
              `Accepted ${item.guest_name}, but email failed to send — configure SMTP in Wedding Details.`,
              "error"
            );
          } else {
            setEmailWarning(null);
            const emailNote = item.email
              ? `Confirmation email sent to ${item.email}!`
              : `Approved for ${chosenEvents.join(", ")}.`;
            showToast(`Accepted ${item.guest_name}! ${emailNote}`, "success");
          }
        } else {
          showToast(`Declined RSVP request for ${item.guest_name}.`, "success");
        }
        onRsvpApproved?.();
      } else {
        showToast(json.error || "Failed to update RSVP decision.", "error");
      }
    } catch {
      showToast("Network error processing RSVP approval.", "error");
    } finally {
      setReviewingId(null);
    }
  };

  const handleDelete = async (type: "rsvp" | "wish", ids: number[]) => {
    if (ids.length === 0) return;
    setIsDeleting(true);
    try {
      const actionKey = type === "rsvp" ? "delete_rsvp" : "delete_wish";
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Admin-Key": "wedding2027" },
        credentials: "include",
        body: JSON.stringify({ action: actionKey, ids }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        if (type === "rsvp")
          setRsvps((prev) => prev.filter((i) => !ids.includes(i.id)));
        if (type === "wish")
          setWishes((prev) => prev.filter((i) => !ids.includes(i.id)));
        onRsvpApproved?.();
      } else {
        alert("Failed to delete: " + (json.error || "Unknown Error"));
      }
    } catch {
      alert("Network error.");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleUpdate = async (type: "rsvp" | "wish", id: number, data: any) => {
    setIsSaving(true);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Admin-Key": "wedding2027" },
        credentials: "include",
        body: JSON.stringify({
          action: type === "rsvp" ? "update_rsvp" : "update_wish",
          id,
          data,
        }),
      });
      if (res.ok) {
        if (type === "rsvp") {
          setRsvps((prev) =>
            prev.map((item) => (item.id === id ? { ...item, ...data } : item))
          );
        } else {
          setWishes((prev) =>
            prev.map((item) => (item.id === id ? { ...item, ...data } : item))
          );
        }
        setIsModalOpen(false);
      } else {
        alert("Failed to update data.");
      }
    } finally {
      setIsSaving(false);
    }
  };

  const tabs = [
    { id: "guests", label: "Guests & Invitations", icon: Users, badge: pendingApprovals.length },
    { id: "wishes", label: "Wishes & Blessings", icon: Heart, badge: 0 },
    { id: "music", label: "Music & Songs", icon: Music, badge: 0 },
    { id: "print", label: "Print & QR Codes", icon: Printer, badge: 0 },
    { id: "settings", label: "Wedding Details", icon: Settings, badge: 0 },
  ];

  return (
    <div>
      {adminToast && (
        <div
          className={`fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-xl px-5 py-3.5 text-xs sm:text-sm font-semibold shadow-2xl transition-all ${
            adminToast.type === "success" ? "bg-emerald-600 text-white" : "bg-red-600 text-white"
          }`}
        >
          {adminToast.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{adminToast.message}</span>
        </div>
      )}

      {isDeleting && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 backdrop-blur-xs">
          <div className="flex items-center gap-3 rounded-2xl bg-white p-6 shadow-2xl">
            <Loader2 className="h-6 w-6 animate-spin text-amber-700" />
            <span className="text-sm font-bold text-slate-800">
              Removing record...
            </span>
          </div>
        </div>
      )}

      {/* 5 Main Category Tabs */}
      <div className="mb-6 flex gap-1.5 overflow-x-auto rounded-2xl bg-amber-900/5 p-1.5 border border-amber-900/10">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 rounded-xl px-4 sm:px-5 py-2.5 text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                isActive
                  ? "bg-gradient-to-r from-[#8C1D24] to-[#750D14] text-white shadow-md shadow-[#8C1D24]/20"
                  : "text-amber-950/70 hover:text-amber-950 hover:bg-amber-900/5"
              }`}
            >
              <tab.icon className="h-4 w-4" />
              <span>{tab.label}</span>
              {tab.badge > 0 && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                    isActive ? "bg-white text-[#8C1D24]" : "bg-[#8C1D24] text-white"
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Guests & Invitations */}
      {activeTab === "guests" && (
        <div className="space-y-5">
          {emailWarning && (
            <div className="rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs text-rose-900 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-2">
                <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{emailWarning}</span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveTab("settings")}
                  className="rounded-lg bg-[#8C1D24] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#750D14] transition cursor-pointer"
                >
                  Open Email Settings
                </button>
                <button
                  type="button"
                  onClick={() => setEmailWarning(null)}
                  className="rounded-lg px-2 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          {/* Sub-view switcher for Personalized vs RSVP Approval Requests */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
            <div className="inline-flex rounded-xl bg-white border border-amber-900/10 p-1 shadow-2xs">
              <button
                type="button"
                onClick={() => setGuestSubTab("vip")}
                className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                  guestSubTab === "vip"
                    ? "bg-amber-100/70 text-amber-950 shadow-2xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <Users className="h-3.5 w-3.5" /> Guest List &amp; Invitations
              </button>
              <button
                type="button"
                onClick={() => setGuestSubTab("public")}
                className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                  guestSubTab === "public"
                    ? "bg-amber-100/70 text-amber-950 shadow-2xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <BellRing className="h-3.5 w-3.5" /> RSVP Requests ({rsvps.length})
                {pendingApprovals.length > 0 && (
                  <span className="ml-1 rounded-full bg-[#8C1D24] px-1.5 py-0.5 text-[10px] text-white">
                    {pendingApprovals.length} new
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Highlight Queue: Pending Approvals Always Visible Right At Top of Guests Tab! */}
          {pendingApprovals.length > 0 && (
            <div className="rounded-3xl border-2 border-[#8C1D24]/30 bg-gradient-to-br from-[#FFF9F9] via-white to-[#FFF8EC] p-5 sm:p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#8C1D24]/15 pb-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#8C1D24] text-white shadow-xs">
                    <BellRing className="h-4 w-4 animate-pulse" />
                  </span>
                  <div>
                    <h3 className="font-serif text-lg font-bold italic text-[#231C18]">
                      RSVP Requests Awaiting Your Acceptance ({pendingApprovals.length})
                    </h3>
                    <p className="text-[11px] text-amber-900/70">
                      Choose the wedding day(s) and click <strong>Accept &amp; Email Guest</strong> — they will automatically receive an acceptance email at their registered email.
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid gap-3">
                {pendingApprovals.map((req) => {
                  const chosen = getSelectedEventsForRsvp(req);
                  const isBusy = reviewingId === req.id;

                  return (
                    <div
                      key={req.id}
                      className="rounded-2xl border border-amber-900/15 bg-white p-4 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-serif text-base font-bold text-[#231C18]">
                            {req.guest_name}
                          </span>
                          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-900">
                            {req.guest_count} {req.guest_count === 1 ? "Guest" : "Guests"}
                          </span>
                          <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-[10px] font-bold text-[#8C1D24] uppercase">
                            Pending Review
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                          {req.email && (
                            <span className="inline-flex items-center gap-1 font-semibold text-blue-700">
                              <Mail className="h-3.5 w-3.5" /> {req.email}
                            </span>
                          )}
                          {req.phone && <span>📱 {req.phone}</span>}
                        </div>

                        {req.message && (
                          <p className="text-xs italic text-slate-500">
                            &ldquo;{req.message}&rdquo;
                          </p>
                        )}

                        {/* Selectable Ceremonies to Approve */}
                        <div className="pt-1 flex flex-wrap items-center gap-1.5">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-900/60 mr-1">
                            Accept For:
                          </span>
                          {[
                            { key: "MEHENDI", label: "🌿 Mehendi (14 Feb)" },
                            { key: "HALDI", label: "🌼 Haldi (15 Feb)" },
                            { key: "WEDDING", label: "👑 Wedding (15 Feb)" },
                          ].map((ev) => {
                            const checked = chosen.includes(ev.key);
                            return (
                              <button
                                key={ev.key}
                                type="button"
                                onClick={() => toggleEventForApproval(req.id, ev.key, chosen)}
                                className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition cursor-pointer ${
                                  checked
                                    ? "bg-[#8C1D24] text-white border-[#8C1D24]"
                                    : "bg-slate-50 text-slate-500 border-slate-200 hover:bg-amber-50"
                                }`}
                              >
                                {checked ? "✓ " : ""}{ev.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleRsvpDecision(req, "APPROVED")}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition cursor-pointer disabled:opacity-50"
                        >
                          {isBusy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          )}
                          Accept &amp; Email Guest
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleRsvpDecision(req, "DECLINED")}
                          className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 px-3 py-2.5 text-xs font-bold text-rose-700 transition cursor-pointer disabled:opacity-50"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Decline
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {guestSubTab === "vip" ? (
            <GuestManager />
          ) : (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 rounded-2xl border border-amber-900/10 bg-white p-4 shadow-xs">
                <div>
                  <h3 className="font-serif text-base font-bold italic text-[#231C18]">
                    Website RSVP Requests &amp; History
                  </h3>
                  <p className="text-xs text-amber-900/60">
                    All RSVP requests submitted through the website, including accepted and pending invitations.
                  </p>
                </div>
                <a
                  href="/api/export-rsvp"
                  target="_blank"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 transition"
                >
                  <Download className="h-3.5 w-3.5" /> Export CSV
                </a>
              </div>

              <DataTable
                data={rsvps}
                columns={[
                  {
                    header: "Guest & Email",
                    accessor: (item) => (
                      <div>
                        <p className="font-semibold text-slate-900">{item.guest_name}</p>
                        {item.email && <p className="text-[11px] text-blue-700">{item.email}</p>}
                        {item.phone && <p className="text-[10px] text-slate-400">{item.phone}</p>}
                      </div>
                    ),
                  },
                  {
                    header: "Approval Status",
                    accessor: (item) => (
                      <div className="space-y-1">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            item.approval_status === "APPROVED"
                              ? "bg-emerald-100 text-emerald-800"
                              : item.approval_status === "DECLINED"
                              ? "bg-rose-100 text-rose-800"
                              : item.approval_status === "PENDING_APPROVAL"
                              ? "bg-amber-100 text-amber-900"
                              : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {item.approval_status === "APPROVED"
                            ? "Accepted & Emailed"
                            : item.approval_status === "DECLINED"
                            ? "Declined"
                            : item.approval_status === "PENDING_APPROVAL"
                            ? "Pending Approval"
                            : "Attending"}
                        </span>
                        {item.approval_status === "PENDING_APPROVAL" && (
                          <div>
                            <button
                              type="button"
                              onClick={() => handleRsvpDecision(item, "APPROVED")}
                              disabled={reviewingId === item.id}
                              className="mt-1 inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-2.5 py-1 text-[10px] font-bold text-white cursor-pointer"
                            >
                              <CheckCircle2 className="h-3 w-3" /> Accept &amp; Email
                            </button>
                          </div>
                        )}
                      </div>
                    ),
                  },
                  {
                    header: "Ceremonies",
                    accessor: (item) => {
                      const evs = parseEventList(item.approved_events || item.requested_events);
                      return (
                        <div className="flex flex-wrap gap-1 max-w-[160px]">
                          {evs.map((ev) => (
                            <span
                              key={ev}
                              className="px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-amber-50 text-amber-900 border border-amber-200/60"
                            >
                              {ev}
                            </span>
                          ))}
                        </div>
                      );
                    },
                  },
                  {
                    header: "Pax",
                    accessor: (item) => (
                      <span className="font-medium text-slate-700">
                        {item.guest_count}
                      </span>
                    ),
                  },
                  {
                    header: "Date",
                    accessor: (item) =>
                      new Date(item.created_at).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      }),
                  },
                ]}
                onEdit={(item) => {
                  setEditingItem(item);
                  setIsModalOpen(true);
                }}
                onDelete={(id) => handleDelete("rsvp", [id])}
                onBulkDelete={(ids) => handleDelete("rsvp", ids)}
              />
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Wishes & Blessings */}
      {activeTab === "wishes" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 rounded-2xl border border-amber-900/10 bg-white p-4 shadow-xs">
            <div>
              <h3 className="font-serif text-base font-bold italic text-[#231C18]">
                Wishes &amp; Blessings
              </h3>
              <p className="text-xs text-amber-900/60">
                Heartfelt messages and blessings shared by your wedding guests.
              </p>
            </div>
            <a
              href="/api/export-wishes"
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 transition"
            >
              <Download className="h-3.5 w-3.5" /> Export CSV
            </a>
          </div>

          <DataTable
            data={wishes}
            columns={[
              {
                header: "Sender Name",
                accessor: "name",
                className: "font-semibold text-slate-900",
              },
              {
                header: "Blessing / Message",
                accessor: (item) => (
                  <span className="block max-w-[350px] text-slate-600 italic">
                    &ldquo;{item.message}&rdquo;
                  </span>
                ),
              },
              {
                header: "Date",
                accessor: (item) =>
                  new Date(item.created_at).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  }),
              },
            ]}
            onEdit={(item) => {
              setEditingItem(item);
              setIsModalOpen(true);
            }}
            onDelete={(id) => handleDelete("wish", [id])}
            onBulkDelete={(ids) => handleDelete("wish", ids)}
          />
        </div>
      )}

      {/* Tab 3: Music & Songs */}
      {activeTab === "music" && (
        <div>
          <MusicManager />
        </div>
      )}

      {/* Tab 4: Print & QR Codes (Combined) */}
      {activeTab === "print" && (
        <div className="space-y-4">
          <div className="inline-flex rounded-xl bg-white border border-amber-900/10 p-1 shadow-2xs">
            <button
              type="button"
              onClick={() => setPrintSubTab("qr")}
              className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                printSubTab === "qr"
                  ? "bg-amber-100/70 text-amber-950 shadow-2xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <QrCode className="h-3.5 w-3.5" /> 📌 Table Stand QR Codes
            </button>
            <button
              type="button"
              onClick={() => setPrintSubTab("pdf")}
              className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                printSubTab === "pdf"
                  ? "bg-amber-100/70 text-amber-950 shadow-2xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <Printer className="h-3.5 w-3.5" /> 💌 Printable Invitation Cards (PDF)
            </button>
          </div>

          <div className="rounded-3xl border border-amber-900/10 bg-white p-6 sm:p-8 shadow-xs">
            {printSubTab === "qr" ? (
              <QRCodeManager siteUrl={siteUrl} />
            ) : (
              <InvitationManager siteUrl={siteUrl} />
            )}
          </div>
        </div>
      )}

      {/* Tab 5: Wedding Details */}
      {activeTab === "settings" && (
        <div>
          <SettingsTab />
        </div>
      )}

      {/* Edit Entry Modal */}
      {isModalOpen && editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-serif text-lg font-bold italic text-slate-900">
                Edit {guestSubTab === "public" ? "RSVP" : "Wish"}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="rounded-full p-1 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);
                const data = Object.fromEntries(formData.entries());
                handleUpdate(
                  guestSubTab === "public" ? "rsvp" : "wish",
                  editingItem.id,
                  data
                );
              }}
              className="space-y-4"
            >
              {guestSubTab === "public" ? (
                <>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                      Guest Name
                    </label>
                    <input
                      name="guest_name"
                      defaultValue={editingItem.guest_name}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs outline-none focus:border-amber-600"
                      required
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                        Attendance
                      </label>
                      <select
                        name="attendance"
                        defaultValue={editingItem.attendance}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs outline-none focus:border-amber-600"
                      >
                        <option value="hadir">Attending</option>
                        <option value="ragu">Tentative</option>
                        <option value="tidak_hadir">Cannot Attend</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                        Guests (Pax)
                      </label>
                      <input
                        type="number"
                        name="guest_count"
                        defaultValue={editingItem.guest_count}
                        min={1}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs outline-none focus:border-amber-600"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                      Message
                    </label>
                    <textarea
                      name="message"
                      defaultValue={editingItem.message}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs outline-none focus:border-amber-600"
                      rows={3}
                    />
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                      Sender Name
                    </label>
                    <input
                      name="name"
                      defaultValue={editingItem.name}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs outline-none focus:border-amber-600"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                      Blessing / Message
                    </label>
                    <textarea
                      name="message"
                      defaultValue={editingItem.message}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs outline-none focus:border-amber-600"
                      rows={4}
                      required
                    />
                  </div>
                </>
              )}
              <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#8C1D24] to-[#750D14] px-5 py-2 text-xs font-bold text-white shadow-md hover:from-[#750D14] hover:to-[#5E0A10] disabled:opacity-50 cursor-pointer"
                >
                  {isSaving ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
