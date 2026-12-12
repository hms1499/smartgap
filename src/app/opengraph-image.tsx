import { getBoard } from "@/lib/board.ts";
import { siteCard, size } from "@/components/share/cards.tsx";

export { size };
export const contentType = "image/png";
export const alt = "smartgap: see where top traders break from the crowd, over a map of every asset";

export default async function Image() {
  return siteCard((await getBoard()).rows);
}
