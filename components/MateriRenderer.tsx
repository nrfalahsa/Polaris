"use client";

import React, { useEffect, useRef, useState, useMemo } from "react";
import { sanitizeMateriHtml } from "@/lib/sanitizeMateri";
import { buildViewerBridgeScript } from "@/lib/materiViewerBridge";
import TocSidebar from "./materi/TocSidebar";
import ConfirmDialog from "./ConfirmDialog";
import ReadingPreferencesPanel, { type FontSize } from "./materi/ReadingPreferencesPanel";
import {
  PlusCircle,
  MessageSquare,
  Save,
  Trash2,
  Edit2,
  X,
  ChevronDown,
  ChevronUp,
  MessageCircle,
  MapPin,
} from "lucide-react";
import styles from "./MateriRenderer.module.css";
import {
  createNote,
  updateNote,
  deleteNote as deleteNoteAction,
} from "@/lib/actions";
import { useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import { toast } from "sonner";
export interface Note {
  id: string;
  slug: string;
  targetId: string;
  content: string;
  createdAt: number;
}

// MathJax type for window
interface MathJaxObject {
  typesetPromise?: (elements?: HTMLElement[]) => Promise<void>;
  typesetClear?: (elements?: HTMLElement[]) => void;
  startup?: { promise: Promise<void> };
  tex?: { inlineMath?: string[][]; displayMath?: string[][] };
  svg?: { fontCache?: string };
  [key: string]: unknown;
}

declare global {
  interface Window {
    MathJax?: MathJaxObject;
  }
}

interface MateriRendererProps {
  htmlContent: string;
  slug: string;
  title: string;
  semester: string;
  matkul: string;
  matkulLabel: string;
  userId: string;
  initialNotes?: Note[];
}

const EMPTY_NOTES: Note[] = [];

let mathjaxPromise = Promise.resolve();

const noteDateFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "Asia/Jakarta",
});

const noteDateTimeFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Jakarta",
});

const formatNoteDate = (timestamp: number) =>
  noteDateFormatter.format(new Date(timestamp));
const formatNoteDateTime = (timestamp: number) =>
  noteDateTimeFormatter.format(new Date(timestamp));

const StaticHtmlRenderer = React.memo(
  ({ html }: { html: string }) => {
    return (
      <div className="materi-render-wrapper">
        <div
          className="materi-content"
          dangerouslySetInnerHTML={{ __html: html }}
          suppressHydrationWarning
        />
      </div>
    );
  },
  (prev, next) => prev.html === next.html,
);
StaticHtmlRenderer.displayName = "StaticHtmlRenderer";

interface PolarisVizStateMessage {
  source: "polaris-viz";
  role: "main" | "block";
  type: "state";
  height: number;
  headings: { id: string; text: string; level: number }[];
}
interface PolarisVizElementFromPointResult {
  source: "polaris-viz";
  role: "main" | "block";
  type: "elementFromPointResult";
  requestId: number;
  result: {
    selector: string;
    rect: { left: number; top: number; width: number; height: number };
  } | null;
}
interface PolarisVizQuerySelectorRectResult {
  source: "polaris-viz";
  role: "main" | "block";
  type: "querySelectorRectResult";
  requestId: number;
  selector: string;
  rect: { left: number; top: number; width: number; height: number } | null;
}
type PolarisVizMessage =
  | PolarisVizStateMessage
  | PolarisVizElementFromPointResult
  | PolarisVizQuerySelectorRectResult;

function isPolarisVizMessage(data: unknown): data is PolarisVizMessage {
  return (
    typeof data === "object" &&
    data !== null &&
    (data as { source?: unknown }).source === "polaris-viz"
  );
}

