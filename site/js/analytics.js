// Cookieless usage analytics with PostHog, for a site that counts visits only
// at its deployed address. Expects ./posthog.js alongside it, imported only
// when a visit may be counted.

// Public project token: it can only send events. The project is shared with
// benbirt.io, eavesbard.com and tlog.benbirt.io, told apart by host.
const PROJECT_TOKEN = "phc_CsD5BihrYmNJRWUcFcugc5npamyPnW8666Y4bVGeYYDw";

// Whether a visit is counted: only at host, and not for an automated browser
// or one that asks not to be tracked. env fields match location.hostname and
// the navigator properties.
export function mayCount(env, host) {
  return env.hostname === host && !env.webdriver && env.doNotTrack !== "1" && env.globalPrivacyControl !== true;
}

function allowed(host) {
  return mayCount(
    {
      hostname: location.hostname,
      webdriver: navigator.webdriver,
      doNotTrack: navigator.doNotTrack,
      globalPrivacyControl: navigator.globalPrivacyControl,
    },
    host,
  );
}

// What may be sent of an event PostHog is about to send: no page title, and no
// address after its "#", where a site may keep what its user has written.
export function withoutContent(value) {
  if (typeof value === "string") return /^https?:/i.test(value) ? value.replace(/#[^]*$/, "") : value;
  if (Array.isArray(value)) return value.map(withoutContent);
  if (value === null || Object.getPrototypeOf(value ?? 0) !== Object.prototype) return value;
  return Object.fromEntries(
    Object.entries(value)
      .filter(([key]) => key !== "title")
      .map(([key, v]) => [key, withoutContent(v)]),
  );
}

function start(posthog) {
  posthog.init(PROJECT_TOKEN, {
    api_host: "https://eu.i.posthog.com",
    // Stores nothing in the browser; requires "Cookieless server hash mode" in
    // the PostHog project.
    cookieless_mode: "always",
    person_profiles: "never",
    // Nothing automatic; $pageview is sent explicitly by countVisits.
    autocapture: false,
    capture_pageview: false,
    capture_pageleave: false,
    rageclick: false,
    capture_dead_clicks: false,
    capture_heatmaps: false,
    capture_performance: false,
    capture_exceptions: false,
    disable_session_recording: true,
    disable_surveys: true,
    disable_product_tours: true,
    disable_conversations: true,
    disable_web_experiments: true,
    advanced_disable_flags: true,
    disable_external_dependency_loading: true,
    mask_personal_data_properties: true,
    before_send: withoutContent,
  });
}

let client;
let loading;
const queue = [];

function send({ name, ...properties }) {
  client.capture(name, properties);
}

function load() {
  loading ??= import("./posthog.js")
    .then(({ default: posthog }) => {
      start(posthog);
      client = posthog;
      for (const event of queue.splice(0)) send(event);
    })
    .catch(() => undefined); // Blocked or offline: count nothing.
}

// Counts a "$pageview" for this visit to the site deployed at host, and
// returns the function that counts further events: it takes
// { name, ...properties }.
export function countVisits(host) {
  const countEvent = (event) => {
    if (!allowed(host)) return;
    if (client) send(event);
    else {
      queue.push(event);
      load();
    }
  };
  // Wait for load so fetching posthog.js never delays the page.
  const pageview = () => countEvent({ name: "$pageview" });
  if (document.readyState === "complete") pageview();
  else window.addEventListener("load", pageview, { once: true });
  return countEvent;
}
