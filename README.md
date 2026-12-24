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

## Tesztek

Az `npm test` ellenőrzi a kampányt, a mentési pontokat, a feltámadást, a történetek jutalmait és a hat fegyvert. A mobilnézet külön mentést használ, így a próbajáték nem változtatja meg az eredményeidet.

## Felépítés

- A `public/world.js` a történetet, tárgyakat, áldásokat és mentési pontokat kezeli.
- A `public/combat.js` a megjelenítéstől független harci szimuláció.
- A `public/paint.js` a Canvas 2D rajzolásért, a `public/game.js` a menükért, hangokért és bevitelért felel.
- Az eredeti játékrajzokhoz Mexi két fotója volt a referencia. A fotókat a projekt nem tartalmazza.
- A Cormorant Garamond betűkészlet licencét az OFL.txt tartalmazza.

