// Runs before the page is drawn: picks which page (/progress, /tasks, /memo, /labor, /files, /photos or the home board) to show.
(function(){
 var P=['progress','tasks','memo','labor','files','photos'],s=location.pathname.replace(/^\/+|\/+$/g,'').replace(/\.html$/,''),q=new URLSearchParams(location.search).get('p'),h=location.hash.slice(1);
 var p=P.indexOf(s)>=0?s:P.indexOf(q)>=0?q:(s===''||s==='index')&&P.indexOf(h)>=0?h:'home';
 document.documentElement.setAttribute('data-page',p);
})();
