# Mexés – A hat pecsét

[Indítás böngészőben](https://mexes-production.up.railway.app) · [Mobilnézet ellenőrzése](https://mexes-production.up.railway.app/mobile.html)

Magyar nyelvű, egyjátékos, felülnézetes akciójáték Mexivel, a yorkshire terrierrel. Ez az ág saját webkiszolgálót és önálló játékot tartalmaz.

## Indítás

Legalább Node.js 20.1 szükséges. A `npm start` elindítja a kiszolgálót, majd megnyitható a [helyi játék](http://localhost:8080). Külön csomagok telepítésére nincs szükség. A `PORT` környezeti változóval kiválasztható a port. A Railway az önálló `mexes` ág tartalmát telepíti. Az állapotellenőrzés útvonala `/health`.

## Irányítás

| Művelet | PC | Telefon fekvő nézetben |
| --- | --- | --- |
| Mozgás | WASD vagy nyilak | Bal oldali érintőkar |
| Fegyver | Bal egérgomb vagy J | Fegyver gomb |
| Kitérés | Szóköz vagy bal Shift | Csizma |
| Ugatás | Jobb egérgomb, K vagy E | Mancs |
| Villámvihar | Q vagy L | Villám |
| Szünet | P vagy Esc | Szünet gomb |

Nyomva tartva a fegyver ismétli a kombót. A karakter magától céloz. A kitérés rövid időre sérthetetlenné tesz, az ugatás elsöpri a közeli lövedékeket. A sárga sáv mutatja a vihar töltését. A beállítások között automatikus támadás és könnyítés is van.

## Kaland

Hat birodalom, hatvan terem. A kapuknál válassz útvonalat és jutalmat. Minden ötödik teremben elit ellenfél vagy főellenség vár. Minden birodalom harmadik, hatodik és kilencedik terme után felbukkan a vándorárus. A nála elkölthető aranyat az urnákból és a csatákból kapod. A kristályokat a fegyvertárban költheted állandó fejlesztésekre és fegyverekre. Minden birodalom negyedik terme után egy rövid történetben választhatsz két jutalom között. A második birodalomtól gyógyító liget, láva, csúszós jég, villámcsapások és átokgyűrűk is alakítják a csatákat.

| Kinézet | Megtisztítandó terem |
| --- | --- |
| Alap Mexi | Azonnal elérhető |
| Karácsonyi Mexi | 5. |
| Kisbéka Mexi | 15. |
| Maffia Mexi | 25. |
| Hóember Mexi | 40. |
| Villámisten Mexi | 50. |
| Fáraó Mexi | 55. |
| Árnylovag Mexi | 60. |

A játék automatikusan a jelenlegi böngésző helyi tárhelyére ment. Egy folyamatban lévő harcot a terem elejétől folytathatsz. Vereség után a birodalom elejére kerülsz vissza. A korábbi birodalmak áldásai, a feloldások és a kristályaid megmaradnak. A végső győzelem után új, nehezebb kaland indulhat.

## Harc és különleges utak

A találat előtti utolsó 0,215 másodpercben egy pontos kitérés után a következő 1,85 másodperc első fegyvertalálata duplán sebez. A villámvihar csak akkor indul el, ha van sebezhető ellenfél. A közvetlen fegyvertalálatokból sorozat épül. Minden ötödik találat +5% sebzést ad, a határ +15%. Egy támadás egy találatnak számít, akkor is, ha több célpontot ér. Ha eltalálnak, vagy 2,35 másodpercnél tovább nem találsz célba, a sorozat megszakad.

Birodalmanként egyszer új kínálatot kérhetsz a terem végén, amíg elég áldás maradt. A párok hatása automatikusan aktiválódik.

| Két áldás | Közös hatás |
| --- | --- |
| Parázsfog és Dérlehelet | A Hősokk ugatáskor felrobbantja az égő célpontokat. |
| Láncvillám és Visszhang | A Mennydörgés a második ugatáskor három célpontba is belecsaphat. |
| Csillagösvény és Szökőszél | Az Üstökös a kitérés végén felrobban. |
| Őrző csillag és Aranybunda | A Csillagpajzs keringő pengéi elfogják a lövedékeket. |
| Vámpírfog és Tövisáldás | Az Életszívó három legyőzött ellenfél után 5 életpontot gyógyít. |

- A második teremnél választható az **Égi apport**. Vidd a papucsot, a teniszlabdát és a csontot a piros fekhelyre. Felvételkor újra használhatod a kitérést. Ha kifutsz az időből, a láda elvész, a termet továbbra is befejezheted.
- A negyedik és nyolcadik terem előtt választható **Az átok tornyai**. A három obeliszk lerombolásakor a megmaradt őrök elmenekülnek.
- A hetedik teremben minden arany mancs 5 másodperccel rövidíti az ostromot. Három mancsért láda jár. Egy láda 40 aranyat és 12 kristályt ad.
- A főmenüben külön **45 másodperces rekordpróba** is van. A kalandod mentése és pénze nem változik. A rekord ezen a böngészőn marad.

## Tesztek

Az `npm test` ellenőrzi a kampányt, a mentési pontokat, a feltámadást, a történetek jutalmait és a hat fegyvert. A mobilnézet külön mentést használ, így a próbajáték nem változtatja meg az eredményeidet.

A `node balance.js 3` 648 szimulált harcot futtat. Hat birodalom, hat fegyver, három játékstílus, három rögzített kezdőérték, két típusú terem. A kísérlet minden termet teljes élettel és az adott szintre egységesített áldásokkal indít. Egy próba legfeljebb 125 másodpercig tart. Az eredmény összehasonlításra való, az emberi játékosok teljesítménye eltérhet.

## Felépítés

- A `public/world.js` a történetet, tárgyakat, áldásokat és mentési pontokat kezeli.
- A `public/combat.js` a megjelenítéstől független harci szimuláció.
- A `public/paint.js` a Canvas 2D rajzolásért, a `public/game.js` a menükért, hangokért és bevitelért felel.
- Az eredeti játékrajzokhoz Mexi két fotója volt a referencia. A fotókat a projekt nem tartalmazza.
- A Cormorant Garamond betűkészlet licencét az OFL.txt tartalmazza.

