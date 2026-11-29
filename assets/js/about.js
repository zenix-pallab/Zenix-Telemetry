"use strict";
/* ==========================================================================
   Zenix Telemetry — about.js
   Developer card (opened from the info button and the footer).
   ========================================================================== */

function bindAbout(){
  const d = $("#dA");
  const open = () => openDialog(d);
  $("#aboutTop").onclick = open;
  $("#aboutBtn").onclick = open;
  $("#aX").onclick = () => closeDialog(d);
  $("#yr").textContent = new Date().getFullYear();
  if (location.hash === "#about") open();          // zenix-telemetry.vercel.app/#about opens the card directly
}
