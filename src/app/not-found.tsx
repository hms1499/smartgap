import { ButtonLink } from "@/components/ui/ButtonLink.tsx";

export default function NotFound() {
  return (
    <div className="max-w-2xl">
      <h1 className="text-title font-semibold text-balance">There is nothing at this address.</h1>
      <p className="mt-4 text-muted leading-relaxed">The asset may have been delisted by Centaur, or the link is mistyped. Every tracked asset is on the board.</p>
      <ButtonLink href="/" className="mt-6">Go to the board</ButtonLink>
    </div>
  );
}
