/* CriticalBFD project cards.
   Any element with data-projects="<stage>" gets a card for each project in
   /data/projects.json that has work tagged with that stage. Edit the JSON, not the pages. */
(function(){
  var slots = document.querySelectorAll('[data-projects]');
  if (!slots.length) return;

  function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  function date(iso){ return new Date(iso + 'T12:00:00').toLocaleDateString('en-CA', {year:'numeric', month:'long', day:'numeric'}); }
  function m(n){ return n.toLocaleString('en-CA') + ' m'; }

  fetch('/data/projects.json', {cache:'no-store'}).then(function(r){ if(!r.ok) throw 0; return r.json(); }).then(function(d){
    slots.forEach(function(slot){
      var stage = slot.getAttribute('data-projects');
      var cards = d.projects.filter(function(p){ return p.work.some(function(w){ return w.stage === stage; }); }).map(function(p){
        var here = p.work.filter(function(w){ return w.stage === stage; })[0];
        var others = p.work.filter(function(w){ return w.stage !== stage; })
          .map(function(w){ return m(w.metres) + ' ' + w.label.toLowerCase().replace(' installed',''); }).join(' · ');
        var s = p.schedule;
        return '<article class="project">' +
          '<p class="project-kicker">Project tracker <span class="pill doc">' + esc(p.status) + '</span></p>' +
          '<h3>' + esc(p.name) + '</h3>' +
          '<p class="project-sum">' + esc(p.summary) + '</p>' +
          '<div class="project-stat"><strong>' + m(here.metres) + '</strong><span>' + esc(here.label) + (here.note ? ', ' + esc(here.note) : '') + '</span></div>' +
          (others ? '<p class="project-also">Same project: ' + esc(others) + '.</p>' : '') +
          '<dl class="project-dl">' +
            '<dt>Where</dt><dd>' + esc(p.area) + '</dd>' +
            '<dt>Planned finish</dt><dd>' + esc(s.planned_finish) + ' <a href="' + esc(s.planned_source) + '">(source)</a></dd>' +
            '<dt>Current estimate</dt><dd>' + esc(s.current_finish) + ' <a href="' + esc(s.current_source) + '">(source)</a></dd>' +
            '<dt>Cost</dt><dd>' + (p.cost.value ? esc(p.cost.value) : 'Not published. ') + '<span class="muted">' + esc(p.cost.note) + '</span></dd>' +
          '</dl>' +
          '<p class="project-src">Figures as of ' + date(p.as_of) + '. Source: <a href="' + esc(p.source.url) + '">' + esc(p.source.title) + '</a>. <a href="' + esc(p.more) + '">Project background</a></p>' +
        '</article>';
      });
      if (cards.length) slot.innerHTML = '<h2>Active projects</h2>' + cards.join('');
      else slot.remove();
    });
  }).catch(function(){
    slots.forEach(function(slot){ slot.innerHTML = '<h2>Active projects</h2><p class="muted">Project data couldn’t load right now.</p>'; });
  });
})();
