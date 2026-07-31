import sanitizeHtml from "sanitize-html";

/**
 * Sanitizes raw materi (course content) HTML for safe rendering, and injects
 * stable ids + `noteable-block` classes onto headings/paragraphs/list items/
 * blockquotes so the note-taking system can target them.
 *
 * This is intentionally a pure function (no React) so it can be unit tested
 * directly — see sanitizeMateri.test.ts.
 */
export function sanitizeMateriHtml(htmlContent: string, slug: string): string {
  let hCount = 0;
  let blockCount = 0;

  return sanitizeHtml(htmlContent, {
    // `script`/`style`/`textarea` are otherwise considered "vulnerable" tags
    // by sanitize-html and stripped by default. We deliberately allow them
    // back in, but tightly scope what's actually permitted through
    // `exclusiveFilter` (script) and `allowedStyles` (style attribute) below.
    // `textarea` carries the raw source for "polaris-viz" interactive
    // content, which is rendered in a sandboxed iframe elsewhere — it is
    // never executed as HTML in the main document.
    allowVulnerableTags: true,
    allowedTags: sanitizeHtml.defaults.allowedTags.concat([
      "img",
      "figure",
      "figcaption",
      "details",
      "summary",
      "mark",
      "del",
      "ins",
      "sub",
      "sup",
      "abbr",
      "ruby",
      "rt",
      "rp",
      "var",
      "kbd",
      "samp",
      "dfn",
      "cite",
      "small",
      "s",
      "u",
      "time",
      "data",
      "span",
      "div",
      "section",
      "article",
      "aside",
      "header",
      "footer",
      "nav",
      "main",
      "h1",
      "h2",
      "h3",
      "h4",
      "h5",
      "h6",
      "script",
      "textarea",
      // Deliberately NOT "style": unlike the style *attribute* (locked down
      // via allowedStyles below to just color/text-align), a <style> tag's
      // text content is raw CSS that sanitize-html does not parse or filter
      // at all — it would pass through byte-for-byte. That's a real CSS
      // injection surface (e.g. attribute-selector based data exfiltration),
      // so we drop the tag entirely rather than allow-list something we
      // can't actually constrain. See nonTextTags below for how the
      // stripped tag's inner text is also discarded, not just unwrapped.
    ]),
    allowedAttributes: {
      ...sanitizeHtml.defaults.allowedAttributes,
      "*": ["class", "id", "style", "data-*", "aria-*", "role"],
      img: ["src", "alt", "width", "height", "loading"],
      a: ["href", "target", "rel"],
      time: ["datetime"],
      data: ["value"],
      script: ["type", "id"],
    },
    // sanitize-html's default allowedSchemes (http/https/ftp/mailto/tel)
    // don't include "data", so base64 <img src="data:..."> — common output
    // from DOCX-to-HTML conversion — silently lost its src attribute (the
    // <img> tag survived, just empty). Scoped to img only: we don't want
    // data: URIs anywhere else (e.g. <a href="data:...">) since those can
    // be used to smuggle downloadable HTML/script payloads.
    allowedSchemesByTag: {
      img: ["data", "http", "https"],
    },
    // "style" here means the stripped <style> TAG's inner text should be
    // discarded entirely (not kept as unwrapped plain text in the output),
    // same treatment as "noscript" already got.
    nonTextTags: ["noscript", "style"],
    exclusiveFilter: function (frame) {
      if (frame.tag === "script") {
        // Only MathJax's `<script type="math/tex">` payloads survive; these
        // are inert data blocks (never executed as JS by the browser), used
        // by MathJax to render formulas. Anything else — including scripts
        // with no type attribute, which the browser treats as JavaScript —
        // is stripped.
        return (
          !frame.attribs.type || !frame.attribs.type.includes("math/tex")
        );
      }
      return false;
    },
    allowedStyles: {
      "*": {
        // Previously `[/^.*$/]` — a regex that matches literally any
        // string, which made the "allowlist" a no-op for this property
        // (unlike text-align below, which is properly restricted to an
        // enum). Scoped down to the actual CSS color syntax we expect
        // authors to use: hex, rgb()/rgba(), and plain alphabetic names
        // (red, currentColor, etc.) — nothing else gets through.
        color: [
          /^#[0-9a-fA-F]{3,8}$/,
          /^rgb\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*\)$/,
          /^rgba\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*(0|1|0?\.\d+)\s*\)$/,
          /^[a-zA-Z]{3,20}$/,
        ],
        "text-align": [/^left$/, /^right$/, /^center$/],
      },
    },
    transformTags: {
      h2: (tagName, attribs) => {
        const id = attribs.id || `heading-${slug}-h2-${hCount++}`;
        return { tagName, attribs: { ...attribs, id } };
      },
      h3: (tagName, attribs) => {
        const id = attribs.id || `heading-${slug}-h3-${hCount++}`;
        return { tagName, attribs: { ...attribs, id } };
      },
      p: (tagName, attribs) => {
        const id = attribs.id || `block-${slug}-p-${blockCount++}`;
        return {
          tagName,
          attribs: {
            ...attribs,
            id,
            class: `${attribs.class || ""} noteable-block`.trim(),
          },
        };
      },
      li: (tagName, attribs) => {
        const id = attribs.id || `block-${slug}-li-${blockCount++}`;
        return {
          tagName,
          attribs: {
            ...attribs,
            id,
            class: `${attribs.class || ""} noteable-block`.trim(),
          },
        };
      },
      blockquote: (tagName, attribs) => {
        const id = attribs.id || `block-${slug}-bq-${blockCount++}`;
        return {
          tagName,
          attribs: {
            ...attribs,
            id,
            class: `${attribs.class || ""} noteable-block`.trim(),
          },
        };
      },
      // sanitize-html allows `rel` on <a> if the author writes it, but never
      // adds it automatically. Without `rel="noopener noreferrer"`, a link
      // with `target="_blank"` lets the opened page's JS reach back via
      // `window.opener` (reverse tabnabbing). Force it on for every
      // target="_blank" link regardless of what the author (or lack
      // thereof) supplied.
      a: (tagName, attribs) => {
        if (attribs.target === "_blank") {
          return {
            tagName,
            attribs: { ...attribs, rel: "noopener noreferrer" },
          };
        }
        return { tagName, attribs };
      },
    },
  });
}
