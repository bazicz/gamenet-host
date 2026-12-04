
(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const ready = $("ready");
  const running = $("running");
  const startButton = $("startButton");
  const retryButton = $("retryButton");
  const cacheStatus = $("cacheStatus");

  let started = false;

  function show(view) {
    [ready, running, $("success"), $("error")].forEach((el) => {
      if (el) el.classList.add("hidden");
    });
    view.classList.remove("hidden");
  }

  async function prepareShell() {
    startButton.disabled = true;
    cacheStatus.textContent = "در حال آماده‌سازی صفحه...";

    try {
      if ("caches" in window && "serviceWorker" in navigator) {
        await navigator.serviceWorker.register("./service-worker.js");
        await navigator.serviceWorker.ready;

        const cache = await caches.open("gamenet-shell-v2");

        await cache.addAll([
          "./",
          "./index.html",
          "./style.css",
          "./app.js",
          "./assets/gamenet-logo.webp",
          "./manifest.webmanifest"
        ]);
      }
    } catch (error) {
      console.warn("GameNet shell cache:", error);
    }

    cacheStatus.textContent =
      "در صورت خاموش شدن کنسول ابتدا کش مرورگر را پاک کنید، سپس عملیات را مجدداً تکرار کنید.";

    startButton.disabled = false;
  }

  function openKaroHost() {
    if (started) return;

    started = true;
    startButton.disabled = true;

    show(running);

    $("stageText").textContent =
      "در حال باز کردن هسته اصلی Karo...";

    $("progressLabel").textContent =
      "انتقال به هاست اصلی";

    window.location.replace("./g2allpro/");
  }

  startButton.addEventListener("click", openKaroHost);

  if (retryButton) {
    retryButton.addEventListener("click", () => {
      started = false;
      show(ready);
      prepareShell();
    });
  }

  prepareShell();
})();
