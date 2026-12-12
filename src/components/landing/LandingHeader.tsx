import { Logo } from "../layout/Logo.tsx";
import { Links } from "../layout/NavLinks.tsx";

export function LandingHeader() {
  return (
    <header className="mx-auto flex max-w-[84rem] flex-wrap items-center justify-between gap-x-6 gap-y-1 px-5 py-4 md:px-10">
      <Logo />
      <nav aria-label="Site" className="-mx-3 max-sm:w-full"><Links path={null} rail={false} /></nav>
    </header>
  );
}
