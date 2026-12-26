import { NextResponse } from "next/server";
import { db } from "@/lib/firebaseConfig";
import {
  collection,
  getDocs,
  query,
  where,
  updateDoc,
  increment,
  type DocumentReference,
} from "firebase/firestore";
import { UAParser } from "ua-parser-js";
import { normalizeReferer } from "@/lib/utils/normalizeReferer";

interface Params {
  shortUrl?: string;
}

interface LinkData {
  originalUrl: string;
  useMultipleUrls?: boolean;
  multipleUrls?: { url: string; name?: string }[];
  showConfirmationPage?: boolean;
  confirmationPageSettings?: {
    customMessage?: string;
  };
}

interface AnalyticsUpdates {
  clicks: ReturnType<typeof increment>;
  [key: string]: ReturnType<typeof increment>;
}

export async function GET(
  request: Request,
  props: { params: Promise<Params> }
) {
  const params = await props.params;
  const shortUrl = params?.shortUrl || "";

  if (!shortUrl) {
    return NextResponse.json({ error: "Invalid short URL" }, { status: 400 });
  }

  try {
    const q = query(
      collection(db, "links"),
      where("shortUrl", "==", shortUrl)
    );
    const querySnapshot = await getDocs(q);

    if (querySnapshot.empty) {
      return NextResponse.json(
        { error: "Short URL not found" },
        { status: 404 }
      );
    }

    const linkDoc = querySnapshot.docs[0];
    const linkData = linkDoc.data() as LinkData;

    let resolvedUrl = linkData.originalUrl;
    if (
      linkData.useMultipleUrls &&
      Array.isArray(linkData.multipleUrls) &&
      linkData.multipleUrls.length > 0
    ) {
      const pick =
        linkData.multipleUrls[
          Math.floor(Math.random() * linkData.multipleUrls.length)
        ];
      if (pick?.url) {
        resolvedUrl = pick.url;
      }
    }

    await trackAnalytics(request, linkDoc.ref);

    return NextResponse.json({
      originalUrl: resolvedUrl,
      showConfirmationPage: linkData.showConfirmationPage ?? false,
      confirmationPageSettings: {
        customMessage: linkData.confirmationPageSettings?.customMessage ?? "",
      },
    });
  } catch (error) {
    console.error("Error fetching link:", error);
    return NextResponse.json(
      { error: "Failed to fetch link" },
      { status: 500 }
    );
  }
}

async function trackAnalytics(request: Request, docRef: DocumentReference) {
  try {
    const userAgent = request.headers.get("user-agent") || "";
    const parser = new UAParser(userAgent);
    const device = parser.getDevice();
    const browser = parser.getBrowser();

    let deviceType: "mobile" | "tablet" | "desktop";
    if (device.type === "mobile") deviceType = "mobile";
    else if (device.type === "tablet") deviceType = "tablet";
    else deviceType = "desktop";

    const browserName = browser.name ? browser.name.toLowerCase() : "unknown";

    const url = new URL(request.url);
    const clientRef = url.searchParams.get("ref");
    const referer =
      (clientRef && clientRef.trim()) ||
      request.headers.get("referer") ||
      "direct";
    const simplifiedReferer = normalizeReferer(referer);

    const country =
      request.headers.get("x-vercel-ip-country") ||
      request.headers.get("cf-ipcountry") ||
      "unknown";

    const updates: AnalyticsUpdates = {
      clicks: increment(1),
      [`deviceStats.${deviceType}`]: increment(1),
      [`browserStats.${browserName}`]: increment(1),
      [`geoStats.${country}`]: increment(1),
      [`refererStats.${simplifiedReferer}`]: increment(1),
    };

    await updateDoc(docRef, updates);
  } catch (error) {
    console.error("Error tracking analytics:", error);
  }
}
