/* CriticalBFD live Grand River reading (gauge 02GB001).
   Fills whichever of these elements exist on the page:
   #river-line  one-line status (homepage, water journey tile)
   #flow #state #meta  large reading (river page)
   #ladder  flood-threshold gauge (river page)
   #river-pill  freshness pill */
(function(){
  var URL = 'https://api.weather.gc.ca/collections/hydrometric-realtime/items?f=json&STATION_NUMBER=02GB001&sortby=-DATETIME&limit=1';
  var $ = function(id){ return document.getElementById(id); };

  // GRCA critical-flow markers for the Brantford gauge (m³/s)
  var TH = [
    {v:20,   t:"Normal summer low flow"},
    {v:400,  t:"Water at banks, low-lying areas flood", hot:true},
    {v:555,  t:"Fourth Line floods (Six Nations)"},
    {v:600,  t:"Gilkison St. closed", hot:true},
    {v:1800, t:"1974 flood"},
    {v:3000, t:"Feb 2018 peak"},
    {v:3400, t:"Dike capacity", hot:true}
  ];
  function stateFor(q){
    if (q>=3400) return ['Above dike capacity','down'];
    if (q>=1800) return ['Major flood range','down'];
    if (q>=600)  return ['Gilkison St. closure threshold reached','down'];
    if (q>=400)  return ['Out of banks, low-lying areas flooding','stale'];
    return ['Within banks','live'];
  }
  function fmt(q){ return q.toLocaleString('en-CA',{maximumFractionDigits:q<100?1:0}); }

  // Draw the gauge ladder if this page has one
  var svg = $('ladder'), marker, markerVal, yOf, MIN=10, MAX=5000;
  if (svg){
    var TOP=20, BOT=440, X0=96, BAR=26, NS='http://www.w3.org/2000/svg';
    yOf = function(v){ return BOT - (Math.log10(v)-Math.log10(MIN)) / (Math.log10(MAX)-Math.log10(MIN)) * (BOT-TOP); };
    var el = function(n,a){ var e=document.createElementNS(NS,n); for(var k in a) e.setAttribute(k,a[k]); return e; };
    svg.appendChild(el('rect',{x:X0,y:TOP,width:BAR,height:BOT-TOP,fill:'var(--river-soft)',rx:3}));
    [10,100,1000].forEach(function(v){
      svg.appendChild(el('line',{x1:X0-8,x2:X0,y1:yOf(v),y2:yOf(v),'class':'tick'}));
      var t=el('text',{x:X0-12,y:yOf(v)+4,'text-anchor':'end','class':'lbl'}); t.textContent=v.toLocaleString('en-CA'); svg.appendChild(t);
    });
    var lastY=-99;
    TH.forEach(function(th){
      var ty=yOf(th.v);
      svg.appendChild(el('line',{x1:X0,x2:X0+BAR+14,y1:ty,y2:ty,'class':'th'+(th.hot?' hot':'')}));
      var ly=ty+4; if (Math.abs(lastY-ly)<16) ly=lastY-16; lastY=ly;
      var t=el('text',{x:X0+BAR+20,y:ly,'class':'lbl'}); t.textContent=th.v.toLocaleString('en-CA')+'  '+th.t; svg.appendChild(t);
    });
    marker = el('g',{id:'marker',transform:'translate(0,'+BOT+')',opacity:0});
    marker.appendChild(el('rect',{x:X0,y:0,width:BAR,height:4,fill:'var(--river)'}));
    marker.appendChild(el('path',{d:'M'+(X0-2)+' 2 l-12 -8 v16 z',fill:'var(--river)'}));
    markerVal = el('text',{x:X0-18,y:-10,'text-anchor':'end','class':'val'}); markerVal.textContent='Now';
    marker.appendChild(markerVal); svg.appendChild(marker);
  }

  function setPill(cls, text){
    document.querySelectorAll('.river-pill').forEach(function(p){ p.className='pill river-pill '+cls; p.textContent=text; });
  }

  fetch(URL).then(function(r){ if(!r.ok) throw new Error(r.status); return r.json(); }).then(function(j){
    var p = j.features && j.features[0] && j.features[0].properties;
    if (!p || p.DISCHARGE==null) throw new Error('no discharge');
    var q = Number(p.DISCHARGE), when = new Date(p.DATETIME), ageH = (Date.now()-when)/36e5;
    var st = stateFor(q), whenTxt = when.toLocaleString('en-CA',{dateStyle:'medium',timeStyle:'short'});

    if ($('river-line')) $('river-line').innerHTML = '<strong>'+fmt(q)+' m³/s</strong>, '+st[0].toLowerCase()+' <span class="when">· '+whenTxt+'</span>';
    if ($('flow')) $('flow').innerHTML = fmt(q)+'<small>m³/s</small>';
    if ($('state')) $('state').textContent = st[0];
    if ($('meta')) $('meta').textContent = 'Gauge 02GB001, '+whenTxt+(p.LEVEL!=null ? ', level '+Number(p.LEVEL).toFixed(2)+' m' : '');
    if (marker){
      var c = Math.min(Math.max(q,MIN),MAX);
      marker.setAttribute('opacity',1);
      requestAnimationFrame(function(){ marker.setAttribute('transform','translate(0,'+(yOf(c)-2)+')'); });
      markerVal.textContent = Math.round(q).toLocaleString('en-CA');
    }
    if (ageH>3) setPill('stale','Updated '+Math.round(ageH)+' h ago'); else setPill('live','Live');
  }).catch(function(){
    if ($('river-line')) $('river-line').textContent = 'Live reading unavailable right now. Open the river page for other sources.';
    if ($('flow')) $('flow').innerHTML = '—<small>m³/s</small>';
    if ($('state')) $('state').textContent = 'Live reading unavailable right now.';
    if ($('meta')) $('meta').innerHTML = 'Check the <a href="https://grandriver.ca/our-watershed/river-data/river-and-stream-flows/flow-summary">GRCA flow summary</a> for the latest Brantford reading.';
    setPill('down','Feed unavailable');
  });
})();
