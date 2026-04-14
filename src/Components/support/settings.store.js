import axios from "axios";

const API_BASE =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:4000/api";

const getAuthConfig = () => {
  const token = localStorage.getItem("token");

  return {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    withCredentials: true,
  };
};


const mapFounderItem = (item, index = 0) => ({
  id: item?._id || `founder_${index}`,
  name: item?.name || "",
  slug: item?.slug || "",
  title: item?.title || "",
  industry: item?.industry || "",
  bio: item?.bio || "",
  expertise: Array.isArray(item?.expertise) ? item.expertise : [],
  avatarUrl: item?.avatarUrl || "",
  heroImageUrl: item?.heroImageUrl || "",
  isActive: !!item?.isActive,
  handles: {
    ig: item?.socials?.instagram || "",
    x: item?.socials?.x || item?.socials?.twitter || "",
    youtube: item?.socials?.youtube || "",
    facebook: item?.socials?.facebook || "",
    tiktok: item?.socials?.tiktok || "",
    website: item?.socials?.website || "",
  },
  raw: item,
});

const buildFounderPayload = (founder) => ({
  name: founder?.name?.trim() || "",
  slug: founder?.slug?.trim() || "",
  title: founder?.title?.trim() || "",
  industry: founder?.industry?.trim() || "",
  bio: founder?.bio?.trim() || "",
  expertise: Array.isArray(founder?.expertise) ? founder.expertise : [],
  socials: {
    instagram: founder?.handles?.ig?.trim() || "",
    x: founder?.handles?.x?.trim() || "",
    youtube: founder?.handles?.youtube?.trim() || "",
    facebook: founder?.handles?.facebook?.trim() || "",
    tiktok: founder?.handles?.tiktok?.trim() || "",
    website: founder?.handles?.website?.trim() || "",
  },
  isActive: founder?.isActive ?? true,
});


//------------------------founders------------------------
//-----------------------------------------------------


export async function fetchAdminFounders() {
  try {
    const response = await axios.get(
      `${API_BASE}/coaching/admin/founders`,
      getAuthConfig()
    );

    const payload = response?.data;
    const rows = Array.isArray(payload?.data)
      ? payload.data
      : Array.isArray(payload)
      ? payload
      : [];

    return rows.map((item, index) => mapFounderItem(item, index));
  } catch (error) {
    throw new Error(
      error?.response?.data?.message || "Unable to load founders."
    );
  }
}

export async function createAdminFounder(founder) {
  try {
    const payload = buildFounderPayload(founder);

    const response = await axios.post(
      `${API_BASE}/coaching/admin/founders`,
      payload,
      {
        ...getAuthConfig(),
        headers: {
          ...getAuthConfig().headers,
          "Content-Type": "application/json",
        },
      }
    );

    const item =
      response?.data?.data?.item ||
      response?.data?.data ||
      response?.data?.item ||
      response?.data;

    return mapFounderItem(item);
  } catch (error) {
    throw new Error(
      error?.response?.data?.message || "Unable to create founder."
    );
  }
}

export async function updateAdminFounder(id, founder) {
  try {
    const payload = buildFounderPayload(founder);

    const response = await axios.put(
      `${API_BASE}/coaching/admin/founders/${id}`,
      payload,
      {
        ...getAuthConfig(),
        headers: {
          ...getAuthConfig().headers,
          "Content-Type": "application/json",
        },
      }
    );

    const item =
      response?.data?.data?.item ||
      response?.data?.data ||
      response?.data?.item ||
      response?.data;

    return mapFounderItem(item);
  } catch (error) {
    throw new Error(
      error?.response?.data?.message || "Unable to update founder."
    );
  }
}

export async function deleteAdminFounder(id) {
  try {
    await axios.delete(
      `${API_BASE}/coaching/admin/founders/${id}`,
      getAuthConfig()
    );

    return { success: true, id };
  } catch (error) {
    throw new Error(
      error?.response?.data?.message || "Unable to delete founder."
    );
  }
}



