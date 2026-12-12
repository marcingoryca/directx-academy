/* VERTEX — kurs 10: Ray tracing w DirectX */
(function () {
  const { p, h, lead, list, steps, tip, warn, note, keys, quote, code, exercise, l, c } = window.VD;

  c({
    id: "dxr",
    title: "Ray tracing w DirectX",
    subtitle: "Acceleration structures, shadery DXR i hybrydowy render.",
    level: "Zaawansowany",
    hours: 4,
    palette: ["#a78bfa", "#22d3ee"],
    motif: "ray",
    icon: "target",
    description: "DirectX Raytracing zmienia sposób myślenia o renderze: zamiast rasteryzować wszystko, wysyłasz promienie. Ten kurs pokazuje BLAS, TLAS, shader tables i praktyczne podejście hybrydowe.",
    outcomes: [
      "Rozumiesz różnicę między BLAS i TLAS.",
      "Piszesz ray generation, closest hit i miss shader.",
      "Budujesz hybrydowy render z cieniami i odbiciami DXR."
    ],
    modules: [
      {
        title: "Promienie w praktyce",
        lessons: [
          l("e5-01", "Jak działa DXR", 40, 60, "Ray tracing to zapytanie o najbliższe trafienie, a nie magiczny renderer.", [
            lead("DXR nie zastępuje pipeline'u graficznego. Dodaje możliwość wysyłania promieni i uruchamiania shaderów przy trafieniu. W praktyce łączy się rasteryzację z ray tracingiem."),
            h("Trzy filary"),
            list(
              "<strong>Acceleration structure</strong> — struktura przyspieszająca testy promieni.",
              "<strong>Ray tracing pipeline</strong> — shadery ray generation, hit, miss.",
              "<strong>Shader binding table</strong> — mapowanie shaderów na trafienia."
            ),
            p("Promień to origin, direction, tmin i tmax. GPU sprawdza przecięcia z geometrią w BLAS/TLAS i wywołuje odpowiedni shader. Ty decydujesz, co zrobić z trafieniem."),
            h("Zastosowania"),
            list(
              "Cienie i odbicia w czasie rzeczywistym.",
              "Ambient occlusion i globalne oświetlenie.",
              "Ray tracing offline lub hybrydowy.",
              "Efekty wymagające dokładnej widoczności."
            ),
            code("HLSL", "TraceRay", `RayDesc ray;
ray.Origin = cameraPos;
ray.Direction = normalize(worldPos - cameraPos);
ray.TMin = 0.001f;
ray.TMax = 1000.0f;

Payload payload;
TraceRay(scene, RAY_FLAG_NONE, 0xFF, 0, 0, 0, ray, payload);`),
            tip("Zacznij od cieni", "Cienie to najprostsze zastosowanie DXR: jeden promień z punktu do światła. Efekt jest widoczny, a implementacja mniejsza niż pełny path tracing."),
            warn("Ray tracing nie jest darmowy. Każdy promień kosztuje. Zbyt wiele promieni na piksel zabije klatkę nawet na mocnym GPU."),
            exercise("Mapa pojęć", "Narysuj przepływ: BLAS → TLAS → TraceRay → hit/miss → kolor. Dopisz, gdzie w Twoim rendererze pojawiłby się promień cienia.", "Rozumiesz BLAS/TLAS", "Znasz rolę SBT", "Wiesz, gdzie wpiąć cień")
          ]),
          l("e5-02", "BLAS i TLAS", 46, 60, "Dwie struktury, które decydują o wydajności ray tracingu.", [
            lead("BLAS opisuje pojedynczą geometrię. TLAS opisuje instancje w scenie i odwołuje się do BLAS. Ta hierarchia pozwala szybko odrzucać całe grupy trójkątów."),
            h("BLAS"),
            p("Budujesz BLAS z vertex bufferów i index bufferów. Jest niezmienny albo aktualizowany (refit). Dla animowanych siatek refit bywa tańszy niż pełna przebudowa."),
            code("C++", "geometria BLAS", `D3D12_RAYTRACING_GEOMETRY_DESC geo = {};
geo.Type = D3D12_RAYTRACING_GEOMETRY_TYPE_TRIANGLES;
geo.Triangles.VertexBuffer.StartAddress = vertexBuffer->GetGPUVirtualAddress();
geo.Triangles.VertexBuffer.StrideInBytes = sizeof(Vertex);
geo.Triangles.VertexCount = vertexCount;
geo.Triangles.IndexBuffer = indexBuffer->GetGPUVirtualAddress();
geo.Triangles.IndexCount = indexCount;
geo.Triangles.IndexFormat = DXGI_FORMAT_R32_UINT;
geo.Flags = D3D12_RAYTRACING_GEOMETRY_FLAG_OPAQUE;`),
            h("TLAS"),
            p("TLAS składa się z instancji. Każda instancja ma transformację, maskę i indeks do BLAS. To tutaj decydujesz, które obiekty są widoczne dla promieni."),
            code("C++", "instancja TLAS", `D3D12_RAYTRACING_INSTANCE_DESC inst = {};
inst.InstanceID = 0;
inst.InstanceContributionToHitGroupIndex = 0;
inst.InstanceMask = 0xFF;
inst.Transform = { 1,0,0,0, 0,1,0,0, 0,0,1,0 };
inst.AccelerationStructure = blas->GetGPUVirtualAddress();`),
            h("Budowa"),
            steps(
              "Zapytaj o rozmiary przez GetRaytracingAccelerationStructurePrebuildInfo.",
              "Zaalkokuj bufory scratch i result w heapie UAV.",
              "Wywołaj BuildRaytracingAccelerationStructure na command liście.",
              "Ustaw barierę UAV i użyj struktury w shaderze."
            ),
            tip("Buduj asynchronicznie", "Duże BLAS budują się długo. Wykonuj je na kolejce compute lub w tle, z dala od krytycznej ścieżki klatki."),
            warn("Zanim użyjesz struktury w TraceRay, musisz ustawić barierę UAV. Bez niej GPU może czytać niepełne dane i zawiesić się."),
            exercise("Scena z dwoma BLAS", "Zbuduj BLAS dla dwóch siatek i TLAS z dwiema instancjami. Sprawdź w PIX, czy struktury mają poprawne rozmiary.", "BLAS powstają", "TLAS ma dwie instancje", "Bariery są ustawione")
          ]),
          l("e5-03", "Ray generation, closest hit i miss", 48, 60, "Trzy shadery, które zamieniają promień w kolor.", [
            lead("Ray generation shader uruchamia się dla piksela lub dispatchu. Wysyła promień. Closest hit oblicza kolor trafienia. Miss decyduje, co widać, gdy promień nie trafi niczego."),
            h("Ray generation"),
            code("HLSL", "raygen", `[shader("raygeneration")]
void RayGen() {
  uint2 pixel = DispatchRaysIndex().xy;
  float2 uv = (pixel + 0.5f) / DispatchRaysDimensions().xy;

  RayDesc ray;
  ray.Origin = cameraPos;
  ray.Direction = normalize(rayDirFromUV(uv));
  ray.TMin = 0.001f;
  ray.TMax = 10000.0f;

  Payload payload = { float3(0,0,0), 1.0f };
  TraceRay(tlas, RAY_FLAG_NONE, 0xFF, 0, 0, 0, ray, payload);
  output[pixel] = float4(payload.color, 1.0f);
}`),
            h("Closest hit"),
            p("Dostajesz atrybuty trafienia: współrzędne barycentryczne, indeks prymitywu, instancję. Na tej podstawie liczysz normalną, UV i materiał, a potem światło."),
            code("HLSL", "closest hit", `[shader("closesthit")]
void ClosestHit(inout Payload payload, in Attributes attr) {
  float3 bary = attr.barycentrics;
  float3 n = normalize(interpolateNormal(bary));
  float3 lightDir = normalize(sunDir);

  float ndotl = saturate(dot(n, lightDir));
  payload.color = albedo * ndotl;
}`),
            h("Miss"),
            code("HLSL", "miss", `[shader("miss")]
void Miss(inout Payload payload) {
  payload.color = environmentColor;
}`),
            h("Shader binding table"),
            p("SBT mapuje shadery na rekordy. Zły offset w SBT to jeden z najczęstszych błędów DXR — promień trafia w złą geometrię albo shader nie uruchamia się wcale."),
            tip("Zacznij od jednego materiału", "Pierwszy ray tracer zrób z jednym shaderem hit i miss. Dopiero potem dodawaj wiele materiałów i rekordów SBT."),
            warn("Payload musi być zdefiniowany spójnie w raygen, closest hit i miss. Różne struktury w różnych shaderach to undefined behavior."),
            exercise("Pierwszy promień", "Napisz raygen, closest hit i miss dla jednej kuli. Wyświetl kolor trafienia i tła. Uruchom w Visual Studio z debug layer.", "Promień trafia w kulę", "Miss zwraca tło", "Brak błędów SBT")
          ]),
          l("e5-04", "Hybrydowy render i denoise", 44, 60, "Rasteryzacja tam, gdzie jest szybka. Promienie tam, gdzie dają jakość.", [
            lead("Pełny path tracing w czasie rzeczywistym jest kosztowny. Hybryda łączy rasteryzację z promieniami: rasteryzujesz G-buffer, a potem liczysz cienie, odbicia lub AO promieniami."),
            h("Hybrydowy pipeline"),
            steps(
              "Rasteryzuj scenę do G-buffer (albedo, normalna, głębia).",
              "Zbuduj lub zaktualizuj TLAS.",
              "Wyślij promienie cieni/odbic z pełnoekranowego passu.",
              "Zdenoisuj wynik i połącz z obrazem.",
              "Tonemapuj i prezentuj."
            ),
            code("HLSL", "cień z promienia", `float3 ShadowRay(float3 position, float3 normal) {
  RayDesc ray;
  ray.Origin = position + normal * 0.01f;
  ray.Direction = sunDir;
  ray.TMin = 0.0f;
  ray.TMax = 1000.0f;

  ShadowPayload payload = { 1.0f };
  TraceRay(tlas, RAY_FLAG_ACCEPT_FIRST_HIT_AND_END_SEARCH,
    0xFF, 0, 0, 0, ray, payload);
  return payload.visibility;
}`),
            h("Denoising"),
            p("Mało próbek na piksel daje szum. Denoiser wykorzystuje G-buffer, historię i statystykę, żeby wygładzić obraz bez rozmywania krawędzi. Może być temporalny lub przestrzenny."),
            list(
              "Temporal denoiser potrzebuje wektorów ruchu i historii.",
              "Przestrzenny działa na jednej klatce, ale rozmywa detal.",
              "Połącz denoise z TAA, żeby ustabilizować wynik.",
              "Uważaj na ghosting i utratę drobnych cieni."
            ),
            h("Budżet promieni"),
            p("Jeden promień cienia na piksel to często dobry start. Odbicia licz na obniżonej rozdzielczości i wygładzaj. Nie próbuj od razu path tracingu z wieloma odbiciami."),
            tip("Porównuj z referencją", "Zrób wersję offline z dużą liczbą próbek i porównuj hybrydę. Bez referencji łatwo przyzwyczaić się do błędów."),
            warn("Denoiser nie naprawi złych danych wejściowych. Jeśli normalne albo głębia są niepoprawne, artefakty zostaną. Najpierw dopracuj G-buffer."),
            exercise("Cienie DXR", "Dodaj promienie cienia do rasteryzowanego renderu. Porównaj z shadow mapami. Zmierz koszt GPU i oceń jakość.", "Cienie są poprawne", "Koszt jest mierzalny", "Brak szumu po denoise")
          ])
        ]
      }
    ],
    quiz: {
      title: "Quiz: ray tracing w DirectX",
      questions: [
        {
          q: "Czym jest BLAS?",
          options: ["Buforem wierzchołków", "Strukturą przyspieszającą dla pojedynczej geometrii", "Formatem tekstury", "Kolejką kopiowania"],
          answer: 1,
          explain: "BLAS opisuje jedną geometrię i służy do szybkiego testowania promieni."
        },
        {
          q: "Do czego służy TLAS?",
          options: ["Do opisu instancji sceny i odwołań do BLAS", "Do kompilacji shaderów", "Do zapisu głębi", "Do tworzenia okna"],
          answer: 0,
          explain: "TLAS grupuje instancje i wskazuje na BLAS, tworząc hierarchię sceny."
        },
        {
          q: "Który shader oblicza kolor trafienia?",
          options: ["ray generation", "closest hit", "miss", "vertex"],
          answer: 1,
          explain: "Closest hit uruchamia się przy najbliższym trafieniu i liczy kolor lub dalsze odbicia."
        },
        {
          q: "Co robi denoiser?",
          options: ["Zwiększa liczbę promieni", "Redukuje szum z małej liczby próbek", "Kompresuje tekstury", "Buduje BLAS"],
          answer: 1,
          explain: "Denoiser wygładza szum, wykorzystując G-buffer, historię lub statystykę."
        }
      ]
    }
  });
})();
