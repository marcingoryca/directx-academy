FULL AI GENERATED PLATFORM at the moment!

Use wit extreme caution and at own risk

Now in Polish and English (PL / EN language switch)

# VERTEX — akademia DirectX

Polskojęzyczna, w pełni statyczna platforma do nauki renderowania grafiki w DirectX — od pierwszego trójkąta po ray tracing. Projekt nie wymaga budowania, npm ani zewnętrznych obrazów: działa z pliku `index.html`.

> **To platforma wyłącznie tutorialowa.** Nie zawiera kompilatora, sandboxa ani testów w przeglądarce. Kod z lekcji przenosisz do Visual Studio 2022, kompilujesz i debugujesz we własnym projekcie. Platforma daje teorię, fragmenty kodu, quizy, notatki i postęp.

## Jak uruchomić

1. Otwórz `index.html` w przeglądarce (dwuklik lub `file:///.../directx-academy/index.html`).
2. Kliknij **Zacznij za darmo** albo **Wejdź do platformy**.
3. Postęp, quizy i notatki zapisują się lokalnie w `localStorage` pod kluczem `vertex.v1`.

Nie jest potrzebny serwer lokalny. Wszystkie ścieżki są względne, a grafiki to SVG/CSS. Jedyny zewnętrzny element to fonty z Google Fonts — bez internetu przeglądarka użyje fontów systemowych.

## Co zawiera platforma

- **10 kursów** i **40 lekcji** w dwóch ścieżkach:
  - **DirectX 11 — fundamenty** — Fundamenty, Pierwszy trójkąt, Zasoby i pamięć, Tekstury i materiały, Światło i cienie.
  - **DirectX 12 — produkcja** — DirectX 12: podstawy, Deskryptory i root signature, Nowoczesny render, Wydajność i skala, Ray tracing w DirectX.
- Lekcje z blokami treści: teoria, kroki, fragmenty kodu C++/HLSL, wskazówki, ostrzeżenia i ćwiczenia do wykonania w Visual Studio.
- **Quizy** (4 pytania na kurs) z wyjaśnieniami i zapisem najlepszego wyniku.
- **Panel nauki**: postęp, seria dni, XP, poziomy, rekomendacje.
- **Katalog kursów** z filtrami ścieżki, poziomu i wyszukiwaniem.
- **Ściągawka** — statyczna referencja: pipeline, formaty DXGI, HRESULT/COM, stany zasobów D3D12, checklista debugowania i słownik.
- **Odznaki** (12) i poziomy od Nowicjusza do Legendy.
- **Wyszukiwarka** (`Ctrl+K` lub `/`) po kursach i lekcjach.
- **Notatki** do każdej lekcji, zapisywane automatycznie.
- Pełna obsługa klawiatury w wyszukiwarce i nawigacja hash SPA.

## Struktura projektu

```
directx-academy/
├── index.html                  # landing
├── platform.html               # aplikacja SPA
├── README.md
└── assets/
    ├── css/
    │   └── style.css           # design system, landing, platforma
    └── js/
        ├── data.js             # model danych, ścieżki, odznaki, helpery
        ├── courses-01-fundamenty.js
        ├── courses-02-trojkat.js
        ├── courses-03-zasoby.js
        ├── courses-04-tekstury.js
        ├── courses-05-swiatlo.js
        ├── courses-06-d3d12.js
        ├── courses-07-deskryptory.js
        ├── courses-08-nowoczesny.js
        ├── courses-09-wydajnosc.js
        ├── courses-10-dxr.js
        ├── data/
        │   └── en/
        │       ├── data.en.js               # ścieżki i odznaki (EN)
        │       └── courses-*.en.js          # 10 kursów (EN)
        ├── i18n.js             # PL / EN: przełącznik języka, słownik UI, WL()
        ├── icons.js            # zestaw ikon SVG
        ├── platform.js         # routing, widoki, quizy, postęp
        └── landing.js          # renderowanie landingu
```

Kolejność skryptów ma znaczenie: `data.js` → kursy PL → `data/en/*` → `i18n.js` → `icons.js` → `landing.js` / `platform.js`.

## Język (PL / EN)

- Przełącznik `PL | EN` znajduje się w nagłówku strony głównej i na górnym pasku platformy.
- Wybór języka zapisuje się w `localStorage` pod kluczem **`vertex-lang`**; można też wymusić język parametrem `?lang=en` lub `?lang=pl`.
- Treści kursów EN są w `assets/js/data/en/` i ładują się z `window.WIZJA_LANG = "en"`; `data.js` kieruje je do `VERTEX_DATA.enCourses` / `enPaths` / `enAchievements`, a `i18n.js` podmienia aktywne zestawy danych i tłumaczy statyczny interfejs.

## Mapa kursów

| Ścieżka | Kurs | Lekcje |
| --- | --- | --- |
| DirectX 11 | Fundamenty | 4 |
| DirectX 11 | Pierwszy trójkąt | 4 |
| DirectX 11 | Zasoby i pamięć | 4 |
| DirectX 11 | Tekstury i materiały | 4 |
| DirectX 11 | Światło i cienie | 4 |
| DirectX 12 | DirectX 12 — podstawy | 4 |
| DirectX 12 | Deskryptory i root signature | 4 |
| DirectX 12 | Nowoczesny render | 4 |
| DirectX 12 | Wydajność i skala | 4 |
| DirectX 12 | Ray tracing w DirectX | 4 |

Łącznie: 10 kursów, 40 lekcji, około 35 godzin materiału i 40 pytań quizowych.

## Dodawanie treści

Kursy rejestrują się same przez helpery z `window.VD`:

```js
(function () {
  const { p, h, lead, list, steps, tip, warn, note, code, exercise, l, c } = window.VD;

  c({
    id: "nowy-kurs",
    title: "Nowy kurs",
    subtitle: "Krótki opis.",
    level: "Średni",
    hours: 3,
    palette: ["#4ade80", "#22d3ee"],
    motif: "buffer",
    icon: "layers",
    description: "Opis kursu.",
    outcomes: ["Efekt 1", "Efekt 2", "Efekt 3"],
    modules: [
      {
        title: "Moduł",
        lessons: [
          l("x1-01", "Tytuł lekcji", 40, 60, "Streszczenie.", [
            lead("Wprowadzenie."),
            h("Nagłówek"),
            p("Akapit."),
            code("C++", "etykieta", "// fragment kodu"),
            exercise("Ćwiczenie", "Zadanie w Visual Studio.", "Kryterium 1", "Kryterium 2")
          ])
        ]
      }
    ],
    quiz: {
      title: "Quiz",
      questions: [
        { q: "Pytanie?", options: ["A", "B", "C", "D"], answer: 1, explain: "Wyjaśnienie." }
      ]
    }
  });
})();
```

Po dodaniu pliku dopisz `<script>` w `index.html` i `platform.html`. Identyfikator kursu musi znajdować się na liście `courses` wybranej ścieżki w `data.js`.

## Zasady treści

- Interfejs i treści po polsku (EN w `assets/js/data/en/`), kod i nazwy API po angielsku.
- Każda lekcja: jedna konkretna umiejętność, fragment kodu i ćwiczenie do wykonania poza platformą.
- Quiz zawsze ma 4 pytania, 4 odpowiedzi i pole `explain`.
- Bez kompilatora, sandboxa i testów w przeglądarce — to świadoma decyzja projektowa.
- Brak zewnętrznych obrazów; ilustracje to SVG i CSS.
