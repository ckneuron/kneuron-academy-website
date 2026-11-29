(function(){var m=document.querySelector('.menu');if(m)m.addEventListener('click',function(){var o=m.getAttribute('aria-expanded')!=='true';m.setAttribute('aria-expanded',o);document.body.classList.toggle('navopen',o)})})();
(function(){var q=document.getElementById('q');if(!q)return;var res=document.getElementById('res'),div='',st='',data=[];
var base=location.pathname.replace(/library\/?$/,'');
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function tag(c){if(c.s==='complete')return '<span class="tag st-done">Complete</span>';if(c.s==='development')return '<span class="tag st-dev">In development'+(c.a?' · '+c.a+' of '+c.n+' lessons available':'')+'</span>';return '<span class="tag st-plan">Planned</span>'}
function render(){var t=q.value.trim().toLowerCase().split(/\s+/).filter(Boolean),out=[];
for(var i=0;i<data.length;i++){var c=data[i];if(c.p==='lesson')continue;if(div&&c.d!==div)continue;if(st&&c.s!==st)continue;var h=(c.t+' '+c.p+' '+c.g).toLowerCase();
if(t.every(function(w){return h.indexOf(w)>=0}))out.push(c);if(out.length>=120)break}
res.innerHTML=out.length?out.map(function(c){return '<a class="card course" href="'+base+c.u+'"><span class="kicker">'+esc(c.g)+'</span><h3>'+esc(c.t)+'</h3><p class="muted">'+c.n+' lessons · '+esc(c.p)+'</p>'+tag(c)+'</a>'}).join(''):'<p class="muted">No courses match your search yet.</p>'}
fetch(base+'api/catalog.json').then(function(r){return r.json()}).then(function(j){data=j.courses;var u=new URLSearchParams(location.search);if(u.get('q'))q.value=u.get('q');if(u.get('s')){st=u.get('s');document.querySelectorAll('.schip').forEach(function(x){x.classList.toggle('on',x.getAttribute('data-s')===st)})}render()});
q.addEventListener('input',render);
document.querySelectorAll('.chip').forEach(function(b){b.addEventListener('click',function(){document.querySelectorAll('.chip').forEach(function(x){x.classList.remove('on')});b.classList.add('on');div=b.getAttribute('data-d');render()})});
document.querySelectorAll('.schip').forEach(function(b){b.addEventListener('click',function(){document.querySelectorAll('.schip').forEach(function(x){x.classList.remove('on')});b.classList.add('on');st=b.getAttribute('data-s');render()})});})();
