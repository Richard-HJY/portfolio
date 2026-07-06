// Lucide icons — retry until loaded
(function initLucide(){
  if(typeof lucide !== 'undefined'){
    lucide.createIcons();
  } else {
    setTimeout(initLucide, 100);
  }
})();

// Mermaid diagrams — wait for library
(function initMermaid(){
  if(window.mermaid){
    window.mermaid.initialize({startOnLoad:false,theme:'neutral',securityLevel:'loose'});
    window.mermaid.run();
  } else {
    setTimeout(initMermaid, 200);
  }
})();

// Reveal animation with safety fallback
(function(){
  var revealed = false;
  function revealAll(){
    if(revealed) return;
    revealed = true;
    document.querySelectorAll('.reveal').forEach(function(el){
      el.classList.add('in');
    });
  }
  // Safety: if IntersectionObserver doesn't fire within 2s, reveal all
  setTimeout(revealAll, 2000);

  if('IntersectionObserver' in window){
    var observer = new IntersectionObserver(function(entries){
      entries.forEach(function(entry){
        if(entry.isIntersecting){
          entry.target.classList.add('in');
        }
      });
    },{threshold:0.05});
    document.querySelectorAll('.reveal').forEach(function(el){observer.observe(el)});
  } else {
    revealAll();
  }
})();

// Side index active state
(function(){
  var sections = document.querySelectorAll('.sec, .hero');
  var sidxLinks = document.querySelectorAll('.sidx a');
  window.addEventListener('scroll',function(){
    var current='';
    sections.forEach(function(section){
      if(pageYOffset >= section.offsetTop - 200){
        current = section.getAttribute('id');
      }
    });
    sidxLinks.forEach(function(link){
      link.classList.remove('active');
      if(link.getAttribute('href') === '#' + current){
        link.classList.add('active');
      }
    });
  });
})();
