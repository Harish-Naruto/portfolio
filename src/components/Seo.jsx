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

/* ---------------------------------------------------------------------------
   A7 per page title, description, canonical and social tags.
   `noindex` is passed for pages that should not be in the index.
   --------------------------------------------------------------------------- */
export default function Seo({ title, description, path = "/", noindex = false, jsonLd }) {
  const fullTitle = title ? `${title} · Harish Narote` : seo.title;
  const desc = description || seo.description;
  const url = new URL(path, seo.url).toString();

  useEffect(() => {
    document.title = fullTitle;

    setMeta('meta[name="description"]', "content", desc);
    setMeta('meta[name="robots"]', "content", noindex ? "noindex, nofollow" : "index, follow");

    setMeta('meta[property="og:title"]', "content", fullTitle);
    setMeta('meta[property="og:description"]', "content", desc);
    setMeta('meta[property="og:url"]', "content", url);
    setMeta('meta[property="og:type"]', "content", "website");
    setMeta('meta[property="og:image"]', "content", new URL("/og.png", seo.url).toString());

    setMeta('meta[name="twitter:card"]', "content", "summary_large_image");
    setMeta('meta[name="twitter:title"]', "content", fullTitle);
    setMeta('meta[name="twitter:description"]', "content", desc);
    setMeta('meta[name="twitter:image"]', "content", new URL("/og.png", seo.url).toString());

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
