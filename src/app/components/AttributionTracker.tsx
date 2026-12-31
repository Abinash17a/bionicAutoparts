"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { captureAttributionFromUrl } from "@/lib/attribution/clientAttribution";

export default function AttributionTracker() {
  const pathname = usePathname();

  useEffect(() => {
    captureAttributionFromUrl();
  }, [pathname]);

  return null;
}
