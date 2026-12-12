(function(){
  var h=document.getElementById('siteHeader'),btn=document.getElementById('menuBtn'),nav=document.getElementById('nav');
  function onScroll(){h.classList.toggle('scrolled',window.scrollY>10);}
  addEventListener('scroll',onScroll,{passive:true});onScroll();
  btn.addEventListener('click',function(){var o=nav.classList.toggle('open');btn.setAttribute('aria-expanded',o);});
  nav.querySelectorAll('a').forEach(function(a){a.addEventListener('click',function(){nav.classList.remove('open');btn.setAttribute('aria-expanded','false');});});
})();