//------------------------plans------------------------
//-----------------------------------------------------
export const mapPlanItem = (item, index = 0) => ({
  id: item?._id || item?.id || `plan_${index}`,
  name: item?.name || "",
  key: item?.key || "",
  price: Number(item?.priceMonthly || 0),
  priceMonthly: Number(item?.priceMonthly || 0),
  currency: item?.currency || "USD",
  billingInterval: item?.billingInterval || "month",
  description: item?.description || "",
  features: Array.isArray(item?.benefits) ? item.benefits : [],
  benefits: Array.isArray(item?.benefits) ? item.benefits : [],
  isActive: !!item?.isActive,
  stripePriceId: item?.stripePriceId || "",
  stripeProductId: item?.stripeProductId || "",
  raw: item,
});

export async function fetchAdminPlans() {
  try {
    const response = await axios.get(
      `${API_BASE}/memberships/admin/plans`,
      getAuthConfig()
    );

    const payload = response?.data;
    const rows = Array.isArray(payload?.data)
      ? payload.data
      : Array.isArray(payload?.plans)
      ? payload.plans
      : Array.isArray(payload)
      ? payload
      : [];

    return {
      tiers: rows.map((item, index) => mapPlanItem(item, index)),
    };
  } catch (error) {
    throw new Error(
      error?.response?.data?.message || "Unable to load plans."
    );
  }
}

export async function updateAdminPlan(id, plan) {
  try {
    const response = await axios.put(
      `${API_BASE}/memberships/admin/plans/${id}`,
      {
        name: plan?.name || "",
        priceMonthly: Number(plan?.price || 0),
        benefits: Array.isArray(plan?.features) ? plan.features : [],
      },
      {
        ...getAuthConfig(),
        headers: {
          ...getAuthConfig().headers,
          "Content-Type": "application/json",
        },
      }
    );

    const item =
      response?.data?.data?.item ||
      response?.data?.data ||
      response?.data?.item ||
      response?.data;

    return mapPlanItem(item);
  } catch (error) {
    throw new Error(
      error?.response?.data?.message || "Unable to update plan."
    );
  }
}


//------------------------ Deals & Partners ------------------------
//------------------------------------------------------------------

const normalizeOfferTier = (tier) => {
  if (!tier) return ["Free"];

  const values = Array.isArray(tier) ? tier : [tier];

  return values.map((t) => {
    const value = String(t).toLowerCase();
    if (value === "vip") return "VIP";
    if (value === "paid") return "Paid";
    return "Free";
  });
};

const mapOfferItem = (item, index = 0) => ({
  id: item?._id || `offer_${index}`,
  title: item?.title || "",
  brand: item?.merchantName || "",
  merchantName: item?.merchantName || "",
  category:
    item?.category
      ? item.category.charAt(0).toUpperCase() + item.category.slice(1)
      : "",
  description: item?.description || "",
  terms: item?.terms || "",
  tiers: normalizeOfferTier(item?.accessTier),
  accessTier: item?.accessTier || "free",
  status: item?.isActive ? "Active" : "Paused",
  isActive: !!item?.isActive,
  source: item?.source || "ptm",
  codeType: item?.redemptionType || "code",
  redemptionType: item?.redemptionType || "code",
  codeValue:
    item?.redemptionType === "qr"
      ? item?.qrCode || ""
      : item?.code || "",
  code: item?.code || "",
  qrCode: item?.qrCode || "",
  perUserLimit: Number(item?.perUserLimit || 0),
  totalLimit: Number(item?.totalLimit || 0),
  validFrom: item?.validFrom || "",
  validTo: item?.validTo || "",
  tags: Array.isArray(item?.tags) ? item.tags : [],
  locations: Array.isArray(item?.locations) ? item.locations : [],
  geo: {
    cities: Array.isArray(item?.locations) ? item.locations : [],
    radiusDefaultKm: 50,
  },
  vendor: {
    id: item?.vendorId || "",
    logo: item?.vendorLogo || "",
    contact: item?.vendorContact || "",
    website: item?.vendorWebsite || "",
  },
  redemptions: {
    byCity: item?.redemptionsByCity || {},
    byTier: item?.redemptionsByTier || {},
    total: Number(item?.redemptionsCount || 0),
  },
  createdAt: item?.createdAt
    ? new Date(item.createdAt).toISOString().slice(0, 10)
    : "",
  updatedAt: item?.updatedAt
    ? new Date(item.updatedAt).toISOString().slice(0, 10)
    : "",
  raw: item,
});

