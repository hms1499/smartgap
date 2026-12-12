import { SiteFooter } from "@/components/layout/SiteFooter.tsx";
import { SiteRail } from "@/components/layout/SiteRail.tsx";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-[15.5rem_minmax(0,1fr)]">
      <SiteRail />
      <div className="flex min-w-0 flex-col px-5 md:px-8">
        <main id="main" className="w-full max-w-[84rem] flex-1 pt-6 md:pt-7">{children}</main>
        <div className="mt-20 max-w-[84rem] border-t border-rule py-8"><SiteFooter /></div>
      </div>
    </div>
  );
}
