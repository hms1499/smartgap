import { ButtonLink } from "./ButtonLink.tsx";

export function NotFoundMessage() {
  return (
    <div className="max-w-2xl">
      <h1 className="text-title">There is nothing at this address.</h1>
      <p className="mt-3 leading-relaxed">The asset may have been delisted by Centaur, or the link is mistyped. Every tracked asset is on the board.</p>
      <ButtonLink href="/board" className="mt-6">Open the board</ButtonLink>
    </div>
  );
}
