"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { usePostHog } from "posthog-js/react";
import {
  FacebookIcon,
  LinkedInIcon,
  LinkIcon,
  ShareIcon,
  WhatsAppIcon,
} from "@/components/SocialIcons";

interface ShareButtonsProps {
  /** Absolute URL of the page being shared */
  url: string;
  title: string;
  /** PostHog event captured on each share, with the channel added to it */
  event: string;
  eventProperties?: Record<string, string>;
}

const buttonClassName =
  "group relative flex h-9 w-9 cursor-pointer items-center justify-center rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current";

const labelClassName =
  "font-helvetica text-xs font-medium uppercase tracking-widest";

/** Names an icon button on hover and keyboard focus. Hidden from screen
    readers, which already get the button's aria-label. */
function Tooltip({ children }: { children: ReactNode }) {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute bottom-full left-1/2 mb-1 -translate-x-1/2 translate-y-1 whitespace-nowrap rounded-md bg-red-light px-2.5 py-1.5 font-helvetica text-xs font-medium leading-none text-red-dark opacity-0 transition duration-150 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100"
    >
      {children}
      {/* Arrow pointing down at the icon */}
      <span className="absolute left-1/2 top-full -translate-x-1/2 border-x-4 border-t-4 border-x-transparent border-t-red-light" />
    </span>
  );
}

export default function ShareButtons({
  url,
  title,
  event,
  eventProperties,
}: ShareButtonsProps) {
  const t = useTranslations("share");
  const posthog = usePostHog();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timeout = setTimeout(() => setCopied(false), 2500);
    return () => clearTimeout(timeout);
  }, [copied]);

  const track = (channel: string) =>
    posthog.capture(event, { ...eventProperties, channel });

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // Clipboard access was refused: don't claim the link was copied.
      return;
    }
    setCopied(true);
    track("copy");
  };

  const shareNative = async () => {
    if (!navigator.share) return copyLink();
    try {
      await navigator.share({ url, title });
    } catch {
      // The reader closed the share menu without sharing.
      return;
    }
    track("native");
  };

  const encodedUrl = encodeURIComponent(url);
  const links: {
    channel: string;
    label: string;
    href: string;
    icon: ReactNode;
  }[] = [
    {
      channel: "linkedin",
      label: "LinkedIn",
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
      icon: <LinkedInIcon className="h-5 w-5" />,
    },
    {
      channel: "facebook",
      label: "Facebook",
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
      icon: <FacebookIcon className="h-5 w-5" />,
    },
    {
      channel: "whatsapp",
      label: "WhatsApp",
      href: `https://wa.me/?text=${encodedUrl}`,
      icon: <WhatsAppIcon className="h-5 w-5" />,
    },
  ];

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      {/* Phones: one button that opens the system share menu */}
      <button
        type="button"
        onClick={shareNative}
        // Same type as the site's other text buttons, such as "Terug".
        className="flex h-11 cursor-pointer items-center gap-2 font-helvetica text-[16px] font-medium uppercase leading-5 tracking-widest transition-opacity hover:opacity-70 focus-visible:opacity-70 focus-visible:outline-none md:hidden"
      >
        <ShareIcon className="h-5 w-5" />
        {t("share")}
      </button>

      {/* Larger screens: one button per channel. The negative margin lines the
          first icon up with the text above. */}
      <div className="-ml-2 hidden items-center gap-2 md:flex">
        {links.map(({ channel, label, href, icon }) => (
          <a
            key={channel}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t("shareOn", { platform: label })}
            className={buttonClassName}
            onClick={() => track(channel)}
          >
            {icon}
            <Tooltip>{label}</Tooltip>
          </a>
        ))}
        <button
          type="button"
          onClick={copyLink}
          aria-label={t("copyLink")}
          className={buttonClassName}
        >
          <LinkIcon className="h-5 w-5" />
          <Tooltip>{t("copyLink")}</Tooltip>
        </button>
      </div>

      <span role="status" className={labelClassName}>
        {copied ? t("copied") : ""}
      </span>
    </div>
  );
}
