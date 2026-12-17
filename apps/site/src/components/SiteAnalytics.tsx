"use client";

import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";
import { useEffect, useState } from "react";

function beforeSend(event: BeforeSendEvent) {
  if (event.type !== "pageview") return null;

  // The editor link can carry a name or email in ?seed=.
  const { origin, pathname } = new URL(event.url);
  return { ...event, url: origin + pathname };
}

export function SiteAnalytics() {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    setEnabled(process.env.NODE_ENV === "production" && window.location.origin === "https://graditar.dev");
  }, []);

  return enabled ? <Analytics beforeSend={beforeSend} /> : null;
}
