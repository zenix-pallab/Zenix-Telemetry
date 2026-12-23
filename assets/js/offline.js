"use strict";
/* ==========================================================================
   Zenix Telemetry — offline.js
   The offline page: "Try again" button, and an automatic return when the internet is back.
   ========================================================================== */

(function(){
  const btn = document.getElementById("retry"), msg = document.getElementById("status");
  const go = () => { btn.disabled = true; msg.textContent = "Checking your connection…"; location.replace("./"); };

  btn.addEventListener("click", () => {
    if (navigator.onLine === false){ msg.textContent = "Still offline. Check your Wi-Fi or mobile data."; return; }
    go();
  });
  window.addEventListener("online", () => { msg.textContent = "You're back online."; setTimeout(go, 700); });
})();
