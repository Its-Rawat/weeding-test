import React, { useState, useEffect } from "react";
import {
  Heart,
  Sparkles,
  ArrowRight,
  RefreshCcw,
  Mail,
  Phone,
  Users,
  CheckCircle2,
  Clock,
  XCircle,
  KeyRound,
  Send,
  Calendar,
  ChevronUp,
} from "lucide-react";
import type { AppConfig } from "../types";
import { PersonalizedRSVPSection } from "./PersonalizedRSVPSection";

const extractTokenFromUrl = (): string | null => {
  if (typeof window === "undefined") return null;
  const match = window.location.pathname.match(/\/rsvp\/([a-zA-Z0-9_-]+)/);
  if (match && match[1] && match[1].toLowerCase() !== "stats") {
    return match[1];
  }
  const params = new URLSearchParams(window.location.search);
  return params.get("token") || params.get("rsvp") || null;
};

const CEREMONY_OPTIONS = [
  {
    id: "MEHENDI",
    label: "Mehendi",
    sub: "Sun, 14 Feb • 4:00 PM onwards",
    icon: "🌿",
  },
  {
    id: "HALDI",
    label: "Haldi",
    sub: "Mon, 15 Feb • 9:00 AM onwards",
    icon: "🌼",
  },
  {
    id: "WEDDING",
    label: "Wedding",
    sub: "Mon, 15 Feb • 3:00 PM – 10:00 PM",
    icon: "👑",
  },
];

interface LookupResult {
  found: boolean;
  source?: "request" | "vip";
  name?: string;
  email?: string;
  phone?: string;
  guest_count?: number;
  approval_status?: "PENDING_APPROVAL" | "APPROVED" | "DECLINED";
  requested_events?: string[];
  approved_events?: string[];
  token?: string;
  message?: string;
}

