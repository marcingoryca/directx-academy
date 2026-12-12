/* VERTEX — kurs 05: Światło i cienie */
(function () {
  const { p, h, lead, list, steps, tip, warn, note, keys, quote, code, exercise, l, c } = window.VD;

  c({
    id: "swiatlo",
    title: "Światło i cienie",
    subtitle: "Normalne, modele oświetlenia, mapy cieni i poprawny ton.",
    level: "Średni",
    hours: 3,
    palette: ["#a3e635", "#14b8a6"],
    motif: "light",
    icon: "sun",
    description: "Geometria i tekstury to jeszcze nie obraz. Ten kurs uczy, jak liczyć światło w shaderze, jak budować mapy cieni i dlaczego HDR oraz tonemapping zmieniają wszystko.",
    outcomes: [
      "Liczysz oświetlenie w przestrzeni świata i widoku.",
      "Implementujesz Blinn-Phong i cienie z mapy głębi.",
      "Rozumiesz HDR, ekspozycję i tonemapping."
    ],
    modules: [
      {
        title: "Fizyka w shaderze",
        lessons: [
          l("d5-01", "Normalne i przestrzenie", 38, 60, "Światło zależy od kierunku. Musisz wiedzieć, w jakiej przestrzeni liczysz.", [
            lead("Normalna to wektor prostopadły do powierzchni. Jeśli pomylisz przestrzeń — świat, widok, styczna — oświetlenie zacznie „uciekać” przy obrocie kamery."),
            h("Trzy przestrzenie"),
            list(
              "<strong>Lokalna</strong> — współrzędne modelu.",
              "<strong>Świata</strong> — wspólny układ sceny; tu zwykle liczysz światło kierunkowe.",
              "<strong>Widoku</strong> — kamera w początku układu; wygodna do specularu i efektów ekranowych."
            ),
            p("Normalną transformujesz macierzą świata, ale przy niejednorodnym skalowaniu potrzebujesz odwrotności transpozycji. Inaczej normalne przestają być prostopadłe do powierzchni."),
            code("HLSL", "normalna do świata", `float3x3 normalMatrix = (float3x3)worldInverseTranspose;

VSOutput VSMain(VSInput input) {
  VSOutput output;
  float4 worldPos = mul(float4(input.position, 1.0f), world);
  output.worldPos = worldPos.xyz;
  output.normal = normalize(mul(input.normal, normalMatrix));
  output.position = mul(worldPos, viewProjection);
  return output;
}`),
            h("Kierunek do światła"),
            p("Dla światła kierunkowego wektor jest stały. Dla punktowego liczysz <code>normalize(lightPos - worldPos)</code>. Zawsze normalizuj po interpolacji — interpolowane normalne nie mają długości 1."),
            code("HLSL", "kierunek i odległość", `float3 L = normalize(lightPosition - input.worldPos);
float distance = length(lightPosition - input.worldPos);
float attenuation = 1.0f / (1.0f + 0.1f * distance + 0.01f * distance * distance);`),
            tip("Rysuj normalne", "W trybie debug zwróć <code>normal * 0.5 + 0.5</code> jako kolor. Od razu zobaczysz, czy wektory są poprawne i czy mapa normalnych nie jest odwrócona."),
            warn("Nie licz światła w przestrzeni lokalnej, jeśli światło jest w świecie. To klasyczny błąd, który wygląda dobrze tylko dla obiektu w początku układu."),
            exercise("Wizualizacja normalnych", "Dodaj tryb debugowania, który wyświetla normalne w świecie. Obróć model i sprawdź, czy kolory zmieniają się zgodnie z orientacją.", "Normalne są znormalizowane", "Skalowanie nie psuje kierunku", "Debug działa")
          ]),
          l("d5-02", "Blinn-Phong i materiały", 42, 60, "Trzy składniki, które dają czytelną formę: ambient, diffuse i specular.", [
            lead("Blinn-Phong nie jest fizycznie poprawny, ale świetnie uczy zależności. Zrozumiesz, czym różni się światło rozproszone od odbicia, zanim przejdziesz do PBR."),
            h("Model"),
            p("Diffuse zależy od kąta między normalną a kierunkiem światła. Specular od kąta między normalną a wektorem połówkowym. Ambient to minimalna widoczność w cieniu — nie zastępuje globalnego oświetlenia."),
            code("HLSL", "Blinn-Phong", `float3 N = normalize(input.normal);
float3 L = normalize(lightDir);
float3 V = normalize(cameraPos - input.worldPos);
float3 H = normalize(L + V);

float NdotL = saturate(dot(N, L));
float NdotH = saturate(dot(N, H));

float3 diffuse = albedo * lightColor * NdotL;
float3 specular = lightColor * pow(NdotH, shininess) * specularStrength;
float3 ambient = albedo * ambientColor;

float3 color = ambient + diffuse + specular;`),
            h("Materiał to nie tylko kolor"),
            list(
              "Shininess kontroluje rozmiar refleksu.",
              "SpecularStrength — jego intensywność.",
              "Albedo powinno być liniowe.",
              "Ambient ustal nisko; zbyt wysoki zabija kontrast."
            ),
            h("Wiele świateł"),
            p("Zamiast kopiować kod, trzymaj tablicę świateł w constant bufferze i sumuj wkład w pętli. Uważaj na limit rejestrów i koszt pikselowy."),
            code("HLSL", "suma świateł", `float3 result = ambient;
[unroll]
for (int i = 0; i < lightCount; ++i) {
  float3 L = normalize(lights[i].position - input.worldPos);
  float NdotL = saturate(dot(N, L));
  result += albedo * lights[i].color * NdotL;
}`),
            tip("Zacznij od jednego światła", "Dopiero gdy jedno światło daje czytelną formę, dodaj drugie. Wiele słabych świateł szybko zamienia scenę w płaski szum."),
            warn("Nie używaj ambientu do „ratowania” ciemnych miejsc. Jeśli cień jest nieczytelny, dodaj fill light albo odbicie, a nie podnoś ambient globalnie."),
            exercise("Trzy światła", "Zbuduj scenę z key, fill i rim. Zmieniaj intensywność i kolor każdego światła. Zapisz ustawienia, które dają najlepszą czytelność.", "Key rysuje formę", "Fill nie zabija cienia", "Rim oddziela sylwetkę")
          ]),
          l("d5-03", "Mapy cieni i PCF", 46, 60, "Cień to pytanie: czy z punktu widzenia światła coś zasłania ten fragment.", [
            lead("Shadow mapping renderuje scenę z perspektywy światła i zapisuje głębokość. W drugim przebiegu porównujesz głębokość fragmentu z mapą. Jeśli jest dalej — jest w cieniu."),
            h("Przebieg pierwszy"),
            steps(
              "Utwórz teksturę głębi (np. D32_FLOAT) i widok DSV.",
              "Zbuduj macierz widoku i projekcji światła.",
              "Wyrenderuj scenę do mapy głębi z prostym shaderem.",
              "Zbinduj mapę jako SRV w głównym przebiegu."
            ),
            code("HLSL", "shadow pass — VS", `VSOutput VSMain(VSInput input) {
  VSOutput output;
  output.position = mul(float4(input.position, 1.0f),
                        lightViewProjection);
  return output;
}

// PS może zwracać void — zapisuje się tylko głębia.`),
            h("Przebieg drugi"),
            p("W pixel shaderze przekształć pozycję świata do przestrzeni światła, zrób perspektywiczny podział i porównaj głębokość z mapą. Dodaj bias, żeby uniknąć acne."),
            code("HLSL", "cien z biasem", `float4 lightPos = mul(float4(input.worldPos, 1.0f), lightViewProjection);
float3 proj = lightPos.xyz / lightPos.w;
float2 uv = proj.xy * 0.5f + 0.5f;
uv.y = 1.0f - uv.y;

float depth = shadowMap.Sample(samplerPoint, uv).r;
float bias = max(0.0025f * (1.0f - dot(N, L)), 0.0005f);
float shadow = (proj.z - bias > depth) ? 0.0f : 1.0f;`),
            h("PCF — miękkie krawędzie"),
            p("Zamiast jednego porównania wykonaj kilka w sąsiedztwie i uśrednij. To Percentage Closer Filtering. Koszt rośnie, ale cień przestaje być poszarpany."),
            code("HLSL", "PCF 3x3", `float shadow = 0.0f;
float2 texel = 1.0f / shadowMapSize;
for (int y = -1; y <= 1; ++y)
  for (int x = -1; x <= 1; ++x) {
    float d = shadowMap.Sample(samplerPoint, uv + float2(x, y) * texel).r;
    shadow += (proj.z - bias > d) ? 0.0f : 1.0f;
  }
shadow /= 9.0f;`),
            tip("Bias zależy od kąta", "Im bardziej powierzchnia jest odwrócona od światła, tym większy bias potrzebny. Stały bias albo psuje kontakt cienia, albo nie usuwa acne."),
            warn("Shadow acne i peter-panning to dwa końce tej samej skali. Za mały bias daje prążki, za duży odrywa cień od obiektu."),
            exercise("Mapa cieni", "Dodaj cień kierunkowy do sceny z trójkątami. Porównaj efekt z biasem stałym i zależnym od kąta. Włącz PCF 3×3.", "Cień jest widoczny", "Brak acne", "Krawędzie są miękkie")
          ]),
          l("d5-04", "HDR, ekspozycja i tonemapping", 36, 60, "Dlaczego obraz renderowany w LDR wygląda płasko.", [
            lead("Światło może mieć wartości większe od 1. Jeśli zapiszesz je do zwykłego UNORM, wszystko powyżej 1 zostanie obcięte. HDR zachowuje te wartości, a tonemapping mapuje je na ekran."),
            h("Render target HDR"),
            p("Użyj formatu <code>R16G16B16A16_FLOAT</code>. Słońce, refleksy i emisja mogą mieć wartości 5, 20 albo 100. Dopiero na końcu decydujesz, jak pokazać je na monitorze."),
            code("C++", "HDR target", `DXGI_FORMAT hdrFormat = DXGI_FORMAT_R16G16B16A16_FLOAT;
// tekstura, RTV i SRV w tym formacie
// po renderze: pełnoekranowy pass tonemapujący`),
            h("Ekspozycja i krzywa"),
            p("Ekspozycja skaluje scenę: <code>color * exposure</code>. Tonemapping kompresuje zakres. ACES daje filmowy kontrast, Reinhard jest prostszy, a filtry liniowe szybko się wypalają."),
            code("HLSL", "ACES — uproszczenie", `float3 ACESFilm(float3 x) {
  const float a = 2.51f, b = 0.03f, c = 2.43f;
  const float d = 0.59f, e = 0.14f;
  return saturate((x * (a * x + b)) / (x * (c * x + d) + e));
}

float3 hdr = sceneTex.Sample(samplerLinear, uv).rgb;
float3 mapped = ACESFilm(hdr * exposure);
float3 srgb = pow(mapped, 1.0f / 2.2f);
return float4(srgb, 1.0f);`),
            h("Bloom w jednym zdaniu"),
            p("Bloom wyodrębnia jasne obszary, rozmywa je i dodaje z powrotem. To efekt optyczny, nie obowiązkowy. Najpierw opanuj poprawny ton i ekspozycję."),
            tip("Porównuj przed i po", "Zrób zrzut ekranu bez tonemappingu i z nim. Zobaczysz, ile informacji tracisz, obcinając HDR do 0..1."),
            warn("Nie nakładaj gamma dwa razy. Jeśli tekstura jest sRGB, a potem ręcznie robisz pow(1/2.2), kolor stanie się zbyt jasny i wyprany."),
            exercise("Tonemapping", "Wyrenderuj scenę do HDR i dodaj pełnoekranowy pass z ekspozycją oraz ACES. Porównaj z bezpośrednim zapisem do LDR.", "HDR nie jest obcinany", "Ekspozycja działa", "ACES daje kontrast")
          ])
        ]
      }
    ],
    quiz: {
      title: "Quiz: światło i cienie",
      questions: [
        {
          q: "Dlaczego normalną trzeba normalizować po interpolacji?",
          options: ["Aby zwiększyć liczbę pikseli", "Bo interpolowane wektory nie mają długości 1", "Aby włączyć culling", "Aby zmienić format tekstury"],
          answer: 1,
          explain: "Interpolacja liniowa między znormalizowanymi wektorami daje wektor o długości mniejszej niż 1."
        },
        {
          q: "Co przechowuje mapa cieni?",
          options: ["Kolor sceny", "Głębokość z perspektywy światła", "Mapę normalnych", "Poziom ekspozycji"],
          answer: 1,
          explain: "Shadow map to bufor głębi renderowany z punktu widzenia światła."
        },
        {
          q: "Po co stosuje się bias w shadow mappingu?",
          options: ["Aby przyspieszyć kompilację", "Aby zmniejszyć shadow acne", "Aby zwiększyć rozdzielczość", "Aby wyłączyć culling"],
          answer: 1,
          explain: "Bias przesuwa porównanie głębokości, redukując samoocienianie powierzchni."
        },
        {
          q: "Dlaczego renderujemy do formatu HDR?",
          options: ["Aby zmniejszyć pamięć", "Aby zachować wartości światła większe od 1", "Aby uniknąć shaderów", "Aby wyłączyć vsync"],
          answer: 1,
          explain: "Formaty float przechowują szeroki zakres jasności, który potem kompresuje tonemapping."
        }
      ]
    }
  });
})();
