# Printsy CMS (bewerkmodus op de site)

## Uitproberen (demomodus)
Open `index.html?bewerk`. Onderaan verschijnt de bewerkbalk:
- **✎ Tekst en foto's**: klik op een tekst om te typen, klik op een foto of video om die te vervangen.
- **◐ Thema en kleuren**: kies een van de 4 thema's (Kader, Zacht, Instagram, Machine) en de Printsy-kleur per rol.
- **↺ Terugzetten**: eerdere versies, of alles terug naar de originele site.
- **Opslaan**: in demomodus alleen in deze browser.

## Live zetten met Supabase (gratis versie)
1. Maak een project op supabase.com.
2. Voer `supabase.sql` uit in de SQL editor en zet het e-mailadres van de beheerder in `admins`.
3. Maak de beheerder aan bij Authentication > Users, en zet nieuwe aanmeldingen uit.
4. Vul `config.js` in met de project-URL en de anon key.
5. Ga naar de site met `?bewerk`, log in, pas aan, klik Opslaan: meteen live voor iedereen.

Bezoekers zien niets van de bewerkmodus. Teksten die door scripts worden ingevuld
(hero-tabjes, de woorden in "Any excuse", de plekken op de kaart) zijn nog niet bewerkbaar.
