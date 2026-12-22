# Wrzosowy Azyl – makieta 3D osiedla

[![Makieta osiedla Wrzosowy Azyl](img/makieta.webp)](https://emagda806.github.io/wrzosowy-azyl/)

Interaktywna makieta osiedla w Konopnicy pod Lublinem: dwanaście domów Etapu I, ich wnętrza, słońce w ogrodach i pory roku. Działa w przeglądarce, na komputerze i telefonie.

- **Makieta:** https://emagda806.github.io/wrzosowy-azyl/
- **Makieta do wklejenia na inną stronę:** https://emagda806.github.io/wrzosowy-azyl/widget/przyklad.html

Makieta poglądowa, nie stanowi oferty.

## Co jest w środku

| Miejsce | Co to jest |
|---|---|
| `index.html` | strona z makietą: treść i wygląd |
| `js/strona.js` | dane domów (stan, ceny, metraże) i działanie strony |
| `js/makieta.js` | makieta 3D |
| `js/mapa.js` | mapka okolicy |
| `js/slonce-dane.js` | wyliczone godziny słońca |
| `js/three.js` | biblioteka 3D (Three.js, licencja MIT) |
| `widget/` | sama makieta do osadzenia na innej stronie, opis w [INSTRUKCJA.md](widget/INSTRUKCJA.md) |
| `tools/` | skrypty do sprawdzania i odświeżania |
| [TODO.md](TODO.md) | ustalenia i rzeczy do potwierdzenia |
| [CLAUDE.md](CLAUDE.md) | lista kontrolna przed publikacją |

## Uruchomienie u siebie

Potrzebny jest [Node.js](https://nodejs.org). Strona nie wymaga instalowania niczego więcej.

```
node tools/serwer.js 8080
```

Potem otwórz w przeglądarce http://localhost:8080

## Skrypty

| Polecenie | Co robi |
|---|---|
| `node tools/wersja.js` | nadaje nowy numer wersji plikom i odświeża widget, przed każdą publikacją |
| `node tools/sprawdz.js` | automatyczne sprawdzenie strony, makiety i widgetu |
| `node tools/slonce.js` | liczy godziny słońca od nowa, po zmianie budynków, ogrodów lub drzew |
| `node tools/porownaj.js` | porównuje dwie wersje makiety na zrzutach i sprawdza bryły |

Trzy ostatnie potrzebują dodatkowo [Playwright](https://playwright.dev) z przeglądarką Chromium.

## Publikacja

Strona publikuje się sama z gałęzi `main` (GitHub Pages), zwykle w ciągu kilku minut. Wcześniej trzeba przejść listę z [CLAUDE.md](CLAUDE.md).