export default function MateriRenderer({
  htmlContent,
  slug,
  title,
  semester,
  matkul,
  matkulLabel,
  userId,
  initialNotes = EMPTY_NOTES,
}: MateriRendererProps) {
  const t = useTranslations("renderer");
  const tCommon = useTranslations("common");
  const { resolvedTheme } = useTheme();
  const containerRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const updatePositionsRef = useRef<(() => void) | null>(null);
  // Registry of sandboxed polaris-viz iframe windows we've created, so the
  // message listener can verify a message actually came from one of ours
  // (instead of trusting `event.origin` which is meaningless for `srcdoc`
  // iframes with a unique opaque origin).
  const vizWindowsRef = useRef<Set<Window>>(new Set());
  // Tracks all sandbox iframe ELEMENTS we created (main + block), so the
  // message handler can auto-register a window that hasn't fired onload yet
  // (race condition: bridge sends sendState() 50ms after load, which can
  // arrive before onload fires and adds contentWindow to vizWindowsRef).
  const iframeElementsRef = useRef<HTMLIFrameElement[]>([]);
  // Cache of last-known bounding rects for elements inside iframes, keyed by
  // selector, kept fresh via `querySelectorRect` round-trips over postMessage.
  const iframeRectCacheRef = useRef<
    Map<string, { left: number; top: number; width: number; height: number }>
  >(new Map());
  const vizRequestIdRef = useRef(0);
  const pendingVizRequestsRef = useRef<
    Map<
      number,
      (
        msg:
          | PolarisVizElementFromPointResult
          | PolarisVizQuerySelectorRectResult,
      ) => void
    >
  >(new Map());
  const [toc, setToc] = useState<{ id: string; text: string; level: number }[]>(
    [],
  );
  const [activeId, setActiveId] = useState<string>("");
  const [fontSize, setFontSize] = useState<FontSize>(
    "normal",
  );
  const [showPreferences, setShowPreferences] = useState(false);
  const [forceDarkMode, setForceDarkMode] = useState(true);
  const [isTocOpen, setIsTocOpen] = useState(false);
  const [showMarginNotes, setShowMarginNotes] = useState(true);

  // Detect if content is a full interactive app (iframe)
  const isFullAppMode = useMemo(
    () => htmlContent.includes('class="polaris-viz"'),
    [htmlContent],
  );
  const APP_GLOBAL_ID = "app-global";

  // Notes state
  const [notes, setNotes] = useState<Note[]>(initialNotes);
  const [isNotesOpen, setIsNotesOpen] = useState(false);

  // Global note state (untuk full app mode)
  const [isAddingGlobalNote, setIsAddingGlobalNote] = useState(false);

  const [newGlobalNoteContent, setNewGlobalNoteContent] = useState("");

  // Coordinate-based Note Mode state (untuk full app mode)
  const [isNoteMode, setIsNoteMode] = useState(false);
  const [pinDraft, setPinDraft] = useState<{
    x: number;
    y: number;
    px: number;
    py: number;
    targetId: string;
  } | null>(null);
  const [iframePinPositions, setIframePinPositions] = useState<
    Record<string, { px: number; py: number }>
  >({});

  // Cancel Note Mode when sidebar closes (e.g. on mobile/resize) to prevent stuck overlays
  useEffect(() => {
    if (!isNotesOpen) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setIsNoteMode(false);
      setPinDraft(null);
    }
  }, [isNotesOpen]);

  // Hover & Add Note state
  const [hoveredBlock, setHoveredBlock] = useState<{
    id: string;
    top: number;
    right: number;
  } | null>(null);
  const [hoveredCoordId, setHoveredCoordId] = useState<string | null>(null);
  const [isAddingNoteTo, setIsAddingNoteTo] = useState<string | null>(null);
  const [newNoteContent, setNewNoteContent] = useState("");

  // Edit Note state
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editNoteContent, setEditNoteContent] = useState("");
  const [mobileNoteTargetId, setMobileNoteTargetId] = useState<string | null>(
    null,
  );

  // Apply dark mode dynamically to existing iframes. Since polaris-viz
  // iframes are sandboxed without `allow-same-origin`, we can't reach into
  // `iframe.contentWindow.document` directly anymore — instead we broadcast
  // a postMessage and let the bridge script injected into the iframe decide
  // whether to invert its own colors (it also independently checks whether
  // it's already dark, mirroring the previous `isDocAlreadyDark` logic).
  useEffect(() => {
    const enabled = resolvedTheme === "dark" && forceDarkMode;
    vizWindowsRef.current.forEach((win) => {
      try {
        win.postMessage(
          { source: "polaris-host", type: "darkmode", enabled },
          "*",
        );
      } catch (e) {
        console.error(e);
      }
    });
  }, [resolvedTheme, forceDarkMode]);

  // Central listener for the polaris-viz postMessage bridge. Handles the
  // async "state" reports (height/headings) and RPC responses
  // (elementFromPoint / querySelectorRect) coming back from sandboxed
  // iframes we created ourselves.
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const data = event.data;
      if (!isPolarisVizMessage(data)) return;
      // No per-message source check here: isPolarisVizMessage already verifies
      // data.source === "polaris-viz". The real protection against untrusted
      // scripts reaching privileged APIs is the sandbox="allow-scripts" (no
      // allow-same-origin) attribute — that gives the iframe an opaque origin
      // so it can't touch the parent's DOM, cookies, or localStorage regardless.
      // A per-window check via vizWindowsRef is unreliable with form-POST
      // navigation: after the iframe navigates to /api/sandbox the browser
      // may allocate a new Window object, so the old contentWindow reference
      // stored during the first about:blank onload no longer matches
      // event.source — silently blocking all subsequent messages (coord: fallback).

      if (data.type === "state") {
        if (updatePositionsRef.current) updatePositionsRef.current();
        if (data.role === "main" && iframeRef.current) {
          iframeRef.current.style.height = `${data.height}px`;
          setToc(data.headings);
        } else if (data.role === "block") {
          setToc((prev) => {
            const existingIds = new Set(prev.map((h) => h.id));
            const merged = [...prev];
            data.headings.forEach((h) => {
              if (!existingIds.has(h.id)) merged.push(h);
            });
            return merged;
          });
        }
      } else if (data.type === "elementFromPointResult") {
        const resolve = pendingVizRequestsRef.current.get(data.requestId);
        if (resolve) {
          pendingVizRequestsRef.current.delete(data.requestId);
          resolve(data);
        }
      } else if (data.type === "querySelectorRectResult") {
        let changed = false;
        if (data.rect) {
          const old = iframeRectCacheRef.current.get(data.selector);
          if (
            !old ||
            old.left !== data.rect.left ||
            old.top !== data.rect.top ||
            old.width !== data.rect.width ||
            old.height !== data.rect.height
          ) {
            iframeRectCacheRef.current.set(data.selector, data.rect);
            changed = true;
          }
        } else {
          if (iframeRectCacheRef.current.has(data.selector)) {
            iframeRectCacheRef.current.delete(data.selector);
            changed = true;
          }
        }
        // requestId 0 marks fire-and-forget calls (from updatePositions'
        // polling path) which have no pending promise to resolve.
        if (data.requestId !== 0) {
          const resolve = pendingVizRequestsRef.current.get(data.requestId);
          if (resolve) {
            pendingVizRequestsRef.current.delete(data.requestId);
            resolve(data);
          }
        }
        if (changed && updatePositionsRef.current) updatePositionsRef.current();
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, []);

  // Requests the bounding rect of `selector` inside the sandboxed iframe over
  // postMessage. Fire-and-forget: the result lands in `iframeRectCacheRef`
  // asynchronously via the listener above, which then re-runs
  // `updatePositions`. Callers should read from the cache, not await this.
  const requestIframeRect = (selector: string) => {
    if (!iframeRef.current?.contentWindow) return;
    try {
      iframeRef.current.contentWindow.postMessage(
        {
          source: "polaris-host",
          type: "querySelectorRect",
          selector,
          requestId: 0,
        },
        "*",
      );
    } catch (e) {
      console.error(e);
    }
  };

  // Same query, but returns a Promise for one-off lookups (e.g. scrolling to
  // a heading by id) where we need a definite answer rather than a cache hit.
  const requestIframeSelectorRect = (
    selector: string,
  ): Promise<PolarisVizQuerySelectorRectResult["rect"]> => {
    return new Promise((resolve) => {
      if (!iframeRef.current?.contentWindow) {
        resolve(null);
        return;
      }
      const requestId = ++vizRequestIdRef.current;
      const timeout = setTimeout(() => {
        pendingVizRequestsRef.current.delete(requestId);
        resolve(null);
      }, 500);
      pendingVizRequestsRef.current.set(requestId, (msg) => {
        clearTimeout(timeout);
        resolve(msg.type === "querySelectorRectResult" ? msg.rect : null);
      });
      try {
        iframeRef.current.contentWindow.postMessage(
          {
            source: "polaris-host",
            type: "querySelectorRect",
            selector,
            requestId,
          },
          "*",
        );
      } catch {
        clearTimeout(timeout);
        pendingVizRequestsRef.current.delete(requestId);
        resolve(null);
      }
    });
  };

  // Requests the element + bounding rect at a given viewport point inside the
  // sandboxed iframe over postMessage, returning a Promise (with timeout)
  // since this can no longer be read synchronously via `elementFromPoint`.
  const requestIframeElementFromPoint = (
    x: number,
    y: number,
  ): Promise<PolarisVizElementFromPointResult["result"]> => {
    return new Promise((resolve) => {
      if (!iframeRef.current?.contentWindow) {
        resolve(null);
        return;
      }
      const requestId = ++vizRequestIdRef.current;
      const timeout = setTimeout(() => {
        pendingVizRequestsRef.current.delete(requestId);
        resolve(null);
      }, 500);
      pendingVizRequestsRef.current.set(requestId, (msg) => {
        clearTimeout(timeout);
        resolve(msg.type === "elementFromPointResult" ? msg.result : null);
      });
      try {
        iframeRef.current.contentWindow.postMessage(
          { source: "polaris-host", type: "elementFromPoint", x, y, requestId },
          "*",
        );
      } catch {
        clearTimeout(timeout);
        pendingVizRequestsRef.current.delete(requestId);
        resolve(null);
      }
    });
  };
  const [minimizedNotes, setMinimizedNotes] = useState<Record<string, boolean>>(
    {},
  );
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const handleNoteHover = (targetId: string, isHovering: boolean) => {
    if (targetId === APP_GLOBAL_ID) return;

    if (targetId.startsWith("coord:") || targetId.startsWith("iframe:")) {
      if (isHovering) setHoveredCoordId(targetId);
      else setHoveredCoordId((prev) => (prev === targetId ? null : prev));
      return;
    }

    const el = document.getElementById(targetId);
    if (el) {
      if (isHovering) {
        el.classList.add(styles.paragraphHighlightHover);
      } else {
        el.classList.remove(styles.paragraphHighlightHover);
      }
    }
  };

  // We add IDs during sanitization so they are hardcoded into the HTML string
  const cleanHtml = useMemo(
    () => sanitizeMateriHtml(htmlContent, slug),
    [htmlContent, slug],
  );

  // Load MathJax and typeset, and load Notes
  useEffect(() => {
    let isCancelled = false;

    // The DOM under containerRef gets rebuilt whenever cleanHtml changes, so
    // any previously-registered iframe windows are now stale.
    vizWindowsRef.current.clear();
    iframeElementsRef.current = [];
    iframeRectCacheRef.current.clear();
    pendingVizRequestsRef.current.clear();

    // Load Notes
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNotes(initialNotes);

    const typesetMath = () => {
      if (isCancelled) return;
      const tj = window.MathJax;

      if (tj && tj.typesetPromise && containerRef.current) {
        mathjaxPromise = mathjaxPromise
          .then(async () => {
            if (isCancelled) return;
            try {
              if (tj.typesetClear && containerRef.current) {
                tj.typesetClear([containerRef.current]);
              }
              if (tj.typesetPromise && containerRef.current) {
                await tj.typesetPromise([containerRef.current]);
              }
            } catch (err) {
              console.warn("MathJax typeset error:", err);
            }
          })
          .catch((err) => {
            console.warn("MathJax queue error:", err);
          });
      } else {
        setTimeout(typesetMath, 300);
      }
    };

    typesetMath();

    const createIframeWrapper = (iframe: HTMLIFrameElement) => {
      const wrapper = document.createElement("div");
      wrapper.className = "polaris-sandbox-wrapper";
      wrapper.style.position = "relative";
      wrapper.style.width = "100%";
      wrapper.style.margin = "1em 0";

      iframe.style.margin = "0";

      const toolbar = document.createElement("div");
      toolbar.className = "polaris-sandbox-toolbar";
      toolbar.style.marginBottom = "8px";
      toolbar.style.display = "flex";
      toolbar.style.justifyContent = "space-between";
      toolbar.style.alignItems = "center";

      const labelContainer = document.createElement("div");
      labelContainer.style.display = "flex";
      labelContainer.style.alignItems = "center";
      labelContainer.style.gap = "6px";
      labelContainer.style.color = "var(--text-secondary, #6b7280)";
      labelContainer.style.fontSize = "11px";
      labelContainer.style.fontWeight = "600";
      labelContainer.style.letterSpacing = "0.05em";
      labelContainer.style.textTransform = "uppercase";
      const labelText = tCommon
        ? tCommon("interactiveSandbox", { fallback: "Interactive Sandbox" })
        : "Interactive Sandbox";
      labelContainer.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path><polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline><line x1="12" y1="22.08" x2="12" y2="12"></line></svg> <span>${labelText}</span>`;

      const btnContainer = document.createElement("div");
      btnContainer.style.display = "flex";
      btnContainer.style.gap = "8px";

      const btnStyle =
        "background: var(--surface, #fff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 6px; width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; cursor: pointer; color: var(--text-primary, #111827); box-shadow: 0 2px 5px rgba(0,0,0,0.1);";

      const newTabBtn = document.createElement("button");
      newTabBtn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3"/></svg>`;
      newTabBtn.style.cssText = btnStyle;
      newTabBtn.title = tCommon
        ? tCommon("openNewTab", { fallback: "Open in New Tab" })
        : "Open in New Tab";
      newTabBtn.onclick = () => {
        const htmlContent = iframe.dataset.srcdoc || "";
        // Open the sandbox content in a new tab using the same form-POST → /api/sandbox
        // path as the in-page viewer. Setting srcdoc directly (the previous approach)
        // bypasses the CSP header returned by /api/sandbox that permits 'unsafe-eval',
        // 'unsafe-inline', and CDN script sources — so any content that relies on
        // eval(), external libraries loaded from https:// CDNs, or other features
        // that require an explicit CSP allowance would silently fail in the new tab.
        //
        // By POSTing to /api/sandbox with target pointing at an iframe we create inside
        // the new window, the response carries the same relaxed-but-scoped CSP header
        // and the content runs under the exact same conditions as the embedded viewer.
        const newWin = window.open("", "_blank");
        if (!newWin) return; // popup blocked — nothing to fall back to safely
        newWin.document.title = title || "Polaris";
        const style = newWin.document.createElement("style");
        style.textContent =
          "html,body{margin:0;height:100%;background:#fff;} iframe{width:100%;height:100%;border:none;display:block;}";
        newWin.document.head.appendChild(style);
        // Create a sandboxed iframe inside the new window to host the content.
        const frameName = `sandbox-newtab-${Math.random().toString(36).slice(2, 11)}`;
        const sandboxIframe = newWin.document.createElement("iframe");
        sandboxIframe.name = frameName;
        sandboxIframe.setAttribute("sandbox", "allow-scripts allow-forms");
        newWin.document.body.appendChild(sandboxIframe);
        // POST the HTML to /api/sandbox, targeting the new iframe. The response
        // will load into the iframe with the correct CSP headers.
        const form = newWin.document.createElement("form");
        form.method = "POST";
        form.action = "/api/sandbox";
        form.target = frameName;
        form.style.display = "none";
        const input = newWin.document.createElement("input");
        input.type = "hidden";
        input.name = "html";
        input.value = htmlContent;
        form.appendChild(input);
        newWin.document.body.appendChild(form);
        form.submit();
        setTimeout(() => form.remove(), 100);
      };

      const maxBtn = document.createElement("button");
      maxBtn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>`;
      maxBtn.style.cssText = btnStyle;
      maxBtn.title = tCommon
        ? tCommon("fullscreen", { fallback: "Fullscreen" })
        : "Fullscreen";
      maxBtn.onclick = () => {
        if (!document.fullscreenElement) {
          wrapper
            .requestFullscreen()
            .catch((err) => console.warn("Fullscreen request failed:", err));
        } else {
          document.exitFullscreen();
        }
      };

      wrapper.addEventListener("fullscreenchange", () => {
        if (document.fullscreenElement === wrapper) {
          maxBtn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"/></svg>`;
          iframe.style.height = "100vh";
          iframe.style.minHeight = "100vh";
          iframe.style.borderRadius = "0";
          wrapper.style.backgroundColor = "var(--bg-page, #fff)";
          iframe.style.border = "none";
          iframe.style.overflow = "auto";
          iframe.scrolling = "yes";
          toolbar.style.position = "absolute";
          toolbar.style.top = "16px";
          toolbar.style.right = "32px"; // extra padding to avoid scrollbar
          toolbar.style.zIndex = "1000";
          labelContainer.style.display = "none"; // Hide label in fullscreen
        } else {
          maxBtn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>`;
          iframe.style.height = "auto";
          iframe.style.minHeight = "800px";
          iframe.style.borderRadius = "8px";
          iframe.style.border = "1px solid var(--border-color, #ccc)";
          iframe.style.overflow = "hidden";
          iframe.scrolling = "no";
          toolbar.style.position = "static";
          toolbar.style.marginTop = "0";
          toolbar.style.marginBottom = "8px";
          labelContainer.style.display = "flex"; // Show label normally
          // Height can no longer be read directly from the sandboxed iframe's
          // document; nudge it to re-report via postMessage, and the central
          // message listener will apply the new height when it arrives.
          try {
            iframe.contentWindow?.postMessage(
              { source: "polaris-host", type: "requestState" },
              "*",
            );
          } catch {}
        }
      });

      btnContainer.appendChild(newTabBtn);
      btnContainer.appendChild(maxBtn);
      toolbar.appendChild(labelContainer);
      toolbar.appendChild(btnContainer);
      wrapper.appendChild(toolbar);
      wrapper.appendChild(iframe);
      return wrapper;
    };

    // Process polaris-viz textareas into safe iframes
    if (containerRef.current) {
      const vizAreas = containerRef.current.querySelectorAll(
        "textarea.polaris-viz",
      );
      vizAreas.forEach((ta) => {
        const iframe = document.createElement("iframe");
        // Deliberately NOT adding "allow-same-origin": this content is
        // user-authored HTML and may be pasted from untrusted sources.
        // Without allow-same-origin, the iframe gets a unique opaque origin
        // and cannot read parent cookies/DOM/localStorage even though its
        // scripts still run. All communication happens over postMessage via
        // the injected bridge script (see buildViewerBridgeScript above).
        iframe.sandbox.add("allow-scripts");
        iframe.style.width = "100%";
        iframe.style.minHeight = "800px";
        iframe.style.border = "1px solid var(--border-color, #ccc)";
        iframe.style.borderRadius = "8px";
        iframe.style.margin = "1em 0";
        iframe.style.backgroundColor = "var(--bg-page, #fff)";
        iframe.style.overflow = "hidden"; // Prevent double scrollbars
        iframe.scrolling = "no";
        iframe.src = "about:blank";

        const rawHtml =
          ((ta as HTMLTextAreaElement).value || "") +
          buildViewerBridgeScript("main");
        const frameName = `sandbox-main-${Math.random().toString(36).slice(2, 11)}`;
        iframe.name = frameName;
        iframe.dataset.srcdoc = rawHtml;

        iframeElementsRef.current.push(iframe);
        iframe.onload = () => {
          if (iframe.contentWindow) {
            vizWindowsRef.current.add(iframe.contentWindow);
            // Push current dark-mode preference; the bridge script decides
            // for itself whether the content is already dark.
            try {
              iframe.contentWindow.postMessage(
                {
                  source: "polaris-host",
                  type: "darkmode",
                  enabled:
                    document.documentElement.getAttribute("data-theme") ===
                      "dark" && forceDarkMode,
                },
                "*",
              );
            } catch {}
          }
          // Height, headings, and further dark-mode/resize/mutation updates
          // now arrive asynchronously via "state" postMessage reports,
          // handled by the central message listener effect.
        };

        ta.parentNode?.replaceChild(createIframeWrapper(iframe), ta);
        iframeRef.current = iframe;

        // POST the HTML to the sandbox API route to load into the iframe
        const form = document.createElement("form");
        form.method = "POST";
        form.action = "/api/sandbox";
        form.target = frameName;
        form.style.display = "none";
        const input = document.createElement("input");
        input.type = "hidden";
        input.name = "html";
        input.value = rawHtml;
        form.appendChild(input);
        document.body.appendChild(form);
        form.submit();
        setTimeout(() => form.remove(), 100);
      });

      // Process polaris-viz Markdown code blocks into safe iframes
      const vizCodeBlocks = containerRef.current.querySelectorAll(
        "code.language-polaris-viz",
      );
      vizCodeBlocks.forEach((codeEl) => {
        const preEl = codeEl.parentElement;
        if (preEl && preEl.tagName === "PRE") {
          const iframe = document.createElement("iframe");
          // See the comment on the vizAreas iframe above: intentionally no
          // "allow-same-origin" for the same reason.
          iframe.sandbox.add("allow-scripts");
          iframe.style.width = "100%";
          iframe.style.minHeight = "800px";
          iframe.style.border = "1px solid var(--border-color, #ccc)";
          iframe.style.borderRadius = "8px";
          iframe.style.margin = "1em 0";
          iframe.style.backgroundColor = "var(--bg-page, #fff)";
          iframe.style.overflow = "hidden";
          iframe.scrolling = "no";
          iframe.src = "about:blank";

          const rawHtml =
            (codeEl.textContent || "") + buildViewerBridgeScript("block");
          const frameName = `sandbox-block-${Math.random().toString(36).slice(2, 11)}`;
          iframe.name = frameName;
          iframe.dataset.srcdoc = rawHtml;

          iframeElementsRef.current.push(iframe);
          iframe.onload = () => {
            if (iframe.contentWindow) {
              vizWindowsRef.current.add(iframe.contentWindow);
              try {
                iframe.contentWindow.postMessage(
                  {
                    source: "polaris-host",
                    type: "darkmode",
                    enabled:
                      document.documentElement.getAttribute("data-theme") ===
                        "dark" && forceDarkMode,
                  },
                  "*",
                );
              } catch {}
            }
            // Height/headings arrive via "state" postMessage reports.
          };

          preEl.parentNode?.replaceChild(createIframeWrapper(iframe), preEl);

          // POST the HTML to the sandbox API route
          const form = document.createElement("form");
          form.method = "POST";
          form.action = "/api/sandbox";
          form.target = frameName;
          form.style.display = "none";
          const input = document.createElement("input");
          input.type = "hidden";
          input.name = "html";
          input.value = rawHtml;
          form.appendChild(input);
          document.body.appendChild(form);
          form.submit();
          setTimeout(() => form.remove(), 100);
        }
      });
    }

    // Extract ToC
    if (containerRef.current) {
      const headings = Array.from(
        containerRef.current.querySelectorAll("h2, h3"),
      );
      const newToc = headings.map((h) => {
        return {
          id: h.id,
          text: h.textContent || "",
          level: h.tagName.toLowerCase() === "h2" ? 2 : 3,
        };
      });
      setToc(newToc);
    }

    localStorage.setItem(
      `polaris_recent_${userId}`,
      JSON.stringify({
        semester,
        matkul,
        materi: slug,
        title,
        matkulLabel,
        timestamp: Date.now(),
      }),
    );

    return () => {
      isCancelled = true;
    };
  }, [
    cleanHtml,
    slug,
    semester,
    forceDarkMode,
    tCommon,
    matkul,
    title,
    matkulLabel,
    userId,
    initialNotes,
  ]);

  // Update notes positions periodically if window resizes
  const [notePositions, setNotePositions] = useState<Record<string, number>>(
    {},
  );
  const [mobileDotPositions, setMobileDotPositions] = useState<
    Record<string, number>
  >({});
  const groupedNotes = useMemo(() => {
    const groups: Record<string, typeof notes> = {};
    notes.forEach((note) => {
      if (!groups[note.targetId]) groups[note.targetId] = [];
      groups[note.targetId].push(note);
    });
    return groups;
  }, [notes]);

  useEffect(() => {
    const updatePositions = () => {
      if (!containerRef.current) return;

      const targetIds = new Set(notes.map((n) => n.targetId));
      if (isAddingNoteTo) targetIds.add(isAddingNoteTo);
      targetIds.delete(APP_GLOBAL_ID);

      const positions: Record<string, number> = {};
      const dotPositions: Record<string, number> = {};
      const newIframePins: Record<string, { px: number; py: number }> = {};
      const wrapperRect = containerRef.current.getBoundingClientRect();
      const items: { id: string; naturalTop: number; height: number }[] = [];

      targetIds.forEach((targetId) => {
        if (targetId.startsWith("iframe:") && iframeRef.current) {
          const parts = targetId.split(":");
          const selector = parts.slice(1, -2).join(":");
          const pctX = parseFloat(parts[parts.length - 2]);
          const pctY = parseFloat(parts[parts.length - 1]);

          // The iframe is sandboxed without allow-same-origin, so we can't
          // read its DOM synchronously anymore. Use the last-known rect from
          // the postMessage-based cache (kept fresh below), and kick off a
          // fresh request for next time — when the response lands, the
          // central message listener re-runs updatePositions.
          const elRect = iframeRectCacheRef.current.get(selector);
          requestIframeRect(selector);
          if (elRect) {
            if (elRect.width === 0 && elRect.height === 0) {
              return; // Element is not visible
            }

            const iframeRect = iframeRef.current.getBoundingClientRect();

            const targetXInIframe = elRect.left + (elRect.width * pctX) / 100;
            const targetYInIframe = elRect.top + (elRect.height * pctY) / 100;

            const globalX = iframeRect.left + targetXInIframe;
            const globalY = iframeRect.top + targetYInIframe;

            const relativeX =
              ((globalX - wrapperRect.left) / wrapperRect.width) * 100;
            const relativeY =
              ((globalY - wrapperRect.top) / wrapperRect.height) * 100;

            newIframePins[targetId] = { px: relativeX, py: relativeY };

            const naturalTop = globalY - wrapperRect.top;
            dotPositions[targetId] = naturalTop;

            const cardEl = document.getElementById(
              `notecard-group-${targetId}`,
            );
            const height = cardEl ? cardEl.offsetHeight : 100;
            items.push({ id: targetId, naturalTop, height });
          }
          return;
        }

        if (targetId.startsWith("coord:")) {
          const py = targetId.split(":")[2];
          const wrapperHeight = wrapperRect.height || 800;
          const naturalTop = (parseFloat(py) / 100) * wrapperHeight;
          dotPositions[targetId] = naturalTop;

          const cardEl = document.getElementById(`notecard-group-${targetId}`);
          const height = cardEl ? cardEl.offsetHeight : 100;
          items.push({ id: targetId, naturalTop, height });
          return;
        }

        const el = document.getElementById(targetId);
        if (el) {
          const rect = el.getBoundingClientRect();
          const naturalTop = rect.top - wrapperRect.top;
          dotPositions[targetId] = naturalTop + Math.min(rect.height / 2, 28);

          const cardEl = document.getElementById(`notecard-group-${targetId}`);
          const height = cardEl ? cardEl.offsetHeight : 100;

          items.push({ id: targetId, naturalTop, height });
        }
      });

      items.sort((a, b) => a.naturalTop - b.naturalTop);
      let currentY = 0;
      items.forEach((item) => {
        const top = Math.max(item.naturalTop, currentY);
        positions[item.id] = top;
        currentY = top + item.height + 16; // 16px gap
      });

      setNotePositions(positions);
      setMobileDotPositions(dotPositions);
      setIframePinPositions(newIframePins);
    };

    updatePositionsRef.current = updatePositions;
    updatePositions();
    window.addEventListener("resize", updatePositions);
    // Observe DOM changes (like MathJax finishing) to recalculate
    const observer = new MutationObserver(updatePositions);
    if (containerRef.current) {
      observer.observe(containerRef.current, {
        childList: true,
        subtree: true,
        attributes: false,
      });
    }

    return () => {
      window.removeEventListener("resize", updatePositions);
      observer.disconnect();
    };
  }, [notes, isAddingNoteTo, cleanHtml]);

  // Handle Click for Mobile Notes and Desktop Add Note button (+)
  useEffect(() => {
    const wrapper = containerRef.current;
    if (!wrapper) return;

    const handleClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (target.closest("button, a, textarea, input")) return;

      const block = target.closest(".noteable-block") as HTMLElement | null;
      if (!block || !wrapper.contains(block)) {
        if (window.innerWidth > 1200) {
          setHoveredBlock(null);
        }
        return;
      }

      if (window.matchMedia("(max-width: 1200px)").matches) {
        if (target.closest(".polaris-sandbox-wrapper")) {
          return;
        }

        const blockNotes = notes.filter((note) => note.targetId === block.id);
        if (blockNotes.length > 0) {
          setMobileNoteTargetId(block.id);
        } else {
          setIsAddingNoteTo(block.id);
          setMobileNoteTargetId(block.id);
        }
      } else {
        const wrapperRect = wrapper.getBoundingClientRect();
        const blockRect = block.getBoundingClientRect();
        setHoveredBlock({
          id: block.id,
          top: blockRect.top - wrapperRect.top,
          right: wrapperRect.width,
        });
      }
    };

    wrapper.addEventListener("click", handleClick);
    return () => wrapper.removeEventListener("click", handleClick);
  }, [notes]);

  // Scroll spy for ToC
  useEffect(() => {
    const handleScroll = () => {
      const headingElements = toc.map((t) => document.getElementById(t.id));
      const scrollPosition = window.scrollY + 100;
      for (let i = headingElements.length - 1; i >= 0; i--) {
        const heading = headingElements[i];
        if (heading && heading.offsetTop <= scrollPosition) {
          setActiveId(heading.id);
          return;
        }
      }
      if (toc.length > 0) setActiveId(toc[0].id);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, [toc]);

  const handleSaveNote = async () => {
    if (!newNoteContent.trim() || !isAddingNoteTo) return;

    const tempId = `note-${Date.now()}`;
    const newNote: Note = {
      id: tempId,
      slug,
      targetId: isAddingNoteTo,
      content: newNoteContent,
      createdAt: Date.now(),
    };

    // Optimistic update
    setNotes((prev) => [...prev, newNote]);
    setIsAddingNoteTo(null);
    setPinDraft(null);
    setMobileNoteTargetId(newNote.targetId);
    setNewNoteContent("");

    try {
      await createNote({
        slug,
        targetId: newNote.targetId,
        content: newNote.content,
      });
    } catch (e) {
      console.error(e);
      setNotes((prev) => prev.filter((n) => n.id !== tempId));
      toast.error(t("noteSaveError"));
    }
  };

  // Simpan catatan global untuk full interactive app
  const handleSaveGlobalNote = async () => {
    if (!newGlobalNoteContent.trim()) return;
    const tempId = `note-${Date.now()}`;
    const newNote: Note = {
      id: tempId,
      slug,
      targetId: APP_GLOBAL_ID,
      content: newGlobalNoteContent,
      createdAt: Date.now(),
    };
    setNotes((prev) => [...prev, newNote]);
    setIsAddingGlobalNote(false);
    setNewGlobalNoteContent("");
    try {
      await createNote({
        slug,
        targetId: APP_GLOBAL_ID,
        content: newNote.content,
      });
    } catch (e) {
      console.error(e);
      setNotes((prev) => prev.filter((n) => n.id !== tempId));
      toast.error(t("noteSaveError"));
    }
  };

  const mobileTargetNotes = mobileNoteTargetId
    ? notes.filter((note) => note.targetId === mobileNoteTargetId)
    : [];

  const handleUpdateNote = async (id: string) => {
    if (!editNoteContent.trim()) return;
    const existing = notes.find((n) => n.id === id);
    if (existing) {
      const updatedNote = { ...existing, content: editNoteContent };
      setNotes((prev) => prev.map((n) => (n.id === id ? updatedNote : n)));
      setEditingNoteId(null);
      try {
        await updateNote(id, { content: editNoteContent });
      } catch (e) {
        console.error(e);
        // Revert
        setNotes((prev) => prev.map((n) => (n.id === id ? existing : n)));
        toast.error(t("noteUpdateError"));
      }
    }
  };

  const handleDeleteNote = async (id: string) => {
    const existing = notes.find((n) => n.id === id);
    if (!existing) return;

    // Optimistic delete
    setNotes((prev) => prev.filter((n) => n.id !== id));
    try {
      // If id is tempId (e.g. note-1234), it won't be in DB anyway. But if it's real ID, delete it.
      if (!id.startsWith("note-")) {
        await deleteNoteAction(id);
      }
    } catch (e) {
      console.error(e);
      // Revert
      setNotes((prev) => [...prev, existing]);
      toast.error(t("noteDeleteError"));
    }
  };

  const scrollToElement = async (id: string) => {
    if (id === APP_GLOBAL_ID) return;

    if (id.startsWith("coord:") || id.startsWith("iframe:")) {
      let py = 0;
      if (id.startsWith("coord:")) {
        py = parseFloat(id.split(":")[2]);
      } else if (id.startsWith("iframe:") && iframePinPositions[id]) {
        py = iframePinPositions[id].py;
      }

      const wrapper = containerRef.current;
      if (wrapper) {
        const wrapperRect = wrapper.getBoundingClientRect();
        const absoluteY =
          wrapperRect.top +
          window.scrollY +
          wrapperRect.height * (py / 100) -
          100;
        window.scrollTo({ top: absoluteY, behavior: "smooth" });

        setHoveredCoordId(id);
        setTimeout(() => setHoveredCoordId(null), 2000);
      }

      if (window.matchMedia("(max-width: 1024px)").matches) {
        setIsNotesOpen(false);
      }
      return;
    }

    const el = document.getElementById(id);

    if (el) {
      const y = el.getBoundingClientRect().top + window.scrollY - 100;
      window.scrollTo({ top: y, behavior: "smooth" });

      el.classList.add(styles.highlightFlash);
      setTimeout(() => el.classList.remove(styles.highlightFlash), 2000);

      if (window.matchMedia("(max-width: 1024px)").matches) {
        setIsTocOpen(false);
      }
      return;
    }

    // Not found in the main document — it may be a heading inside the
    // sandboxed iframe. We can no longer reach into its DOM directly, so
    // ask it (over postMessage) for the element's rect, then ask it to
    // flash-highlight itself; both operations happen inside the iframe's
    // own execution context.
    if (iframeRef.current) {
      let selector = `#${id}`;
      try {
        selector = `#${CSS.escape(id)}`;
      } catch {}
      const rect = await requestIframeSelectorRect(selector);
      if (rect) {
        const y =
          iframeRef.current.getBoundingClientRect().top +
          rect.top +
          window.scrollY -
          100;
        window.scrollTo({ top: y, behavior: "smooth" });
        try {
          iframeRef.current.contentWindow?.postMessage(
            { source: "polaris-host", type: "flashHighlight", id },
            "*",
          );
        } catch {}
        if (window.matchMedia("(max-width: 1024px)").matches) {
          setIsTocOpen(false);
        }
      }
    }
  };

  return (
    <div className={styles.layout}>
      {/* CENTER COLUMN: Content */}
      <div className={styles.contentColumn}>
        <ReadingPreferencesPanel
          isOpen={showPreferences}
          onToggle={() => setShowPreferences(!showPreferences)}
          fontSize={fontSize}
          onFontSizeChange={setFontSize}
          showMarginNotes={showMarginNotes}
          onShowMarginNotesChange={setShowMarginNotes}
          forceDarkMode={forceDarkMode}
          onForceDarkModeChange={setForceDarkMode}
        />

        {/* Tombol Mode Catatan untuk full app mode */}
        {isFullAppMode && (
          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              marginBottom: "12px",
            }}
          >
            <button
              className={styles.prefButton}
              onClick={() => {
                setIsNoteMode(!isNoteMode);
                setPinDraft(null);
                setIsAddingNoteTo(null);
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                backgroundColor: isNoteMode ? "var(--primary, #3b82f6)" : "",
                color: isNoteMode ? "#ffffff" : "",
              }}
            >
              <MessageSquare size={15} />{" "}
              {isNoteMode
                ? t("noteModeOn", { defaultMessage: "Mode Catatan: ON" })
                : t("noteModeOff", { defaultMessage: "Mode Catatan: OFF" })}
            </button>
          </div>
        )}

        {/* Panel catatan global (muncul di bawah tombol) */}
        {isFullAppMode && isAddingGlobalNote && (
          <div
            style={{
              background: "var(--surface-card)",
              border: "1px solid var(--border)",
              borderRadius: "8px",
              padding: "12px",
              marginBottom: "12px",
            }}
          >
            <textarea
              value={newGlobalNoteContent}
              onChange={(e) => setNewGlobalNoteContent(e.target.value)}
              placeholder={t("writeNotePlaceholder")}
              autoFocus
              style={{
                width: "100%",
                minHeight: "80px",
                resize: "vertical",
                borderRadius: "6px",
                padding: "8px",
                background: "var(--surface-hover)",
                border: "1px solid var(--border)",
                color: "var(--text-primary)",
              }}
            />
            <div className={styles.noteActions} style={{ marginTop: "8px" }}>
              <button
                onClick={handleSaveGlobalNote}
                className={styles.btnPrimary}
              >
                <Save size={14} /> {tCommon("save")}
              </button>
              <button
                onClick={() => {
                  setIsAddingGlobalNote(false);
                  setNewGlobalNoteContent("");
                }}
              >
                {tCommon("cancel")}
              </button>
            </div>
          </div>
        )}

        <div
          className={`${styles.wrapper} ${styles[`font-${fontSize}`]} ${!showMarginNotes ? styles.wrapperCentered : ""}`}
        >
          <div
            ref={containerRef}
            className={styles.contentContainer}
            style={isFullAppMode ? { position: "relative" } : {}}
          >
            <StaticHtmlRenderer html={cleanHtml} />

            {/* Note Mode Overlay (only in full app mode) */}
            {isFullAppMode && (
              <div
                className={styles.noteModeOverlay}
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  pointerEvents: isNoteMode ? "auto" : "none",
                  cursor: isNoteMode ? "crosshair" : "default",
                  zIndex: 10,
                  backgroundColor: isNoteMode
                    ? "rgba(0,0,0,0.05)"
                    : "transparent",
                }}
                onClick={
                  isNoteMode
                    ? async (e) => {
                        const overlay = e.currentTarget;
                        const pointerClientX = e.clientX;
                        const pointerClientY = e.clientY;

                        if (iframeRef.current) {
                          overlay.style.pointerEvents = "none";

                          const iframeRect =
                            iframeRef.current.getBoundingClientRect();
                          const clientX = pointerClientX - iframeRect.left;
                          const clientY = pointerClientY - iframeRect.top;
                          const found = await requestIframeElementFromPoint(
                            clientX,
                            clientY,
                          );

                          overlay.style.pointerEvents = "auto";

                          if (found) {
                            const { selector, rect: elRect } = found;

                            const pctX =
                              ((clientX - elRect.left) / elRect.width) * 100;
                            const pctY =
                              ((clientY - elRect.top) / elRect.height) * 100;

                            const targetId = `iframe:${selector}:${pctX.toFixed(2)}:${pctY.toFixed(2)}`;

                            const overlayRect = overlay.getBoundingClientRect();
                            const px =
                              ((pointerClientX - overlayRect.left) /
                                overlayRect.width) *
                              100;
                            const py =
                              ((pointerClientY - overlayRect.top) /
                                overlayRect.height) *
                              100;

                            setPinDraft({
                              x: pointerClientX - overlayRect.left,
                              y: pointerClientY - overlayRect.top,
                              px,
                              py,
                              targetId,
                            });
                            setIsAddingNoteTo(targetId);
                            if (
                              window.matchMedia("(max-width: 1200px)").matches
                            ) {
                              setMobileNoteTargetId(targetId);
                            }

                            setTimeout(() => {
                              if (updatePositionsRef.current)
                                updatePositionsRef.current();
                            }, 10);
                            return;
                          }
                        }

                        // Fallback
                        const rect = overlay.getBoundingClientRect();
                        const x = pointerClientX - rect.left;
                        const y = pointerClientY - rect.top;
                        const px = (x / rect.width) * 100;
                        const py = (y / rect.height) * 100;
                        const targetId = `coord:${px.toFixed(2)}:${py.toFixed(2)}`;
                        setPinDraft({ x, y, px, py, targetId });
                        setIsAddingNoteTo(targetId);
                        if (window.matchMedia("(max-width: 1200px)").matches) {
                          setMobileNoteTargetId(targetId);
                        }
                      }
                    : undefined
                }
              >
                {notes
                  .filter(
                    (n) =>
                      n.targetId.startsWith("coord:") ||
                      n.targetId.startsWith("iframe:"),
                  )
                  .map((note) => {
                    const isIframe = note.targetId.startsWith("iframe:");

                    let px = "0";
                    let py = "0";

                    if (isIframe) {
                      const pos = iframePinPositions[note.targetId];
                      if (!pos) return null; // Don't render until position is calculated
                      px = pos.px.toString();
                      py = pos.py.toString();
                    } else {
                      const parts = note.targetId.split(":");
                      px = parts[1];
                      py = parts[2];
                    }

                    const isHighlighted =
                      hoveredCoordId === note.targetId ||
                      mobileNoteTargetId === note.targetId;
                    return (
                      <div
                        key={note.id}
                        className={`${styles.notePin} ${isHighlighted ? styles.notePinHighlighted : ""}`}
                        onMouseEnter={() => setHoveredCoordId(note.targetId)}
                        onMouseLeave={() => setHoveredCoordId(null)}
                        style={{
                          position: "absolute",
                          left: `${px}%`,
                          top: `${py}%`,
                          transform: "translate(-50%, -50%)",
                          pointerEvents: "auto",
                        }}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (
                            window.matchMedia("(max-width: 1200px)").matches
                          ) {
                            setMobileNoteTargetId(note.targetId);
                            setIsAddingNoteTo(null);
                          } else {
                            scrollToElement(note.targetId);
                          }
                        }}
                      >
                        <MessageCircle size={14} />
                      </div>
                    );
                  })}

                {/* Draft Pin */}
                {pinDraft &&
                  (() => {
                    let px = pinDraft.px.toString();
                    let py = pinDraft.py.toString();
                    if (pinDraft.targetId.startsWith("iframe:")) {
                      const pos = iframePinPositions[pinDraft.targetId];
                      if (pos) {
                        px = pos.px.toString();
                        py = pos.py.toString();
                      }
                    }

                    return (
                      <div
                        className={styles.notePinDraft}
                        style={{
                          position: "absolute",
                          left: `${px}%`,
                          top: `${py}%`,
                          transform: "translate(-50%, -50%)",
                          pointerEvents: "auto",
                        }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <MapPin size={16} />
                      </div>
                    );
                  })()}
              </div>
            )}

            {/* Mobile dot notes */}
            {showMarginNotes &&
              Object.entries(mobileDotPositions).map(([targetId, top]) => {
                const count = notes.filter(
                  (note) => note.targetId === targetId,
                ).length;
                if (count === 0) return null;

                return (
                  <button
                    key={targetId}
                    type="button"
                    className={`${styles.mobileNoteDot} ${hoveredCoordId === targetId || mobileNoteTargetId === targetId ? styles.mobileNoteDotHighlighted : ""}`}
                    onMouseEnter={() => handleNoteHover(targetId, true)}
                    onMouseLeave={() => handleNoteHover(targetId, false)}
                    style={{ top }}
                    aria-label={t("notesCountDesc", { count })}
                    onClick={(event) => {
                      event.stopPropagation();
                      setMobileNoteTargetId(targetId);
                      setIsAddingNoteTo(null);
                    }}
                  >
                    {count > 1 ? count : ""}
                  </button>
                );
              })}

            {/* HOVER ADD NOTE BUTTON */}
            {showMarginNotes && hoveredBlock && !isAddingNoteTo && (
              <button
                className={styles.addNoteFloatingBtn}
                style={{ top: hoveredBlock.top, left: "calc(100% + 16px)" }}
                onClick={() => setIsAddingNoteTo(hoveredBlock.id)}
                title={t("addNote")}
              >
                <PlusCircle size={20} />
              </button>
            )}

            {/* MARGIN NOTES (GOOGLE DOCS STYLE) */}
            {showMarginNotes && (
              <div className={styles.marginNotesContainer}>
                {Array.from(
                  new Set([
                    ...Object.keys(groupedNotes),
                    ...(isAddingNoteTo ? [isAddingNoteTo] : []),
                  ]),
                ).map((targetId) => {
                  const blockNotes = groupedNotes[targetId] || [];
                  const isAddingToThis = isAddingNoteTo === targetId;
                  const isMinimized =
                    (minimizedNotes[targetId] || false) && !isAddingToThis;

                  return (
                    <div
                      key={targetId}
                      id={`notecard-group-${targetId}`}
                      className={`${styles.marginNoteCard} ${isAddingToThis ? styles.editingCard : ""} ${(targetId.startsWith("coord:") || targetId.startsWith("iframe:")) && (hoveredCoordId === targetId || mobileNoteTargetId === targetId) ? styles.marginNoteCardHighlighted : ""}`}
                      style={{
                        display:
                          targetId.startsWith("iframe:") &&
                          !isAddingToThis &&
                          notePositions[targetId] === undefined
                            ? "none"
                            : "flex",
                        top:
                          notePositions[targetId] ??
                          (targetId === hoveredBlock?.id
                            ? hoveredBlock.top
                            : (targetId.startsWith("coord:") ||
                                  targetId.startsWith("iframe:")) &&
                                pinDraft &&
                                pinDraft.targetId === targetId
                              ? pinDraft.y
                              : 0),
                      }}
                      onMouseEnter={() => handleNoteHover(targetId, true)}
                      onMouseLeave={() => handleNoteHover(targetId, false)}
                    >
                      {blockNotes.length >= 1 && !isAddingToThis && (
                        <button
                          className={styles.noteGroupHeader}
                          onClick={() =>
                            setMinimizedNotes((prev) => ({
                              ...prev,
                              [targetId]: !isMinimized,
                            }))
                          }
                        >
                          <span>
                            {t("notesCount", { count: blockNotes.length })}
                          </span>
                          {isMinimized ? (
                            <ChevronDown size={14} />
                          ) : (
                            <ChevronUp size={14} />
                          )}
                        </button>
                      )}

                      {!isMinimized && (
                        <div className={styles.notesListScroll}>
                          {blockNotes.map((note, index) => (
                            <div
                              key={note.id}
                              className={styles.singleNoteItem}
                              style={{
                                marginBottom:
                                  index !== blockNotes.length - 1 ||
                                  isAddingToThis
                                    ? "12px"
                                    : "0",
                              }}
                            >
                              {editingNoteId === note.id ? (
                                <div className={styles.noteEditor}>
                                  <textarea
                                    value={editNoteContent}
                                    onChange={(e) =>
                                      setEditNoteContent(e.target.value)
                                    }
                                    autoFocus
                                  />
                                  <div className={styles.noteActions}>
                                    <button
                                      onClick={() => handleUpdateNote(note.id)}
                                      className={styles.btnPrimary}
                                    >
                                      <Save size={14} /> {tCommon("save")}
                                    </button>
                                    <button
                                      onClick={() => setEditingNoteId(null)}
                                    >
                                      {tCommon("cancel")}
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <>
                                  <p>{note.content}</p>
                                  <div className={styles.noteMeta}>
                                    <span>
                                      {formatNoteDate(note.createdAt)}
                                    </span>
                                    <div className={styles.noteMetaActions}>
                                      <button
                                        onClick={() => {
                                          setEditingNoteId(note.id);
                                          setEditNoteContent(note.content);
                                        }}
                                      >
                                        <Edit2 size={12} />
                                      </button>
                                      <button
                                        onClick={() =>
                                          setDeleteConfirmId(note.id)
                                        }
                                      >
                                        <Trash2 size={12} />
                                      </button>
                                    </div>
                                  </div>
                                </>
                              )}
                              {(index !== blockNotes.length - 1 ||
                                isAddingToThis) && (
                                <hr className={styles.noteDivider} />
                              )}
                            </div>
                          ))}

                          {/* NEW NOTE FORM FOR THIS BLOCK */}
                          {isAddingToThis && (
                            <div className={styles.noteEditor}>
                              <textarea
                                value={newNoteContent}
                                onChange={(e) =>
                                  setNewNoteContent(e.target.value)
                                }
                                placeholder={t("writeNotePlaceholder")}
                                autoFocus
                              />
                              <div className={styles.noteActions}>
                                <button
                                  onClick={handleSaveNote}
                                  className={styles.btnPrimary}
                                >
                                  <Save size={14} /> {tCommon("save")}
                                </button>
                                <button
                                  onClick={() => {
                                    setIsAddingNoteTo(null);
                                    setPinDraft(null);
                                    setNewNoteContent("");
                                  }}
                                >
                                  {tCommon("cancel")}
                                </button>
                              </div>
                            </div>
                          )}

                          {!isAddingToThis && (
                            <button
                              type="button"
                              onClick={() => {
                                setIsAddingNoteTo(targetId);
                                setNewNoteContent("");
                              }}
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "6px",
                                background: "none",
                                border: "1px dashed var(--border)",
                                borderRadius: "6px",
                                width: "100%",
                                padding: "8px",
                                justifyContent: "center",
                                color: "var(--text-secondary)",
                                cursor: "pointer",
                                marginTop: "8px",
                                fontSize: "13px",
                                transition: "all 0.2s",
                              }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.background =
                                  "var(--surface-hover)";
                                e.currentTarget.style.color = "var(--primary)";
                                e.currentTarget.style.borderColor =
                                  "var(--primary)";
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.background = "none";
                                e.currentTarget.style.color =
                                  "var(--text-secondary)";
                                e.currentTarget.style.borderColor =
                                  "var(--border)";
                              }}
                            >
                              <PlusCircle size={14} />
                              {t("addNote")}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {showMarginNotes && mobileNoteTargetId && (
        <div
          className={`${styles.mobileNoteOverlay} ${mobileNoteTargetId.startsWith("coord:") || mobileNoteTargetId.startsWith("iframe:") ? styles.mobileNoteOverlayClear : ""}`}
          onClick={() => {
            setMobileNoteTargetId(null);
            setIsAddingNoteTo(null);
            setPinDraft(null);
            setNewNoteContent("");
          }}
        >
          <div
            className={styles.mobileNoteSheet}
            onClick={(event) => event.stopPropagation()}
          >
            <div className={styles.mobileNoteHeader}>
              <h4>{t("paragraphNotesTitle")}</h4>
              <button
                type="button"
                className={styles.mobileNoteClose}
                onClick={() => {
                  setMobileNoteTargetId(null);
                  setIsAddingNoteTo(null);
                  setPinDraft(null);
                  setNewNoteContent("");
                }}
                aria-label={t("closeNotesLabel")}
              >
                <X size={18} />
              </button>
            </div>

            {mobileTargetNotes.length > 0 && (
              <div className={styles.mobileNoteList}>
                {mobileTargetNotes.map((note) => (
                  <div key={note.id} className={styles.mobileNoteCard}>
                    {editingNoteId === note.id ? (
                      <div className={styles.noteEditor}>
                        <textarea
                          value={editNoteContent}
                          onChange={(event) =>
                            setEditNoteContent(event.target.value)
                          }
                          autoFocus
                        />
                        <div className={styles.noteActions}>
                          <button
                            onClick={() => handleUpdateNote(note.id)}
                            className={styles.btnPrimary}
                          >
                            <Save size={14} /> {tCommon("save")}
                          </button>
                          <button onClick={() => setEditingNoteId(null)}>
                            {tCommon("cancel")}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <p>{note.content}</p>
                        <div className={styles.noteMeta}>
                          <span>{formatNoteDate(note.createdAt)}</span>
                          <div className={styles.noteMetaActions}>
                            <button
                              onClick={() => {
                                setEditingNoteId(note.id);
                                setEditNoteContent(note.content);
                              }}
                              aria-label={tCommon("edit") || "Edit"}
                            >
                              <Edit2 size={13} />
                            </button>
                            <button
                              onClick={() => setDeleteConfirmId(note.id)}
                              aria-label={tCommon("delete") || "Delete"}
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            )}

            {isAddingNoteTo === mobileNoteTargetId ? (
              <div className={styles.noteEditor}>
                <textarea
                  value={newNoteContent}
                  onChange={(event) => setNewNoteContent(event.target.value)}
                  placeholder={t("writeNotePlaceholder")}
                  autoFocus
                />
                <div className={styles.noteActions}>
                  <button
                    onClick={handleSaveNote}
                    className={styles.btnPrimary}
                  >
                    <Save size={14} /> {tCommon("save")}
                  </button>
                  <button
                    onClick={() => {
                      setIsAddingNoteTo(null);
                      setPinDraft(null);
                      setNewNoteContent("");
                    }}
                  >
                    {tCommon("cancel")}
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                className={styles.mobileAddNoteButton}
                onClick={() => setIsAddingNoteTo(mobileNoteTargetId)}
              >
                <PlusCircle size={16} />
                {t("addNote")}
              </button>
            )}
          </div>
        </div>
      )}

      {/* RIGHT SIDEBAR: Notes List */}
      <button
        className={`${styles.notesToggleButton} ${isNotesOpen ? styles.notesToggleHidden : ""}`}
        onClick={() => setIsNotesOpen(true)}
        aria-label={t("openNotes")}
      >
        <MessageSquare size={20} />
      </button>

      {isNotesOpen && (
        <div
          className={styles.sidebarOverlay}
          onClick={() => setIsNotesOpen(false)}
        />
      )}

      <aside
        className={`${styles.sidebarColumn} ${isNotesOpen ? styles.sidebarOpen : ""}`}
      >
        <div className={styles.tocWrapper}>
          <div className={styles.tocHeader}>
            <h4 className={styles.tocTitle}>
              <MessageSquare size={16} /> {t("materialNotesTitle")}
            </h4>
            <button
              className={styles.tocCloseButton}
              onClick={() => setIsNotesOpen(false)}
            >
              &times;
            </button>
          </div>

          {notes.length === 0 ? (
            <div className={styles.emptyNotes}>
              <p>{t("noNotesDesc1")}</p>
              <small>{t("noNotesDesc2")}</small>
            </div>
          ) : (
            <ul className={styles.notesList}>
              {notes.map((note) => (
                <li
                  key={note.id}
                  className={styles.noteListItem}
                  onClick={() => scrollToElement(note.targetId)}
                  style={
                    isFullAppMode && note.targetId === APP_GLOBAL_ID
                      ? { cursor: "default" }
                      : {}
                  }
                >
                  <div className={styles.noteListContent}>{note.content}</div>
                  <div className={styles.noteListDate}>
                    {formatNoteDateTime(note.createdAt)}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>

      {/* RIGHT SIDEBAR: TOC */}
      <TocSidebar
        toc={toc}
        activeId={activeId}
        isOpen={isTocOpen}
        onOpen={() => setIsTocOpen(true)}
        onClose={() => setIsTocOpen(false)}
        onSelect={scrollToElement}
        openLabel={t("openToc")}
        title={t("tocTitle")}
      />

      {/* ─── Delete Confirmation Modal ─────────────────────────────────────────── */}
      <ConfirmDialog
        isOpen={deleteConfirmId !== null}
        title={t("deleteConfirmTitle")}
        description={t("deleteConfirmDesc")}
        confirmLabel={tCommon("delete")}
        onCancel={() => setDeleteConfirmId(null)}
        onConfirm={() => {
          if (deleteConfirmId) handleDeleteNote(deleteConfirmId);
          setDeleteConfirmId(null);
        }}
      />
    </div>
  );
}
