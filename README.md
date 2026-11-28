# Horde Ledger – WoW Forever

Osobní herní deník pro postavy Hordy. Aplikace funguje jako statický web: není potřeba instalovat žádné balíčky ani nastavovat databázi.

## Nahrání na GitHub a zapnutí webu

1. Stáhni a rozbal ZIP. Uvnitř jsou soubory `index.html`, `styles.css`, `app.js`, `features.js`, `world-data.js` a tento návod.
2. Na GitHubu založ nový repozitář, například `wow-forever-denik`.
3. V repozitáři zvol **Add file → Upload files** a nahraj obsah rozbaleného ZIPu. Soubory musí být přímo v hlavní složce repozitáře, nikoli v další podsložce. Potvrď je tlačítkem **Commit changes**.
4. Otevři **Settings → Pages**. V části **Build and deployment** zvol **Deploy from a branch**, větev **main** a složku **/(root)**. Ulož tlačítkem **Save**.
5. Po dokončení zveřejnění se adresa objeví v nastavení Pages. Pro repozitář `wow-forever-denik` má obvykle tvar `https://TVE-JMENO.github.io/wow-forever-denik/`.

Na iPhonu lze ZIP rozbalit v aplikaci Soubory klepnutím na něj. Pokud se stránka GitHubu zobrazuje příliš úzce, v Safari otevři nabídku **aA** a vyber **Úplná verze stránky**.

## Data a zálohy

- V aplikaci otevři **Data → Stáhnout zálohu JSON**. Soubor obsahuje postavy, zápisy, questy, dungeony, talenty, výbavu i místa.
- Zálohu znovu načteš přes **Data → Obnovit ze zálohy**. Obnovení nahradí současné údaje v daném prohlížeči, proto si je případně nejdřív zálohuj.
- Údaje se ukládají v prohlížeči daného zařízení. Mezi telefonem, počítačem a různými prohlížeči se automaticky nesynchronizují. Při smazání dat prohlížeče můžeš o zápisy přijít; zálohuj je proto průběžně.
- GitHub verze má jinou adresu než původní verze v Sites, takže se předchozí zápisy automaticky nepřenesou. Pokud je chceš zachovat, nejprve je z původní aplikace vyexportuj do JSON na stejném zařízení a ve stejném prohlížeči, kde jsi je zadával; pak soubor obnov v GitHub verzi. V původní verzi může být tlačítko Data na úzké obrazovce schované — zkus zařízení otočit naležato.

## Dungeony a Legacy body

- V části **Postup → Kam do dungeonu** vyber postavu a případně změň zaměření. Zobrazí se dungeonové tipy, levely, lokace a výběr potenciálně použitelné výbavy. Tip přihlíží i k předmětům zapsaným v plánu výbavy.
- Po otevření této části se zkusí online načíst komunitní databáze výbavy a zdrojů z `gblaku.github.io`. Poprvé se stahuje větší objem dat. Při výpadku internetu zůstane dostupný seznam dungeonů a lokací, ale online loot se nezobrazí.
- Jde o orientační výběr, nikoli záruku upgradu: aplikace nezná výbavu nasazenou ve hře. Údaje o dropech jsou komunitní, u části předmětů vycházejí z Classic a nové Forever dungeony nemusí být pokryté. Chybějící výsledek neznamená, že v dungeonu nic nepadá.
- V části **Legacy** ručně zaškrtni získané body, dungeonové kroky a bossy. Můžeš zadat skill profesí, přidat poznámku o tom, co zbývá, a u postav zaznamenat utracené body. Výchozí přehled počítá s 65 výzvami a limitem použití 16 bodů na postavu; aktuální stav vždy ověř ve hře.
- Nové údaje o Legacy jsou součástí JSON zálohy. Aplikace nečte stav přímo z herního účtu.

Podklady: [Blizzard – Legacy systém](https://worldofwarcraft.blizzard.com/en-us/news/24307383/get-to-know-the-world-of-warcraft-forever-legacy-system), [Blizzard – nové dungeony](https://worldofwarcraft.blizzard.com/en-us/news/24301455/), [WoW Forever Armory – informace o komunitních datech](https://github.com/gBlaku/wow-forever-kb) a [komunitní přehled Legacy výzev](https://forever-tavern.com/legacy/).

## Soukromí

GitHub Pages je při běžném nastavení veřejný web. Předvyplněná jména a výchozí levely postav jsou součástí zdrojových souborů, a proto budou při veřejném zveřejnění viditelné. Pozdější změny a poznámky zadané v aplikaci zůstávají v daném prohlížeči a neposílají se do GitHub repozitáře. JSON záloha obsahuje tvoje vlastní záznamy; nenahrávej ji do veřejného repozitáře, pokud je nechceš sdílet.

Údaje o postavách jsou pouze výchozí stav a můžeš je přímo v aplikaci upravit. Aplikace není napojená na herní databázi ani na účet ve hře.
