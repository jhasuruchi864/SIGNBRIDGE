"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Copy,
  MapPin,
  MessageSquare,
  PhoneCall,
  PlusCircle,
  Shield,
  Trash2,
  Users,
} from "lucide-react";
import { apiFetch } from "@/lib/api";

interface ContactItem {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  relationship_label: string;
  is_primary: boolean;
}

interface EmergencyRequestItem {
  id: string;
  emergency_type: string;
  description: string;
  status: string;
  location_shared: boolean;
  latitude: number | null;
  longitude: number | null;
  delivery_notice: string | null;
  created_at: string;
}

interface TemplateItem {
  id: string;
  language: string;
  title: string;
  message: string;
}

const EMERGENCY_TYPES = [
  "Medical emergency",
  "Accident",
  "Personal safety",
  "Travel assistance",
  "Communication assistance",
  "Other emergency",
] as const;

export default function EmergencyDashboardPage() {
  const router = useRouter();
  const [contacts, setContacts] = useState<ContactItem[]>([]);
  const [requests, setRequests] = useState<EmergencyRequestItem[]>([]);
  const [templates, setTemplates] = useState<TemplateItem[]>([]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // SOS workflow
  const [sosOpen, setSosOpen] = useState(false);
  const [emergencyType, setEmergencyType] =
    useState<(typeof EMERGENCY_TYPES)[number]>("Communication assistance");
  const [description, setDescription] = useState("");
  const [shareLocation, setShareLocation] = useState(false);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [pendingDraft, setPendingDraft] = useState<EmergencyRequestItem | null>(
    null
  );

  // Add contact form
  const [cName, setCName] = useState("");
  const [cPhone, setCPhone] = useState("");
  const [cRel, setCRel] = useState("");

  useEffect(() => {
    Promise.all([
      apiFetch<ContactItem[]>("/api/emergency/contacts"),
      apiFetch<EmergencyRequestItem[]>("/api/emergency/requests"),
      apiFetch<TemplateItem[]>("/api/emergency/templates"),
    ] as const)
      .then(([c, r, t]) => {
        setContacts(c);
        setRequests(r);
        setTemplates(t);
      })
      .catch(() => router.push("/login"));
  }, [router]);

  const requestLocation = () => {
    setErrorMsg(null);
    if (!navigator.geolocation) {
      setErrorMsg("Geolocation is not supported by your browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setShareLocation(true);
      },
      () => {
        setErrorMsg("Location permission denied or unavailable.");
        setShareLocation(false);
      }
    );
  };

  const createDraft = async () => {
    setErrorMsg(null);
    const draft = await apiFetch<EmergencyRequestItem>("/api/emergency/requests", {
      method: "POST",
      body: JSON.stringify({
        emergency_type: emergencyType,
        description,
        location_shared: shareLocation && coords !== null,
        latitude: coords?.lat ?? null,
        longitude: coords?.lng ?? null,
        location_accuracy_note: coords ? "Browser geolocation (approximate)" : null,
        contact_ids: contacts.map((c) => c.id),
      }),
    });
    setPendingDraft(draft);
  };

  const confirmSOS = async () => {
    if (!pendingDraft) return;
    const confirmed = await apiFetch<EmergencyRequestItem>(
      `/api/emergency/requests/${pendingDraft.id}/confirm`,
      { method: "POST" }
    );
    setRequests((prev) => [confirmed, ...prev]);
    setPendingDraft(null);
    setSosOpen(false);
    setDescription("");
    setStatusMsg(
      confirmed.delivery_notice ?? "Emergency request submitted."
    );
  };

  const cancelRequest = async (id: string) => {
    const updated = await apiFetch<EmergencyRequestItem>(
      `/api/emergency/requests/${id}/cancel`,
      { method: "POST" }
    );
    setRequests((prev) => prev.map((r) => (r.id === id ? updated : r)));
    setPendingDraft(null);
    setSosOpen(false);
  };

  const addContact = async (e: FormEvent) => {
    e.preventDefault();
    const created = await apiFetch<ContactItem>("/api/emergency/contacts", {
      method: "POST",
      body: JSON.stringify({
        name: cName,
        phone: cPhone,
        relationship_label: cRel,
        is_primary: contacts.length === 0,
      }),
    });
    setContacts((prev) => [...prev, created]);
    setCName("");
    setCPhone("");
    setCRel("");
    setStatusMsg("Trusted contact added.");
  };

  const removeContact = async (id: string) => {
    await apiFetch(`/api/emergency/contacts/${id}`, { method: "DELETE" });
    setContacts((prev) => prev.filter((c) => c.id !== id));
  };

  const copyTemplate = async (msg: string) => {
    await navigator.clipboard.writeText(msg);
    setStatusMsg("Emergency message copied.");
  };

  return (
    <div id="main-content" className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-medium text-muted-foreground hover:bg-primary/10 hover:text-primary"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Dashboard</span>
            </Link>
            <h1 className="text-lg font-bold sm:text-xl">Emergency Assistance</h1>
          </div>

          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Shield className="h-4 w-4 text-primary" />
            <span>Trusted-Contact Alert System</span>
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {errorMsg && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
          >
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {statusMsg && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{statusMsg}</span>
          </div>
        )}

        {/* SOS Action Banner */}
        <section className="rounded-3xl border border-border bg-card p-6 shadow-sm flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h2 className="text-xl font-bold">Need Immediate Assistance?</h2>
            <p className="text-sm text-muted-foreground">
              Alerts your configured SignBridge trusted contacts. Note: This does not replace calling official emergency services (112).
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSosOpen(true)}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-red-600 px-7 py-4 text-base font-bold text-white shadow-sm hover:bg-red-700"
          >
            <PhoneCall className="h-5 w-5" aria-hidden="true" />
            <span>SOS Alert</span>
          </button>
        </section>

        {/* Explicit SOS Confirmation Flow */}
        {sosOpen && (
          <section
            aria-label="SOS Confirmation"
            className="rounded-3xl border-2 border-red-300 bg-card p-6 shadow-md space-y-4"
          >
            <h3 className="text-lg font-bold text-red-700">
              Confirm Emergency Request
            </h3>

            {!pendingDraft ? (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="sos-type" className="block text-sm font-medium">
                      Emergency Type
                    </label>
                    <select
                      id="sos-type"
                      value={emergencyType}
                      onChange={(e) =>
                        setEmergencyType(
                          e.target.value as (typeof EMERGENCY_TYPES)[number]
                        )
                      }
                      className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                    >
                      {EMERGENCY_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium">
                      Location Sharing (Optional)
                    </label>
                    <button
                      type="button"
                      onClick={requestLocation}
                      className="mt-1 inline-flex items-center gap-2 rounded-xl border border-border bg-background px-3.5 py-2 text-sm"
                    >
                      <MapPin className="h-4 w-4 text-primary" />
                      <span>
                        {coords
                          ? `Shared (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)})`
                          : "Share Current Location"}
                      </span>
                    </button>
                  </div>
                </div>

                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Short description (optional)..."
                  className="w-full rounded-xl border border-border bg-background p-3 text-sm"
                />

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={createDraft}
                    className="rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white"
                  >
                    Review &amp; Continue
                  </button>
                  <button
                    type="button"
                    onClick={() => setSosOpen(false)}
                    className="rounded-xl border border-border px-4 py-2.5 text-sm font-medium"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3 text-sm">
                <p>
                  <strong>Sharing:</strong> {pendingDraft.emergency_type} •{" "}
                  {pendingDraft.location_shared ? "Location included" : "No location"} •{" "}
                  {contacts.length} trusted contact(s)
                </p>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={confirmSOS}
                    className="rounded-xl bg-red-600 px-5 py-2.5 font-semibold text-white"
                  >
                    Confirm &amp; Send SOS
                  </button>
                  <button
                    type="button"
                    onClick={() => cancelRequest(pendingDraft.id)}
                    className="rounded-xl border border-border px-4 py-2.5 font-medium"
                  >
                    Cancel Request
                  </button>
                </div>
              </div>
            )}
          </section>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Trusted Contacts */}
          <section className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" />
              <h2 className="text-lg font-bold">Trusted Emergency Contacts</h2>
            </div>

            <form onSubmit={addContact} className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <input
                type="text"
                required
                value={cName}
                onChange={(e) => setCName(e.target.value)}
                placeholder="Name"
                className="rounded-xl border border-border bg-background px-3 py-2 text-xs"
              />
              <input
                type="text"
                required
                value={cPhone}
                onChange={(e) => setCPhone(e.target.value)}
                placeholder="Phone"
                className="rounded-xl border border-border bg-background px-3 py-2 text-xs"
              />
              <input
                type="text"
                required
                value={cRel}
                onChange={(e) => setCRel(e.target.value)}
                placeholder="Relationship"
                className="rounded-xl border border-border bg-background px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="sm:col-span-3 inline-flex items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground"
              >
                <PlusCircle className="h-3.5 w-3.5" />
                <span>Add Trusted Contact</span>
              </button>
            </form>

            {contacts.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No trusted contacts added yet.
              </p>
            ) : (
              <ul className="space-y-2">
                {contacts.map((c) => (
                  <li
                    key={c.id}
                    className="flex items-center justify-between rounded-2xl bg-background p-3 text-xs"
                  >
                    <div>
                      <p className="font-semibold">
                        {c.name} ({c.relationship_label})
                      </p>
                      <p className="text-muted-foreground">{c.phone}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeContact(c.id)}
                      aria-label="Remove contact"
                      className="text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Emergency Communication Templates */}
          <section className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5 text-primary" />
              <h2 className="text-lg font-bold">Quick Emergency Messages</h2>
            </div>
            <ul className="space-y-2.5 max-h-72 overflow-y-auto">
              {templates.map((t) => (
                <li
                  key={t.id}
                  className="rounded-2xl bg-background p-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-primary">{t.title}</span>
                    <button
                      type="button"
                      onClick={() => copyTemplate(t.message)}
                      className="inline-flex items-center gap-1 hover:text-primary"
                    >
                      <Copy className="h-3 w-3" />
                      <span>Copy</span>
                    </button>
                  </div>
                  <p className="text-foreground">{t.message}</p>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* Recent Requests */}
        <section className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-3">
          <h2 className="text-lg font-bold">Recent Emergency Requests</h2>
          {requests.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No emergency requests recorded.
            </p>
          ) : (
            <ul className="space-y-2">
              {requests.map((r) => (
                <li
                  key={r.id}
                  className="flex items-center justify-between rounded-2xl bg-background p-3.5 text-sm"
                >
                  <div>
                    <p className="font-semibold">{r.emergency_type}</p>
                    <p className="text-xs text-muted-foreground">
                      Status: {r.status} &bull;{" "}
                      {new Date(r.created_at).toLocaleString()}
                    </p>
                  </div>
                  {r.status === "Pending Confirmation" && (
                    <button
                      type="button"
                      onClick={() => cancelRequest(r.id)}
                      className="rounded-xl border border-border px-3 py-1 text-xs text-red-600"
                    >
                      Cancel
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
