# Makieta 3D Wrzosowy Azyl: do zrobienia

Stan na 22.12.2026. Makieta: https://emagda806.github.io/wrzosowy-azyl/

## Do potwierdzenia
- [ ] Wysokość okapu, kalenicy i portali (odczytane z wizualizacji, brak przekrojów i elewacji). Najmniej pewny jest budynek 3.
- [ ] Położenie okien i drzwi w każdym typie domu
- [ ] Antresola i schody w 3A/3B
- [ ] Treść dopisku „Makieta poglądowa, nie stanowi oferty”
- [ ] Akceptacja architekta lub osoby, która zna projekt

## Do zrobienia po akceptacji
- [ ] Przycisk „Zobacz makietę 3D” na stronie inwestycji
- [ ] Wyłączyć ukrywanie przed wyszukiwarkami (`noindex` w `index.html`)
- [ ] Sprawdzić pełny ekran na iPhonie: góra i dół ekranu w Safari

## Zrobione
- [x] Wejścia do bliźniaków tylko od frontu, z daszkiem
- [x] Szerokości domów, okna, portale i tarasy wg rzutów
- [x] Antresola 3A/3B wg rzutu poddasza
- [x] Ściany i drzwi wewnętrzne wg rzutów, meble nie zastawiają drzwi
- [x] Pełny ekran na telefonie: karta domu i dolny pasek

## Punkty kontrolne
Każdy typ domu ma osobny zapis, więc można go poprawić lub cofnąć oddzielnie.

| Budynek | Zapis |
|---|---|
| Elementy wspólne | `537f216` |
| 1 (1A, 1B) | `39a145c` |
| 2 (2A, 2B) | `6963248` |
| 4 i 6 (identyczne) | `5a5c4af` |
| 3 (3A, 3B) | `a3da1a4` |
| 5 i 7 (różna głębokość tarasu) oraz meble przy drzwiach we wszystkich domach | `46a6466` |

Po każdej poprawce porównać wersje (katalog na zrzuty musi istnieć):
`node tools/porownaj.js stary.html index.html katalog-na-zrzuty`
