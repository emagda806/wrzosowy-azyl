# Wrzosowy Azyl – makieta osiedla

Strona statyczna (GitHub Pages z gałęzi `main`). Odpowiedzi i opisy zmian po polsku, prosto i krótko. Małe commity.

## Lista kontrolna przed publikacją

Publikacja to wypchnięcie na `main`, tylko po wyraźnej zgodzie właścicielki strony.

1. **Zgodność z prośbą:** zmiana porównana ze zdjęciem, rysunkiem lub wymiarami od inwestora. Gdy jest projekt z wymiarami, liczy się projekt.
2. **Obejrzane zrzuty:** z bliska, z ulicy, od ogrodu i z góry; bliźniak (obie strony) i dom jednorodzinny (5, 7); w razie zmian świateł także wieczór.
3. **Bryły i wnętrza:** `BEZ_TERENU=1 node tools/porownaj.js <stara/index.html> index.html <katalog>` → „testy brył OK”.
4. **Słońce:** po przesunięciu budynków, zmianie brył lub ogrodów `node tools/slonce.js`.
5. **Podgląd:** `img/makieta.webp` i `img/makieta-m.webp` zrobione na nowo, jeśli zmiana jest na nich widoczna.
6. **Wersja plików:** `node tools/wersja.js` i commit (odświeża też `widget/makieta`, czyli makietę do osadzenia na innej stronie). Bez tego przeglądarka miesza stare pliki z nowymi.
7. **Automat:** `node tools/sprawdz.js` → „Wszystko OK” (błędy, telefon, światła, wnętrza, pompy, auta, przyciski, ciężar sceny).
8. **Lighthouse** na telefonie i komputerze: szybkość co najmniej 95, dostępność i dobre praktyki 100. SEO jest niskie celowo (`noindex` do akceptacji architekta).
9. **Po publikacji:** pliki na żywo takie same jak w repozytorium, makieta uruchamia się na komputerze i telefonie bez błędów.
10. **TODO.md** uzupełnione: co zrobione, co przyjęte bez potwierdzenia.
