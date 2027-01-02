"use strict";
/* ==========================================================================
   Zenix Telemetry — offline.js
   The offline page: "Try again" button, and an automatic return when the internet is back.
   ========================================================================== */

(function(){
  const btn = document.getElementById("retry"), msg = document.getElementById("status");
  const go = () => {
    if (btn.disabled) return;
    btn.disabled = true; msg.textContent = "Taking you back…";
    document.querySelector(".of-ic").innerHTML = '<svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path class="tick" d="M5 13l4 4L19 7"/></svg>';
    document.body.classList.add("back");                       // green tick
    setTimeout(() => document.body.classList.add("bye"), 900); // then fade away
    setTimeout(() => location.replace("./"), 1350);
  };

  btn.addEventListener("click", () => {
    if (navigator.onLine === false){ msg.textContent = "Still offline. Check your Wi-Fi or mobile data."; return; }
    go();
  });
  window.addEventListener("online", () => { msg.textContent = "You're back online."; go(); });
})();
