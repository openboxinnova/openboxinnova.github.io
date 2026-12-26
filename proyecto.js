(function(){
// Dirección de la aplicación web de Google Apps Script que recibe el formulario (termina en /exec)
var ENVIO='https://script.google.com/macros/s/AKfycbwSNvgUGq-vNLJnpWiDKvUYhQvr1cZLMkj2pv80Oafs-F4pN9lg_h2FIzxyArayMFje/exec';

var $=function(i){return document.getElementById(i);},KEY='openbox-proyecto-1';
var LOCAL=/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
var esc=function(s){return String(s).replace(/[&<>"']/g,function(c){return '&#'+c.charCodeAt(0)+';';});};
var PUBLICA='Entidad pública',SIN_RANGO='No lo sé todavía';

// t: text | email | tel | area | one (una opción) | many (varias). si: condición para mostrar la pregunta
var STEPS=[
{n:'Usted',h:'¿Con quién hablamos?',q:[
 {id:'nombre',t:'text',l:'Su nombre',req:1,ac:'name'},
 {id:'org',t:'text',l:'Organización o emprendimiento',req:1,ac:'organization'},
 {id:'cargo',t:'text',l:'Su cargo o rol',ac:'organization-title'},
 {id:'correo',t:'email',l:'Correo electrónico',req:1,ac:'email'},
 {id:'celular',t:'tel',l:'Celular o WhatsApp',ac:'tel'},
 {id:'tipo',t:'one',l:'Tipo de organización',o:[PUBLICA,'Empresa privada','Emprendimiento','Fundación u ONG','Institución educativa','Otra']}]},
{n:'Necesidad',h:'¿Qué necesita?',q:[
 {id:'idea',t:'area',l:'¿Qué quiere hacer?',s:'Con sus palabras, sin tecnicismos.',req:1},
 {id:'hoy',t:'area',l:'¿Qué pasa hoy que lo llevó a buscar esto?'},
 {id:'intencion',t:'many',l:'¿Cuál es la intención principal?',s:'Puede elegir varias.',o:['Resolver un problema puntual','Ahorrar tiempo o costos','Cumplir una norma o meta','Mejorar la atención o el servicio','Tomar mejores decisiones con datos','Lanzar algo nuevo','Fortalecer al equipo']},
 {id:'tema',t:'many',l:'¿Con qué tema se relaciona?',s:'Puede elegir varios.',o:['Estrategia y gobierno de tecnología','Gerencia de proyectos','Interventoría y supervisión de TI','Datos','Inteligencia artificial','Finanzas abiertas','Software, integraciones o automatización','Innovación y adopción','No estoy seguro']}]},
{n:'Público',h:'¿Para quién es?',q:[
 {id:'publico',t:'many',l:'¿Quién lo va a usar o se va a beneficiar?',s:'Puede elegir varios.',o:['Equipo interno','Directivos','Clientes','Ciudadanía','Estudiantes o jóvenes','Proveedores o aliados']},
 {id:'perfil',t:'text',l:'Describa a ese público',s:'Edad, perfil o cualquier dato que ayude.'},
 {id:'personas',t:'one',l:'¿Cuántas personas son, aproximadamente?',o:['Hasta 20','21 a 100','101 a 500','501 a 5.000','Más de 5.000','No lo sé']},
 {id:'lugar',t:'text',l:'¿En qué ciudad o región?'}]},
{n:'Solución',h:'¿Cómo se lo imagina?',q:[
 {id:'forma',t:'one',l:'¿Qué espera recibir?',o:['Una plataforma lista para usar','Un desarrollo a la medida','Acompañamiento de expertos','Talleres o formación','Una combinación','Quiero que me orienten']},
 {id:'base',t:'area',l:'¿Qué tiene ya?',s:'Sistemas, documentos, datos, equipo o intentos anteriores.'},
 {id:'clave',t:'area',l:'¿Qué no puede faltar?'},
 {id:'exito',t:'area',l:'¿Cómo sabría que funcionó?',s:'Por ejemplo: menos tiempo por trámite, más ventas, más personas usándolo.'}]},
{n:'Condiciones',h:'Presupuesto y tiempos',q:[
 {id:'presupuesto',t:'one',l:'¿Cuánto estima invertir?',s:'En pesos colombianos. Un rango basta para proponerle algo realista.',o:['Menos de $10 millones','$10 a $50 millones','$50 a $150 millones','$150 a $500 millones','Más de $500 millones',SIN_RANGO]},
 {id:'recursos',t:'one',l:'¿En qué estado está ese presupuesto?',o:['Aprobado','En trámite','Por gestionar','Estoy explorando'],si:function(a){return !!a.presupuesto&&a.presupuesto!==SIN_RANGO;}},
 {id:'etapa',t:'one',l:'¿En qué etapa va la contratación?',o:['Explorando opciones','Estudio de mercado','Estudios previos','Proceso publicado','No lo sé'],si:function(a){return a.tipo===PUBLICA;}},
 {id:'fecha',t:'one',l:'¿Para cuándo lo necesita?',o:['Este mes','En 1 a 3 meses','En 3 a 6 meses','Después de 6 meses','Sin fecha definida']},
 {id:'motivo',t:'text',l:'¿Hay una fecha límite o un evento que lo condicione?'},
 {id:'decide',t:'one',l:'¿Quién toma la decisión?',o:['Yo','Yo con otras personas','Otra persona o un comité','No está definido']},
 {id:'extra',t:'area',l:'¿Algo más que debamos saber?'}]}];
var QS=[];STEPS.forEach(function(s){QS=QS.concat(s.q);});
var FIN=STEPS.length;
// Puntos que conviene tener claros: [respuesta, qué definir si falta, respuestas que cuentan como "sin definir"]
var PTS=[
['hoy','Entender la situación actual y de dónde nace la necesidad',[]],
['tema','Precisar qué tipo de solución conviene',['No estoy seguro']],
['publico','Definir quién lo va a usar',[]],
['personas','Estimar cuántas personas participan',['No lo sé']],
['base','Revisar con qué sistemas, datos o equipo se cuenta',[]],
['exito','Acordar cómo se medirá el resultado',[]],
['presupuesto','Conversar sobre un rango de inversión posible',[SIN_RANGO]],
['fecha','Fijar una fecha de referencia',['Sin fecha definida']],
['decide','Identificar quién toma la decisión',['No está definido']]];

var nuevo=function(){return {step:0,max:0,id:Date.now().toString(36)+Math.random().toString(36).slice(2,10),a:{}};};
var S=nuevo(),enviando=false;
var has=function(v){return Array.isArray(v)?v.length>0:!!(v&&v.trim());};
var show=function(v){return Array.isArray(v)?v.join(', '):v.trim();};
var ver=function(q){return !q.si||q.si(S.a);};
var dadas=function(){return QS.filter(function(q){return ver(q)&&has(S.a[q.id]);});};
var save=function(){try{sessionStorage.setItem(KEY,JSON.stringify(S));}catch(e){}};
var falta=function(q){
 var v=S.a[q.id];
 if(q.req&&!has(v))return 'Complete este dato para continuar.';
 if(q.t==='email'&&has(v)&&!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]{2,}$/.test(v.trim()))return 'Revise el correo: debe ser como nombre@empresa.com.';
 return '';};
var pend=function(){return PTS.filter(function(p){var v=S.a[p[0]];return !has(v)||(Array.isArray(v)?v.every(function(x){return p[2].indexOf(x)>=0;}):p[2].indexOf(v)>=0);}).map(function(p){return p[1];});};
var text=function(){
 var p=pend();
 return ['Proyecto para OpenBox Innova',''].concat(dadas().map(function(q){return q.l+'\n'+show(S.a[q.id])+'\n';}),p.length?['Para definir en la reunión'].concat(p.map(function(x){return '- '+x;})):[]).join('\n');};

var field=function(q){
 var v=S.a[q.id],s=q.s?'<small id="'+q.id+'-s">'+q.s+'</small>':'',r=q.req?' <em>(necesario)</em>':'';
 var d=' aria-describedby="'+(q.s?q.id+'-s ':'')+q.id+'-e"',oc=ver(q)?'':' hidden';
 if(q.o)return '<fieldset id="'+q.id+'-c"'+oc+'><legend>'+q.l+s+'</legend><div class="opts">'+q.o.map(function(o,i){
   var on=q.t==='one'?v===o:(v||[]).indexOf(o)>=0;
   return '<label><input type="'+(q.t==='one'?'radio':'checkbox')+'" name="'+q.id+'" id="'+q.id+'-'+i+'" value="'+esc(o)+'"'+(on?' checked':'')+'>'+esc(o)+'</label>';}).join('')+'</div></fieldset>';
 return '<div class="f" id="'+q.id+'-c"'+oc+'><label for="'+q.id+'">'+q.l+r+s+'</label>'+
  (q.t==='area'?'<textarea id="'+q.id+'" name="'+q.id+'" maxlength="1000"'+d+'>'+esc(v||'')+'</textarea>'
   :'<input type="'+q.t+'" id="'+q.id+'" name="'+q.id+'" maxlength="160"'+d+' autocomplete="'+(q.ac||'off')+'" value="'+esc(v||'')+'">')+
  '<p class="err" id="'+q.id+'-e" hidden></p></div>';};

var marca=function(q,m){var e=$(q.id+'-e');if(!e)return;e.textContent=m;e.hidden=!m;$(q.id).classList.toggle('bad',!!m);if(m)$(q.id).setAttribute('aria-invalid','true');else $(q.id).removeAttribute('aria-invalid');};

var draw=function(focus){
 var end=S.step>=FIN;
 $('track').innerHTML=STEPS.map(function(s){return s.n;}).concat('Resumen').map(function(n,i){return '<li class="'+(i===S.step?'now':i<S.step&&(i<=S.max)?'ok':'')+'"'+(i===S.step?' aria-current="step"':'')+'><span>'+n+'</span></li>';}).join('');
 $('form').hidden=end;$('end').hidden=!end;$('done').hidden=true;
 if(end){
  var p=pend(),corto=S.max<FIN-1;
  $('pt').hidden=$('pend').hidden=!p.length;
  $('pend').innerHTML=p.map(function(x){return '<li>'+x+'</li>';}).join('');
  $('sum').innerHTML=dadas().map(function(q){return '<div><dt>'+q.l+'</dt><dd>'+esc(show(S.a[q.id]))+'</dd></div>';}).join('');
  $('mas').hidden=!corto;$('msg').textContent='';$('plan-b').hidden=true;
 }else{
  var s=STEPS[S.step],rap=S.step>=1&&S.step<FIN-1;
  $('form').innerHTML='<h2 tabindex="-1">'+s.h+'</h2>'+s.q.map(field).join('')+
   '<div class="fnav"><button type="submit" class="btn btn-primary">'+(S.step===FIN-1?'Ver mi resumen':'Continuar')+'</button>'+
   (rap?'<button type="button" class="btn btn-outline" data-ir="fin">Enviar ahora</button>':'')+
   (S.step?'<button type="button" class="btn btn-text" data-ir="atras">Atrás</button>':'')+'</div>'+
   (rap?'<p class="nota">¿Tiene prisa? Con “Enviar ahora” pasa directo al resumen y completamos lo demás en la reunión.</p>':'');
 }
 if(focus){$('track').scrollIntoView({block:'center',behavior:'instant'});(end?$('end'):$('form')).querySelector('h2').focus({preventScroll:true});}
};
var go=function(n){S.step=n;if(n<FIN)S.max=Math.max(S.max,n);save();draw(true);};
var valida=function(){
 var mal=STEPS[S.step].q.filter(function(q){var m=q.o?'':falta(q);marca(q,m);return m;});
 if(mal.length){$(mal[0].id).focus();return false;}
 return true;};

$('form').addEventListener('input',function(e){
 var t=e.target,q=QS.filter(function(q){return q.id===t.name;})[0];if(!q)return;
 S.a[q.id]=q.t==='many'?[].map.call($('form').querySelectorAll('[name='+q.id+']:checked'),function(x){return x.value;}):t.value;
 if(!q.o&&!$(q.id+'-e').hidden&&!falta(q))marca(q,'');
 STEPS[S.step].q.forEach(function(x){if(x.si)$(x.id+'-c').hidden=!x.si(S.a);});
 save();});
$('form').addEventListener('submit',function(e){e.preventDefault();if(valida())go(S.step+1);});
$('form').addEventListener('click',function(e){
 var b=e.target.closest('[data-ir]');if(!b)return;
 if(b.dataset.ir==='atras')go(S.step-1);else if(valida())go(FIN);});
$('mas').addEventListener('click',function(){go(Math.min(S.max+1,FIN-1));});
$('edit').addEventListener('click',function(){go(0);});
$('wipe').addEventListener('click',function(){
 var b=$('wipe');
 if(b.dataset.sure){delete b.dataset.sure;b.textContent='Borrar todo';S=nuevo();$('consent').checked=false;try{sessionStorage.removeItem(KEY);}catch(e){}draw(true);}
 else{b.dataset.sure=1;b.textContent='Toque otra vez para borrar';}});
$('consent').addEventListener('change',function(){if(this.checked)$('msg').textContent='';});
$('copy').addEventListener('click',function(){
 var ok=function(){$('msg').textContent='Resumen copiado. Péguelo en un correo o en WhatsApp.';},no=function(){$('msg').textContent='No se pudo copiar. Seleccione el resumen y cópielo a mano.';};
 try{navigator.clipboard.writeText(text()).then(ok,no);}catch(e){no();}});

var listo=function(prueba){
 var c=S.a.correo;
 S=nuevo();$('consent').checked=false;try{sessionStorage.removeItem(KEY);}catch(e){}
 $('end').hidden=true;$('done').hidden=false;$('done-correo').textContent=c;$('done-prueba').hidden=!prueba;
 [].forEach.call($('track').children,function(l){l.className='ok';l.removeAttribute('aria-current');});
 $('track').scrollIntoView({block:'center',behavior:'instant'});$('done').querySelector('h2').focus({preventScroll:true});};
var fallo=function(){$('msg').textContent='No pudimos confirmar el envío. Sus respuestas siguen aquí: intente de nuevo o use una de estas opciones.';$('plan-b').hidden=false;};
$('enviar').addEventListener('click',function(){
 if(enviando)return;
 var malo=-1;STEPS.forEach(function(s,i){if(malo<0&&s.q.some(function(q){return !q.o&&falta(q);}))malo=i;});
 if(malo>=0){go(malo);valida();return;}
 if(!$('consent').checked){$('msg').textContent='Marque la autorización para poder enviar.';$('consent').focus();return;}
 var a={};dadas().forEach(function(q){a[q.id]=S.a[q.id];});
 var datos={id:S.id,web:$('web').value,autoriza:true,a:a};
 if(!ENVIO){if(LOCAL){window.__ultimo=datos;listo(true);}else fallo();return;}
 var b=$('enviar'),ctl=new AbortController(),t=setTimeout(function(){ctl.abort();},30000);
 enviando=true;b.disabled=true;b.textContent='Enviando…';$('msg').textContent='';$('plan-b').hidden=true;
 // Texto plano: así el navegador no exige permisos previos que Apps Script no responde
 fetch(ENVIO,{method:'POST',body:JSON.stringify(datos),signal:ctl.signal}).then(function(r){return r.json();}).then(function(r){if(!r||!r.ok)throw 0;listo(false);}).catch(fallo)
 .then(function(){clearTimeout(t);enviando=false;b.disabled=false;b.textContent='Enviar a OpenBox';});});

try{var o=JSON.parse(sessionStorage.getItem(KEY));if(o&&o.a&&o.id)S={step:Math.min(Math.max(o.step|0,0),FIN),max:o.max|0,id:o.id,a:o.a};}catch(e){}
draw();
})();
