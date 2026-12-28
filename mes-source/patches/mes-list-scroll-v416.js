/* Native scrollports own vertical scrolling. No body-mounted overlay bars. */
(function(){
  document.querySelectorAll('.dj-list-ybar').forEach(function(bar){bar.remove()});
  document.querySelectorAll('[data-dj-vertical-scroll]').forEach(function(port){port.removeAttribute('data-dj-vertical-scroll')});
})();
