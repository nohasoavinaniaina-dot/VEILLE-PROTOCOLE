/* Application Android uniquement :
   1) exports (sauvegarde) : enregistrement via la feuille de partage
   3) licence unique par appareil (code d'activation) */
(function(){
  var C=window.Capacitor;
  if(!C||!C.isNativePlatform||!C.isNativePlatform())return;

  /* ---------- 1. Impression / PDF ---------- */
  function printHtml(html){
    var m=String(html).match(/<title>([^<]*)<\/title>/i);
    var name=(m?m[1]:'Document').replace(/&amp;/g,'&').replace(/[\\\/:*?"<>|$]+/g,' ').replace(/\s+/g,' ').trim()||'Document';
    return C.nativePromise('PrintHtml','print',{html:String(html),name:name}).catch(function(e){
      alert('Impression impossible : '+((e&&e.message)||e));
    });
  }
  function toast(m){try{if(typeof window.toast==='function')window.toast(m)}catch(e){}}
  function shareFallback(b64,safe){
    return C.nativePromise('Filesystem','writeFile',{path:safe,data:b64,directory:'CACHE',recursive:true}).then(function(r){
      return C.nativePromise('Share','share',{title:safe,files:[r.uri],dialogTitle:'Enregistrer ou envoyer le fichier'});
    });
  }
  /* « Enregistrer sous » : le selecteur de fichiers Android permet de choisir le dossier et le nom */
  function saveFile(blob,name){
    return new Promise(function(res,rej){
      var fr=new FileReader();
      fr.onload=function(){res(String(fr.result).split(',')[1]||'')};
      fr.onerror=function(){rej(fr.error||new Error('lecture impossible'))};
      fr.readAsDataURL(blob);
    }).then(function(b64){
      var safe=String(name||'export').replace(/[\\\/:*?"<>|]+/g,'_');
      var mime=(blob.type||'application/octet-stream').split(';')[0];
      return C.nativePromise('SaveFile','save',{name:safe,mime:mime,data:b64}).then(function(){
        toast('Fichier enregistré');
      },function(e){
        var m=String((e&&e.message)||e||'');
        if(/cancel/i.test(m))return;
        return shareFallback(b64,safe);
      });
    }).catch(function(e){
      var m=String((e&&e.message)||e||'');
      if(/cancel/i.test(m))return;
      alert('Export impossible : '+m);
    });
  }
  /* Consultation d'un PDF : ecrit dans le cache puis ouvre avec le lecteur PDF du telephone */
  function openFile(blob,name){
    return new Promise(function(res,rej){
      var fr=new FileReader();
      fr.onload=function(){res(String(fr.result).split(',')[1]||'')};
      fr.onerror=function(){rej(fr.error||new Error('lecture impossible'))};
      fr.readAsDataURL(blob);
    }).then(function(b64){
      return C.nativePromise('OpenFile','open',{name:name,mime:'application/pdf',data:b64}).catch(function(e){
        return saveFile(blob,name);
      });
    });
  }
  var origClick=HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click=function(){
    var href=this.href||'', dl=this.getAttribute('download');
    if(/^blob:/.test(href)){
      fetch(href).then(function(r){return r.blob()}).then(function(b){
        if(dl!==null)return saveFile(b,dl||'export');
        if(/pdf/i.test(b.type||''))return openFile(b,'protocole.pdf');
        if(/html/i.test(b.type||''))return b.text().then(printHtml);
        return saveFile(b,'export');
      }).catch(function(e){alert('Export impossible : '+((e&&e.message)||e))});
      return;
    }
    return origClick.call(this);
  };
  /* Le bouton « Exporter en PDF » de l'application appelle window.print() : on imprime une copie de la page
     (sans scripts) dans la fenetre d'impression Android, ou l'on choisit « Enregistrer au format PDF ». */
  window.print=function(){
    try{
      var c=document.documentElement.cloneNode(true);
      Array.prototype.forEach.call(c.querySelectorAll('script,#mm-licence'),function(n){n.remove()});
      var html='<!doctype html>'+c.outerHTML;
      try{window.dispatchEvent(new Event('afterprint'))}catch(e){}
      printHtml(html);
    }catch(e){alert('Impression impossible : '+((e&&e.message)||e))}
  };
  window.open=function(){
    var buf=[];
    return {closed:false,
      document:{write:function(){for(var i=0;i<arguments.length;i++)buf.push(String(arguments[i]))},
                writeln:function(){for(var i=0;i<arguments.length;i++)buf.push(String(arguments[i]));buf.push('\n')},
                open:function(){},close:function(){}},
      focus:function(){},close:function(){this.closed=true},
      print:function(){printHtml(buf.join(''))}};
  };

  /* ---------- 2. Licence par appareil ---------- */
  var LIC_PUB="BPXMRHiffbQTwhKaW0ZITVphG0UXDTzObrdWpdGQzWDhVesLeaMD+rjjQVY5VIiM8ECJoCi72AIrgiChmEITEIo=";
  var LIC_KEY='arovy_veille_licence_v1';
  var LIC_MSG='AROVY-VEILLE|';
  var B32='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  function b32enc(u){var bits=0,v=0,o='';for(var i=0;i<u.length;i++){v=(v<<8)|u[i];bits+=8;while(bits>=5){o+=B32[(v>>>(bits-5))&31];bits-=5}v&=(1<<bits)-1}if(bits)o+=B32[(v<<(5-bits))&31];return o}
  function b32dec(s){var bits=0,v=0,o=[];for(var i=0;i<s.length;i++){var j=B32.indexOf(s[i]);if(j<0)continue;v=(v<<5)|j;bits+=5;if(bits>=8){o.push((v>>>(bits-8))&255);bits-=8;v&=(1<<bits)-1}}return new Uint8Array(o)}
  function norm(s){return String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'')}
  function fmt(c){return c.replace(/(.{5})(?=.)/g,'$1-')}
  function lsGet(){try{return localStorage.getItem(LIC_KEY)}catch(e){return null}}
  function lsSet(v){try{localStorage.setItem(LIC_KEY,v)}catch(e){}}
  function deviceCode(){
    return C.nativePromise('Device','getId',{}).then(function(r){
      var id=r&&(r.identifier||r.uuid);
      if(!id)throw new Error('identifiant de l\'appareil indisponible');
      return crypto.subtle.digest('SHA-256',new TextEncoder().encode('AROVYVEILLE|'+id));
    }).then(function(h){return b32enc(new Uint8Array(h).slice(0,7)).slice(0,10)});
  }
  function verify(dev,code){
    try{
      var sig=b32dec(norm(code));
      if(sig.length<64)return Promise.resolve(false);
      var raw=Uint8Array.from(atob(LIC_PUB),function(c){return c.charCodeAt(0)});
      return crypto.subtle.importKey('raw',raw,{name:'ECDSA',namedCurve:'P-256'},false,['verify'])
        .then(function(k){return crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},k,sig.slice(0,64),new TextEncoder().encode(LIC_MSG+dev))})
        .catch(function(){return false});
    }catch(e){return Promise.resolve(false)}
  }

  var box=document.createElement('div');
  box.id='mm-licence';
  box.style.cssText='position:fixed;left:0;top:0;right:0;bottom:0;z-index:2147483000;background:#0B1F36;color:#e5eef0;overflow:auto;display:flex;align-items:center;justify-content:center;padding:20px;font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;font-size:15px;line-height:1.5';
  box.innerHTML='<div style="color:#9db3cc">Vérification de la licence…</div>';
  document.body.appendChild(box);

  function showForm(dev,err){
    var dc=dev?fmt(dev):'indisponible';
    box.innerHTML=
      '<div style="max-width:440px;width:100%;background:#16304f;border:1px solid #2b4a73;border-radius:16px;padding:24px;text-align:center">'+
      '<svg width="56" height="56" viewBox="0 0 56 56" aria-hidden="true"><rect width="56" height="56" rx="14" fill="#E31B23"/><path d="M28 12v32M12 28h32" stroke="#fff" stroke-width="8" stroke-linecap="round"/></svg>'+
      '<h2 style="margin:10px 0 4px;font-size:20px">Activation requise</h2>'+
      '<p style="color:#9db3cc;margin:0 0 14px;font-size:14px">Envoyez le code appareil ci-dessous pour recevoir votre code d\'activation personnel.</p>'+
      '<div style="font:700 26px/1.2 ui-monospace,Consolas,monospace;letter-spacing:.06em;background:#10233d;color:#2DD4BF;border-radius:10px;padding:14px 8px;user-select:all;-webkit-user-select:all">'+dc+'</div>'+
      '<div style="display:flex;gap:8px;justify-content:center;margin:12px 0 4px">'+
      '<button type="button" id="mm-copy" style="padding:8px 14px;border-radius:8px;border:1px solid #2b4a73;background:transparent;color:inherit;font:inherit">Copier</button>'+
      '<button type="button" id="mm-send" style="padding:8px 14px;border-radius:8px;border:1px solid #2b4a73;background:transparent;color:inherit;font:inherit">Envoyer</button></div>'+
      '<div style="text-align:left;font-weight:600;font-size:13px;color:#9db3cc;margin:12px 0 4px">Code d\'activation</div>'+
      '<textarea id="mm-in" rows="3" placeholder="Collez le code reçu" autocomplete="off" autocapitalize="characters" spellcheck="false" style="width:100%;box-sizing:border-box;padding:10px;border-radius:8px;border:1px solid #2b4a73;background:#0B1F36;color:#e5eef0;font:13px ui-monospace,Consolas,monospace"></textarea>'+
      '<div id="mm-msg" style="min-height:22px;margin:8px 0;color:#FF9AA8;font-weight:600">'+(err||'')+'</div>'+
      '<button type="button" id="mm-go" style="width:100%;padding:12px;border-radius:10px;border:0;background:#2DD4BF;color:#04231F;font:inherit;font-weight:700">Activer</button></div>';
    var msg=function(t){box.querySelector('#mm-msg').textContent=t};
    box.querySelector('#mm-copy').onclick=function(){try{navigator.clipboard.writeText(dc).then(function(){msg('')},function(){})}catch(e){}};
    box.querySelector('#mm-send').onclick=function(){
      C.nativePromise('Share','share',{title:'Code appareil',text:'Code appareil AROVY Veille & Protocoles : '+dc,dialogTitle:'Envoyer le code appareil'}).catch(function(){});
    };
    box.querySelector('#mm-go').onclick=function(){
      var c=box.querySelector('#mm-in').value;
      if(!dev){msg('Identifiant de l\'appareil indisponible.');return}
      verify(dev,c).then(function(ok){if(ok){lsSet(norm(c));box.remove()}else msg('Code invalide pour cet appareil.')});
    };
  }
  deviceCode().then(function(dev){
    var saved=lsGet();
    if(!saved)return showForm(dev);
    return verify(dev,saved).then(function(ok){if(ok)box.remove();else showForm(dev)});
  }).catch(function(e){showForm(null,'Erreur : '+((e&&e.message)||e))});
})();
