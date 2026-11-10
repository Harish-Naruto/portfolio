import { useEffect } from "react";
import { seo } from "../data/site";

function setMeta(selector, attr, value) {
  if (!value) return;
  let tag = document.head.querySelector(selector);
  if (!tag) {
    tag = document.createElement("meta");
    const [key, val] = selector
      .replace("meta[", "")
      .replace("]", "")
      .split("=");
    tag.setAttribute(key, val.replace(/["']/g, ""));
    document.head.appendChild(tag);
  }
  tag.setAttribute(attr, value);
}

function setLink(rel, href) {
  let tag = document.head.querySelector(`link[rel="${rel}"]`);
  if (!tag) {
    tag = document.createElement("link");
    tag.setAttribute("rel", rel);
    document.head.appendChild(tag);
  }
  tag.setAttribute("href", href);
}

export function canonicalUrl(path, origin = seo.url) {
  const base = origin.endsWith("/") ? origin : `${origin}/`;
  return new URL(String(path).replace(/^\/+/, ""), base).toString();
}

export default function Seo({ title, description, path = "/", noindex = false, jsonLd }) {
  const fullTitle = title ? `${title} · Harish Narote` : seo.title;
  const desc = description || seo.description;
  const url = canonicalUrl(path);

  useEffect(() => {
    document.title = fullTitle;

    setMeta('meta[name="description"]', "content", desc);
    setMeta('meta[name="robots"]', "content", noindex ? "noindex, nofollow" : "index, follow");

    setMeta('meta[property="og:title"]', "content", fullTitle);
    setMeta('meta[property="og:description"]', "content", desc);
    setMeta('meta[property="og:url"]', "content", url);
    setMeta('meta[property="og:type"]', "content", "website");
    setMeta('meta[property="og:image"]', "content", canonicalUrl("og.png"));

    setMeta('meta[name="twitter:card"]', "content", "summary_large_image");
    setMeta('meta[name="twitter:title"]', "content", fullTitle);
    setMeta('meta[name="twitter:description"]', "content", desc);
    setMeta('meta[name="twitter:image"]', "content", canonicalUrl("og.png"));

    setLink("canonical", url);
  }, [fullTitle, desc, url, noindex]);

  useEffect(() => {
    if (!jsonLd) return;
    const script = document.createElement("script");
    script.type = "application/ld+json";
    script.textContent = JSON.stringify(jsonLd);
    document.head.appendChild(script);
    return () => script.remove();
  }, [jsonLd]);

  return null;
}
