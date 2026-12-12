/* VERTEX — kurs 09: Wydajność i skala */
(function () {
  const { p, h, lead, list, steps, tip, warn, note, keys, quote, code, exercise, l, c } = window.VD;

  c({
    id: "wydajnosc",
    title: "Wydajność i skala",
    subtitle: "Mierz, zanim zoptymalizujesz. Potem usuwaj wąskie gardła.",
    level: "Zaawansowany",
    hours: 4,
    palette: ["#38bdf8", "#a78bfa"],
    motif: "perf",
    icon: "zap",
    description: "Renderowanie to nie tylko obraz. To budżet czasu klatki. Ten kurs uczy, jak mierzyć GPU i CPU, ograniczać draw calle, używać instancingu, bindless i rozsądnie zarządzać pamięcią.",
    outcomes: [
      "Diagnozujesz bottleneck za pomocą PIX i timerów.",
      "Stosujesz instancing i indirect draw.",
      "Rozumiesz residency, streaming i descriptor indexing."
    ],
    modules: [
      {
        title: "Pomiar i wąskie gardła",
        lessons: [
          l("e4-01", "Mierz, nie zgaduj", 40, 60, "PIX, query timery i pytanie: co naprawdę ogranicza klatkę.", [
            lead("Optymalizacja bez pomiaru to zgadywanie. Klatka może być ograniczona przez CPU, GPU, przepustowość pamięci albo synchronizację. Każdy z tych przypadków wymaga innej reakcji."),
            h("PIX i frame capture"),
            p("PIX pokazuje listę zdarzeń, czas GPU, stan zasobów i draw calle. Zamiast czytać kod, patrzysz na rzeczywistą pracę. To pierwsze narzędzie, gdy klatka trwa za długo."),
            h("Timestamp queries"),
            p("Wstaw znaczniki czasu przed i po sekcji. GPU zapisze, ile faktycznie trwała. Wynik odczytasz przez buffer readback, zwykle z opóźnieniem kilku klatek."),
            code("C++", "query timera", `D3D12_QUERY_HEAP_DESC qh = {};
qh.Type = D3D12_QUERY_HEAP_TYPE_TIMESTAMP;
qh.Count = 2;
device->CreateQueryHeap(&qh, IID_PPV_ARGS(&queryHeap));

commandList->EndQuery(queryHeap.Get(),
  D3D12_QUERY_TYPE_TIMESTAMP, 0);
// ... render ...
commandList->EndQuery(queryHeap.Get(),
  D3D12_QUERY_TYPE_TIMESTAMP, 1);`),
            h("CPU vs GPU"),
            list(
              "Wysokie CPU — za dużo draw calli, PSO, barier lub alokacji.",
              "Wysokie GPU — overdraw, drogie shadery, brak mipmap, za duże tekstury.",
              "Stall — CPU czeka na GPU przez fence lub Map.",
              "Pamięć — thrashing, brak residency, za duże bufory."
            ),
            tip("Zmieniaj jedną rzecz naraz", "Zrób kopię sceny, zmień jedną zmienną i zmierz ponownie. Optymalizacja kilku rzeczy jednocześnie uniemożliwia ocenę, co pomogło."),
            warn("Nie ufaj FPS w debug buildzie. Debug layer, shadery bez optymalizacji i dodatkowe walidacje zniekształcają obraz. Mierz w Release."),
            exercise("Profil klatki", "Przechwyć klatkę w PIX i zapisz trzy najdroższe zdarzenia GPU. Następnie zmierz czas CPU i GPU osobno.", "Znasz najdroższy pass", "Wiesz, czy bottleneck jest CPU czy GPU", "Masz punkt odniesienia")
          ]),
          l("e4-02", "Draw call overhead i instancing", 44, 60, "Mniej wywołań, więcej pracy na raz.", [
            lead("Każdy draw call ma koszt CPU: walidacja, ustawienie stanu, nagranie. Tysiące małych obiektów zabijają klatkę, nawet jeśli GPU się nudzi. Instancing pozwala narysować wiele kopii jednym poleceniem."),
            h("Instancing"),
            p("Zamiast osobnego draw calla dla każdego obiektu, przekazujesz tablicę macierzy i indeksujesz ją po <code>SV_InstanceID</code>. Geometria jest współdzielona, a różnice siedzą w danych instancji."),
            code("HLSL", "instancja", `struct InstanceData {
  float4x4 world;
  float4 color;
};

StructuredBuffer<InstanceData> instances : register(t0);

VSOutput VSMain(VSInput input, uint instanceId : SV_InstanceID) {
  InstanceData inst = instances[instanceId];
  float4 worldPos = mul(float4(input.position, 1.0f), inst.world);
  VSOutput o;
  o.position = mul(worldPos, viewProjection);
  o.color = inst.color;
  return o;
}`),
            h("DrawIndexedInstanced"),
            code("C++", "jeden draw", `commandList->DrawIndexedInstanced(
  indexCount,   // indeksy na instancję
  instanceCount,
  0, 0, 0);`),
            h("Indirect"),
            p("Indirect draw przenosi parametry rysowania do bufora GPU. GPU może je generować lub modyfikować, a CPU nie musi znać liczby obiektów. To podstawa nowoczesnych systemów culling i LOD."),
            code("C++", "ExecuteIndirect", `commandList->ExecuteIndirect(
  commandSignature.Get(),
  maxCommands,
  argumentBuffer.Get(), 0,
  countBuffer.Get(), 0);`),
            tip("Sortuj po stanie", "Grupuj obiekty według PSO i materiału. Nawet z instancingiem przełączanie stanów jest kosztowne. Sortowanie to darmowa optymalizacja."),
            warn("Instancing nie pomoże, jeśli każda instancja ma inny shader lub inne tekstury. Wtedy potrzebujesz bindless albo atlasu."),
            exercise("Las instancji", "Narysuj 1000 identycznych obiektów osobno, a potem jednym DrawIndexedInstanced. Porównaj czas CPU i liczbę zdarzeń w PIX.", "Instancing działa", "Liczba draw calli spada", "Wizualnie bez różnicy")
          ]),
          l("e4-03", "Bindless i descriptor indexing", 46, 60, "Deskryptory adresowane dynamicznie — mniej bindowania, więcej elastyczności.", [
            lead("Bindless to podejście, w którym shader sam wybiera deskryptor z dużej tablicy. Zamiast bindować teksturę przed każdym obiektem, przekazujesz indeks. To redukuje narzut CPU i otwiera drzwi do GPU-driven renderingu."),
            h("Wymagania"),
            list(
              "Shader Model 6.6 lub odpowiednie wsparcie rozszerzeń.",
              "Descriptor heap z flagą shader-visible.",
              "Resource descriptor heap dostępny w HLSL.",
              "Dyscyplina w zarządzaniu indeksami i cyklem życia."
            ),
            code("HLSL", "ResourceDescriptorHeap", `Texture2D albedo = ResourceDescriptorHeap[material.albedoIndex];
SamplerState samp = SamplerDescriptorHeap[material.samplerIndex];

float4 color = albedo.Sample(samp, input.uv);`),
            h("Zarządzanie indeksami"),
            p("Każdy materiał dostaje stabilny indeks. Gdy tekstura jest zwalniana, slot nie może zostać użyty przez GPU w locie. Potrzebujesz systemu wersjonowania lub opóźnionego zwalniania."),
            code("C++", "alokacja slotu", `struct MaterialHandle {
  uint32_t albedo;
  uint32_t normal;
  uint32_t sampler;
};

// descriptorIndex = wolny slot w heapie
device->CreateShaderResourceView(texture.Get(), &srv,
  heap->GetCPUDescriptorHandleForHeapStart(),
  descriptorIndex);`),
            h("Kiedy nie bindless"),
            p("Mały projekt z kilkudziesięcioma materiałami nie potrzebuje bindless. Zwykłe descriptor table są prostsze i wystarczają. Bindless ma sens przy tysiącach materiałów lub GPU-driven pipeline."),
            tip("Zacznij od tablicy materiałów", "Nawet bez pełnego bindless możesz trzymać indeksy materiałów w structured buffer. To przygotowuje kod na przyszłość bez rewolucji."),
            warn("Bindless utrudnia debugowanie. Błąd indeksu może wskazać losową teksturę albo wywołać GPU fault. Loguj mapowanie indeksów w trybie deweloperskim."),
            exercise("Tablica materiałów", "Zbuduj structured buffer z indeksami materiałów i wybieraj teksturę dynamicznie. Na początek użyj zwykłej tabeli, potem spróbuj descriptor indexing.", "Indeksy są stabilne", "Shader wybiera materiał", "Brak błędów walidacji")
          ]),
          l("e4-04", "Pamięć, residency i streaming", 42, 60, "GPU ma ograniczoną pamięć. Trzeba wiedzieć, co trzymać, a co wyrzucić.", [
            lead("Tekstury i siatki nie mieszczą się w VRAM bez końca. Residency to zarządzanie tym, co jest aktualnie potrzebne. Streaming ładuje dane w tle, zamiast blokować klatkę."),
            h("Budżet pamięci"),
            p("Ustal budżet dla tekstur, geometrii i buforów pośrednich. Monitoruj alokacje. Największe zaskoczenie to zwykle mipmapy i kopie staging, które podwajają rozmiar zasobu."),
            code("C++", "budżet — szkic", `D3D12_QUERY_DATA_VIDEO_MEMORY_INFO info = {};
// zapytaj DXGI o lokalny budżet i bieżące użycie
// zaplanuj alokacje z zapasem na bufory pośrednie`),
            h("Residency"),
            p("Sterownik może wyeksmitować zasób, jeśli zabraknie pamięci. Ty decydujesz, co ma priorytet. W D3D12 używa się do tego API residency i kolejek kopiowania."),
            h("Streaming"),
            steps(
              "Podziel świat na komórki lub poziomy szczegółowości.",
              "Ładuj dane asynchronicznie na kolejce COPY.",
              "Twórz zasoby w tle, z dala od krytycznej ścieżki.",
              "Podmieniaj dopiero po zakończeniu kopii i barierze.",
              "Zwalniaj stare dane po zakończeniu klatek w locie."
            ),
            code("C++", "ring upload", `// duży bufor upload, do którego kopiujesz dane CPU
// offset rośnie; po zapełnieniu czekasz na fence
uint64_t offset = ring.alloc(size, alignment);
memcpy(ring.cpu + offset, src, size);
commandList->CopyBufferRegion(dst, dstOffset,
  ring.resource.Get(), offset, size);`),
            tip("Mierz alokacje, nie tylko FPS", "Wysoki FPS przy ciągłym streamingu może ukrywać rosnące zużycie pamięci. Loguj szczytowe zużycie i liczbę zasobów."),
            warn("Nie zwalniaj zasobu, dopóki GPU może go czytać. Fence i frames in flight są obowiązkowe, inaczej dostaniesz crash lub korupcję obrazu."),
            exercise("Budżet tekstur", "Policz rozmiar wszystkich tekstur z mipmapami i porównaj z budżetem. Znajdź największą teksturę i sprawdź, czy naprawdę jest potrzebna w pełnej rozdzielczości.", "Znasz zużycie pamięci", "Mipmapy są uwzględnione", "Masz plan streamingu")
          ])
        ]
      }
    ],
    quiz: {
      title: "Quiz: wydajność i skala",
      questions: [
        {
          q: "Co robi DrawIndexedInstanced?",
          options: ["Kompiluje shadery", "Rysuje wiele instancji jednej geometrii jednym wywołaniem", "Tworzy swap chain", "Zmienia format tekstury"],
          answer: 1,
          explain: "Instancing pozwala narysować wiele kopii siatki z różnymi danymi instancji w jednym draw callu."
        },
        {
          q: "Do czego służy ExecuteIndirect?",
          options: ["Do odczytu tekstur", "Do wykonywania draw calli z parametrami w buforze GPU", "Do tworzenia okna", "Do tonemappingu"],
          answer: 1,
          explain: "ExecuteIndirect przenosi argumenty rysowania do pamięci GPU, co umożliwia GPU-driven rendering."
        },
        {
          q: "Co daje bindless?",
          options: ["Automatyczne mipmapy", "Dynamiczny wybór deskryptora przez shader", "Większą rozdzielczość okna", "Brak potrzeby PSO"],
          answer: 1,
          explain: "Shader może indeksować tablicę deskryptorów, ograniczając bindowanie po stronie CPU."
        },
        {
          q: "Dlaczego trzeba czekać z zwolnieniem zasobu?",
          options: ["Aby zwiększyć FPS", "Bo GPU może nadal go czytać", "Aby zmienić format", "Aby skompilować shader"],
          answer: 1,
          explain: "Bez synchronizacji GPU może odczytywać zwolnioną pamięć, co prowadzi do błędów."
        }
      ]
    }
  });
})();
