import type { Locale } from "./i18n";
import sanitizeHtml from "sanitize-html";

type RecordValue = Record<string, unknown>;
export type Location = { id: string; name: string; country: string };
export type Photo = {
  id: string;
  title: string;
  photo: string;
  photoAlt: string;
  width: number;
  height: number;
  takenDate: string;
  locations: Location[];
  relatedReports: Pick<Report, "id" | "title">[];
};
export type Report = {
  id: string;
  title: string;
  publishedAt: string;
  date: string;
  image: string;
  alt: string;
  caption: string;
  width: number;
  height: number;
  category: string;
  locations: Location[];
  content: string;
  translated?: boolean;
  mapEmbedUrl: string;
};
const record = (value: unknown): RecordValue => {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new Error("CMS: expected an object");
  return value as RecordValue;
};
const text = (value: unknown, required = false): string => {
  if (value == null && !required) return "";
  if (typeof value !== "string" || (required && !value.trim()))
    throw new Error("CMS: invalid text field");
  return value;
};
function myMapEmbedUrl(value: string): string {
  if (!value.trim()) return "";
  const invalid = () => new Error("CMS reports: invalid Google My Maps URL");
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    throw invalid();
  }
  const id = url.searchParams.get("mid");
  if (
    url.protocol !== "https:" ||
    url.hostname !== "www.google.com" ||
    url.username ||
    url.password ||
    url.port ||
    !/^\/maps\/d\/(?:u\/\d+\/)?(?:edit|viewer|embed)\/?$/.test(url.pathname) ||
    !id ||
    !/^[a-zA-Z0-9_-]{5,200}$/.test(id)
  )
    throw invalid();
  return `https://www.google.com/maps/d/embed?mid=${id}`;
}

const id = (value: unknown) => {
  const result = text(value, true);
  if (!/^[a-zA-Z0-9_-]+$/.test(result))
    throw new Error("CMS: invalid content ID");
  return result;
};
const array = (value: unknown): unknown[] => {
  if (!Array.isArray(value)) throw new Error("CMS: expected an array");
  return value;
};
const references = (value: unknown) =>
  value == null
    ? []
    : array(value)
        .filter((v) => v != null)
        .map((v) => id(record(v).id));
