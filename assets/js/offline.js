"use strict";
/* ==========================================================================
   Zenix Telemetry — offline.js
   Script for offline.html: retry button, and reopen the page when the internet returns.
   ========================================================================== */

const statusEl = document.getElementById("status");

function retry(){
  statusEl.textContent = "Checking your connection…";
  if (!navigator.onLine){
    setTimeout(() => { statusEl.textContent = "Still offline. This page will reopen the app as soon as you are connected."; }, 700);
    return;
  }
  location.reload();
}

document.getElementById("retry").addEventListener("click", retry);
addEventListener("online", () => location.reload());
