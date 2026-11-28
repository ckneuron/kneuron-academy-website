(function(){var m=document.querySelector('.menu');if(m)m.addEventListener('click',function(){var o=m.getAttribute('aria-expanded')!=='true';m.setAttribute('aria-expanded',o);document.body.classList.toggle('navopen',o)})})();
(function(){var q=document.getElementById('q');if(!q)return;var res=document.getElementById('res'),av=document.getElementById('avail'),div='',data=[];
var base=location.pathname.replace(/library\/?$/,'');
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function render(){var t=q.value.trim().toLowerCase().split(/\s+/).filter(Boolean),out=[];
for(var i=0;i<data.length;i++){var c=data[i];if(c.p==='lesson')continue;if(div&&c.d!==div)continue;if(av.checked&&!c.a)continue;var h=(c.t+' '+c.p+' '+c.g).toLowerCase();
if(t.every(function(w){return h.indexOf(w)>=0}))out.push(c);if(out.length>=120)break}
res.innerHTML=out.length?out.map(function(c){return '<a class="card course" href="'+base+c.u+'"><span class="kicker">'+esc(c.g)+'</span><h3>'+esc(c.t)+'</h3><p class="muted">'+c.n+' lessons planned · '+esc(c.p)+'</p>'+(c.a?'<span class="tag live">'+c.a+' available</span>':'<span class="tag">In preparation</span>')+'</a>'}).join(''):'<p class="muted">No courses match your search yet.</p>'}
fetch(base+'api/catalog.json').then(function(r){return r.json()}).then(function(j){data=j.courses;var u=new URLSearchParams(location.search);if(u.get('q'))q.value=u.get('q');render()});
q.addEventListener('input',render);av.addEventListener('change',render);
document.querySelectorAll('.chip').forEach(function(b){b.addEventListener('click',function(){document.querySelectorAll('.chip').forEach(function(x){x.classList.remove('on')});b.classList.add('on');div=b.getAttribute('data-d');render()})});})();
