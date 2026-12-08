"use client";

import React, { useState } from "react";
import Image from "next/image";
import { BRAND_CONFIG } from "@/lib/config/brand";

export function BrandLogo({
  size = "header",
  className = "",
}: {
  size?: "header" | "auth" | "footer";
  className?: string;
}) {
  const [imgError, setImgError] = useState(false);

  const heightClass =
    size === "header" ? "h-8" : size === "auth" ? "h-10" : "h-7";

  if (imgError) {
    return (
      <span
        aria-label={BRAND_CONFIG.logoAlt}
        className={`inline-flex items-center rounded-md border border-border bg-surface-tinted px-2.5 py-1 font-heading text-sm font-semibold tracking-wide text-text ${className}`}
      >
        {BRAND_CONFIG.collegeShortName}
      </span>
    );
  }

  return (
    <Image
      src={BRAND_CONFIG.lightLogoPath}
      alt={BRAND_CONFIG.logoAlt}
      width={120}
      height={40}
      onError={() => setImgError(true)}
      className={`${heightClass} w-auto object-contain ${className}`}
    />
  );
}
