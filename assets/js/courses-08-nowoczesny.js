/* VERTEX — kurs 08: Nowoczesny render */
(function () {
  const { p, h, lead, list, steps, tip, warn, note, keys, quote, code, exercise, l, c } = window.VD;

  c({
    id: "nowoczesny-render",
    title: "Nowoczesny render",
    subtitle: "HDR, PBR, postprocessing i jakość obrazu na poziomie produkcyjnym.",
    level: "Zaawansowany",
    hours: 4,
    palette: ["#818cf8", "#34d399"],
    motif: "hdr",
    icon: "camera",
    description: "Masz geometrię, światło i tekstury. Czas złożyć z tego render, który wygląda nowocześnie: liniowy HDR, fizyczne materiały, efekty pełnoekranowe i świadome wybory antyaliasingu.",
    outcomes: [
      "Budujesz łańcuch HDR i tonemappingu.",
      "Implementujesz materiał PBR z GGX i IBL.",
      "Dodajesz bloom, SSAO oraz wybierasz AA."
    ],
    modules: [
      {
        title: "Obraz kinowy",
        lessons: [
          l("e3-01", "HDR i łańcuch koloru", 42, 60, "Liniowa praca, ekspozycja i konwersja dopiero na końcu.", [
            lead("Nowoczesny renderer liczy światło liniowo, w HDR, a konwersję do sRGB wykonuje dopiero przy prezentacji. Każde wcześniejsze rzutowanie na 0..1 niszczy informacje."),
            h("Łańcuch"),
            steps(
              "Renderuj scenę do R16G16B16A16_FLOAT.",
              "Zastosuj efekty w liniowej przestrzeni.",
              "Wykonaj ekspozycję i tonemapping.",
              "Skonwertuj wynik do sRGB i zapisz do back buffera."
            ),
            p("Tekstury albedo są sRGB, więc GPU konwertuje je do liniowego przy próbkowaniu. Tekstury danych pozostają liniowe. Mieszanie tych przestrzeni to najczęstszy powód „szarego” obrazu."),
            code("HLSL", "prezentacja HDR", `float3 hdr = hdrTex.Sample(samplerLinear, uv).rgb;
float3 mapped = ACESFilm(hdr * exposure);
float3 srgb = LinearToSRGB(mapped);
return float4(srgb, 1.0f);`),
            code("HLSL", "LinearToSRGB", `float3 LinearToSRGB(float3 c) {
  return c <= 0.0031308f
    ? c * 12.92f
    : 1.055f * pow(c, 1.0f / 2.4f) - 0.055f;
}`),
            tip("Jeden punkt konwersji", "Trzymaj konwersję do sRGB w jednym miejscu — na końcu. Jeśli robisz ją w kilku shaderach, prędzej czy później podwoisz gamę."),
            warn("Nie zapisuj HDR do UNORM. Wszystko powyżej 1 zostanie obcięte, a refleksy stracą detal. Użyj formatu float."),
            exercise("Kontrola koloru", "Zrób prosty gradient i przepuść go przez łańcuch liniowy oraz przez zapis bezpośredni. Porównaj histogram lub wartości pikseli.", "HDR zachowuje zakres", "Konwersja jest na końcu", "Brak podwójnej gammy")
          ]),
          l("e3-02", "PBR: GGX i Fresnel", 48, 60, "Dlaczego metal wygląda jak metal, a plastik jak plastik.", [
            lead("PBR nie jest jednym wzorem. To zestaw założeń: energia jest zachowana, Fresnel opisuje odbicie pod kątem, a mikrofasetowa dystrybucja GGX modeluje chropowatość."),
            h("Trzy funkcje"),
            list(
              "<strong>D</strong> — rozkład mikrofaset GGX, zależny od roughness.",
              "<strong>G</strong> — geometryczne tłumienie, zapobiega nadmiarowi energii.",
              "<strong>F</strong> — Fresnel, odbicie rośnie przy kątach grazing."
            ),
            p("W modelu metallic/roughness albedo jest kolorem diffuse dla dielektryków, a dla metali staje się kolorem odbicia (F0). Dlatego metal nie ma diffuse."),
            code("HLSL", "GGX", `float D_GGX(float NdotH, float roughness) {
  float a = roughness * roughness;
  float a2 = a * a;
  float d = NdotH * NdotH * (a2 - 1.0f) + 1.0f;
  return a2 / (PI * d * d);
}

float3 F_Schlick(float VdotH, float3 F0) {
  return F0 + (1.0f - F0) * pow(1.0f - VdotH, 5.0f);
}`),
            h("IBL"),
            p("Oświetlenie oparte o obraz to środowiskowa mapa HDR. Diffuse bierze się z rozmytej irradiancji, specular z preflitrowanej mapy i BRDF LUT. To największy skok jakości przy najmniejszym kodzie."),
            code("HLSL", "przybliżone IBL", `float3 irradiance = envDiffuse.Sample(samplerLinear, N).rgb;
float3 reflection = envSpecular.Sample(samplerLinear,
  reflect(-V, N)).rgb;
float3 F = F_Schlick(saturate(dot(N, V)), F0);
float3 specular = reflection * (F0 * brdf.x + brdf.y);`),
            tip("Kalibruj na znanym materiale", "Zanim zrobisz skomplikowaną scenę, sprawdź plastik, metal i gładką powierzchnię. Jeśli te trzy są czytelne, reszta będzie przewidywalna."),
            warn("Roughness nie może być zerowy w GGX bez zabezpieczenia. Dzielenie przez zero da NaN i czarne plamy. Ogranicz minimalną wartość, np. do 0.04."),
            exercise("Trzy kule", "Wyrenderuj trzy kule: dielektryk, metal i chropowaty metal. Użyj tego samego HDRI. Dopasuj roughness i metallic.", "Metal nie ma diffuse", "Fresnel działa", "Brak NaN")
          ]),
          l("e3-03", "Postprocessing: bloom i SSAO", 44, 60, "Efekty pełnoekranowe, które dodają głębi — jeśli nie przesadzisz.", [
            lead("Postprocessing to passy na gotowym obrazie. Bloom rozlewa jasne obszary, SSAO dodaje kontaktowe zaciemnienie, a composite łączy wszystko w spójną całość."),
            h("Bloom"),
            steps(
              "Wyodrębnij piksele powyżej progu jasności.",
              "Rozmyj je na kilku poziomach (downsample + blur).",
              "Zsumuj poziomy z wagami.",
              "Dodaj wynik do sceny przed tonemappingiem."
            ),
            code("HLSL", "próg bloomu", `float3 c = hdrTex.Sample(samplerLinear, uv).rgb;
float luminance = dot(c, float3(0.2126f, 0.7152f, 0.0722f));
float contribution = saturate((luminance - threshold) / knee);
return float4(c * contribution, 1.0f);`),
            h("SSAO"),
            p("Screen-space ambient occlusion próbkuje głębię wokół piksela i sprawdza, ile próbek jest zasłoniętych. Wynik mnoży ambient lub IBL. To tani efekt kontaktowy, ale ma artefakty na krawędziach ekranu."),
            code("HLSL", "szkic SSAO", `float occlusion = 0.0f;
for (int i = 0; i < 16; ++i) {
  float3 samplePos = reconstructPosition(uv + offsets[i]);
  float sampleDepth = depthTex.Sample(samplerPoint, uv + offsets[i]).r;
  if (sampleDepth < samplePos.z - bias)
    occlusion += 1.0f;
}
occlusion = 1.0f - occlusion / 16.0f;`),
            h("Composite"),
            p("Kolejność ma znaczenie: SSAO przed oświetleniem lub jako mnożnik ambientu, bloom po oświetleniu, tonemapping na końcu. Zmiana kolejności zmienia fizyczny sens."),
            tip("Mniej znaczy więcej", "Bloom o sile 0.05–0.15 wygląda dojrzalej niż agresywny efekt. SSAO ustaw tak, żeby dodawało kontakt, a nie malowało czarne plamy."),
            warn("SSAO liczone po tonemappingu wygląda źle, bo operuje na skompresowanych wartościach. Trzymaj je w liniowym HDR."),
            exercise("Łańcuch postprocessingu", "Dodaj bloom z trzema poziomami rozmycia i SSAO na podstawie głębi. Porównaj obraz z efektami i bez.", "Bloom nie przepala", "SSAO daje kontakt", "Kolejność passów jest poprawna")
          ]),
          l("e3-04", "MSAA, TAA i jakość obrazu", 40, 60, "Każdy antyaliasing ma koszt i charakterystyczne artefakty.", [
            lead("MSAA próbkuje geometrię wielokrotnie, TAA rozkłada próbki w czasie. Nie ma idealnego rozwiązania — jest wybór między jakością krawędzi, rozmyciem i kosztem."),
            h("MSAA"),
            p("MSAA działa na etapie rasteryzacji: więcej próbek na piksel, potem resolve. Świetnie radzi sobie z krawędziami geometrii, ale nie z aliasingiem shaderów (np. cienkich siatek). W D3D12 wymaga osobnych zasobów i resolve."),
            code("C++", "MSAA — konfiguracja", `DXGI_SAMPLE_DESC sample = {};
sample.Count = 4;
sample.Quality = 0;

// tekstura MSAA + RTV, potem ResolveSubresource do tekstury 1x
commandList->ResolveSubresource(
  resolved.Get(), 0, msaaTexture.Get(), 0,
  DXGI_FORMAT_R8G8B8A8_UNORM);`),
            h("TAA"),
            p("Temporal AA przesuwa projekcję o subpikselowy jitter w każdej klatce i łączy historię. Daje gładkie krawędzie i stabilizuje efekty, ale może rozmazywać ruch oraz zostawiać ghosting."),
            list(
              "Jitter projekcji o ułamek piksela.",
              "Reprojekcja historii na podstawie ruchu kamery i obiektów.",
              "Clamp historii, aby ograniczyć ghosting.",
              "Wyłącz TAA dla UI i ostrych elementów, jeśli trzeba."
            ),
            h("Wybór"),
            p("Do edytora i modeli MSAA bywa wystarczające. Do gier z ruchem TAA daje więcej. W ray tracingu często łączy się TAA z denoiserem. Zawsze oceniaj na ruchomym obrazie, nie tylko na stopklatce."),
            tip("Testuj w ruchu", "Antyaliasing ocenia się w ruchu. Statyczny zrzut potrafi ukryć ghosting, migotanie i rozmycie, które psują wrażenie."),
            warn("Nie łącz MSAA z postprocessingiem bez resolve. Efekty pełnoekranowe nie czytają tekstur MSAA bezpośrednio — najpierw rozwiąż próbki."),
            exercise("Porównanie AA", "Wyrenderuj tę samą scenę bez AA, z MSAA 4× i z TAA. Nagraj krótki ruch kamery i oceń stabilność oraz ostrość.", "MSAA wygładza krawędzie", "TAA stabilizuje obraz", "Znasz koszt obu")
          ])
        ]
      }
    ],
    quiz: {
      title: "Quiz: nowoczesny render",
      questions: [
        {
          q: "W jakiej przestrzeni powinno odbywać się oświetlenie?",
          options: ["sRGB", "Liniowej", "HSL", "Bajtowej"],
          answer: 1,
          explain: "Obliczenia świetlne wykonuje się liniowo; konwersja do sRGB jest etapem prezentacji."
        },
        {
          q: "Co opisuje funkcja Fresnel w PBR?",
          options: ["Kolor tekstury", "Wzrost odbicia przy kątach grazing", "Liczbę mipmap", "Format głębi"],
          answer: 1,
          explain: "Fresnel opisuje, jak udział odbicia rośnie przy patrzeniu pod dużym kątem."
        },
        {
          q: "Kiedy należy wykonać tonemapping?",
          options: ["Przed oświetleniem", "Po oświetleniu i efektach, przed zapisem do sRGB", "Przy wczytywaniu tekstur", "Zamiast vsync"],
          answer: 1,
          explain: "Tonemapping kompresuje liniowy HDR na końcu łańcucha, przed konwersją do sRGB."
        },
        {
          q: "Czym różni się TAA od MSAA?",
          options: ["TAA próbkuje w czasie, MSAA w obrębie piksela", "TAA działa tylko na CPU", "MSAA nie wygładza krawędzi", "Nie ma różnicy"],
          answer: 0,
          explain: "TAA łączy klatki w czasie, a MSAA wykonuje wiele próbek na piksel w jednej klatce."
        }
      ]
    }
  });
})();
