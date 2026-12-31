/* Member 2 (Ayesha): HTML sanitiser.
   Only a short list of tags, attributes and CSS properties survives. Everything else
   (script, event handlers such as onerror, javascript: links, <style>, <svg> ...) is removed.
   The HTML is parsed with DOMParser, which never runs scripts or loads images, and it is
   cleaned before it is ever inserted into the live page.
   NOTE FOR THE .NET BACKEND: this is only the browser-side safety net. The API must sanitise
   the `html` field again on the server (for example with the HtmlSanitizer NuGet package). */
(function (global) {
  "use strict";

  // Tags that are kept (with their children).
  const ALLOWED_TAGS = new Set([
    "p",
    "div",
    "span",
    "br",
    "hr",
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6",
    "strong",
    "b",
    "em",
    "i",
    "u",
    "s",
    "strike",
    "sub",
    "sup",
    "ul",
    "ol",
    "li",
    "blockquote",
    "pre",
    "code",
    "a",
    "table",
    "thead",
    "tbody",
    "tr",
    "td",
    "th",
  ]);

  // Tags that are removed together with everything inside them.
  const DROP_WITH_CONTENT = new Set([
    "script",
    "style",
    "iframe",
    "frame",
    "frameset",
    "object",
    "embed",
    "applet",
    "noscript",
    "template",
    "svg",
    "math",
    "textarea",
    "title",
    "head",
    "link",
    "meta",
    "base",
    "audio",
    "video",
    "canvas",
    "select",
    "option",
    "noembed",
    "noframes",
    "xmp",
    "plaintext",
  ]);

  const ALLOWED_PROTOCOLS = new Set(["http", "https", "mailto", "tel"]);

  const COLOR =
    /^(#[0-9a-f]{3,8}|rgba?\(\s*\d{1,3}\s*(,\s*\d{1,3}\s*){2}(,\s*(0|1|0?\.\d+)\s*)?\)|[a-z]{3,20})$/i;
  const LENGTH = /^-?\d{1,4}(\.\d+)?(px|pt|em|rem|%)$/;

  // Every allowed CSS property and the only values it may have.
  const decoration = /^(none|underline|line-through|overline|\s)+$/;
  const STYLE_RULES = {
    color: COLOR,
    "background-color": COLOR,
    "font-family": /^[\w\s,'"-]{1,120}$/,
    "font-size": /^\d{1,3}(\.\d+)?(px|pt|em|rem|%)$/,
    "font-weight": /^(normal|bold|[1-9]00)$/,
    "font-style": /^(normal|italic)$/,
    "text-decoration": decoration,
    "text-decoration-line": decoration,
    "vertical-align": /^(super|sub|baseline)$/,
    "text-align": /^(left|right|center|justify)$/,
    "line-height": /^(\d{1,2}(\.\d+)?|\d{1,3}(\.\d+)?(px|pt|em|%))$/,
    "margin-left": LENGTH,
    "padding-left": LENGTH,
    "text-indent": LENGTH,
  };

  /* Returns a safe URL string, or "" when the link must be dropped. */
  function sanitizeUrl(value) {
    const trimmed = String(value ?? "").trim();
    // Browsers ignore tabs, newlines and control characters inside a scheme ("java\nscript:"),
    // so remove them before checking.
    const compact = trimmed.replace(/[\u0000-\u0020\u007F-\u009F]/g, "");
    if (!compact) return "";
    if (compact.charAt(0) === "#") return compact;
    const match = /^([a-z][a-z0-9+.-]*):/i.exec(compact);
    if (!match) return "";
    return ALLOWED_PROTOCOLS.has(match[1].toLowerCase()) ? compact : "";
  }

  function sanitizeStyle(styleText) {
    const kept = [];
    String(styleText || "")
      .split(";")
      .forEach(function (declaration) {
        const colon = declaration.indexOf(":");
        if (colon < 1) return;
        const property = declaration.slice(0, colon).trim().toLowerCase();
        const value = declaration.slice(colon + 1).trim();
        const rule = STYLE_RULES[property];
        if (rule instanceof RegExp && rule.test(value)) kept.push(property + ": " + value);
      });
    return kept.join("; ");
  }

  function cleanAttributes(element, tag) {
    Array.from(element.attributes).forEach(function (attribute) {
      const name = attribute.name.toLowerCase();
      const value = attribute.value;
      if (name === "style") {
        const safe = sanitizeStyle(value);
        if (safe) element.setAttribute("style", safe);
        else element.removeAttribute("style");
      } else if (tag === "a" && name === "href") {
        const safe = sanitizeUrl(value);
        if (safe) element.setAttribute("href", safe);
        else element.removeAttribute("href");
      } else if ((tag === "td" || tag === "th") && (name === "colspan" || name === "rowspan")) {
        if (!/^\d{1,2}$/.test(value)) element.removeAttribute(name);
      } else if (tag === "a" && (name === "target" || name === "rel")) {
        element.removeAttribute(name); // set again below
      } else {
        element.removeAttribute(attribute.name); // includes every onclick, onerror, onload ...
      }
    });
    if (tag === "a" && element.hasAttribute("href")) {
      element.setAttribute("target", "_blank");
      element.setAttribute("rel", "noopener noreferrer");
    }
  }

  function cleanChildren(parent) {
    Array.from(parent.childNodes).forEach(function (node) {
      if (node.nodeType === Node.TEXT_NODE) return;
      if (node.nodeType !== Node.ELEMENT_NODE) {
        node.remove();
        return;
      } // comments etc.
      const tag = node.nodeName.toLowerCase();
      if (DROP_WITH_CONTENT.has(tag)) {
        node.remove();
        return;
      }
      cleanChildren(node);
      if (ALLOWED_TAGS.has(tag)) {
        cleanAttributes(node, tag);
      } else {
        node.replaceWith(...Array.from(node.childNodes)); // unknown tag: keep its text, drop the tag
      }
    });
  }

  /* Main entry point: takes any HTML string and returns safe HTML. */
  function sanitize(html) {
    const parsed = new DOMParser().parseFromString(
      "<!doctype html><body>" + String(html ?? ""),
      "text/html",
    );
    cleanChildren(parsed.body);
    return parsed.body.innerHTML;
  }

  global.NovaDocSanitizer = Object.freeze({ sanitize, sanitizeUrl, sanitizeStyle });
})(window);
