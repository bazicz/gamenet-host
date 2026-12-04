(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const ready = $("ready");
  const running = $("running");
  const startButton = $("startButton");
  const retryButton = $("retryButton");
  const cacheStatus = $("cacheStatus");
  const countdownEl = $("countdown");
  let countdownTimer = null;
  let started = false;

  function show(view) {
    [ready, running, $("success"), $("error")].forEach((el) => {
      if (el) el.classList.add("hidden");
    });
    view.classList.remove("hidden");
  }

  function stopCountdown() {
    if (countdownTimer !== null) {
      clearInterval(countdownTimer);
      countdownTimer = null;
    }
  }

  async function prepareShell() {
    // Cache only the GameNet landing-page assets here. Karo keeps and manages
    // its own original exploit files and cache inside ./g2allpro/.
    if (!("caches" in window) || !("serviceWorker" in navigator)) {
      cacheStatus.textContent = "صفحه آماده است؛ در حال ورود به هسته Karo...";
      startButton.disabled = false;
      beginCountdown();
      return;
    }

    try {
      await navigator.serviceWorker.register("./service-worker.js");
      await navigator.serviceWorker.ready;
      const cache = await caches.open("gamenet-shell-v2");
      await cache.addAll([
        "./", "./index.html", "./style.css", "./app.js",
        "./assets/gamenet-logo.webp", "./manifest.webmanifest"
      ]);
      cacheStatus.textContent = "صفحه GameNet آماده شد؛ فایل‌های Karo در مرحله بعد بررسی می‌شوند.";
      startButton.disabled = false;
      beginCountdown();
    } catch (error) {
      // Do not block the original Karo host if the optional shell cache fails.
      cacheStatus.textContent = "در حال ورود به هسته اصلی Karo...";
      startButton.disabled = false;
      beginCountdown();
    }
  }

  function beginCountdown() {
    stopCountdown();
    let remaining = 5;
    countdownEl.textContent = String(remaining);
    countdownTimer = setInterval(() => {
      remaining -= 1;
      countdownEl.textContent = String(Math.max(remaining, 0));
      if (remaining <= 0) {
        stopCountdown();
        openKaroHost();
      }
    }, 1000);
  }

  function openKaroHost() {
    if (started) return;
    started = true;
    stopCountdown();
    show(running);
    $("stageText").textContent = "در حال باز کردن هسته اصلی Karo...";
    $("progressLabel").textContent = "انتقال به هاست اصلی";
    // Navigate to the real, existing Karo host. Do not iframe it and do not
    // claim exploit success here; Karo performs its own firmware detection,
    // payload loading, and cache handling.
    window.location.replace("./g2allpro/");
  }

  startButton.addEventListener("click", openKaroHost);
  if (retryButton) {
    retryButton.addEventListener("click", () => {
      started = false;
      show(ready);
      startButton.disabled = false;
      beginCountdown();
    });
  }

  prepareShell();
})();
