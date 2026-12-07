import assert from "node:assert/strict";
import test from "node:test";

import {
  APP_STORE_URL,
  SESSION_END_CAMPAIGN_TOKEN,
  createAppStoreAnalyticsParams,
  createAppStoreDestination,
  isIosSafariWebVisitor,
  shouldShowIosSessionHandoff,
} from "../../src/lib/app-store-attribution.ts";

const IPHONE_SAFARI_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";
const IPAD_DESKTOP_SAFARI_UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15";
const IOS_WKWEBVIEW_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148";
const ANDROID_CHROME_UA =
  "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";
const MAC_DESKTOP_SAFARI_UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15";
const WINDOWS_CHROME_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

test("shouldShowIosSessionHandoff matches signed-out iOS Safari/mobile web visitors only", () => {
  assert.equal(
    shouldShowIosSessionHandoff({
      userAgent: IPHONE_SAFARI_UA,
      maxTouchPoints: 5,
      isStandalone: false,
      isNativeWrapper: false,
      isAuthenticated: false,
    }),
    true,
  );

  assert.equal(
    shouldShowIosSessionHandoff({
      userAgent: IPAD_DESKTOP_SAFARI_UA,
      maxTouchPoints: 5,
      isStandalone: false,
      isNativeWrapper: false,
      isAuthenticated: false,
    }),
    true,
  );

  // Exclude signed-in, standalone PWA, native wrappers, and bare WKWebViews
  assert.equal(
    shouldShowIosSessionHandoff({
      userAgent: IPHONE_SAFARI_UA,
      isAuthenticated: true,
    }),
    false,
  );
  assert.equal(
    shouldShowIosSessionHandoff({
      userAgent: IPHONE_SAFARI_UA,
      isStandalone: true,
    }),
    false,
  );
  assert.equal(
    shouldShowIosSessionHandoff({
      userAgent: IPHONE_SAFARI_UA,
      isNativeWrapper: true,
    }),
    false,
  );
  assert.equal(
    isIosSafariWebVisitor({ userAgent: IOS_WKWEBVIEW_UA }),
    false,
  );

  // Exclude Android and desktop browsers
  assert.equal(
    isIosSafariWebVisitor({ userAgent: ANDROID_CHROME_UA, maxTouchPoints: 5 }),
    false,
  );
  assert.equal(
    isIosSafariWebVisitor({ userAgent: MAC_DESKTOP_SAFARI_UA, maxTouchPoints: 0 }),
    false,
  );
  assert.equal(
    isIosSafariWebVisitor({ userAgent: WINDOWS_CHROME_UA, maxTouchPoints: 0 }),
    false,
  );
});

test("builds session_end App Store destination with ct=dbe_session_end and matching GA4 params", () => {
  const currentUrl = new URL(
    "https://deepbreathingexercises.com/breathe/box?utm_source=google",
  );
  const destination = createAppStoreDestination({
    currentUrl,
    campaignToken: SESSION_END_CAMPAIGN_TOKEN,
  });
  const parsed = new URL(destination);

  assert.equal(`${parsed.origin}${parsed.pathname}`, APP_STORE_URL);
  assert.equal(parsed.searchParams.get("pt"), "129077591");
  assert.equal(parsed.searchParams.get("ct"), "dbe_session_end");
  assert.equal(parsed.searchParams.get("mt"), "8");

  const params = createAppStoreAnalyticsParams({
    currentUrl,
    destination,
    variant: "session_end",
  });
  assert.equal(params.app_store_placement, "session_end");
  assert.equal(params.placement, "session_end");
  assert.equal(params.apple_campaign, "dbe_session_end");
  assert.equal(params.origin_path, "/breathe/box");
  assert.equal(params.link_domain, "apps.apple.com");
  assert.equal(params.outbound, true);
  assert.equal(params.utm_source, "google");
});
