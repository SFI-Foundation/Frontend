/* Adapted from OCS pages assets/js/pages/viewer/toolbar.js (MIT).
 * Copyright (c) 2026 Open Coding Society. See ocs-viewer-toolbar.LICENSE.txt.
 * SFI adapter exposes the two compatible helpers without loading the classroom shell. */
(function(root){
 'use strict';
 function setViewerLink(link,destination,{hideWhenUnavailable=false}={}){
  if(!destination){link.removeAttribute('href');link.hidden=hideWhenUnavailable;if(!hideWhenUnavailable)link.setAttribute('aria-disabled','true');return;}
  link.hidden=false;link.removeAttribute('aria-disabled');link.href=destination.href;link.setAttribute('aria-label',destination.label);link.title=destination.title;
 }
 function mountViewerAction(slot,action,{removeClasses=[]}={}){action.classList.remove(...removeClasses);action.classList.add('small');action.setAttribute('data-viewer-action','');slot.append(action);}
 root.SFIOCSViewer=Object.freeze({setViewerLink,mountViewerAction});
})(window);
