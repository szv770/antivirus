"use client";

import { useRouter } from "next/navigation";
import { LogIn, Calendar, Mail, Tag } from "lucide-react";
import { FloatingActionMenu, type FABAction } from "@/components/ui/floating-action-menu";

function scrollTo(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
}

export function LandingFAB() {
  const router = useRouter();

  const actions: FABAction[] = [
    {
      id: "signin",
      label: "Sign in",
      icon: <LogIn size={16} />,
      onClick: () => router.push("/signin"),
    },
    {
      id: "demo",
      label: "Book demo",
      icon: <Calendar size={16} />,
      onClick: () => scrollTo("pricing"),
    },
    {
      id: "contact",
      label: "Contact",
      icon: <Mail size={16} />,
      onClick: () => scrollTo("footer"),
    },
    {
      id: "pricing",
      label: "Pricing",
      icon: <Tag size={16} />,
      onClick: () => scrollTo("pricing"),
    },
  ];

  return (
    // Hidden below sm (640px) — on mobile the nav bar handles these same jobs
    <div className="hidden sm:block">
      <FloatingActionMenu
        position="fixed"
        actions={actions}
        label="Quick actions"
      />
    </div>
  );
}
