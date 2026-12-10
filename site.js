// Startseite: lange Funktionslisten und Bildschirmfotos einklappen.
// Ohne JavaScript bleibt alles ausgeklappt. Die Texte der Knöpfe stehen
// als data-more / data-less im HTML, damit sie zur Sprache der Seite passen.
(function () {
  var LIMIT = 10;

  function toggleButton(more, less, expanded, onClick) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'more-btn';
    function set(open) {
      b.textContent = open ? less : more;
      b.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    set(expanded);
    b.addEventListener('click', function () { set(onClick()); });
    b.update = set;
    return b;
  }

  // Funktionslisten: nur die ersten 10 Punkte, Rest per Knopf.
  document.querySelectorAll('ul.check[data-more]').forEach(function (ul) {
    var count = ul.children.length;
    if (count <= LIMIT) return;
    ul.classList.add('collapsed');
    var btn = toggleButton(ul.dataset.more.replace('{n}', count), ul.dataset.less, false, function () {
      var open = ul.classList.toggle('collapsed') === false;
      if (!open) ul.scrollIntoView({ block: 'nearest' });
      return open;
    });
    ul.after(btn);
  });

  // Bildschirmfotos: klein in einem Streifen; ein Tipp auf ein Bild zeigt alle groß.
  var shots = document.querySelector('.shots[data-more]');
  if (shots) {
    shots.classList.add('compact');
    var btn = toggleButton(shots.dataset.more, shots.dataset.less, false, function () {
      var open = shots.classList.toggle('compact') === false;
      if (!open) shots.scrollIntoView({ block: 'start', behavior: 'smooth' });
      return open;
    });
    shots.after(btn);
    shots.addEventListener('click', function (e) {
      var a = e.target.closest('.gallery a');
      if (!a || !shots.classList.contains('compact')) return;
      e.preventDefault();
      shots.classList.remove('compact');
      btn.update(true);
      a.closest('figure').scrollIntoView({ block: 'center', behavior: 'smooth' });
    });
  }
})();

// Sprungmenü (<details class="jump">): nach Auswahl, Klick daneben oder Escape schließen.
(function () {
  var menu = document.querySelector('details.jump');
  if (!menu) return;
  menu.addEventListener('click', function (e) { if (e.target.closest('nav a')) menu.open = false; });
  document.addEventListener('click', function (e) { if (menu.open && !menu.contains(e.target)) menu.open = false; });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); }
  });
})();