function imageAssetKey(value: string) {
  if (!URL.canParse(value)) return "";
  const url = new URL(value);
  return url.protocol === "https:" &&
    url.hostname === "images.microcms-assets.io" &&
    !url.username &&
    !url.password
    ? url.origin + url.pathname
    : "";
}
function imageUrl(value: string) {
  if (!URL.canParse(value)) return value;
  const url = new URL(value);
  if (url.hostname === "images.microcms-assets.io") {
    url.searchParams.set("w", "1600");
    url.searchParams.set("fit", "max");
  }
  return url.href;
}
const media = (value: unknown) => {
  if (value == null) return { url: "", width: 0, height: 0 };
  const item = record(value);
  const url = new URL(text(item.url, true));
  if (url.protocol !== "https:")
    throw new Error("CMS: image URL must be HTTPS");
  const dimension = (v: unknown) => {
    if (typeof v !== "number" || !Number.isInteger(v) || v <= 0)
      throw new Error("CMS: invalid image dimensions");
    return v;
  };
  return {
    url: imageUrl(url.href),
    width: dimension(item.width),
    height: dimension(item.height),
  };
};
export function sanitizeContent(html: string, locale: Locale = "ja") {
  return sanitizeHtml(html, {
    allowedTags: [
      "h2",
      "h3",
      "h4",
      "h5",
      "h6",
      "p",
      "br",
      "strong",
      "b",
      "u",
      "s",
      "del",
      "a",
      "img",
      "figure",
      "figcaption",
      "blockquote",
      "ul",
      "ol",
      "li",
      "table",
      "caption",
      "thead",
      "tbody",
      "tfoot",
      "tr",
      "th",
      "td",
      "hr",
      "pre",
      "code",
      "span",
    ],
    allowedAttributes: {
      a: ["href", "title"],
      table: ["tabindex", "aria-label"],
      pre: ["tabindex", "aria-label"],
      img: ["src", "alt", "width", "height", "loading"],
      th: ["colspan", "rowspan", "scope"],
      td: ["colspan", "rowspan"],
    },
    allowedSchemes: ["https", "http", "mailto"],
    allowedSchemesByTag: { img: ["https"] },
    allowProtocolRelative: false,
    transformTags: {
      a: (_tagName, attributes) => ({
        tagName: "a",
        attribs:
          locale === "en" &&
          /^\/(?:reports(?:[/?#]|$)|gallery(?:[/?#]|$)|about(?:[/?#]|$)|vision(?:[/?#]|$)|[?#]|$)/.test(
            attributes.href ?? "",
          )
            ? { ...attributes, href: `/en${attributes.href}` }
            : attributes,
      }),
      h1: "h2",
      img: (_tagName, attributes) => ({
        tagName: "img",
        attribs: {
          ...attributes,
          src: imageUrl(attributes.src ?? ""),
          loading: "lazy",
        },
      }),
      table: sanitizeHtml.simpleTransform("table", {
        tabindex: "0",
        "aria-label":
          locale === "en"
            ? "Table (scroll horizontally)"
            : "表（横にスクロールできます）",
      }),
      pre: sanitizeHtml.simpleTransform("pre", {
        tabindex: "0",
        "aria-label":
          locale === "en"
            ? "Code (scroll horizontally)"
            : "コード（横にスクロールできます）",
      }),
    },
  });
}
function normalizedTakenDate(value: string) {
  const parts = value
    .trim()
    .match(/^(\d{4})[年/.-](\d{1,2})[月/.-](\d{1,2})日?$/);
  if (!parts) return "";
  const normalized = parts
    .slice(1)
    .map((part) => part.padStart(2, "0"))
    .join("-");
  const date = new Date(`${normalized}T00:00:00Z`);
  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== normalized
  )
    return "";
  return normalized.replaceAll("-", "/");
}

export const formatTakenDate = (value: string) =>
  normalizedTakenDate(value) || value;

function takenDateOrder(value: string) {
  const date = normalizedTakenDate(value);
  if (date) return date;
  const month = value.trim().match(/^(\d{4})[年/.-](\d{1,2})月?$/);
  if (!month || Number(month[2]) < 1 || Number(month[2]) > 12) return "";
  // 日が不明な写真は、同じ月の日付付き写真の後に並べる。
  return `${month[1]}/${month[2].padStart(2, "0")}/00`;
}

export const locationLabel = (locations: Location[]) =>
  [...new Set(locations.map((v) => v.country))]
    .map(
      (country) =>
        `${country} / ${locations
          .filter((v) => v.country === country)
          .map((v) => v.name)
          .join(" / ")}`,
    )
    .join(" / ");
export function contactLinks(profile: RecordValue, locale: Locale = "ja") {
  const contacts = array(profile.contacts ?? []);
  return contacts.map((value) => {
    const item = record(value);
    if (item.fieldId !== "contactLink")
      throw new Error("CMS: invalid contact type");
    const originalLabel = text(item.label, true).trim();
    const englishLabel = text(item.labelEn).trim();
    const destination = text(item.value, true).trim();
    if (
      /^[^\s<>@?&#:%/\\]+@[^\s<>@?&#:%/\\]+\.[^\s<>@?&#:%/\\]+$/.test(
        destination,
      )
    )
      return {
        label: locale === "en" ? englishLabel || "Email" : originalLabel,
        href: `mailto:${destination}`,
      };
    if (/[\s<>]/.test(destination) || !URL.canParse(destination))
      throw new Error("CMS: invalid contact destination");
    const url = new URL(destination);
    if (url.protocol !== "https:" || url.username || url.password)
      throw new Error("CMS: invalid contact destination");
    return {
      label: locale === "en" ? englishLabel || "Website" : originalLabel,
      href: url.href,
    };
  });
}
export async function loadCms(
  env: Record<string, string | undefined> = process.env,
  request: typeof fetch = fetch,
  locale: Locale = "ja",
) {
  const service = env.MICROCMS_SERVICE_DOMAIN ?? env.SERVICE_ID;
  const key = env.MICROCMS_API_KEY ?? env.CONTENTS_API_KEY;
  if (!service || !/^[a-z0-9-]+$/.test(service) || !key)
    throw new Error(
      "CMS: set MICROCMS_SERVICE_DOMAIN and MICROCMS_API_KEY (1Password: SERVICE_ID / CONTENTS_API_KEY)",
    );
  const headers = { "X-MICROCMS-API-KEY": key };
  async function get(endpoint: string, query = "") {
    const response = await request(
      `https://${service}.microcms.io/api/v1/${endpoint}${query}`,
      {
        headers,
        signal: AbortSignal.timeout(30000),
      },
    );
    // An uncreated/unpublished profile has no public object yet.
    if (endpoint === "settings" && response.status === 404) return {};
    if (!response.ok)
      throw new Error(`CMS ${endpoint}: HTTP ${response.status}`);
    return record(await response.json());
  }
  async function list(endpoint: string) {
    const items: RecordValue[] = [];
    let total: number | undefined;
    do {
      const data = await get(
        endpoint,
        `?limit=100&offset=${items.length}&depth=0&orders=id`,
      );
      if (
        typeof data.totalCount !== "number" ||
        !Number.isInteger(data.totalCount) ||
        data.totalCount < 0 ||
        data.offset !== items.length ||
        (total !== undefined && data.totalCount !== total)
      )
        throw new Error(`CMS ${endpoint}: inconsistent pagination; rebuild`);
      total = data.totalCount;
      const page = array(data.contents).map(record);
      if (
        (!page.length && items.length < total) ||
        items.length + page.length > total
      )
        throw new Error(`CMS ${endpoint}: incomplete page`);
      items.push(...page);
    } while (items.length < total);
    if (new Set(items.map((v) => id(v.id))).size !== items.length)
      throw new Error(`CMS ${endpoint}: duplicate IDs`);
    return items;
  }
  const [rawReports, rawGallery, rawLocations, rawCategories, rawProfile] =
    await Promise.all([
      list("reports"),
      list("gallery"),
      list("locations"),
      list("categories"),
      get("settings", "?depth=0"),
    ]);
  const localized = (v: RecordValue, field: string, required = false) => {
    const value = text(
      v[locale === "en" ? `${field}En` : field],
      locale === "ja" && required,
    );
    return locale === "en" && !value.trim() ? "" : value;
  };
  const locations = rawLocations
    .map((v) => ({
      id: id(v.id),
      name: localized(v, "name", true),
      country: localized(v, "country", true),
    }))
    .filter((v) => v.name && v.country);
  const categories = new Map(
    rawCategories.map((v) => [id(v.id), localized(v, "name", true)]),
  );
  const resolveLocations = (value: unknown) =>
    references(value).flatMap((ref) => locations.filter((v) => v.id === ref));
  const reports: Report[] = rawReports
    .map((v) => {
      const publishedAt = text(v.publishedAt, true);
      if (!Number.isFinite(Date.parse(publishedAt)))
        throw new Error("CMS reports: invalid publication date");
      const image = media(v.eyecatch);
      const title = localized(v, "title", true);
      const content = sanitizeContent(localized(v, "content"), locale);
      return {
        id: id(v.id),
        title,
        publishedAt,
        date: new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "ja-JP", {
          timeZone: "Asia/Tokyo",
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
        })
          .format(new Date(publishedAt))
          .replaceAll("/", "."),
        image:
          locale === "en" && !localized(v, "eyecatchAlt").trim()
            ? ""
            : image.url,
        width: image.width,
        height: image.height,
        alt: localized(v, "eyecatchAlt"),
        caption: localized(v, "eyecatchCaption"),
        category: v.category
          ? (categories.get(id(record(v.category).id)) ?? "")
          : "",
        locations: resolveLocations(v.location),
        content,
        translated: !!(
          title.trim() &&
          content
            .replace(/<[^>]*>/g, "")
            .replace(/&(?:nbsp|#160|#xa0);/gi, " ")
            .trim()
        ),
        mapEmbedUrl: myMapEmbedUrl(text(v.mapUrl)),
      };
    })
    .sort(
      (a, b) =>
        Date.parse(b.publishedAt) - Date.parse(a.publishedAt) ||
        a.id.localeCompare(b.id),
    );
  const sourceImages = new Map(
    rawReports.map((report) => [id(report.id), media(report.eyecatch).url]),
  );
  const reportImages = new Map<string, Pick<Report, "id" | "title">[]>();
  for (const report of reports) {
    if (locale === "en" && !report.translated) continue;
    const images = new Set<string>();
    const addImage = (src: string) => {
      const key = imageAssetKey(src);
      if (key) images.add(key);
    };
    addImage(sourceImages.get(report.id) ?? "");
    sanitizeHtml(report.content, {
      onOpenTag(tag, attributes) {
        if (tag === "img") addImage(attributes.src ?? "");
      },
    });
    for (const image of images) {
      const links = reportImages.get(image) ?? [];
      links.push({ id: report.id, title: report.title });
      reportImages.set(image, links);
    }
  }
  const gallery: Photo[] = rawGallery
    .toSorted((a, b) =>
      takenDateOrder(text(b.takenDate)).localeCompare(
        takenDateOrder(text(a.takenDate)),
      ),
    )
    .map((v) => {
      const image = media(v.photo);
      if (!image.url) throw new Error("CMS gallery: missing photo");
      return {
        id: id(v.id),
        title: localized(v, "title"),
        photo: image.url,
        photoAlt: localized(v, "photoAlt", true),
        width: image.width,
        height: image.height,
        takenDate: localized(v, "takenDate"),
        locations: resolveLocations(v.location),
        relatedReports: reportImages.get(imageAssetKey(image.url)) ?? [],
      };
    })
    .filter((v) => locale === "ja" || v.photoAlt.trim());
  const portrait = media(rawProfile.portrait);
  const profile: Record<string, string> = {
    name: "RYOSUKE KONDO",
    role: "Journalist",
    ...Object.fromEntries(
      ["visionTitle", "visionBody", "career"].map((field) => [
        field,
        localized(rawProfile, field),
      ]),
    ),
  };
  const featuredPhotos = references(rawProfile.featuredPhotos).flatMap((ref) =>
    gallery.filter((v) => v.id === ref),
  );
  const regionGroups = [...new Set(locations.map((v) => v.country))].map(
    (country) => ({
      country,
      regions: [
        ...new Set(
          locations.filter((v) => v.country === country).map((v) => v.name),
        ),
      ],
    }),
  );
  return {
    reports,
    gallery,
    locations,
    categories,
    profile,
    portrait: {
      ...portrait,
      alt:
        locale === "en"
          ? "Portrait of RYOSUKE KONDO"
          : "RYOSUKE KONDOの人物写真",
    },
    heroImage: media(rawProfile.heroImage),
    featuredPhotos,
    regionGroups,
    contacts: contactLinks(rawProfile, locale),
  };
}
const cms: Partial<Record<Locale, ReturnType<typeof loadCms>>> = {};
export const getCms = (locale: Locale = "ja") =>
  import.meta.env.DEV
    ? loadCms(process.env, fetch, locale)
    : (cms[locale] ??= loadCms(process.env, fetch, locale));
