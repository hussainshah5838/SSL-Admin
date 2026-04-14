import axios from "axios";

const API_BASE =
  import.meta.env.VITE_API_BASE_URL;

const getAuthConfig = () => {
  const token = localStorage.getItem("token");

  return {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    withCredentials: true,
  };
};

const formatDateTime = (value) => {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString();
};

const normalizeTier = (accessTier) => {
  if (!accessTier) return ["Free"];

  const values = Array.isArray(accessTier) ? accessTier : [accessTier];

  return values.map((t) => {
    const value = String(t).toLowerCase();
    if (value === "vip") return "VIP";
    if (value === "paid") return "Paid";
    return "Free";
  });
};

const denormalizeTier = (tier) => {
  if (!tier) return "free";

  const values = Array.isArray(tier) ? tier : [tier];
  const normalized = values.map((t) => String(t).toLowerCase());

  if (normalized.includes("vip")) return "vip";
  if (normalized.includes("paid")) return "paid";
  return "free";
};

const getEventStatus = (item) => {
  const now = new Date();
  const start = item?.startAt ? new Date(item.startAt) : null;
  const end = item?.endAt ? new Date(item.endAt) : null;

  if (!item?.isPublished) return "Draft";
  if (end && end < now) return "Ended";
  if (start && start > now) return "Upcoming";
  return "Live";
};

const mapEventItem = (item, index = 0) => ({
  id: item?._id || `event_${index}`,
  title: item?.title || "",
  description: item?.description || "",
  location: item?.location || "",
  isOnline: !!item?.isOnline,
  joinLink: item?.joinLink || "",
  startAt: item?.startAt || "",
  endAt: item?.endAt || "",
  startAtLabel: formatDateTime(item?.startAt),
  endAtLabel: formatDateTime(item?.endAt),
  type: item?.type || "business",
  accessTier: item?.accessTier || "free",
  tier: normalizeTier(item?.accessTier),
  capacity: Number(item?.capacity || 0),
  tags: Array.isArray(item?.tags) ? item.tags : [],
  isPublished: !!item?.isPublished,
  status: getEventStatus(item),
  createdBy: item?.createdBy || "",
  createdAt: item?.createdAt || "",
  updatedAt: item?.updatedAt || "",
  raw: item,
});

const buildEventPayload = (record) => ({
  title: record?.title?.trim() || "",
  description: record?.description?.trim() || "",
  location: record?.location?.trim() || "",
  isOnline: !!record?.isOnline,
  joinLink: record?.isOnline ? record?.joinLink?.trim() || "" : "",
  startAt: record?.startAt
    ? new Date(record.startAt).toISOString()
    : record?.startAtRaw
    ? new Date(record.startAtRaw).toISOString()
    : undefined,
  endAt: record?.endAt
    ? new Date(record.endAt).toISOString()
    : record?.endAtRaw
    ? new Date(record.endAtRaw).toISOString()
    : undefined,
  type: record?.type || "business",
  accessTier: denormalizeTier(record?.tier || record?.accessTier),
  capacity: Number(record?.capacity || 0),
  tags: Array.isArray(record?.tags) ? record.tags.filter(Boolean) : [],
  isPublished:
    record?.status === "Published" ||
    record?.status === "Live" ||
    record?.status === "Upcoming" ||
    record?.isPublished === true,
});

export async function fetchAdminEvents(page = 1, limit = 20) {
  try {
    const response = await axios.get(
      `${API_BASE}/events/admin?page=${page}&limit=${limit}`,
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

    const total =
      payload?.data?.total ||
      payload?.total ||
      rows.length;

    return {
      items: rows.map((item, index) => mapEventItem(item, index)),
      total,
      page,
      limit,
    };
  } catch (error) {
    throw new Error(
      error?.response?.data?.message || "Failed to fetch admin events"
    );
  }
}

export async function createAdminEvent(record) {
  try {
    const payload = buildEventPayload(record);
    const auth = getAuthConfig();

    const response = await axios.post(
      `${API_BASE}/events/admin`,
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

    return mapEventItem(item);
  } catch (error) {
    throw new Error(
      error?.response?.data?.message || "Failed to create event"
    );
  }
}

export async function updateAdminEvent(id, record) {
  try {
    const payload = buildEventPayload(record);
    const auth = getAuthConfig();

    const response = await axios.put(
      `${API_BASE}/events/admin/${id}`,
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

    return mapEventItem(item);
  } catch (error) {
    throw new Error(
      error?.response?.data?.message || "Failed to update event"
    );
  }
}