const RSVPForm: React.FC<{ config?: AppConfig }> = () => {
  const [token, setToken] = useState<string | null>(extractTokenFromUrl());
  const [isExpanded, setIsExpanded] = useState<boolean>(() => Boolean(extractTokenFromUrl()));
  const [mode, setMode] = useState<"request" | "signin">("request");

  // Request Form State
  const [guestName, setGuestName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [guestCount, setGuestCount] = useState(1);
  const [selectedEvents, setSelectedEvents] = useState<string[]>([
    "MEHENDI",
    "HALDI",
    "WEDDING",
  ]);
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [requestError, setRequestError] = useState("");
  const [submittedRequest, setSubmittedRequest] = useState<{
    name: string;
    email: string;
    token?: string;
    requested_events: string[];
  } | null>(null);

  // Guest Sign In / Lookup State
  const [identifierInput, setIdentifierInput] = useState("");
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [lookupError, setLookupError] = useState("");
  const [lookupResult, setLookupResult] = useState<LookupResult | null>(null);

  useEffect(() => {
    const handleLocationChange = () => {
      const nextToken = extractTokenFromUrl();
      setToken(nextToken);
      if (nextToken) {
        setIsExpanded(true);
      }
    };
    const handleOpenRsvp = (e: Event) => {
      const customEvent = e as CustomEvent<{ mode?: "request" | "signin" }>;
      if (customEvent?.detail?.mode) {
        setMode(customEvent.detail.mode);
      }
      setIsExpanded(true);
    };
    const handleHashChange = () => {
      if (window.location.hash === "#rsvp") {
        setIsExpanded(true);
      }
    };

    window.addEventListener("popstate", handleLocationChange);
    window.addEventListener("wedding:open-rsvp", handleOpenRsvp as EventListener);
    window.addEventListener("hashchange", handleHashChange);
    return () => {
      window.removeEventListener("popstate", handleLocationChange);
      window.removeEventListener("wedding:open-rsvp", handleOpenRsvp as EventListener);
      window.removeEventListener("hashchange", handleHashChange);
    };
  }, []);

  const toggleEvent = (eventId: string) => {
    setSelectedEvents((prev) =>
      prev.includes(eventId)
        ? prev.filter((id) => id !== eventId)
        : [...prev, eventId]
    );
  };

  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setRequestError("");

    if (!guestName.trim()) {
      setRequestError("Please enter your full name or family name.");
      return;
    }
    if (!email.trim() || !email.includes("@")) {
      setRequestError("Please enter a valid registered email address so we can notify you once accepted.");
      return;
    }
    if (selectedEvents.length === 0) {
      setRequestError("Please select at least one celebration day.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/rsvp/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          guest_name: guestName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          guest_count: guestCount,
          requested_events: selectedEvents,
          message: message.trim(),
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        setSubmittedRequest({
          name: guestName.trim(),
          email: email.trim(),
          token: data.token,
          requested_events: selectedEvents,
        });
      } else {
        setRequestError(data.error || "Could not submit your RSVP request. Please try again.");
      }
    } catch {
      setRequestError("Network error. Please try again in a moment.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSignInLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = identifierInput.trim();
    if (!q) return;
    setIsLookingUp(true);
    setLookupError("");
    setLookupResult(null);

    try {
      const res = await fetch(`/api/rsvp/lookup?identifier=${encodeURIComponent(q)}`);
      const data = await res.json().catch(() => ({ found: false }));

      if (res.ok && data.found) {
        setLookupResult(data);
      } else {
        setLookupError(
          "No invitation or RSVP request found for that email/code. You can submit a new RSVP request using the other tab!"
        );
      }
    } catch {
      setLookupError("Network error while looking up your invitation.");
    } finally {
      setIsLookingUp(false);
    }
  };

  const handleClearToken = () => {
    setToken(null);
    window.history.pushState({}, "", "/");
    window.dispatchEvent(new Event("popstate"));
  };

  const formatEventLabel = (evKey: string) => {
    const found = CEREMONY_OPTIONS.find((o) => o.id === evKey.toUpperCase());
    return found ? `${found.icon} ${found.label} (${found.sub})` : evKey;
  };

  return (
    <section
      id="rsvp"
      className={`relative dark:bg-darkBg bg-[#FAF5EB] transition-colors duration-1000 border-t border-[#D4AF37]/25 overflow-hidden ${
        token || isExpanded ? "pt-16 pb-12 md:pt-20 md:pb-16" : "py-8 md:py-12"
      }`}
    >
      <div className="container mx-auto max-w-4xl px-4 md:px-6 relative z-10">
        {token ? (
          <div className="max-w-2xl mx-auto space-y-6">
            <div className="mb-6 space-y-2 text-center">
              <Heart className="text-[#8C1D24] dark:text-accent mx-auto mb-1.5 h-5 w-5 animate-pulse" />
              <h2 className="font-serif text-4xl tracking-tight text-[#231C18] italic md:text-5xl dark:text-white">
                RSVP
              </h2>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 sm:p-4 rounded-2xl bg-[#FFFDF9] border border-[#D4AF37]/50 shadow-xs">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#8C1D24]" />
                <span className="font-serif italic text-xs sm:text-sm text-[#231C18]">
                  Personal Pass:{" "}
                  <code className="font-mono font-bold text-[#8C1D24] bg-[#FAF5EB] px-2 py-0.5 rounded border border-[#D4AF37]/40">
                    {token}
                  </code>
                </span>
              </div>
              <button
                type="button"
                onClick={handleClearToken}
                className="inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#8C6B1C] hover:text-[#8C1D24] hover:underline cursor-pointer ml-auto"
              >
                <RefreshCcw className="w-3 h-3" />
                <span>Switch Guest</span>
              </button>
            </div>

            <PersonalizedRSVPSection token={token} />
          </div>
        ) : !isExpanded ? (
          /* MINIMIZED RSVP STRIP — Casual visitors scrolling past don't see the full form */
          <div className="max-w-3xl mx-auto">
            <div className="rounded-3xl bg-white/95 dark:bg-darkSurface/95 border border-[#D4AF37]/40 dark:border-white/10 px-5 py-5 sm:px-8 sm:py-6 shadow-[0_10px_30px_rgba(140,107,28,0.08)] flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
              <div className="flex flex-col sm:flex-row items-center gap-3.5">
                <div className="w-11 h-11 rounded-full bg-[#FAF5EB] dark:bg-black/30 border border-[#D4AF37]/50 flex items-center justify-center shrink-0">
                  <Heart className="w-4 h-4 text-[#8C1D24] dark:text-[#F472B6]" />
                </div>
                <div>
                  <div className="flex items-center justify-center sm:justify-start gap-2">
                    <h2 className="font-serif text-2xl sm:text-3xl italic text-[#231C18] dark:text-white leading-none">
                      RSVP
                    </h2>
                    <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#8C6B1C] dark:text-[#D4AF37]">
                      &bull; Optional
                    </span>
                  </div>
                  <p className="font-serif italic text-xs sm:text-sm text-[#5A4D43] dark:text-stone-400 mt-1">
                    Planning to attend? Confirm your RSVP or check your invitation status.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2.5 shrink-0 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => {
                    setMode("request");
                    setIsExpanded(true);
                  }}
                  className="flex-1 sm:flex-none px-5 py-2.5 rounded-full bg-gradient-to-r from-[#8C1D24] to-[#750D14] hover:opacity-95 text-white text-xs font-bold uppercase tracking-wider shadow-sm transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Confirm RSVP</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("signin");
                    setIsExpanded(true);
                  }}
                  className="flex-1 sm:flex-none px-4 py-2.5 rounded-full border border-[#D4AF37]/60 bg-[#FAF5EB]/80 dark:bg-black/30 hover:bg-white text-[#5A4D43] dark:text-stone-200 text-xs font-bold transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <KeyRound className="w-3.5 h-3.5 text-[#8C1D24] dark:text-[#FBBF24]" />
                  <span>Check Status</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="max-w-xl mx-auto">
            {/* Section Header when Expanded */}
            <div className="mb-6 space-y-2 text-center md:mb-8 relative">
              <Heart className="text-[#8C1D24] dark:text-accent mx-auto mb-1.5 h-5 w-5 animate-pulse" />
              <h2 className="font-serif text-4xl tracking-tight text-[#231C18] italic md:text-5xl dark:text-white">
                RSVP
              </h2>
              <p className="tracking-luxury text-[10px] font-bold text-[#8C6B1C] uppercase md:text-[11px] dark:text-slate-400">
                Confirm Your Attendance &amp; Receive Official Invitation Confirmation
              </p>
            </div>

            <div className="rounded-3xl sm:rounded-4xl p-5 sm:p-8 bg-white/95 dark:bg-darkSurface/95 border border-[#D4AF37]/40 dark:border-white/10 shadow-[0_16px_45px_rgba(140,107,28,0.1)] relative overflow-hidden">
              <div className="flex items-center justify-between mb-4">
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#8C6B1C] dark:text-[#D4AF37]">
                  Guest Portal
                </span>
                <button
                  type="button"
                  onClick={() => setIsExpanded(false)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold text-[#5A4D43] dark:text-stone-300 hover:text-[#8C1D24] hover:bg-[#FAF5EB] dark:hover:bg-white/10 border border-[#D4AF37]/30 transition-colors cursor-pointer"
                >
                  <ChevronUp className="w-3.5 h-3.5" />
                  <span>Minimize</span>
                </button>
              </div>

              {/* Top Mode Switcher: Submit RSVP Request vs Guest Sign In / Status */}
              <div className="flex p-1 rounded-2xl bg-[#FAF5EB] dark:bg-black/30 border border-[#D4AF37]/30 mb-6">
                <button
                  type="button"
                  onClick={() => {
                    setMode("request");
                    setLookupError("");
                  }}
                  className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                    mode === "request"
                      ? "bg-gradient-to-r from-[#8C1D24] to-[#750D14] text-white shadow-sm"
                      : "text-[#5A4D43] dark:text-stone-300 hover:text-[#8C1D24]"
                  }`}
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Confirm RSVP</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("signin");
                    setRequestError("");
                  }}
                  className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                    mode === "signin"
                      ? "bg-gradient-to-r from-[#8C1D24] to-[#750D14] text-white shadow-sm"
                      : "text-[#5A4D43] dark:text-stone-300 hover:text-[#8C1D24]"
                  }`}
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Guest Sign In / Status</span>
                </button>
              </div>

              {/* MODE 1: REQUEST RSVP (Notifies Admin -> Admin Approves -> Emails Guest) */}
              {mode === "request" && (
                <>
                  {submittedRequest ? (
                    <div className="text-center space-y-5 py-4 opacity-100 transition-opacity duration-200">
                      <div className="w-16 h-16 mx-auto rounded-full bg-amber-50 border border-amber-300 flex items-center justify-center text-amber-600">
                        <Clock className="w-8 h-8" />
                      </div>

                      <div className="space-y-2">
                        <span className="inline-block px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold uppercase tracking-wider">
                          Sent to Hosts &bull; Awaiting Confirmation
                        </span>
                        <h3 className="font-serif text-2xl sm:text-3xl font-bold text-[#231C18] dark:text-white">
                          Thank You, {submittedRequest.name}!
                        </h3>
                        <p className="font-serif italic text-sm text-[#5A4D43] dark:text-stone-300 max-w-md mx-auto leading-relaxed">
                          We have notified the wedding hosts about your RSVP request. As soon as your invite is accepted, an official confirmation email will be sent to{" "}
                          <strong className="text-[#8C1D24] dark:text-[#FBBF24]">{submittedRequest.email}</strong>.
                        </p>
                      </div>

                      <div className="p-4 rounded-2xl bg-[#FAF5EB] dark:bg-black/30 border border-[#D4AF37]/30 text-left space-y-2">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#8C6B1C]">
                          Requested Celebrations:
                        </p>
                        <ul className="space-y-1.5 text-xs text-[#231C18] dark:text-stone-200 font-medium">
                          {submittedRequest.requested_events.map((ev) => (
                            <li key={ev} className="flex items-center gap-2">
                              <Calendar className="w-3.5 h-3.5 text-[#8C1D24]" />
                              <span>{formatEventLabel(ev)}</span>
                            </li>
                          ))}
                        </ul>
                        {submittedRequest.token && (
                          <div className="pt-2 border-t border-[#D4AF37]/20 flex items-center justify-between text-xs">
                            <span className="text-stone-500">Reference Code:</span>
                            <code className="font-mono font-bold text-[#8C1D24] bg-white px-2 py-0.5 rounded border border-[#D4AF37]/40">
                              {submittedRequest.token}
                            </code>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                        <button
                          type="button"
                          onClick={() => {
                            setIdentifierInput(submittedRequest.email);
                            setMode("signin");
                          }}
                          className="px-5 py-2.5 rounded-full bg-gradient-to-r from-[#8C1D24] to-[#750D14] text-white text-xs font-bold uppercase tracking-wider shadow-sm hover:opacity-95 cursor-pointer"
                        >
                          Check Status Now
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSubmittedRequest(null);
                            setGuestName("");
                            setEmail("");
                            setPhone("");
                            setMessage("");
                          }}
                          className="px-4 py-2.5 rounded-full border border-[#D4AF37]/50 text-xs font-semibold text-[#5A4D43] hover:bg-[#FAF5EB] cursor-pointer"
                        >
                          Submit Another
                        </button>
                      </div>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmitRequest} className="space-y-4 text-left">
                      <div className="text-center pb-2">
                        <h3 className="font-serif text-2xl sm:text-3xl font-light text-[#191410] dark:text-white">
                          Request Invitation Confirmation
                        </h3>
                        <p className="font-serif italic text-xs sm:text-sm text-stone-500 dark:text-stone-400 mt-1">
                          Enter your details below. Our host team will review and email your official ceremony pass.
                        </p>
                      </div>

                      {requestError && (
                        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-2.5 text-xs font-semibold text-red-700">
                          {requestError}
                        </div>
                      )}

                      <div>
                        <label className="block text-[10.5px] font-bold uppercase tracking-wider text-[#8C6B1C] mb-1">
                          Full Name / Family Name *
                        </label>
                        <input
                          type="text"
                          required
                          value={guestName}
                          onChange={(e) => setGuestName(e.target.value)}
                          placeholder="e.g. Rohan & Priya Sharma"
                          className="w-full rounded-xl border border-[#D4AF37]/40 bg-[#FAF5EB]/40 dark:bg-black/25 px-4 py-3 text-sm text-[#231C18] dark:text-white outline-none focus:border-[#8C1D24] focus:bg-white transition"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                          <label className="block text-[10.5px] font-bold uppercase tracking-wider text-[#8C6B1C] mb-1">
                            Registered Email *
                          </label>
                          <div className="relative">
                            <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                            <input
                              type="email"
                              required
                              value={email}
                              onChange={(e) => setEmail(e.target.value)}
                              placeholder="you@example.com"
                              className="w-full rounded-xl border border-[#D4AF37]/40 bg-[#FAF5EB]/40 dark:bg-black/25 pl-10 pr-3 py-3 text-sm text-[#231C18] dark:text-white outline-none focus:border-[#8C1D24] focus:bg-white transition"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-[10.5px] font-bold uppercase tracking-wider text-[#8C6B1C] mb-1">
                            Phone / WhatsApp
                          </label>
                          <div className="relative">
                            <Phone className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                            <input
                              type="tel"
                              value={phone}
                              onChange={(e) => setPhone(e.target.value)}
                              placeholder="+91 98..."
                              className="w-full rounded-xl border border-[#D4AF37]/40 bg-[#FAF5EB]/40 dark:bg-black/25 pl-10 pr-3 py-3 text-sm text-[#231C18] dark:text-white outline-none focus:border-[#8C1D24] focus:bg-white transition"
                            />
                          </div>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[10.5px] font-bold uppercase tracking-wider text-[#8C6B1C] mb-1">
                          Number of Guests
                        </label>
                        <div className="relative">
                          <Users className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <select
                            value={guestCount}
                            onChange={(e) => setGuestCount(Number(e.target.value))}
                            className="w-full rounded-xl border border-[#D4AF37]/40 bg-[#FAF5EB]/40 dark:bg-black/25 pl-10 pr-4 py-3 text-sm text-[#231C18] dark:text-white outline-none focus:border-[#8C1D24] focus:bg-white transition"
                          >
                            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                              <option key={num} value={num}>
                                {num} {num === 1 ? "Guest" : "Guests"}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[10.5px] font-bold uppercase tracking-wider text-[#8C6B1C] mb-1.5">
                          Select Celebrations You Plan to Attend *
                        </label>
                        <div className="grid grid-cols-1 gap-2">
                          {CEREMONY_OPTIONS.map((ev) => {
                            const checked = selectedEvents.includes(ev.id);
                            return (
                              <button
                                key={ev.id}
                                type="button"
                                onClick={() => toggleEvent(ev.id)}
                                className={`flex items-center justify-between p-3 rounded-xl border text-left transition cursor-pointer ${
                                  checked
                                    ? "border-[#8C1D24] bg-rose-50/50 dark:bg-rose-950/20 text-[#231C18] dark:text-white shadow-2xs"
                                    : "border-[#D4AF37]/30 bg-[#FAF5EB]/30 dark:bg-black/15 text-stone-500"
                                }`}
                              >
                                <div className="flex items-center gap-2.5">
                                  <span className="text-base">{ev.icon}</span>
                                  <div>
                                    <p className="text-xs font-bold">{ev.label} Ceremony</p>
                                    <p className="text-[11px] opacity-75">{ev.sub}</p>
                                  </div>
                                </div>
                                <div
                                  className={`w-5 h-5 rounded-full flex items-center justify-center border ${
                                    checked
                                      ? "bg-[#8C1D24] border-[#8C1D24] text-white"
                                      : "border-stone-300 bg-white"
                                  }`}
                                >
                                  {checked && <CheckCircle2 className="w-3.5 h-3.5" />}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <label className="block text-[10.5px] font-bold uppercase tracking-wider text-[#8C6B1C] mb-1">
                          Message / Note for the Hosts (Optional)
                        </label>
                        <textarea
                          rows={2}
                          value={message}
                          onChange={(e) => setMessage(e.target.value)}
                          placeholder="Share warm wishes or arrival details..."
                          className="w-full rounded-xl border border-[#D4AF37]/40 bg-[#FAF5EB]/40 dark:bg-black/25 p-3 text-sm text-[#231C18] dark:text-white outline-none focus:border-[#8C1D24] focus:bg-white transition resize-none"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-[#8C1D24] via-[#A8232B] to-[#750D14] hover:from-[#750D14] hover:to-[#8C1D24] text-white text-xs sm:text-sm font-bold uppercase tracking-widest shadow-md hover:shadow-lg transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer active:scale-98"
                      >
                        {isSubmitting ? (
                          <span>Sending Request...</span>
                        ) : (
                          <>
                            <span>Confirm RSVP &amp; Notify Host</span>
                            <ArrowRight className="w-4 h-4 text-[#FFE082]" />
                          </>
                        )}
                      </button>
                    </form>
                  )}
                </>
              )}

              {/* MODE 2: GUEST SIGN IN / LOOKUP BY EMAIL OR CODE */}
              {mode === "signin" && (
                <div className="space-y-5 text-center py-2">
                  <div className="space-y-1.5">
                    <h3 className="font-serif text-2xl sm:text-3xl font-light text-[#191410] dark:text-white">
                      Check Invitation Status
                    </h3>
                    <p className="font-serif italic text-xs sm:text-sm text-stone-500 dark:text-stone-400">
                      Enter your registered email address or invitation code to view your approval status.
                    </p>
                  </div>

                  <form onSubmit={handleSignInLookup} className="space-y-3">
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        required
                        autoFocus
                        placeholder="Email (you@example.com) or Invite Code"
                        value={identifierInput}
                        onChange={(e) => setIdentifierInput(e.target.value)}
                        className="flex-1 px-4 py-3 rounded-xl border border-[#D4AF37]/50 bg-[#FAF5EB]/50 dark:bg-black/30 text-sm text-[#231C18] dark:text-white outline-none focus:border-[#8C1D24] focus:bg-white"
                      />
                      <button
                        type="submit"
                        disabled={isLookingUp}
                        className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#8C1D24] to-[#750D14] hover:opacity-95 text-white text-xs font-bold uppercase tracking-wider shadow-md flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <span>{isLookingUp ? "Checking..." : "Sign In"}</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </form>

                  {lookupError && (
                    <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700 font-medium text-left">
                      {lookupError}
                    </div>
                  )}

                  {lookupResult && lookupResult.found && (
                    <div className="rounded-2xl border border-[#D4AF37]/50 bg-[#FAF5EB]/70 dark:bg-black/30 p-5 text-left space-y-4 opacity-100 transition-opacity duration-200">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D4AF37]/25 pb-3">
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#8C6B1C]">
                            Guest Profile
                          </p>
                          <h4 className="font-serif text-xl font-bold text-[#231C18] dark:text-white">
                            {lookupResult.name}
                          </h4>
                          {lookupResult.email && (
                            <p className="text-xs text-stone-500">{lookupResult.email}</p>
                          )}
                        </div>

                        {lookupResult.approval_status === "APPROVED" ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold uppercase tracking-wider">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Accepted
                          </span>
                        ) : lookupResult.approval_status === "DECLINED" ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-100 text-rose-800 text-[11px] font-bold uppercase tracking-wider">
                            <XCircle className="w-3.5 h-3.5" /> Unavailable
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-[11px] font-bold uppercase tracking-wider">
                            <Clock className="w-3.5 h-3.5" /> Pending Host Approval
                          </span>
                        )}
                      </div>

                      {lookupResult.approval_status === "APPROVED" ? (
                        <div className="space-y-3">
                          <p className="text-xs text-emerald-900 dark:text-emerald-300 font-medium">
                            {lookupResult.email ? (
                              <>
                                Your invitation has been accepted! Official confirmation has been emailed to{" "}
                                <strong>{lookupResult.email}</strong> for:
                              </>
                            ) : (
                              <>Your invitation has been accepted! You are cordially invited to attend:</>
                            )}
                          </p>
                          <ul className="space-y-1.5 text-xs font-semibold text-[#231C18] dark:text-stone-200">
                            {(lookupResult.approved_events || lookupResult.requested_events || ["WEDDING"]).map(
                              (ev) => (
                                <li
                                  key={ev}
                                  className="flex items-center gap-2 bg-white/80 dark:bg-white/5 px-3 py-2 rounded-xl border border-emerald-200/70"
                                >
                                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                                  <span>{formatEventLabel(ev)}</span>
                                </li>
                              )
                            )}
                          </ul>
                          {lookupResult.token && (
                            <button
                              type="button"
                              onClick={() => {
                                setToken(lookupResult.token!);
                                window.history.pushState({}, "", `/rsvp/${lookupResult.token}`);
                                window.dispatchEvent(new Event("popstate"));
                              }}
                              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold uppercase tracking-wider shadow-xs cursor-pointer transition"
                            >
                              Open Official Invitation Pass
                            </button>
                          )}
                        </div>
                      ) : lookupResult.approval_status === "PENDING_APPROVAL" ? (
                        <div className="space-y-2 text-xs text-stone-600 dark:text-stone-300">
                          <p>
                            Our hosts have received your request. Once accepted, you&apos;ll receive a confirmation email on{" "}
                            <strong>{lookupResult.email}</strong>.
                          </p>
                          {lookupResult.requested_events && lookupResult.requested_events.length > 0 && (
                            <p className="text-[11px] text-[#8C6B1C] font-semibold">
                              Requested Days: {lookupResult.requested_events.join(", ")}
                            </p>
                          )}
                        </div>
                      ) : null}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default RSVPForm;
