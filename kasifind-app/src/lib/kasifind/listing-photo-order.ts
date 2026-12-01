import type { getKasiFindPrisma } from "@/lib/kasifind/prisma";

type KfDb = ReturnType<typeof getKasiFindPrisma>;

export async function reorderListingCoverPhoto(
  kf: KfDb,
  listingId: string,
  photoId: string
): Promise<{ error?: string; changed?: boolean }> {
  const photos = await kf.kfProviderPhoto.findMany({
    where: { listingId },
    orderBy: { sortOrder: "asc" },
    select: { id: true },
  });
  const index = photos.findIndex((p) => p.id === photoId);
  if (index < 0) return { error: "Photo not found." };
  if (index === 0) return { changed: false };

  const reordered = [photos[index]!, ...photos.filter((_, i) => i !== index)];
  await kf.$transaction(
    reordered.map((row, sortOrder) =>
      kf.kfProviderPhoto.update({ where: { id: row.id }, data: { sortOrder } })
    )
  );
  return { changed: true };
}