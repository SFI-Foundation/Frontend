// Progressive enhancement: without JavaScript, all configured links stay visible.
(() => {
  const button = document.getElementById("navToggle");
  const nav = document.getElementById("navLinks");
  const header = button?.closest(".opencs-bar");
  if (!button || !nav || !header) return;
  const setOpen = (open) => {
    button.setAttribute("aria-expanded", String(open));
    button.setAttribute(
      "aria-label",
      window.SFII18n?.t(open ? "Close navigation" : "Open navigation") || (open ? "Close navigation" : "Open navigation"),
    );
  };
  window.addEventListener('sfi-language', () => setOpen(button.getAttribute('aria-expanded') === 'true'));
  button.hidden = false;
  header.classList.add("opencs-bar--enhanced");
  button.addEventListener("click", () =>
    setOpen(button.getAttribute("aria-expanded") !== "true"),
  );
  header.addEventListener("keydown", (event) => {
    if (
      event.key === "Escape" &&
      button.getAttribute("aria-expanded") === "true"
    ) {
      setOpen(false);
      button.focus();
    }
  });
  document.addEventListener("click", (event) => {
    if (!header.contains(event.target)) setOpen(false);
  });
  header.addEventListener("focusout", (event) => {
    if (event.relatedTarget && !header.contains(event.relatedTarget)) setOpen(false);
  });
  nav.addEventListener("click", (event) => {
    if (event.target.closest("a")) setOpen(false);
  });
  // Measure the original row in desktop layout synchronously before paint.
  // This includes translated labels, authorized links, the account and user font settings.
  const inner=header.querySelector('.opencs-bar__inner');
  let pending=0,previousLayout=null,observedWidth=0;
  const measure=()=>{
    pending=0;
    if(!inner?.clientWidth)return;
    header.dataset.sfiNavLayout='desktop';
    const mobile=inner.scrollWidth>inner.clientWidth+1;
    const layout=mobile?'mobile':'desktop';
    header.dataset.sfiNavLayout=layout;
    if(previousLayout&&previousLayout!==layout){
      const hiddenFocus=mobile&&header.querySelector('.opencs-primary')?.contains(document.activeElement);
      setOpen(false);if(hiddenFocus)button.focus();
    }
    previousLayout=layout;
  };
  const schedule=()=>{if(!pending)pending=window.requestAnimationFrame(measure);};
  window.addEventListener('resize',schedule);
  window.addEventListener('sfi-language',schedule);
  window.addEventListener('sfi-preferences',schedule);
  // Authorization, account recovery and translation can change intrinsic width after load.
  if(window.MutationObserver){
    const changed=new MutationObserver(schedule);
    for(const region of [nav,header.querySelector('#sfiAccount')])if(region)changed.observe(region,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['hidden']});
    changed.observe(document.documentElement,{attributes:true,attributeFilter:['class','data-sfi-text-size','data-sfi-reading-font','data-sfi-letter-spacing','data-sfi-large-targets']});
  }
  if(window.ResizeObserver)new ResizeObserver(entries=>{const width=entries[0].contentRect.width;if(width!==observedWidth){observedWidth=width;schedule();}}).observe(header);
  document.fonts?.ready.then(schedule);
  measure();
})();
