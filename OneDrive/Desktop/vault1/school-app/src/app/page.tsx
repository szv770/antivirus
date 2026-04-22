import { AnnouncementBar } from "./_landing/AnnouncementBar";
import { Nav }              from "./_landing/Nav";
import { Hero }             from "./_landing/Hero";
import { Features }         from "./_landing/Features";
import { Pricing }          from "./_landing/Pricing";
import { Testimonials }     from "./_landing/Testimonials";
import { LandingFooter }    from "./_landing/LandingFooter";
import { LandingFAB }       from "./_landing/LandingFAB";

export default function LandingPage() {
  return (
    <div style={{ background: "var(--bg)", minHeight: "100vh" }}>
      <AnnouncementBar />
      <Nav />
      <main>
        <Hero />
        <Features />
        <Pricing />
        <Testimonials />
      </main>
      <LandingFooter />
      <LandingFAB />
    </div>
  );
}
