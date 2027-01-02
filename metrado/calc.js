/* Paint quote calculator for the free pages. Texts come from the JSON in data-c. Nothing is sent or stored. */
(function(){
var box=document.querySelector('.mq');if(!box)return;
var T=JSON.parse(box.getAttribute('data-c')),unit=T.unit,cur=T.curs[0],rooms=box.querySelector('.mq-r'),F=3.28084;
var $=function(s,p){return(p||box).querySelector(s)},num=function(e){if(e._s&&e._s===e.value)return e._x;var v=parseFloat(String(e.value).replace(',','.'));return v>0?v:0};
var A={ft:{d:21,w:12,c:350,l:T.gal},m:{d:1.9,w:1.2,c:T.covm||12,l:T.lit}};
function fmt(x,d){return x.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d})}
function money(x){return T.after?fmt(x,2)+' '+cur:cur+fmt(x,2)}
function sq(){return T.u[unit]+'²'}
function field(k,label,v,step){return'<label><span data-l="'+k+'">'+label+'</span><input data-k="'+k+'" inputmode="decimal" type="number" min="0" step="'+(step||'any')+'" value="'+v+'"></label>'}
function add(r,focus){
  var d=document.createElement('fieldset');d.className='mq-room';
  d.innerHTML='<legend>'+T.room+' <b class="n"></b></legend><div class="g">'+field('l',T.l,r.l)+field('w',T.w,r.w)+field('h',T.h,r.h)+field('d',T.d,r.d,1)+field('v',T.v,r.v,1)+'<label><span>'+T.coats+'</span><select data-k="c"><option>1</option><option selected>2</option><option>3</option></select></label></div><label class="ck1"><input type="checkbox" data-k="t" checked> '+T.ceil+'</label><button type="button" class="rm">'+T.remove+'</button>';
  rooms.appendChild(d);d.addEventListener('input',go);d.addEventListener('change',go);
  $('.rm',d).addEventListener('click',function(){rooms.removeChild(d);go()});
  if(focus)$('input',d).focus();
}
function go(){
  var W=0,C=0,P=0,cover=0,rw=num($('#mq-rw')),rc=num($('#mq-rc')),lines=[],all=rooms.children,a=A[unit];
  for(var i=0;i<all.length;i++){
    var g=function(k){return $('[data-k='+k+']',all[i])},l=num(g('l')),w=num(g('w')),h=num(g('h')),co=+g('c').value,
        wa=Math.max(0,(l+w)*2*h-num(g('d'))*a.d-num(g('v'))*a.w),ce=g('t').checked?l*w:0,p=wa*rw*co/2+ce*rc;
    $('.n',all[i]).textContent=i+1;$('.rm',all[i]).hidden=all.length<2;
    W+=wa;C+=ce;P+=p;cover+=wa*co+ce*2;
    if(p>0)lines.push(T.room+' '+(i+1)+': '+T.walls+' '+fmt(wa,1)+' '+sq()+(ce?', '+T.ceiling+' '+fmt(ce,1)+' '+sq():'')+' = '+money(p));
  }
  var x=num($('#mq-x')),dep=Math.min(100,num($('#mq-dp')));P+=x;if(x)lines.push(T.extras+' = '+money(x));
  $('#mq-o1').textContent=fmt(W,1)+' '+sq();$('#mq-o2').textContent=fmt(C,1)+' '+sq();
  $('#mq-o3').textContent=fmt(cover/a.c,1)+' '+a.l;$('#mq-o4').textContent=money(P);$('#mq-o5').textContent=money(P*dep/100);
  var s=box.querySelectorAll('.sq');for(i=0;i<s.length;i++)s[i].textContent=sq();
  box.txt=T.quote+'\n'+lines.join('\n')+'\n'+T.total+': '+money(P)+'\n'+T.dep+': '+money(P*dep/100);
  $('#mq-wa').href='https://wa.me/?text='+encodeURIComponent(box.txt);
}
/* keep the exact size behind the rounded one, so feet > metres > feet gives the same price */
function conv(e,f){var v=num(e);if(v){e._x=v*f;e.value=Math.round(v*f*100)/100;e._s=e.value}}
$('#mq-u').value=unit;
$('#mq-u').addEventListener('change',function(){
  var n=this.value;if(n===unit)return;var f=n==='m'?1/F:F;
  box.querySelectorAll('[data-k=l],[data-k=w],[data-k=h]').forEach(function(e){conv(e,f)});
  conv($('#mq-rw'),1/(f*f));conv($('#mq-rc'),1/(f*f));unit=n;go()});
T.curs.forEach(function(c){var o=document.createElement('option');o.textContent=c;$('#mq-c').appendChild(o)});
$('#mq-c').addEventListener('change',function(){cur=this.value;go()});
['#mq-rw','#mq-rc','#mq-x','#mq-dp'].forEach(function(s){$(s).addEventListener('input',go)});
$('#mq-add').addEventListener('click',function(){add({l:'',w:'',h:T.start.h,d:1,v:1},1);if(unit!==T.unit)conv($('[data-k=h]',rooms.lastChild),unit==='m'?1/F:F);go()});
$('#mq-copy').addEventListener('click',function(){var b=this,t=box.txt,ok=function(){b.textContent=T.copied;setTimeout(function(){b.textContent=T.copy},1800)},old=function(){var a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();try{document.execCommand('copy');ok()}catch(e){}document.body.removeChild(a)};
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(ok,old);else old()});
add(T.start);box.hidden=false;go();
})();
