(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const ready = $("ready"), running = $("running"), success = $("success"), error = $("error");
  const startButton = $("startButton"), retryButton = $("retryButton");
  const cacheStatus = $("cacheStatus"), countdownEl = $("countdown");
  let countdownTimer = null;
  let started = false;

  function show(view) {
    [ready, running, success, error].forEach((el) => el.classList.add("hidden"));
    view.classList.remove("hidden");
  }

  function stopCountdown() {
    if (countdownTimer !== null) {
      clearInterval(countdownTimer);
      countdownTimer = null;
    }
  }

  // This page shell caches its own UI assets. The original host's exploit payloads
  // must be added to the precache list and connected through its original entry point.
  async function preparePageCache() {
    if (!("caches" in window) || !("serviceWorker" in navigator)) {
      cacheStatus.textContent = "مرورگر امکان کش آفلاین این صفحه را فراهم نکرد.";
      startButton.disabled = false;
      beginCountdown();
      return;
    }
    try {
      await navigator.serviceWorker.register("./service-worker.js");
      await navigator.serviceWorker.ready;
      const cache = await caches.open("gamenet-shell-v1");
      await cache.addAll([
        "./", "./index.html", "./style.css", "./app.js",
        "./assets/gamenet-logo.webp", "./manifest.webmanifest"
      ]);
      cacheStatus.textContent = "فایل‌های رابط GameNet ذخیره شدند.";
      startButton.disabled = false;
      beginCountdown();
    } catch (e) {
      cacheStatus.textContent = "کش کامل نشد؛ برای جلوگیری از اجرای ناقص، شروع خودکار غیرفعال شد.";
      startButton.disabled = false;
      $("autoStatus").textContent = "برای ادامه، START را دستی انتخاب کنید.";
    }
  }

  function beginCountdown() {
    let remaining = 5;
    countdownEl.textContent = String(remaining);
    countdownTimer = setInterval(() => {
      remaining -= 1;
      countdownEl.textContent = String(Math.max(remaining, 0));
      if (remaining <= 0) {
        stopCountdown();
        beginHostOperation();
      }
    }, 1000);
  }

  function beginHostOperation() {
    if (started || startButton.disabled) return;
    started = true;
    stopCountdown();
    show(running);
    $("stageText").textContent = "در حال تحویل کنترل به هسته هاست...";
    $("progressLabel").textContent = "در انتظار پاسخ هسته اصلی";
    $("progressBar").style.width = "12%";

    // Integration contract: the upstream host adapter must listen for this event
    // and call window.GameNetHost.reportProgress(...) / reportSuccess() / reportError().
    const integration = window.GameNetHost;
    if (integration && typeof integration.start === "function") {
      try {
        integration.start({
          onProgress(percent, message) {
            const p = Math.max(0, Math.min(100, Number(percent) || 0));
            $("progressBar").style.width = p + "%";
            $("stageText").textContent = message || "در حال اجرای عملیات...";
            $("progressLabel").textContent = p + "%";
          },
          onSuccess() { reportSuccess(); },
          onError(message) { reportError(message); }
        });
      } catch (e) {
        reportError("اتصال به هسته هاست با خطا مواجه شد.");
      }
    } else {
      window.dispatchEvent(new CustomEvent("gamenet:start"));
      // Do not show a fake success or fabricated progress. The original exploit
      // source has not yet been integrated into this shell.
      $("stageText").textContent = "رابط آماده است؛ اتصال هسته اصلی Karo هنوز انجام نشده است.";
      $("progressLabel").textContent = "در انتظار اتصال هسته اکسپلویت";
    }
  }

  function reportSuccess() {
    stopCountdown();
    $("progressBar").style.width = "100%";
    show(success);
  }

  function reportError(message) {
    stopCountdown();
    $("errorText").textContent = message || "اجرای عملیات ناموفق بود.";
    show(error);
  }

  startButton.addEventListener("click", beginHostOperation);
  retryButton.addEventListener("click", () => {
    started = false;
    show(ready);
    startButton.disabled = false;
    beginCountdown();
  });

  // Public callbacks for a verified adapter added alongside the original host.
  window.GameNetUI = { reportSuccess, reportError };
  preparePageCache();
})();