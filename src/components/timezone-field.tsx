"use client";

import { useEffect, useRef } from "react";

export function TimezoneField() {
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz && ref.current) {
      ref.current.value = tz;
    }
  }, []);

  return <input ref={ref} type="hidden" name="timezone" defaultValue="Asia/Kolkata" />;
}
