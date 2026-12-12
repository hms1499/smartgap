import { LandingHeader } from "@/components/landing/LandingHeader.tsx";
import { NotFoundMessage } from "@/components/ui/NotFoundMessage.tsx";

export default function NotFound() {
  return (
    <>
      <div className="bg-land"><LandingHeader /></div>
      <main id="main" className="mx-auto max-w-[84rem] px-5 py-16 md:px-10"><NotFoundMessage /></main>
    </>
  );
}
