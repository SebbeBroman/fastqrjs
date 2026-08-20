import { HydrationScript, getRequestEvent, type JSX } from "@solidjs/web";
import { metaForPath, socialUrls } from "../scripts/social-meta.js";

function pathnameFromRequest() {
  const href = getRequestEvent()?.request.url;
  if (href) return new URL(href).pathname;
  if (typeof location !== "undefined") return location.pathname;
  return "/";
}

export default function Document(props: { children?: JSX.Element }) {
  const pathname = pathnameFromRequest();
  const meta = metaForPath(pathname);
  const href = getRequestEvent()?.request.url;
  const { page, image } = socialUrls(pathname, href);

  return (
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>{meta.title}</title>
        <meta name="description" content={meta.description} />
        <link rel="canonical" href={page} />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link
          rel="apple-touch-icon"
          href="/apple-touch-icon.png"
          sizes="180x180"
        />
        <link rel="manifest" href="/site.webmanifest" />
        <meta name="theme-color" content="#0c0e12" />
        <meta name="color-scheme" content="dark" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="fastqrjs" />
        <meta property="og:locale" content="en_US" />
        <meta property="og:url" content={page} />
        <meta property="og:title" content={meta.title} />
        <meta property="og:description" content={meta.description} />
        <meta property="og:image" content={image} />
        <meta property="og:image:type" content="image/png" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content={meta.imageAlt} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={meta.title} />
        <meta name="twitter:description" content={meta.description} />
        <meta name="twitter:image" content={image} />
        <meta name="twitter:image:alt" content={meta.imageAlt} />
        <HydrationScript />
      </head>
      <body>{props.children}</body>
    </html>
  );
}
