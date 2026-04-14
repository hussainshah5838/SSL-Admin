import axios from "axios";

const API_BASE =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:4000/api";

const getAuthConfig = () => {
  const token = localStorage.getItem("token");

  return {
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    withCredentials: true,
  };
};

const isRemoteUrl = (value) =>
  typeof value === "string" && /^https?:\/\//i.test(value);

const logFormData = (label, formData) => {
  const entries = {};

  for (const [key, value] of formData.entries()) {
    entries[key] = value instanceof File ? value.name : value;
  }

  console.log(label, entries);
};

const logPayload = (label, payload) => {
  console.log(label, payload);
};

const buildContentFormData = (record, { isUpdate = false } = {}) => {
  const formData = new FormData();
  const payload = buildPayload(record);

  const shouldPublishNow =
    record?.status === "Published" && !record?.scheduledAt;

  const thumbnailFile = getRealFile(record?.thumbnailFile);
  const videoFile = getRealFile(record?.videoFile);

  formData.append("title", payload.title);
  formData.append("slug", payload.slug);
  formData.append("type", payload.type);
  formData.append("summary", payload.summary);
  formData.append("body", payload.body);

  const tiers = payload.accessTier;

  appendAccessTiers(formData, tiers);

  formData.append("category", payload.category);
  formData.append(
    "isPublished",
    String(
      isUpdate
        ? record?.status === "Published" ||
            record?.status === "Scheduled" ||
            !!record?.isPublished
        : shouldPublishNow
    )
  );

  if (record?.scheduledAt) {
    formData.append(
      "publishedAt",
      new Date(record.scheduledAt).toISOString()
    );
  }

  if (payload.collection) {
    formData.append("collection", payload.collection);
  }

  if (Array.isArray(payload.tags)) {
    payload.tags.forEach((tag, index) => {
      formData.append(`tags[${index}]`, tag);
    });
  }

  if (thumbnailFile) {
    formData.append("thumbnail", thumbnailFile, thumbnailFile.name);
  } else if (isRemoteUrl(record?.thumbnailUrl)) {
    formData.append("thumbnailUrl", record.thumbnailUrl);
  }

  if (videoFile) {
    formData.append("video", videoFile, videoFile.name);
  } else if (isRemoteUrl(payload.videoUrl)) {
    formData.append("videoUrl", payload.videoUrl);
    formData.append("mediaUrl", payload.videoUrl);
  }

  logFormData("coaching content form data:", formData);

  return formData;
};

const hasFileUploads = (record) =>
  !!(getRealFile(record?.thumbnailFile) || getRealFile(record?.videoFile));

const formatDate = (value) => {
  if (!value) return "-";
  return new Date(value).toLocaleDateString();
};

const formatStatus = (item) => {
  const now = new Date();
  const publishedAt = item?.publishedAt ? new Date(item.publishedAt) : null;

  if (item?.isPublished) return "Published";
  if (publishedAt && publishedAt > now) return "Scheduled";
  return "Draft";
};

const normalizeTier = (accessTier) => {
  if (!accessTier) return ["Free"];

  if (Array.isArray(accessTier)) {
    return accessTier.map((t) =>
      t === "vip" ? "VIP" : t.charAt(0).toUpperCase() + t.slice(1)
    );
  }

  const value = String(accessTier).toLowerCase();

  if (value === "vip") return ["VIP"];
  if (value === "paid") return ["Paid"];
  return ["Free"];
};

const denormalizeTier = (tier) => {
  if (!tier) return ["free"];

  const values = Array.isArray(tier) ? tier : [tier];

  const normalized = values
    .map((t) => String(t).toLowerCase())
    .filter((t) => ["free", "paid", "vip"].includes(t));

  return normalized.length ? Array.from(new Set(normalized)) : ["free"];
};

const mapContentItem = (item, index = 0) => ({
  id: item?._id || String(index),
  founder: item?.founder || item?.createdBy || "-",
  title: item?.title || "Unknown title",
  slug: item?.slug || "",
  videoUrl: item?.videoUrl || "",
  mediaUrl: item?.videoUrl || item?.mediaUrl || "",
  summary: item?.summary || "",
  body: item?.body || "",
  category: item?.category || "Uncategorized",
  type: item?.type || "video",
  tier: normalizeTier(item?.accessTier),
  status: formatStatus(item),
  createdAt: item?.createdAt ? formatDate(item.createdAt) : "-",
  scheduledAt: item?.publishedAt ? formatDate(item.publishedAt) : "",
  publishedAtRaw: item?.publishedAt || null,
  cover:
    item?.thumbnailUrl ||
    item?.coverImage ||
    item?.image ||
    "https://via.placeholder.com/600x300?text=No+Image",
  duration: item?.durationSeconds
    ? Math.round(item.durationSeconds / 60)
    : 0,
  durationSeconds: item?.durationSeconds || 0,
  views: Number(item?.viewsCount || 0),
  watchTime: Number(item?.watchTime || 0),
  listens: Number(item?.listensCount || 0),
  tags: Array.isArray(item?.tags) ? item.tags : [],
  collection: item?.collection || "",
  isPublished: !!item?.isPublished,
  accessTier: Array.isArray(item?.accessTier) ? item.accessTier : ["free"],
  raw: item,
});

const buildPayload = (record) => {
  const isScheduled = !!record?.scheduledAt;

  return {
    title: record?.title?.trim() || "",
    slug: record?.slug?.trim() || "",
    type: record?.type || "video",
    summary: record?.summary?.trim() || "",
    body: record?.body?.trim() || "",
    videoUrl: record?.videoUrl || record?.mediaUrl || "",
    thumbnailUrl: record?.thumbnailUrl || record?.cover || "",
    accessTier: Array.isArray(record?.accessTier)
      ? record.accessTier
      : denormalizeTier(record?.tier),
    category: record?.category || "",
    isPublished: record?.status === "Published" || !!record?.isPublished,
    publishedAt: isScheduled ? new Date(record.scheduledAt).toISOString() : null,
    tags: Array.isArray(record?.tags) ? record.tags : [],
    collection: record?.collection || "",
  };
};

