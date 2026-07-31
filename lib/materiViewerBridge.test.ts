import { describe, it, expect } from "vitest";
import { buildViewerBridgeScript } from "./materiViewerBridge";

describe("buildViewerBridgeScript", () => {
  it("embeds the given role into the generated script", () => {
    const mainScript = buildViewerBridgeScript("main");
    const blockScript = buildViewerBridgeScript("block");
    expect(mainScript).toContain('role: "main"');
    expect(blockScript).toContain('role: "block"');
  });

  it("wraps the output in a single <script> tag", () => {
    const out = buildViewerBridgeScript("main");
    expect(out.trim().startsWith("<script>")).toBe(true);
    expect(out.trim().endsWith("</script>")).toBe(true);
  });

  it("only listens for messages whose source is polaris-host", () => {
    const out = buildViewerBridgeScript("main");
    expect(out).toContain('msg.source !== "polaris-host"');
  });

  it("reports state back tagged as polaris-viz", () => {
    const out = buildViewerBridgeScript("block");
    expect(out).toContain('source: "polaris-viz"');
    expect(out).toContain('type: "state"');
  });
});
