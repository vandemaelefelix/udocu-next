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

/** Names an icon button on hover and keyboard focus, or stays up while `open`.
    Hidden from screen readers, which already get the button's aria-label. */
function Tooltip({ children, open }: { children: ReactNode; open?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute bottom-full left-1/2 mb-1 -translate-x-1/2 whitespace-nowrap rounded-md bg-red-light px-2.5 py-1.5 font-helvetica text-xs font-medium leading-none text-red-dark transition duration-150 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100 ${open ? "translate-y-0 opacity-100" : "translate-y-1 opacity-0"}`}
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
    } catch (error) {
      // AbortError means the reader closed the share menu. Anything else means
      // the menu failed, so copy the link rather than doing nothing.
      if ((error as Error).name !== "AbortError") await copyLink();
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
    <div className="flex items-center">
      {/* Phones: one button that opens the system share menu */}
      <button
        type="button"
        onClick={shareNative}
        // Same type as the site's other text buttons, such as "Terug".
        className="flex h-11 cursor-pointer items-center gap-2 font-helvetica text-[16px] font-medium uppercase leading-5 tracking-widest transition-opacity hover:opacity-70 focus-visible:opacity-70 focus-visible:outline-none md:hidden"
      >
        <ShareIcon className="h-5 w-5" />
        {/* Browsers without a share menu copy the link instead */}
        {copied ? t("copied") : t("share")}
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
          <Tooltip open={copied}>
            {copied ? t("copied") : t("copyLink")}
          </Tooltip>
        </button>
      </div>

      {/* Announces the copy to screen readers */}
      <span role="status" className="sr-only">
        {copied ? t("copied") : ""}
      </span>
    </div>
  );
}
