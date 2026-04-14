import React, { useEffect, useState } from "react";
import OffersBoard from "../Components/ptm/OffersBoard";
import OfferDrawer from "../Components/ptm/OfferDrawer";
import OfferDetails from "../Components/ptm/OfferDetails";
import {
  fetchAdminOffers,
  createAdminOffer,
  updateAdminOffer,
} from "../Components/support/settings.store";

const COLORS = {
  text: "#E6E8F0",
  text2: "#A3A7B7",
  card: "#161821",
  ring: "rgba(110,86,207,0.25)",
  gold: "#D4AF37",
  purple: "#6E56CF",
};

const DealsPartnersPage = () => {
  const [offers, setOffers] = useState([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [active, setActive] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const [sync, setSync] = useState({
    status: "Idle",
    lastSync: "-",
    logs: [],
  });

  const loadOffers = async () => {
    try {
      setLoading(true);
      setError("");
      const rows = await fetchAdminOffers();
      setOffers(Array.isArray(rows) ? rows : []);
      setSync((prev) => ({
        ...prev,
        lastSync: new Date().toISOString().replace("T", " ").slice(0, 16),
        logs: [
          {
            ts: new Date().toISOString().replace("T", " ").slice(0, 16),
            msg: `Fetched ${Array.isArray(rows) ? rows.length : 0} offers.`,
          },
          ...prev.logs,
        ].slice(0, 10),
      }));
    } catch (err) {
      setError(err.message || "Failed to load offers");
      setOffers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOffers();
  }, []);

  const onCreate = () => {
    if (isSaving) return;
    setEditing(null);
    setDrawerOpen(true);
  };

  const onEdit = (offer) => {
    if (isSaving) return;
    setEditing(offer);
    setDrawerOpen(true);
  };

  const onSelect = (offer) => setActive(offer);

  const upsert = async (record) => {
    if (isSaving) return;

    try {
      setIsSaving(true);

      let saved;
      if (editing?.id) {
        saved = await updateAdminOffer(editing.id, record);
        setOffers((prev) =>
          prev.map((o) => (o.id === editing.id ? saved : o))
        );
      } else {
        saved = await createAdminOffer(record);
        setOffers((prev) => [saved, ...prev]);
      }

      setDrawerOpen(false);
      setEditing(null);
    } catch (err) {
      alert(err.message || "Failed to save offer");
    } finally {
      setIsSaving(false);
    }
  };

  const onExport = (rows) => {
    const headers = [
      "ID",
      "Title",
      "Brand",
      "Category",
      "Tiers",
      "Status",
      "CodeType",
      "CodeValue",
      "PerUserLimit",
      "TotalLimit",
      "ValidFrom",
      "ValidTo",
      "Cities",
      "TotalRedemptions",
    ];

    const source = rows?.length ? rows : offers;
    const lines = source.map((o) => [
      o.id,
      o.title,
      o.brand,
      o.category,
      (o.tiers || []).join("|"),
      o.status,
      o.codeType,
      o.codeValue,
      o.perUserLimit,
      o.totalLimit,
      o.validFrom,
      o.validTo,
      (o.geo?.cities || [])
        .map((c) => `${c.name || ""}${c.radiusKm ? ` (${c.radiusKm}km)` : ""}`)
        .join("; "),
      o.redemptions?.total || 0,
    ]);

    const csv = [headers, ...lines]
      .map((r) =>
        r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")
      )
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ptm_offers_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const setStatus = async (id, status) => {
    try {
      const current = offers.find((o) => o.id === id);
      if (!current) return;

      const saved = await updateAdminOffer(id, {
        ...current,
        status,
        isActive: status === "Active",
      });

      setOffers((prev) => prev.map((o) => (o.id === id ? saved : o)));

      if (active?.id === id) {
        setActive(saved);
      }
    } catch (err) {
      alert(err.message || "Failed to update offer status");
    }
  };

  const simulateSync = async () => {
    setSync((s) => ({ ...s, status: "Syncing..." }));
    await loadOffers();
    setSync((s) => ({
      ...s,
      status: "Idle",
      lastSync: new Date().toISOString().replace("T", " ").slice(0, 16),
      logs: [
        {
          ts: new Date().toISOString().replace("T", " ").slice(0, 16),
          msg: "Synced successfully from discounts admin offers endpoint.",
        },
        ...s.logs,
      ].slice(0, 10),
    }));
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1
          className="text-xl md:text-2xl font-semibold"
          style={{ color: COLORS.text }}
        >
          Deals & Partners (PTM)
        </h1>

        <div className="flex items-center gap-2">
          <div
            className="rounded-xl px-3 py-2 text-xs"
            style={{
              backgroundColor: "#12131A",
              border: `1px solid ${COLORS.ring}`,
              color: COLORS.text2,
            }}
          >
            PTM: <span className="font-semibold">{sync.status}</span> • Last:{" "}
            {sync.lastSync}
          </div>

          <button
            className="px-3 py-2 rounded-xl text-sm font-medium"
            style={{
              background: `linear-gradient(90deg, ${COLORS.gold}, ${COLORS.purple})`,
              color: "#0B0B0F",
            }}
            onClick={simulateSync}
          >
            Sync Now
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-sm" style={{ color: COLORS.text2 }}>
          Loading offers...
        </div>
      ) : (
        <OffersBoard
          data={offers}
          onCreate={onCreate}
          onEdit={onEdit}
          onSelect={onSelect}
          onExport={onExport}
        />
      )}

      <OfferDrawer
        open={drawerOpen}
        initial={editing}
        onClose={() => {
          if (isSaving) return;
          setDrawerOpen(false);
        }}
        onSave={upsert}
        isSaving={isSaving}
      />

      <OfferDetails
        item={active}
        onClose={() => setActive(null)}
        onEdit={() => {
          setEditing(active);
          setActive(null);
          setDrawerOpen(true);
        }}
        onSetStatus={setStatus}
        onExportOne={() => onExport(active ? [active] : [])}
        sync={sync}
      />
    </div>
  );
};

export default DealsPartnersPage;