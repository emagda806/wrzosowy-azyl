# Widget: makieta 3D na innej stronie

Sama makieta (bez reszty strony), do wklejenia w dowolnym miejscu.
Ustawienia z podglądem i gotowym kodem: https://emagda806.github.io/wrzosowy-azyl/widget/przyklad.html

## Trzy sposoby osadzenia

**1. Wklejka (polecana).** W WordPressie blok „Własny HTML”:

```html
<div class="wrzosowy-azyl-makieta"></div>
<script src="https://emagda806.github.io/wrzosowy-azyl/widget/widget.js" async></script>
```

Pełny ekran działa także na iPhonie, a poprawki makiety pojawiają się same po publikacji.

**2. Sama ramka**, gdy strona nie pozwala wkleić skryptu:

```html
<iframe src="https://emagda806.github.io/wrzosowy-azyl/widget/makieta/index.html?dom=3A" title="Makieta 3D osiedla Wrzosowy Azyl" loading="lazy" allow="fullscreen" style="width:100%;height:80vh;border:0"></iframe>
```

Na iPhonie makieta nie wyjdzie wtedy poza ramkę na pełny ekran.

**3. Pliki na własnym serwerze.** Skopiować cały folder `widget` na serwer (bez zmiany nazw w środku) i w `src` podać adres stamtąd, na przykład:

```html
<div class="wrzosowy-azyl-makieta"></div>
<script src="https://rspinwestycje.pl/widget/widget.js" async></script>
```

Makieta wczytuje się wtedy z tego samego serwera, a nie z GitHuba. Po każdej zmianie makiety trzeba skopiować folder jeszcze raz. Gotowy kod z właściwym adresem pokaże też `przyklad.html` otwarty z tego serwera.

Jeśli wtyczka przyspieszająca stronę (np. LiteSpeed Cache) łączy skrypty, `widget.js` trzeba z tego wykluczyć. Inaczej makieta wczyta się z GitHuba.

## Ustawienia

Dopisuje się je do `<div>`, np. `<div class="wrzosowy-azyl-makieta" data-dom="3A" data-miesiac="dzis"></div>`. W samej ramce (sposób 2) idą do adresu: `?dom=3A&miesiac=dzis`, a kolor z `%23` zamiast `#`.

| Ustawienie | Wartości | Bez ustawienia |
|---|---|---|
| `data-dom` | `1A`, `1B` … `4B`, `5`, `6A`, `6B`, `7` | `1A` |
| `data-widok` | `ulica`, `ogrod`, `gora` | całe osiedle z ukosa |
| `data-miesiac` | `mar`, `cze`, `wrz`, `gru`, `dzis` (dzisiejsza data, razem z porą roku) | `cze` |
| `data-godzina` | od `4` do `22`, np. `17.5` to 17:30 | `17.5` |
| `data-start` | `auto` (wczytuje się sama), `klik` (po kliknięciu) | komputer sam, telefon po stuknięciu |
| `data-przyciski` | `nie` ukrywa pasek nad makietą | widoczne |
| `data-pasek` | `nie` ukrywa dolny pasek z porami roku i godziną; zostaje wtedy to, co ustawisz w `data-miesiac` i `data-godzina` | widoczny |
| `data-slonce` | `tak` włącza mapę słońca oraz wschód i zachód słońca | wyłączona |
| `data-budowa` | `nie` wyłącza oś budowy; na telefonie nie ma jej nigdy | włączona na komputerze |
| `data-opisy` | `nie` ukrywa pasek pod makietą (wschód i zachód słońca, podpowiedź o przesuwaniu); na telefonie nie ma go nigdy | widoczne na komputerze |
| `data-linki` | `tu` otwiera karty domów w tym samym oknie | nowa karta |
| `data-kolor` | kolor wyróżnienia, np. `#6D4C6A` (ciemny, bo napisy są na nim jasne) | wrzosowy |
| `data-tlo` | jasne tło pasków, np. `#FFFFFF` | `#F7F7F4` |
| `data-wysokosc` | np. `700px` (tylko we wklejce) | dopasowana do ekranu |

Napis „Makieta poglądowa, nie stanowi oferty” zostaje zawsze.

## Rozmiar

- Na wejściu ok. 0,2 MB: obraz makiety, czcionki, przycisk. Ładuje się dopiero, gdy ktoś zbliża się do makiety.
- Po uruchomieniu 3D razem ok. 0,55 MB na telefonie (skrypty skompresowane przez serwer).
- Folder na dysku: ok. 1,2 MB. Na własnym serwerze musi być włączona kompresja gzip albo brotli, inaczej do pobrania jest dwa razy więcej.

## Odświeżanie po zmianie makiety

```
node tools/wersja.js
```

Składa na nowo `widget/makieta` z plików strony i nadaje nowy numer wersji. Potem commit i publikacja jak zwykle. `node tools/sprawdz.js` pilnuje, żeby widget był aktualny, i testuje go na obcej stronie.

Folderu `widget/makieta` nie poprawia się ręcznie. Ręcznie pisane są tylko `widget.js`, `przyklad.html` i ta instrukcja.

## Uwaga do strony RSP

Zasady bezpieczeństwa (CSP) na rspinwestycje.pl działają teraz tylko w trybie raportu, więc widget nie jest blokowany. Jeśli zostaną włączone na stałe, trzeba dopisać `https://emagda806.github.io` do `script-src` i `frame-src` albo wybrać sposób 3.
