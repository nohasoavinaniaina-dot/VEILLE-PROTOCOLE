(function () {
  var dc = document.getElementById('dc'), msg = document.getElementById('msg'), input = document.getElementById('in');
  var shown = '';
  window.licApi.info().then(function (r) {
    shown = r.device || 'indisponible';
    dc.textContent = shown;
    if (r.error) msg.textContent = 'Erreur : ' + r.error;
  });
  document.getElementById('copy').onclick = function () { if (shown) window.licApi.copy(shown); };
  function go() {
    msg.textContent = '';
    window.licApi.activate(input.value).then(function (r) { if (!r.ok) msg.textContent = r.error || 'Code invalide.'; });
  }
  document.getElementById('go').onclick = go;
})();