const denormalizeTier = (tiers) => {
  if (!tiers) return "free";

  const values = Array.isArray(tiers) ? tiers : [tiers];
  const normalized = values
    .map((t) => String(t).toLowerCase())
    .filter((t) => ["free", "paid", "vip"].includes(t));

  return normalized[0] || "free";
};

const capitalize = (value) => {
  if (!value) return "";
  return String(value)
    .split(/[_-\s]+/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
};



const buildOfferPayload = (offer) => ({
  title: offer?.title?.trim() || "",
  merchantName: offer?.brand?.trim() || offer?.merchantName?.trim() || "",
  category: String(offer?.category || "").toLowerCase(),
  description: offer?.description?.trim() || "",
  terms: offer?.terms?.trim() || "",
  redemptionType: offer?.codeType || offer?.redemptionType || "code",
  code:
    (offer?.codeType || offer?.redemptionType || "code") === "code"
      ? offer?.codeValue?.trim() || offer?.code?.trim() || ""
      : "",
  qrCode:
    (offer?.codeType || offer?.redemptionType || "code") === "qr"
      ? offer?.codeValue?.trim() || offer?.qrCode?.trim() || ""
      : "",
  accessTier: denormalizeTier(offer?.tiers),
  source: offer?.source || "ptm",
  isActive:
    offer?.status === "Active"
      ? true
      : offer?.status === "Paused"
      ? false
      : !!offer?.isActive,
  locations: Array.isArray(offer?.geo?.cities)
    ? offer.geo.cities.map((c) => ({
        name: c?.name || "",
        radiusKm: Number(c?.radiusKm || 0),
      }))
    : [],
  tags: Array.isArray(offer?.tags) ? offer.tags : [],
});

export async function fetchAdminOffers() {
  try {
    const response = await axios.get(
      `${API_BASE}/discounts/admin/offers`,
      getAuthConfig()
    );

    const payload = response?.data;

    const rows = Array.isArray(payload?.data?.items)
      ? payload.data.items
      : Array.isArray(payload?.data)
      ? payload.data
      : Array.isArray(payload?.items)
      ? payload.items
      : Array.isArray(payload)
      ? payload
      : [];

    console.log("discount offers api response:", payload);
    console.log("discount offers parsed rows:", rows);

    return rows.map((item, index) => mapOfferItem(item, index));
  } catch (error) {
    console.error("fetchAdminOffers error:", error?.response?.data || error);
    throw new Error(
      error?.response?.data?.message || "Unable to load offers."
    );
  }
}

export async function createAdminOffer(offer) {
  try {
    const auth = getAuthConfig();
    const payload = buildOfferPayload(offer);

    const response = await axios.post(
      `${API_BASE}/discounts/admin/offers`,
      payload,
      {
        ...auth,
        headers: {
          ...auth.headers,
          "Content-Type": "application/json",
        },
      }
    );

    const item =
      response?.data?.data?.item ||
      response?.data?.data ||
      response?.data?.item ||
      response?.data;

    return mapOfferItem(item);
  } catch (error) {
    throw new Error(
      error?.response?.data?.message || "Unable to create offer."
    );
  }
}

export async function updateAdminOffer(id, offer) {
  try {
    const auth = getAuthConfig();
    const payload = buildOfferPayload(offer);

    const response = await axios.put(
      `${API_BASE}/discounts/admin/offers/${id}`,
      payload,
      {
        ...auth,
        headers: {
          ...auth.headers,
          "Content-Type": "application/json",
        },
      }
    );

    const item =
      response?.data?.data?.item ||
      response?.data?.data ||
      response?.data?.item ||
      response?.data;

    return mapOfferItem(item);
  } catch (error) {
    throw new Error(
      error?.response?.data?.message || "Unable to update offer."
    );
  }
}