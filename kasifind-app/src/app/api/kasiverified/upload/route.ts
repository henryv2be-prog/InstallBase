import { saveKasiVerifiedStagingFile } from "@/lib/kasifind/kasiverified-private-storage";
import { getKasiFindSessionUser } from "@/lib/kasifind/session";
import { isKasiFindDbConfigured } from "@/lib/kasifind/prisma";
import { getKasiFindPrisma } from "@/lib/kasifind/prisma";

export async function POST(request: Request) {
  if (!isKasiFindDbConfigured()) {
    return Response.json({ error: "Database not configured." }, { status: 503 });
  }

  const user = await getKasiFindSessionUser();
  if (!user) {
    return Response.json({ error: "Sign in required." }, { status: 401 });
  }

  const kf = getKasiFindPrisma();
  const listing = await kf.kfProviderListing.findUnique({
    where: { userId: user.id },
    select: { id: true, kasiVerified: true },
  });
  if (!listing) {
    return Response.json({ error: "Create your listing first." }, { status: 403 });
  }

  const pending = await kf.kfKasiVerifiedApplication.findFirst({
    where: { listingId: listing.id, status: "PENDING" },
    select: { id: true },
  });
  if (listing.kasiVerified) {
    return Response.json({ error: "Already KasiVerified." }, { status: 403 });
  }
  if (pending) {
    return Response.json({ error: "Application already pending." }, { status: 403 });
  }

  const formData = await request.formData();
  const file = formData.get("file");
  const kind = (formData.get("kind") as string | null)?.trim();
  if (!(file instanceof File)) {
    return Response.json({ error: "File required." }, { status: 400 });
  }
  if (kind !== "IDENTITY" && kind !== "SUPPORTING") {
    return Response.json({ error: "Invalid document type." }, { status: 400 });
  }

  const saved = await saveKasiVerifiedStagingFile(user.id, file);
  if ("error" in saved) {
    return Response.json({ error: saved.error }, { status: 400 });
  }

  return Response.json({
    storageKey: saved.ok.storageKey,
    originalName: saved.ok.originalName,
    mimeType: saved.ok.mimeType,
    sizeBytes: saved.ok.sizeBytes,
    kind,
  });
}