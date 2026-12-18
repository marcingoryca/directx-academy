/* ============================================================
   VERTEX — i18n: PL / EN
   - resolves language from ?lang=en|pl or localStorage("vertex-lang")
   - swaps VERTEX_DATA / VERTEX_DATA bundles (Polish canonical vs English bundle)
   - translates static DOM strings (exact text nodes + attributes)
   - exposes WL(pl, en) for dynamic UI strings in platform.js / landing.js
   ============================================================ */
(function () {
  "use strict";

  var KEY = "vertex-lang";
  var query = "";
  try { query = new URLSearchParams(location.search).get("lang") || ""; } catch (e) {}
  var saved = "";
  try { saved = localStorage.getItem(KEY) || ""; } catch (e) {}
  var lang = query === "en" || query === "pl" ? query : (saved === "en" ? "en" : "pl");
  var en = lang === "en";

  window.WIZJA_LANG = lang;
  window.VERTEX_I18N = { lang: lang, en: en };
  window.WL = function (pl, enText) { return en ? enText : pl; };

  /* ---------- swap data bundles ---------- */
  var D = window.VERTEX_DATA;
  if (D) {
    if (en) {
      if (Array.isArray(D.enCourses)) D.courses = D.enCourses;
      if (Array.isArray(D.enPaths)) D.paths = D.enPaths;
      if (Array.isArray(D.enAchievements)) D.achievements = D.enAchievements;
    }
  }

  document.documentElement.setAttribute("lang", lang);

  var TITLE = {
    landing: { pl: "VERTEX — akademia DirectX", en: "VERTEX — DirectX academy" },
    platform: { pl: "Platforma — VERTEX", en: "Platform — VERTEX" }
  };
  var DESC = {
    landing: {
      pl: "Naucz się DirectX od podstaw do zaawansowanego renderu: pipeline, shadery HLSL, tekstury, światło, DirectX 12, wydajność i ray tracing. Praktyczne tutoriale po polsku.",
      en: "Learn DirectX from the basics to advanced rendering: pipeline, HLSL shaders, textures, lighting, DirectX 12, performance and ray tracing. Practical tutorials in English."
    },
    platform: {
      pl: "Interaktywna platforma nauki DirectX: pipeline, shadery HLSL, tekstury, światło, DirectX 12, wydajność i ray tracing. Lekcje i quizy po polsku — kod piszesz w Visual Studio.",
      en: "An interactive DirectX learning platform: pipeline, HLSL shaders, textures, lighting, DirectX 12, performance and ray tracing. Lessons and quizzes in English — you write the code in Visual Studio."
    }
  };

  /* ---------- PL -> EN dictionary (static DOM) ---------- */
  var DICT = {
  "VERTEX — akademia DirectX": "VERTEX — DirectX academy",
  "akademia grafiki": "graphics academy",
  "Ścieżki": "Paths",
  "Metoda": "Method",
  "Wejdź do platformy": "Enter the platform",
  "Zacznij naukę": "Start learning",
  "Akademia DirectX · po polsku": "DirectX academy · in English",
  "Od pierwszego trójkąta do": "From the first triangle to",
  "gotowego renderu.": "a finished render.",
  "DirectX od absolutnych podstaw po ray tracing. Pipeline, shadery HLSL, tekstury, światło, DirectX 12, wydajność i DXR — bez kolekcjonowania tutoriali i bez kompilatora w przeglądarce.": "DirectX from the absolute basics to ray tracing. Pipeline, HLSL shaders, textures, lighting, DirectX 12, performance and DXR — without collecting tutorials and without an in-browser compiler.",
  "Zacznij za darmo": "Start for free",
  "Zobacz program": "See the program",
  "kursów": "courses",
  "lekcji": "lessons",
  "ścieżki": "paths",
  "po polsku": "in English",
  "5 zdarzeń": "5 events",
  "40 lekcji": "40 lessons",
  "· od trójkąta do DXR": "· from triangle to DXR",
  "Dwie ścieżki": "Two paths",
  "Jeden pipeline. Dwie": "One pipeline. Two",
  "drogi.": "paths.",
  "DirectX 11 to najlepszy start: pokazuje pipeline bez zarządzania pamięcią. DirectX 12 wchodzi tam, gdzie liczy się kontrola, wydajność i ray tracing.": "DirectX 11 is the best start: it shows the pipeline without memory management. DirectX 12 comes in where control, performance and ray tracing count.",
  "Dziesięć kursów.": "Ten courses.",
  "Zero lania wody.": "Zero fluff.",
  "Każda lekcja to konkretny krok pipeline'u. Kod piszesz i uruchamiasz w Visual Studio — platforma daje teorię, którą od razu wykorzystasz.": "Each lesson is a specific step in the pipeline. You write the code and run it in Visual Studio — the platform gives you theory that you can use right away.",
  "Uczysz się": "You learn by",
  "rozumieniem,": "understanding,",
  "nie kopiowaniem.": "not copying.",
  "Zamiast godzin teorii dostajesz krótką dawkę wiedzy, quiz i zadanie do wykonania w Visual Studio. Platforma nie kompiluje kodu — Ty masz pełną kontrolę.": "Instead of hours of theory, you get a short dose of knowledge, a quiz and a task to complete in Visual Studio. The platform doesn't compile the code — you have full control.",
  "Czytasz zwięźle": "Read concisely",
  "Każda lekcja to jedna konkretna umiejętność, fragment kodu i typowe błędy. Bez zbędnej teorii.": "Each lesson includes one specific skill, a piece of code and common mistakes. No unnecessary theory.",
  "Piszesz w Visual Studio": "Write in Visual Studio",
  "Kod z lekcji przenosisz do własnego projektu C++. Kompilujesz, uruchamiasz i debugujesz po swojemu.": "You transfer the code from the lesson to your own C++ project. You compile, run and debug your way.",
  "Utrwalasz quizem": "Reinforce with a quiz",
  "Krótki test sprawdza, czy rozumiesz pojęcia. Postęp, notatki i wyniki zapisują się lokalnie.": "A short test checks your understanding of the concepts. Progress, notes and results are saved locally.",
  "Pipeline · jedna klatka": "Pipeline · one frame",
  "fragmenty": "fragments",
  "kolor": "color",
  "CPU nagrywa": "CPU records",
  "GPU wykonuje": "GPU executes",
  "Present pokazuje": "Present displays",
  "Ścieżka 02": "Track 02",
  "Od": "From",
  "kontroli": "control",
  "do skali.": "to scale.",
  "Nie uczymy kopiowania presetów. Uczymy jawnego modelu: command listy, deskryptory, root signature, PSO, bariery i synchronizacja. Od pierwszego device po hybrydowy ray tracing.": "We do not teach copying presets. We teach an explicit model: command lists, descriptors, root signature, PSO, barriers and synchronization. From the first device to hybrid ray tracing.",
  "Command listy": "Command lists",
  "Deskryptory": "Descriptors",
  "Bariery i fence": "Barriers and fences",
  "Wejdź w ścieżkę DX12": "Enter the DX12 path",
  "Formaty": "Formats",
  "Zanim": "Before",
  "zaczniemy.": "we begin.",
  "Najczęstsze pytania osób, które chcą nauczyć się DirectX świadomie, a nie kolekcjonować tutoriale.": "Frequently asked questions by people who want to learn DirectX consciously and not collect tutorials.",
  "Czy kurs jest dla zupełnie początkujących?": "Is the course for complete beginners?",
  "W grafice — tak. Zaczynamy od pipeline'u i pierwszego trójkąta. Zakładamy jednak podstawy C++: zmienne, funkcje, wskaźniki, klasy i RAII. Jeśli ich nie masz, najpierw ogarnij C++ — reszta będzie wtedy znacznie prostsza.": "In graphics — yes. We start with the pipeline and the first triangle. However, we assume the basics of C++: variables, functions, pointers, classes and RAII. If you don't have them, learn C++ first — the rest will be much easier.",
  "Czy platforma kompiluje mój kod?": "Does the platform compile my code?",
  "Nie i to celowe. Nie ma tu kompilatora ani playgroundu. Kod z lekcji przenosisz do Visual Studio 2022, kompilujesz i debugujesz we własnym projekcie. Platforma daje teorię, fragmenty kodu, quizy i notatki.": "No, and that's on purpose. There is no compiler or playground here. You transfer the code from the lesson to Visual Studio 2022, compile and debug it in your own project. The platform gives you theory, code snippets, quizzes and notes.",
  "Czego potrzebuję do nauki?": "What do I need to learn?",
  "Windows 10/11, Visual Studio 2022 z workloadem C++ oraz Windows SDK. DirectX jest częścią systemu, więc nie instalujesz dodatkowego SDK. Ray tracing wymaga GPU ze wsparciem DXR, ale pierwsze kursy uruchomisz na większości kart.": "Windows 10/11, Visual Studio 2022 with C++ workload and Windows SDK. DirectX is part of the system, so you don't install an additional SDK. Ray tracing requires a GPU with DXR support, but you can run the first courses on most cards.",
  "Ile czasu zajmie cała ścieżka?": "How long will the entire path take?",
  "Łącznie to około 35 godzin lekcji i drugie tyle praktyki w Visual Studio. W tempie jednej lekcji dziennie — miesiąc do solidnych podstaw, dwa–trzy do świadomego renderu i ray tracingu. Tempo zależy od Ciebie; platforma pamięta postęp.": "In total, it's about 35 hours of lessons and the same amount of practice in Visual Studio. At the rate of one lesson a day — a month to solid foundations, two-three to conscious rendering and ray tracing. The pace is up to you; the platform remembers progress.",
  "Czy dostanę certyfikat?": "Will I get a certificate?",
  "Platforma zapisuje ukończone lekcje, wyniki quizów, poziom XP i odznaki. To wersja demonstracyjna — generowanie certyfikatów PDF nie jest częścią tego wydania.": "The platform records completed lessons, quiz scores, XP level, and badges. This is a demo version — generating PDF certificates is not part of this release.",
  "Otwórz Visual Studio.": "Open Visual Studio.",
  "I": "And",
  "zacznij.": "begin.",
  "Bez rejestracji, bez karty. Postęp zapisuje się w Twojej przeglądarce, a każdą lekcję możesz wrócić w dowolnym momencie.": "No registration, no card. Your progress is saved in your browser, and you can return to each lesson at any time.",
  "Przejdź do platformy": "Go to the platform",
  "Najpierw program": "First the program",
  "akademia 3D": "3D academy",
  "Niezbędnik warsztatowy dla osób, które chcą zrozumieć grafikę. DirectX, shadery i render bez zbędnych ozdobników.": "A workshop essential for people who want to understand graphics. DirectX, shaders and render without unnecessary decorations.",
  "Platforma": "Platform",
  "Panel nauki": "Learning panel",
  "Katalog kursów": "Course catalog",
  "Ściągawka": "Cheat Sheet",
  "Odznaki": "Badges",
  "Fundamenty": "Foundations",
  "Pierwszy trójkąt": "First triangle",
  "Informacje": "Information",
  "Dokumentacja": "Documentation",
  "© 2026 VERTEX · akademia DirectX": "© 2026 VERTEX · DirectX academy",
  "Wersja demonstracyjna — postęp zapisuje się lokalnie w przeglądarce": "Demo version — progress saved locally in the browser",
  "Platforma — VERTEX": "Platform — VERTEX",
  "Strona główna": "Home",
  "Szukaj…": "Search…",
  "Platforma wymaga włączonego JavaScriptu. Włącz go w przeglądarce, aby korzystać z lekcji i zapisu postępów.": "The platform requires JavaScript to be enabled. Enable it in your browser to use the lessons and record your progress."
};

  var ATTR_DICT = {
  "VERTEX — strona główna": "VERTEX — home",
  "Paleta kolorów": "Color palette",
  "Kopiuj #4ade80": "Copy #4ade80",
  "Kopiuj #60a5fa": "Copy #60a5fa",
  "Kopiuj #3ddc97": "Copy #3ddc97",
  "Kopiuj #f4f2ed": "Copy #f4f2ed",
  "Kopiuj #1b2030": "Copy #1b2030",
  "Nawigacja platformy": "Platform navigation",
  "Otwórz menu": "Open menu",
  "Szukaj w platformie": "Search the platform",
  "Wyszukiwarka platformy": "Platform search",
  "Szukaj kursu, lekcji, tematu…": "Search courses, lessons, topics…",
  "Szukaj": "Search",
  "Zamknij wyszukiwarkę": "Close search"
};

  function normKey(s) {
    return String(s).replace(/\s+/g, " ").trim();
  }

  function translateTextValue(raw) {
    if (!raw) return raw;
    var trimmed = raw.trim();
    if (!trimmed) return raw;
    var key = normKey(trimmed);
    if (!Object.prototype.hasOwnProperty.call(DICT, key)) return raw;
    var trans = DICT[key];
    if (trimmed === raw) return trans;
    var lead = raw.match(/^\s*/)[0];
    var trail = raw.match(/\s*$/)[0];
    return lead + trans + trail;
  }

  function translateDom(root) {
    if (!en || !root) return;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null, false);
    var node;
    while ((node = walker.nextNode())) {
      var parent = node.parentNode;
      if (!parent) continue;
      var tag = parent.nodeName;
      if (tag === "SCRIPT" || tag === "STYLE" || tag === "TEXTAREA" || tag === "NOSCRIPT") continue;
      var next = translateTextValue(node.nodeValue);
      if (next !== node.nodeValue) node.nodeValue = next;
    }
    var attrs = ["placeholder", "aria-label", "title", "alt"];
    Array.prototype.forEach.call(root.querySelectorAll("[placeholder],[aria-label],[title],[alt]"), function (el) {
      attrs.forEach(function (a) {
        var val = el.getAttribute(a);
        if (!val) return;
        var key = normKey(val);
        if (ATTR_DICT[key]) el.setAttribute(a, ATTR_DICT[key]);
      });
    });
  }

  /* ---------- meta / title ---------- */
  function applyMeta() {
    var isPlatform = !!document.getElementById("view");
    var t = TITLE[isPlatform ? "platform" : "landing"];
    document.title = t[lang];
    var meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute("content", DESC[isPlatform ? "platform" : "landing"][lang]);
  }

  /* ---------- lang switch ---------- */
  function syncSwitch() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-lang-btn]"), function (btn) {
      var active = btn.getAttribute("data-lang-btn") === lang;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
  }

  function setLang(next) {
    var target = next === "en" ? "en" : "pl";
    try { localStorage.setItem(KEY, target); } catch (e) {}
    try {
      var url = new URL(location.href);
      url.searchParams.set("lang", target);
      location.href = url.toString();
    } catch (e) {
      location.reload();
    }
  }

  document.addEventListener("click", function (e) {
    var btn = e.target.closest ? e.target.closest("[data-lang-btn]") : null;
    if (!btn) return;
    var next = btn.getAttribute("data-lang-btn");
    if (next && next !== lang) setLang(next);
  });

  /* ---------- run ---------- */
  if (en) {
    translateDom(document.body);
    applyMeta();
  }
  syncSwitch();

  window.VERTEX_TRANSLATE = translateDom;
  window.VERTEX_SYNC_LANG = syncSwitch;
})();
