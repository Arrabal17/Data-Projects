{
  const $ = id => document.getElementById(id);

  // Flogo-demo: de nota verschijnt woord per woord, daarna het verslag.
  const nota = $('nota'), tekst = nota.textContent, demo = $('demo');
  let klok;
  $('speel').addEventListener('click', () => {
    clearInterval(klok);
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    const woorden = tekst.split(' ');
    let i = 0;
    nota.style.minHeight = nota.offsetHeight + 'px';
    demo.classList.add('bezig');
    klok = setInterval(() => {
      nota.textContent = woorden.slice(0, ++i).join(' ');
      if (i >= woorden.length) {
        clearInterval(klok);
        nota.style.minHeight = '';
        setTimeout(() => demo.classList.remove('bezig'), 500);
      }
    }, 90);
  });

  // Links bij "Wat ik bouw" zetten meteen de juiste keuze in het formulier.
  document.querySelectorAll('[data-soort]').forEach(a => a.addEventListener('click', () => {
    document.querySelector(`input[name=soort][value="${a.dataset.soort}"]`).checked = true;
  }));

  // Het formulier maakt een mail; er is geen server nodig. Het adres komt uit de link #mail.
  const form = $('formulier');
  const adres = () => $('mail').getAttribute('href').replace('mailto:', '');
  const mail = () => {
    const d = new FormData(form);
    return { onderwerp: `${d.get('soort')}, aanvraag van ${d.get('naam')}`, tekst: `${d.get('bericht')}\n\n${d.get('naam')}` };
  };
  form.addEventListener('submit', e => {
    e.preventDefault();
    const m = mail();
    location.href = `mailto:${adres()}?subject=${encodeURIComponent(m.onderwerp)}&body=${encodeURIComponent(m.tekst)}`;
    $('status').textContent = `Je mailapp zou nu moeten openen. Gebeurt er niets? Kopieer de tekst en mail naar ${adres()}.`;
  });
  $('kopieer').addEventListener('click', async () => {
    if (!form.reportValidity()) return;
    const m = mail();
    try {
      await navigator.clipboard.writeText(`${m.onderwerp}\n\n${m.tekst}`);
      $('status').textContent = `Gekopieerd. Plak het in een mail naar ${adres()}.`;
    } catch {
      $('status').textContent = 'Kopiëren lukte niet in deze browser.';
    }
  });
}