const appendAccessTiers = (formData, tiers) => {
  const normalized = Array.isArray(tiers) ? tiers : [tiers];

  normalized
    .filter(Boolean)
    .forEach((tier, index) => {
      formData.append(`accessTier[${index}]`, String(tier).toLowerCase());
    });
};

// const buildPayload = (record) => {
//   const isScheduled = !!record?.scheduledAt;

//   return {
//     title: record?.title?.trim() || "",
//     slug: record?.slug?.trim() || "",
//     type: record?.type || "video",
//     summary: record?.summary?.trim() || "",
//     videoUrl: record?.videoUrl || record?.mediaUrl || "",
//     thumbnailUrl: record?.thumbnailUrl || record?.cover || "",
//     accessTier: Array.isArray(record?.accessTier)
//   ? record.accessTier
//   : denormalizeTier(record?.tier),
//     category: record?.category || "",
//     isPublished: record?.status === "Published" || !!record?.isPublished,
//     publishedAt: isScheduled ? new Date(record.scheduledAt).toISOString() : null,
//     tags: Array.isArray(record?.tags) ? record.tags : [],
//     collection: record?.collection || "",
//   };
// };

export async function coachingcontent(page = 1, limit = 20) {
  try {
    const res = await axios.get(
      `${API_BASE}/coaching/admin/content?page=${page}&limit=${limit}`,
      getAuthConfig()
    );

    console.log("coaching content api response:", res.data);

    const rows = Array.isArray(res?.data?.data?.items)
      ? res.data.data.items
      : Array.isArray(res?.data?.data)
        ? res.data.data
        : [];

    return rows.map((item, index) => mapContentItem(item, index));
  } catch (error) {
    throw new Error(
      error?.response?.data?.message || "Failed to fetch coaching content"
    );
  }
}

const getRealFile = (value) => {
  if (!value) return null;
  if (value instanceof File) return value;
  if (value?.originFileObj instanceof File) return value.originFileObj;
  if (value?.file instanceof File) return value.file;
  if (value?.raw instanceof File) return value.raw;
  return null;
};

export async function createCoachingContent(record) {
  try {
    const token = localStorage.getItem("token");
    const payload = buildPayload(record);
    const requestData = hasFileUploads(record)
      ? buildContentFormData(record)
      : payload;
    const config = hasFileUploads(record)
      ? {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          withCredentials: true,
        }
      : getAuthConfig();

    if (!hasFileUploads(record)) {
      logPayload("coaching content json payload:", payload);
    }

    const res = await axios.post(
      `${API_BASE}/coaching/admin/content`,
      requestData,
      config
    );
  

    const item =
      res?.data?.data?.item ||
      res?.data?.data ||
      res?.data?.item ||
      res?.data;
        console.log("create coaching content response:", res.data);
    console.log("create coaching content payload.body data:", payload.body);
    return mapContentItem(item);
  } catch (error) {
    throw new Error(
      error?.response?.data?.message || "Failed to create coaching content"
    );
  }
}
export async function updateCoachingContent(id, record) {
  try {
    const token = localStorage.getItem("token");
    const payload = buildPayload(record);
    const requestData = hasFileUploads(record)
      ? buildContentFormData(record, { isUpdate: true })
      : payload;
    const config = hasFileUploads(record)
      ? {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          withCredentials: true,
        }
      : getAuthConfig();

    if (!hasFileUploads(record)) {
      logPayload("coaching content json payload:", payload);
    }

    const res = await axios.put(
      `${API_BASE}/coaching/admin/content/${id}`,
      requestData,
      config
    );

    const item =
      res?.data?.data?.item ||
      res?.data?.data ||
      res?.data?.item ||
      res?.data;

    return mapContentItem(item);
  } catch (error) {
    throw new Error(
      error?.response?.data?.message || "Failed to update coaching content"
    );
  }
}
export async function deleteCoachingContent(id) {
  try {
    const res = await axios.delete(
      `${API_BASE}/coaching/admin/content/${id}`,
      getAuthConfig()
    );

    console.log("delete coaching content response:", res.data);

    return {
      success: true,
      id,
      message: res?.data?.message || "Content deleted successfully",
    };
  } catch (error) {
    throw new Error(
      error?.response?.data?.message || "Failed to delete coaching content"
    );
  }
}
export async function publishCoachingContent(id) {
  try {
    const res = await axios.patch(
      `${API_BASE}/coaching/admin/contentpublish/${id}`,
      {},
      getAuthConfig()
    );

    console.log("publish coaching content response:", res.data);

    const item =
      res?.data?.data?.item ||
      res?.data?.data ||
      res?.data?.item ||
      res?.data;

    return mapContentItem(item);
  } catch (error) {
    throw new Error(
      error?.response?.data?.message || "Failed to publish coaching content"
    );
  }
}

export async function unpublishCoachingContent(id) {
  try {
    const res = await axios.patch(
      `${API_BASE}/coaching/admin/contentunpublish/${id}`,
      {},
      getAuthConfig()
    );

    console.log("unpublish coaching content response:", res.data);

    const item =
      res?.data?.data?.item ||
      res?.data?.data ||
      res?.data?.item ||
      res?.data;

    return mapContentItem(item);
  } catch (error) {
    throw new Error(
      error?.response?.data?.message || "Failed to unpublish coaching content"
    );
  }
}
