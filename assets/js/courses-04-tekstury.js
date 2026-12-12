/* VERTEX — kurs 04: Tekstury i materiały */
(function () {
  const { p, h, lead, list, steps, tip, warn, note, keys, quote, code, exercise, l, c } = window.VD;

  c({
    id: "tekstury",
    title: "Tekstury i materiały",
    subtitle: "Formaty, mipmapy, mapy PBR i wczytywanie danych bez zgadywania.",
    level: "Podstawy+",
    hours: 3,
    palette: ["#4ade80", "#22d3ee"],
    motif: "texture",
    icon: "image",
    description: "Tekstura to nie tylko kolor. To format, przestrzeń kolorów, mipmapy i kanały. Ten kurs uczy, jak przygotować dane, żeby materiał wyglądał dobrze na każdym dystansie.",
    outcomes: [
      "Dobierasz format tekstury do przeznaczenia.",
      "Rozumiesz mipmapy, LOD i anizotropię.",
      "Przygotowujesz mapy PBR i wczytujesz je przez WIC lub DDS."
    ],
    modules: [
      {
        title: "Format i jakość",
        lessons: [
          l("d4-01", "Formaty i przestrzeń kolorów", 36, 60, "UNORM, SRGB i HDR — dlaczego kolory potrafią być dwa razy jaśniejsze.", [
            lead("Format tekstury mówi GPU, jak interpretować bajty. Ten sam plik może być kolorem sRGB, maską liniową albo wektorem normalnej. Pomylenie tych ról to najczęstszy powód „wypranych” materiałów."),
            h("Najważniejsze formaty"),
            list(
              "<strong>R8G8B8A8_UNORM</strong> — dane liniowe, np. maski i roughness.",
              "<strong>R8G8B8A8_UNORM_SRGB</strong> — kolor albedo; GPU konwertuje do liniowego przy próbkowaniu.",
              "<strong>R16G16B16A16_FLOAT</strong> — HDR, bufory pośrednie, wartości większe od 1.",
              "<strong>R8_UNORM</strong> — pojedyncze maski, oszczędza pamięć."
            ),
            p("Kolor albedo zapisuj w sRGB. Normalne, roughness, metallic i AO to dane liniowe — ich nie oznaczaj jako sRGB. Mylenie tego potrafi zmienić kontrast całej sceny."),
            h("Konwersja w praktyce"),
            code("C++", "wybór formatu", `DXGI_FORMAT albedoFormat = DXGI_FORMAT_R8G8B8A8_UNORM_SRGB;
DXGI_FORMAT dataFormat   = DXGI_FORMAT_R8G8B8A8_UNORM;
DXGI_FORMAT hdrFormat    = DXGI_FORMAT_R16G16B16A16_FLOAT;`),
            tip("Trzymaj kolor w sRGB do samego końca", "Renderuj w liniowej przestrzeni, a konwersję do sRGB wykonaj przy prezentacji. Wtedy światło dodaje się fizycznie poprawnie."),
            warn("Nie używaj sRGB dla normalnych. Zmiana przestrzeni zniekształci wektory i oświetlenie będzie wyglądać losowo."),
            exercise("Audyt formatów", "Przejrzyj tekstury w swoim projekcie i oznacz każdą jako albedo, dane lub HDR. Popraw formaty, jeśli któraś jest w złej przestrzeni.", "Albedo jest sRGB", "Dane są liniowe", "HDR ma format float")
          ]),
          l("d4-02", "Mipmapy, LOD i anizotropia", 34, 60, "Dlaczego tekstura w oddali migocze i jak temu zapobiec.", [
            lead("Mipmapa to zmniejszona kopia tekstury. GPU wybiera odpowiedni poziom na podstawie pochodnych UV. Bez mipmap dalekie powierzchnie aliasują i tracą szczegół."),
            h("Łańcuch mipmap"),
            p("Poziomy zmniejszają się o połowę: 1024, 512, 256... aż do 1×1. Przy filtrowaniu trójliniowym GPU interpoluje między dwoma sąsiednimi poziomami, więc przejścia są płynne."),
            code("C++", "generowanie mipmap", `D3D11_TEXTURE2D_DESC td = {};
td.Width = width; td.Height = height;
td.MipLevels = 0; // pełny łańcuch
td.ArraySize = 1;
td.Format = DXGI_FORMAT_R8G8B8A8_UNORM_SRGB;
td.SampleDesc.Count = 1;
td.Usage = D3D11_USAGE_DEFAULT;
td.BindFlags = D3D11_BIND_SHADER_RESOURCE |
               D3D11_BIND_RENDER_TARGET;
td.MiscFlags = D3D11_RESOURCE_MISC_GENERATE_MIPS;

device->CreateTexture2D(&td, nullptr, &texture);
device->CreateShaderResourceView(texture.Get(), nullptr, &srv);
context->GenerateMips(srv.Get());`),
            h("Anizotropia"),
            p("Anizotropowe filtrowanie próbkuje więcej w kierunku uciekającym w głąb ekranu. To szczególnie ważne dla podłóg i długich powierzchni. Ustaw <code>MaxAnisotropy = 16</code> i filtr <code>ANISOTROPIC</code>."),
            code("C++", "sampler anizotropowy", `D3D11_SAMPLER_DESC sd = {};
sd.Filter = D3D11_FILTER_ANISOTROPIC;
sd.MaxAnisotropy = 16;
sd.AddressU = sd.AddressV = sd.AddressW = D3D11_TEXTURE_ADDRESS_WRAP;
sd.MinLOD = 0.0f;
sd.MaxLOD = D3D11_FLOAT32_MAX;`),
            tip("Mipmapy też dla UI", "Tekstury interfejsu rysowane w skali również korzystają z mipmap. Bez nich drobny tekst migocze przy każdym ruchu."),
            warn("MipLevels = 0 nie zawsze oznacza pełny łańcuch. Sprawdź flagę GENERATE_MIPS i to, czy tekstura ma BindFlags pozwalające na render target."),
            exercise("Test oddali", "Wyłącz mipmapy i porównaj podłogę z włączonymi. Następnie zmień filtr z liniowego na anizotropowy i oceń jakość pod kątem.", "Aliasing jest widoczny bez mipmap", "Anizotropia poprawia podłogę", "Nie ma migotania")
          ]),
          l("d4-03", "Normalne, roughness i metallic", 40, 60, "Kanały, które opisują powierzchnię, a nie jej kolor.", [
            lead("Materiał PBR to zestaw danych: albedo, normalna, roughness, metallic i często AO. Każda mapa ma inną rolę i inne wymagania dotyczące przestrzeni kolorów."),
            h("Mapa normalnych"),
            p("Normalna zapisuje kierunek w przestrzeni stycznej. Kanały X i Y mieszczą się w 0..1, więc dekodujesz je do -1..1. Kanał Z zwykle jest dodatni. Normalne nie są kolorem — nie ustawiaj dla nich sRGB."),
            code("HLSL", "normalna w PS", `float3 SampleNormal(float2 uv) {
  float3 n = normalTex.Sample(samplerLinear, uv).xyz;
  n = n * 2.0f - 1.0f;
  return normalize(n);
}`),
            h("Roughness i metallic"),
            p("Roughness opisuje mikrorozproszenie: 0 to lustro, 1 to mat. Metallic mówi, czy powierzchnia jest przewodnikiem. W większości materiałów wartości są pośrednie. Skrajne wartości zostaw dla demonstracji."),
            list(
              "Plastik: metallic 0, roughness 0.3–0.6.",
              "Czysty metal: metallic 1, roughness 0.1–0.4.",
              "Tkanina: metallic 0, roughness 0.8–1.0.",
              "Skóra: metallic 0, roughness 0.4–0.7, delikatna normalna."
            ),
            h("Pakowanie kanałów"),
            p("Często pakuje się roughness, metallic i AO w jeden RGBA, żeby zaoszczędzić tekstury. Pamiętaj, że wszystkie kanały muszą być liniowe i opisane w materiale."),
            tip("Zacznij od wartości, nie od map", "Najpierw ustaw sensowne stałe roughness/metallic. Dopiero potem dodaj mapy. Łatwiej ocenić, czy mapa naprawdę wnosi wartość."),
            warn("Zbyt mocna normalna to najczęstszy błąd początkujących. Jeśli powierzchnia wygląda jak plastikowa folia, zmniejsz siłę normalnej o połowę."),
            exercise("Materiał od zera", "Zbuduj trzy materiały: plastik, metal i tkaninę. Użyj tych samych świateł i porównaj roughness/metallic oraz normalne.", "Trzy materiały są rozróżnialne", "Normalne są liniowe", "Roughness ma sens")
          ]),
          l("d4-04", "Wczytywanie tekstur: WIC i DDS", 42, 60, "Od pliku na dysku do SRV, z kompresją i bez wycieków.", [
            lead("Nie musisz pisać dekodera PNG. Windows ma WIC, a DirectX lubi DDS. Wybór zależy od tego, czy liczy się wygoda, czy czas ładowania i pamięć."),
            h("WIC — elastycznie"),
            p("Windows Imaging Component obsługuje PNG, JPEG, TIFF i inne formaty. Wczytujesz klatkę, konwertujesz do formatu 32-bitowego i kopiujesz do tekstury. To wygodne w edytorze i prototypie."),
            code("C++", "WIC — szkic", `ComPtr<IWICImagingFactory> wic;
CoCreateInstance(CLSID_WICImagingFactory, nullptr, CLSCTX_INPROC_SERVER,
  IID_PPV_ARGS(&wic));

ComPtr<IWICBitmapDecoder> decoder;
wic->CreateDecoderFromFilename(L"albedo.png", nullptr,
  GENERIC_READ, WICDecodeMetadataCacheOnLoad, &decoder);

ComPtr<IWICBitmapFrameDecode> frame;
decoder->GetFrame(0, &frame);

ComPtr<IWICFormatConverter> converter;
wic->CreateFormatConverter(&converter);
converter->Initialize(frame.Get(), GUID_WICPixelFormat32bppRGBA,
  WICBitmapDitherTypeNone, nullptr, 0.0, WICBitmapPaletteTypeCustom);`),
            h("DDS — szybko i blokowo"),
            p("DDS przechowuje skompresowane formaty BC (BC1, BC3, BC5, BC7) i mipmapy. Nadaje się do dużych zestawów tekstur. BC7 daje świetną jakość albedo, BC5 sprawdza się dla normalnych."),
            list(
              "BC1 — kolor bez alfy, najmniejszy.",
              "BC3 — kolor + alfa.",
              "BC5 — dwukanałowe normalne.",
              "BC7 — najlepsza jakość koloru, większy koszt kodowania."
            ),
            h("Kolejność"),
            steps(
              "Wczytaj dane lub zdekoduj plik.",
              "Utwórz teksturę w formacie docelowym.",
              "Skopiuj piksele z uwzględnieniem RowPitch.",
              "Utwórz SRV i — jeśli trzeba — wygeneruj mipmapy.",
              "Zwolnij staging i dane tymczasowe."
            ),
            tip("Trzymaj źródła poza buildem", "Pliki PNG trzymaj w repozytorium lub katalogu źródłowym, a DDS generuj w pipeline. Wtedy build nie zależy od narzędzi graficznych."),
            warn("Nie ładuj tego samego pliku wielokrotnie dla każdego obiektu. Zrób cache tekstur po ścieżce i współdziel SRV. Oszczędzisz pamięć i czas wczytywania."),
            exercise("Loader", "Napisz funkcję wczytującą PNG przez WIC do tekstury i wyświetl ją na quadzie. Następnie zapisz ten sam obraz jako DDS BC7 i porównaj czas ładowania.", "PNG działa", "DDS działa", "Jest cache tekstur")
          ])
        ]
      }
    ],
    quiz: {
      title: "Quiz: tekstury i materiały",
      questions: [
        {
          q: "Który format jest właściwy dla mapy albedo?",
          options: ["R8G8B8A8_UNORM", "R8G8B8A8_UNORM_SRGB", "R8_UNORM", "D32_FLOAT"],
          answer: 1,
          explain: "Albedo to kolor, więc powinno być w sRGB. Dane takie jak roughness pozostają liniowe."
        },
        {
          q: "Do czego służą mipmapy?",
          options: ["Do kompresji geometrii", "Do redukcji aliasingu tekstur w oddali", "Do zwiększenia liczby draw calli", "Do zapisu normalnych"],
          answer: 1,
          explain: "Mipmapy to kolejne, mniejsze kopie tekstury, wybierane na podstawie dystansu i pochodnych UV."
        },
        {
          q: "Jaki format tekstury najlepiej nadaje się na mapę normalnych?",
          options: ["BC1", "BC3", "BC5", "BC7 z sRGB"],
          answer: 2,
          explain: "BC5 przechowuje dwa kanały z dobrą jakością, co wystarcza dla normalnych w przestrzeni stycznej."
        },
        {
          q: "Czy mapę roughness oznaczamy jako sRGB?",
          options: ["Tak, zawsze", "Nie, to dane liniowe", "Tylko dla metali", "Tylko w DirectX 12"],
          answer: 1,
          explain: "Roughness, metallic, AO i normalne to dane liniowe, nie kolory."
        }
      ]
    }
  });
})();
