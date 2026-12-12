import { notFound } from "next/navigation";
import { getAssetPage } from "@/lib/asset.ts";
import { assetCard, size } from "@/components/share/cards.tsx";

export { size };
export const contentType = "image/png";
export const alt = "How far top traders stand from everyone else on this asset";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const a = await getAssetPage((await params).slug);
  if (!a) notFound();
  return assetCard(a);
}
