(() => {
  // اگه دوباره اجرا شد یعنی می‌خوای خاموشش کنی
  if (window.__zoomLens) { window.__zoomLens(); return; }

  let zoom = 2.5;       // میزان بزرگ‌نمایی
  const SIZE = 180;     // قطر ذره‌بین گرد
  let mx = -1, my = -1, ready = false, timer = null;

  // ذره‌بین گرد که دقیقاً زیر نشانگره
  const lens = document.createElement("div");
  lens.style.cssText =
    `position:fixed;z-index:2147483647;width:${SIZE}px;height:${SIZE}px;` +
    "border:3px solid #ff3b30;border-radius:50%;background-color:#fff;" +
    "box-shadow:0 4px 20px rgba(0,0,0,.5);pointer-events:none;" +
    "background-repeat:no-repeat;display:none;";

  // مخفی کردن نشانگر اصلی ماوس تا ذره‌بین جاش رو بگیره
  const style = document.createElement("style");
  style.textContent = "* { cursor: none !important; }";

  document.documentElement.append(lens, style);

  function update() {
    if (!ready || mx < 0) return;
    lens.style.display = "block";
    lens.style.left = mx - SIZE / 2 + "px";
    lens.style.top = my - SIZE / 2 + "px";
    lens.style.backgroundSize =
      `${window.innerWidth * zoom}px ${window.innerHeight * zoom}px`;
    lens.style.backgroundPosition =
      `${-(mx * zoom - SIZE / 2)}px ${-(my * zoom - SIZE / 2)}px`;
  }

  async function capture() {
    ready = false;
    lens.style.display = "none";
    await new Promise((r) => setTimeout(r, 60)); // صبر تا ذره‌بین از عکس حذف شه
    try {
      const resp = await chrome.runtime.sendMessage({ type: "capture" });
      lens.style.backgroundImage = `url("${resp.url}")`;
      ready = true;
      update();
    } catch (e) {
      close();
    }
  }

  function scheduleCapture() {
    lens.style.display = "none";
    clearTimeout(timer);
    timer = setTimeout(capture, 350); // بعد از ایستادن اسکرول، عکس تازه
  }

  const onMove = (e) => { mx = e.clientX; my = e.clientY; update(); };

  // چرخ ماوس: میزان زوم رو کم و زیاد می‌کنه (بدون اینکه صفحه اسکرول شه)
  const onWheel = (e) => {
    e.preventDefault();
    zoom += e.deltaY < 0 ? 0.25 : -0.25;
    zoom = Math.min(Math.max(zoom, 1.5), 8);
    update();
  };

  const onKey = (e) => { if (e.key === "Escape") close(); };

  function close() {
    clearTimeout(timer);
    lens.remove(); style.remove();
    document.removeEventListener("mousemove", onMove, true);
    document.removeEventListener("wheel", onWheel, true);
    document.removeEventListener("keydown", onKey, true);
    window.removeEventListener("scroll", scheduleCapture, true);
    window.removeEventListener("resize", scheduleCapture);
    delete window.__zoomLens;
  }

  window.__zoomLens = close;
  document.addEventListener("mousemove", onMove, true);
  document.addEventListener("wheel", onWheel, { capture: true, passive: false });
  document.addEventListener("keydown", onKey, true);
  window.addEventListener("scroll", scheduleCapture, true);
  window.addEventListener("resize", scheduleCapture);

  capture();
})();