/* 工单排期：检索栏中将「今天」和状态图例编组，并同步底部横向滚动条。 */
(function () {
  'use strict';

  var observedContent = null;
  var observer = typeof ResizeObserver === 'function' ? new ResizeObserver(schedule) : null;

  function merge() {
    var gantt = document.querySelector('.weekly-schedule');
    if (!gantt) return;
    var controls = gantt.querySelector(':scope > .weekly-schedule-controls');
    var toolbar = gantt.querySelector(':scope > .weekly-schedule-toolbar');
    if (!controls || !toolbar) return;

    var legend = gantt.querySelector('.weekly-schedule-legend');
    var navigation = gantt.querySelector('.weekly-schedule-navigation');
    if (legend && navigation) {
      var group = controls.querySelector(':scope > .weekly-schedule-status-tools');
      if (!group) {
        group = document.createElement('div');
        group.className = 'weekly-schedule-status-tools';
        controls.appendChild(group);
      }
      // Move the original elements, retaining their handlers and accessible labels.
      if (group.firstElementChild !== navigation) group.prepend(navigation);
      if (group.lastElementChild !== legend) group.appendChild(legend);
    }
    ensureHScroll(gantt);
  }

  function ensureHScroll(gantt) {
    gantt.querySelectorAll(':scope > .dajie-gantt-hscroll').forEach(function(bar){bar.remove()});
  }

  function updateRange(bar, content) {
    var range = bar.firstElementChild;
    var max = Math.max(0, content.scrollWidth - content.clientWidth);
    range.max = String(max);
    range.value = String(Math.round(content.scrollLeft));
    var thumbWidth = Math.max(24, Math.round(bar.clientWidth * bar.clientWidth / Math.max(1, max + bar.clientWidth)));
    range.style.setProperty('--gantt-thumb-width', Math.min(bar.clientWidth, thumbWidth) + 'px');
  }

  var queued = false;
  function schedule() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () {
      queued = false;
      merge();
    });
  }
  function boot() {
    new MutationObserver(schedule).observe(document.body, {childList:true,subtree:true});
    window.addEventListener('resize', schedule);
    merge();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, {once:true});
  else boot();
})();
