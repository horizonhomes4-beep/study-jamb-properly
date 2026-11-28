(function(){
  "use strict";
  var deferredPrompt = null;
  var FLAG = "mc_pwa_installed";
  // Everything is resolved relative to this script so the app works at a domain root or inside a sub-folder.
  var scriptEl = document.currentScript || (function(){var s=document.getElementsByTagName("script");return s[s.length-1];})();
  var BASE = new URL(".", scriptEl && scriptEl.src ? scriptEl.src : location.href).href;

  function registerSW(){
    if(!("serviceWorker" in navigator)) return;
    window.addEventListener("load", function(){
      navigator.serviceWorker.register(BASE + "sw.js", {scope: BASE}).then(function(reg){
        // Quietly pick up new versions; never force-reload (that could interrupt a student mid-exam).
        setInterval(function(){ reg.update().catch(function(){}); }, 30*60*1000);
      }).catch(function(e){ console.warn("MATHCLOUD service worker registration failed", e); });
    });
  }

  function isStandalone(){
    try{
      return (window.matchMedia && (window.matchMedia("(display-mode: standalone)").matches ||
        window.matchMedia("(display-mode: fullscreen)").matches ||
        window.matchMedia("(display-mode: minimal-ui)").matches)) || window.navigator.standalone === true;
    }catch(e){ return false; }
  }
  function markInstalled(){ try{ localStorage.setItem(FLAG, "1"); }catch(e){} }
  function wasInstalled(){ try{ return localStorage.getItem(FLAG) === "1"; }catch(e){ return false; } }
  function removeInstallUI(){
    var w = document.getElementById("mathcloud-pwa-install-wrap"); if(w) w.remove();
    var g = document.getElementById("mathcloud-pwa-guide"); if(g) g.remove();
  }
  // The install button belongs ONLY on the landing page and the student dashboard (pages opt in with data-pwa-install).
  function pageWantsInstall(){ return !!(document.body && document.body.hasAttribute("data-pwa-install")); }

  function showGuide(){
    var existing = document.getElementById("mathcloud-pwa-guide");
    if(existing) existing.remove();
    var box = document.createElement("div");
    box.id = "mathcloud-pwa-guide";
    box.className = "mc-pwa-guide open";
    box.innerHTML =
      '<div class="mc-pwa-guide-card" role="dialog" aria-modal="true" aria-label="Install MATHCLOUD App">' +
        '<div class="mc-pwa-guide-head">' +
          '<div><h2>Install MATHCLOUD App</h2><p>Install MathCloud Tutorial on your device for a faster app-like learning experience.</p></div>' +
          '<button class="mc-pwa-close" type="button" aria-label="Close">×</button>' +
        '</div>' +
        '<div class="mc-pwa-platform"><h3>Android / Chrome</h3><p>Open the browser menu (⋮) and choose <b>Install app</b> or <b>Add to Home screen</b>.</p></div>' +
        '<div class="mc-pwa-platform"><h3>iPhone / iPad</h3><p>Open this website in Safari, tap <b>Share</b>, choose <b>Add to Home Screen</b>, then tap <b>Add</b>.</p></div>' +
        '<div class="mc-pwa-actions"><button class="btn btn-primary mc-pwa-close-action" type="button">Close</button></div>' +
      '</div>';
    document.body.appendChild(box);
    box.querySelector(".mc-pwa-close").addEventListener("click", function(){box.remove();});
    box.querySelector(".mc-pwa-close-action").addEventListener("click", function(){box.remove();});
    box.addEventListener("click", function(e){if(e.target === box) box.remove();});
  }

  async function installApp(){
    if(deferredPrompt){
      var p = deferredPrompt; deferredPrompt = null;
      p.prompt();
      try{
        var choice = await p.userChoice;
        if(choice && choice.outcome === "accepted"){ markInstalled(); removeInstallUI(); }
      }catch(e){}
      return;
    }
    showGuide();
  }

  function addInstallUI(){
    if(!pageWantsInstall() || isStandalone() || wasInstalled()) return;
    if(document.getElementById("mathcloud-pwa-install-wrap")) return;
    var wrap = document.createElement("div");
    wrap.id = "mathcloud-pwa-install-wrap";
    wrap.className = "mc-pwa-install-wrap";
    var btn = document.createElement("button");
    btn.id = "mathcloud-pwa-install";
    btn.type = "button";
    btn.className = "mc-pwa-install-btn";
    btn.textContent = "Install MATHCLOUD App";
    btn.setAttribute("aria-label", "Install MATHCLOUD App");
    btn.addEventListener("click", installApp);
    var note = document.createElement("span");
    note.className = "mc-pwa-install-note";
    note.textContent = "Install for easier access";
    wrap.appendChild(note);
    wrap.appendChild(btn);
    document.body.appendChild(wrap);
  }

  // These listeners are always attached so an install is detected on any page.
  window.addEventListener("beforeinstallprompt", function(e){
    e.preventDefault();
    deferredPrompt = e;
    try{ localStorage.removeItem(FLAG); }catch(x){}   // the browser says it is installable => not installed (e.g. uninstalled later)
    var b = document.getElementById("mathcloud-pwa-install"); if(b) b.classList.add("ready");
    if(pageWantsInstall() && !isStandalone()) addInstallUI();
  });
  window.addEventListener("appinstalled", function(){
    deferredPrompt = null; markInstalled(); removeInstallUI();
  });
  try{
    var mq = window.matchMedia("(display-mode: standalone)");
    var onChange = function(ev){ if(ev.matches){ markInstalled(); removeInstallUI(); } };
    if(mq.addEventListener) mq.addEventListener("change", onChange); else if(mq.addListener) mq.addListener(onChange);
  }catch(e){}

  function init(){
    registerSW();
    if(isStandalone()){ markInstalled(); removeInstallUI(); return; }   // already running as the installed app
    // Chrome (Android) can tell us if the app is already installed on this device.
    if(navigator.getInstalledRelatedApps){
      navigator.getInstalledRelatedApps().then(function(apps){
        if(apps && apps.length){ markInstalled(); removeInstallUI(); }
      }).catch(function(){});
    }
    addInstallUI();
  }

  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
