# Kockanje

**Kocka mi je dušu pojela.** Slovenska družabna igra za 2–8 igralcev na enem telefonu.

## Zagon

Odpri `index.html` ali postrezi mapo s statičnim spletnim strežnikom. Za lokalni preizkus na računalniku lahko v mapi projekta zaženeš `python3 -m http.server 3000` in odpreš `http://localhost:3000`. Aplikacija deluje brez gradnje in vse slike ter pisave naloži iz mape `assets`.

Za zaznavo tresenja na telefonu odpri igro prek HTTPS. Ko pospraviš kocki v lonček, dovoli uporabo tipala gibanja, če te brskalnik vpraša. Na voljo je tudi možnost **Premešaj z gumbom**. Vibracije so odvisne od podpore telefona in brskalnika.

## Igranje

1. Izberi število igralcev in vnesi imena po vrstnem redu sedenja.
2. Prvi igralec pospravi kocki v lonček, premeša in zase pogleda met. Večja kocka je prva. Najmočnejši različni kocki sta 65, nad njima so dvojice od 11 do 66.
3. Igralec izbere napoved, jo pove na glas in skrije met. Napoved je lahko enako močna kot prejšnja ali močnejša.
4. Naslednji igralec izbere **Verjamem** in premeša skriti kocki ali izbere **Laže** in preveri napoved. Če se napoved in dejanski met razlikujeta, pije metalec. Če se ujemata, pije izzivalec.
5. Po razkritju izzivalec začne nov krog s poljubno napovedjo.
