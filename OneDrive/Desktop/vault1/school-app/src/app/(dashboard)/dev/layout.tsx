import { ImpersonationBanner } from "@/components/dev/ImpersonationBanner";

export default function DevLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <ImpersonationBanner />
      {children}
    </>
  );
}
