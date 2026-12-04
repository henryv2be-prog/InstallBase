import fs from "fs/promises";
import path from "path";
import { getKasiFindPrisma, isKasiFindDbConfigured } from "@/lib/kasifind/prisma";
import { resolveKasiVerifiedStoragePath } from "@/lib/kasifind/kasiverified-private-storage";
import { requireKasiFindAdmin } from "@/lib/kasifind/session";

export async function GET(request: Request) {
  if (!isKasiFindDbConfigured()) {
    return new Response("Not configured", { status: 503 });
  }

  const auth = await requireKasiFindAdmin();
  if ("error" in auth) {
    return new Response("Forbidden", { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const documentId = searchParams.get("documentId")?.trim();
  if (!documentId) return new Response("Bad request", { status: 400 });

  const kf = getKasiFindPrisma();
  const doc = await kf.kfKasiVerifiedApplicationDocument.findUnique({
    where: { id: documentId },
    select: {
      storageKey: true,
      originalName: true,
      mimeType: true,
    },
  });
  if (!doc) return new Response("Not found", { status: 404 });

  let buffer: Buffer;
  try {
    buffer = await fs.readFile(resolveKasiVerifiedStoragePath(doc.storageKey));
  } catch {
    return new Response("Not found", { status: 404 });
  }

  const safeName = path.basename(doc.originalName) || "document";
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": doc.mimeType,
      "Content-Disposition": `inline; filename="${safeName.replace(/"/g, "")}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}