"use strict";
/* ==========================================================================
   Zenix Telemetry — consent.js
   Welcome screen: asks for agreement to the Terms and Privacy Policy.
   ========================================================================== */

function bindConsent(){
  const d = $("#dT");
  if (!d) return;
  const agreed = () => store.get("dk:agreed", null) === TERMS_VERSION;
  let accepted = agreed();
  if (accepted) return;

  const logo = $("header svg");
  if (logo) $("#twLogo").append(logo.cloneNode(true));
  $("#twOk").addEventListener("click", () => {
    accepted = true;                       // also works when storage is blocked
    store.set("dk:agreed", TERMS_VERSION);
    closeDialog(d);
  });
  // Only the Continue button may close this screen (not Back, Esc, backdrop or swipe)
  d.addEventListener("close", () => { if (!accepted) openDialog(d); });
  openDialog(d);
  // The browser would focus the first link and draw a box around it, so focus the sheet itself
  d.tabIndex = -1;
  d.focus();
}
