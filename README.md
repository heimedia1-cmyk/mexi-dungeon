# Mexi – A végtelen mélység

Magyar nyelvű, eredeti, felülnézetes fantasy dungeon crawler, PC-re és mobilra. A Mexi-fotókból inspirált egyedi illusztrációkkal, 6 különböző harci formával, végtelen összekötött pályákkal, 5 környezettel, 6 típusú ellenféllel, szintenkénti zsákmánnyal, küldetésekkel és közös ranglistával.

## Indítás

Node.js 22+ (a Docker image 24-et használ), külső npm csomag nem szükséges.

```sh
npm start
# localhost:3000
npm test
```

A fiókok és az előrehaladás a `data/accounts.json` állományban tárolódnak atomikus írással. A jelszavak egyedi sóval és scrypt algoritmussal hasheltek; a bejelentkezést HttpOnly cookie tartja fenn. A ranglista a teljesített szinteket mutatja. A kliensoldali harc nem rendelkezik teljes szerveroldali csalásvédelemmel; a szerver ellenőrzi a menet azonosítóját, a sorrendet, az időt és a fiókot, valamint kiosztja a jutalmat.

## Railway

Új projekt, önálló szolgáltatás: a repó alapkönyvtárából a Dockerfile és railway.json automatikusan konfigurálja a buildet. Generálj publikus HTTPS domaint. Az adatmegőrzéshez csatolj tartós Railway volume-ot `/data` útvonalon. A szerver automatikusan a `RAILWAY_VOLUME_MOUNT_PATH` értéket használja, vagy beállíthatod a `DATA_DIR=/data` környezeti változót. A `PORT`-ot a Railway biztosítja. A healthcheck útvonala `/health`. Egyetlen példányon futtatandó (fájlalapú adattárolás).

A tesztfiókok és a jelszavak nem kerülnek a repóba. A lokális `data/` mappa nincs verziókezelve.

## Irányítás
- WASD/nyilak: mozgás; bal egér/J: kardcsapás; Q: egyedi forma-képesség; E: körkörös csapás; Space: kitérés; R: gyógyítás.
- Mobilon joystick és képességgombok.
- A szint az összes szörny legyőzése és a zöld portálba lépés után mentődik. A halál az első szintre állít vissza, de a rekord, felszerelés és az érmék megmaradnak.
