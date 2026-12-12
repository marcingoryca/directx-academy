/* VERTEX — kurs 03: Zasoby i pamięć */
(function () {
  const { p, h, lead, list, steps, tip, warn, note, keys, quote, code, exercise, l, c } = window.VD;

  c({
    id: "zasoby",
    title: "Zasoby i pamięć",
    subtitle: "Bufory stałych, tekstury, mapowanie i rozsądne zarządzanie pamięcią GPU.",
    level: "Podstawy+",
    hours: 3,
    palette: ["#5eead4", "#3b82f6"],
    motif: "buffer",
    icon: "layers",
    description: "Geometria bez danych to tylko kształt. Ten kurs pokazuje, jak przesyłać macierze, tekstury i inne dane do GPU oraz jak nie zapchać pamięci kopiami.",
    outcomes: [
      "Tworzysz i aktualizujesz constant buffer.",
      "Rozumiesz różnicę między DEFAULT, DYNAMIC i STAGING.",
      "Wiążesz tekstury i samplery oraz reagujesz na resize."
    ],
    modules: [
      {
        title: "Dane dla GPU",
        lessons: [
          l("d3-01", "Constant buffer i wyrównanie 16 bajtów", 38, 60, "Macierze, kolory i parametry muszą trafić do shadera w przewidywalnym układzie.", [
            lead("Constant buffer to mały kawałek pamięci, który shader czyta jednakowo dla wszystkich wierzchołków lub pikseli. To naturalne miejsce na macierze transformacji, kolor światła i czas."),
            h("Struktura po stronie C++"),
            p("HLSL wyrównuje dane w stałych buforach do 16 bajtów. Najbezpieczniej projektować struktury tak, żeby każdy człon miał naturalne wyrównanie, a całość była wielokrotnością 16."),
            code("C++", "constant buffer", `struct alignas(16) SceneConstants {
  DirectX::XMFLOAT4X4 worldViewProjection;
  DirectX::XMFLOAT4 lightDirection;
  DirectX::XMFLOAT4 lightColor;
  float time;
  float padding[3];
};

D3D11_BUFFER_DESC cbd = {};
cbd.Usage = D3D11_USAGE_DYNAMIC;
cbd.ByteWidth = sizeof(SceneConstants);
cbd.BindFlags = D3D11_BIND_CONSTANT_BUFFER;
cbd.CPUAccessFlags = D3D11_CPU_ACCESS_WRITE;
device->CreateBuffer(&cbd, nullptr, &constantBuffer);`),
            h("Aktualizacja"),
            p("Dla dynamicznego bufora użyj <code>Map</code> z <code>D3D11_MAP_WRITE_DISCARD</code>, zapisz dane i odmapuj. Discard pozwala sterownikowi oddać nowy fragment pamięci bez czekania na GPU."),
            code("C++", "Map i memcpy", `D3D11_MAPPED_SUBRESOURCE mapped = {};
context->Map(constantBuffer.Get(), 0, D3D11_MAP_WRITE_DISCARD, 0, &mapped);
memcpy(mapped.pData, &constants, sizeof(constants));
context->Unmap(constantBuffer.Get(), 0);

context->VSSetConstantBuffers(0, 1, constantBuffer.GetAddressOf());
context->PSSetConstantBuffers(0, 1, constantBuffer.GetAddressOf());`),
            h("Strona HLSL"),
            code("HLSL", "cbuffer", `cbuffer Scene : register(b0) {
  float4x4 worldViewProjection;
  float4 lightDirection;
  float4 lightColor;
  float time;
};

float4 PSMain(PSInput input) : SV_Target {
  return lightColor;
}`),
            tip("Rejestr b0 to umowa", "Slot bindowania w C++ i register(b0) w HLSL muszą się zgadzać. Jeśli shader czyta złe dane, sprawdź najpierw rejestr i rozmiar struktury."),
            warn("Nie pakuj danych „na styk”. Ukryty padding w HLSL to klasyka błędów, w których połowa macierzy jest poprawna, a druga połowa to śmieci."),
            exercise("Macierz w shaderze", "Dodaj do trójkąta macierz obrotu w constant bufferze i obracaj nią w czasie. Uruchom w Visual Studio i sprawdź, czy ruch jest płynny.", "Bufor ma poprawne wyrównanie", "Map/Unmap działa", "Shader widzi macierz")
          ]),
          l("d3-02", "Tekstury i samplery", 42, 60, "Jak podać obraz shaderowi i jak filtrować jego piksele.", [
            lead("Tekstura to obraz w pamięci GPU. Sampler opisuje, jak go czytać: filtrowanie, adresowanie i poziom mipmapy. Bez samplera tekstura jest bezużyteczna."),
            h("Shader Resource View"),
            p("Teksturę tworzysz jako <code>ID3D11Texture2D</code>, a do shadera bindujesz <code>Shader Resource View</code>. SRV opisuje format i sposób interpretacji danych."),
            code("C++", "SRV i sampler", `D3D11_TEXTURE2D_DESC td = {};
td.Width = width; td.Height = height;
td.MipLevels = 1; td.ArraySize = 1;
td.Format = DXGI_FORMAT_R8G8B8A8_UNORM;
td.SampleDesc.Count = 1;
td.Usage = D3D11_USAGE_IMMUTABLE;
td.BindFlags = D3D11_BIND_SHADER_RESOURCE;

D3D11_SUBRESOURCE_DATA data = {};
data.pSysMem = pixels;
data.SysMemPitch = width * 4;

device->CreateTexture2D(&td, &data, &texture);
device->CreateShaderResourceView(texture.Get(), nullptr, &srv);

D3D11_SAMPLER_DESC sd = {};
sd.Filter = D3D11_FILTER_MIN_MAG_MIP_LINEAR;
sd.AddressU = sd.AddressV = sd.AddressW = D3D11_TEXTURE_ADDRESS_WRAP;
device->CreateSamplerState(&sd, &sampler);`),
            h("Bindowanie"),
            code("C++", "PSSetShaderResources", `context->PSSetShaderResources(0, 1, srv.GetAddressOf());
context->PSSetSamplers(0, 1, sampler.GetAddressOf());`),
            h("HLSL"),
            code("HLSL", "Texture2D", `Texture2D albedo : register(t0);
SamplerState linearWrap : register(s0);

float4 PSMain(PSInput input) : SV_Target {
  return albedo.Sample(linearWrap, input.uv);
}`),
            tip("Mipmapy to nie opcja", "Bez mipmap tekstura w oddali migocze. Wygenerowanie łańcucha mipmap to kilka linii, a różnica w jakości ogromna."),
            warn("Nie binduj tej samej tekstury jednocześnie jako SRV i render target. Debug layer zgłosi konflikt, a zachowanie może być niezdefiniowane."),
            exercise("Teksturowany trójkąt", "Dodaj UV do wierzchołków, wczytaj mały obraz i wyświetl go na trójkącie. Zmień sampler na point i porównaj.", "UV dociera do PS", "Tekstura jest widoczna", "Filtrowanie robi różnicę")
          ]),
          l("d3-03", "Mapowanie, staging i kopiowanie", 40, 60, "Kiedy pisać do bufora bezpośrednio, a kiedy przez kopię.", [
            lead("Nie każda pamięć GPU pozwala pisać z CPU. Wybór usage decyduje o wydajności i o tym, czy dostaniesz dostęp do danych. To jedna z najważniejszych decyzji przy zasobach."),
            h("Trzy tryby"),
            list(
              "<strong>DEFAULT</strong> — najszybsza pamięć GPU. CPU nie ma dostępu; aktualizujesz przez kopię.",
              "<strong>DYNAMIC</strong> — dobra dla często zmienianych buforów. CPU pisze przez Map.",
              "<strong>STAGING</strong> — pomost do odczytu lub kopiowania. Nie binduje się do pipeline'u."
            ),
            p("Tekstury najczęściej są DEFAULT i immutable. Bufory stałych — dynamiczne. Readback wyników z GPU robisz przez staging i <code>CopyResource</code>."),
            h("Aktualizacja tekstury"),
            code("C++", "UpdateSubresource", `D3D11_BOX box = {};
box.left = x; box.top = y; box.front = 0;
box.right = x + w; box.bottom = y + h; box.back = 1;

context->UpdateSubresource(
  texture.Get(), 0, &box,
  srcPixels, srcRowPitch, 0);`),
            h("Odczyt z GPU"),
            code("C++", "staging readback", `D3D11_TEXTURE2D_DESC sd = textureDesc;
sd.Usage = D3D11_USAGE_STAGING;
sd.BindFlags = 0;
sd.CPUAccessFlags = D3D11_CPU_ACCESS_READ;
device->CreateTexture2D(&sd, nullptr, &staging);

context->CopyResource(staging.Get(), texture.Get());
D3D11_MAPPED_SUBRESOURCE mapped = {};
context->Map(staging.Get(), 0, D3D11_MAP_READ, 0, &mapped);
// czytaj mapped.pData, pamiętając o RowPitch
context->Unmap(staging.Get(), 0);`),
            tip("RowPitch to nie szerokość", "Pitch może być większy od width * bytesPerPixel z powodu wyrównania. Zawsze iteruj po wierszach z użyciem RowPitch."),
            warn("Map z WRITE_DISCARD na buforze DEFAULT się nie uda. Sprawdź CPUAccessFlags i Usage, zanim zaczniesz szukać błędu w shaderze."),
            exercise("Aktualizacja w locie", "Zmień kolor piksela w teksturze przez UpdateSubresource i sprawdź efekt. Potem odczytaj teksturę przez staging i porównaj wartości.", "Aktualizacja działa", "Readback zwraca dane", "Pitch jest uwzględniony")
          ]),
          l("d3-04", "Resize, utrata urządzenia i porządek", 36, 60, "Co robić, gdy okno zmienia rozmiar albo GPU znika.", [
            lead("Aplikacja musi przetrwać zmianę rozmiaru okna, minimalizację i utratę urządzenia. To nie teoria — bez tego prędzej czy później zobaczysz crash przy Alt+Tab."),
            h("Resize swap chainu"),
            steps(
              "Zwolnij RTV i DSV powiązane ze starym back bufferem.",
              "Wywołaj ResizeBuffers z nową szerokością i wysokością.",
              "Pobierz nowy back buffer i utwórz widoki.",
              "Ustaw nowy viewport i zaktualizuj macierz projekcji."
            ),
            code("C++", "resize", `context->OMSetRenderTargets(0, nullptr, nullptr);
rtv.Reset();
dsv.Reset();
depthTexture.Reset();

swapChain->ResizeBuffers(0, width, height,
  DXGI_FORMAT_UNKNOWN, 0);

ComPtr<ID3D11Texture2D> backBuffer;
swapChain->GetBuffer(0, IID_PPV_ARGS(&backBuffer));
device->CreateRenderTargetView(backBuffer.Get(), nullptr, &rtv);`),
            h("Utrata urządzenia"),
            p("Zmiana sterownika, hibernacja albo błąd GPU mogą zwrócić <code>DXGI_ERROR_DEVICE_REMOVED</code>. Wtedy nie próbuj naprawiać pojedynczego zasobu — odtwórz device i wszystkie zależne obiekty."),
            code("C++", "sprawdzenie przyczyny", `HRESULT reason = device->GetDeviceRemovedReason();
switch (reason) {
  case DXGI_ERROR_DEVICE_HUNG:
  case DXGI_ERROR_DEVICE_REMOVED:
  case DXGI_ERROR_DEVICE_RESET:
    // odtwórz urządzenie i zasoby
    break;
}`),
            tip("Trzymaj listę zasobów", "Mały rejestr tekstur, buforów i shaderów ułatwia odtworzenie stanu po utracie urządzenia. Nie próbuj rekonstruować wszystkiego ręcznie w miejscu błędu."),
            warn("Nie wywołuj ResizeBuffers, gdy jakikolwiek widok nadal trzyma referencję do back bufferu. Debug layer od razu wskaże problem."),
            exercise("Odporny resize", "Uruchom aplikację i wielokrotnie zmieniaj rozmiar okna, minimalizuj i przywracaj. Sprawdź Output i pamięć.", "Brak crashy", "Obraz skaluje się poprawnie", "Zasoby są zwalniane")
          ])
        ]
      }
    ],
    quiz: {
      title: "Quiz: zasoby i pamięć",
      questions: [
        {
          q: "Który usage pozwala CPU pisać do bufora przez Map?",
          options: ["D3D11_USAGE_DEFAULT", "D3D11_USAGE_IMMUTABLE", "D3D11_USAGE_DYNAMIC", "D3D11_USAGE_STAGING"],
          answer: 2,
          explain: "Bufor DYNAMIC z CPU_ACCESS_WRITE można aktualizować przez Map, zwykle z WRITE_DISCARD."
        },
        {
          q: "Do czego służy Shader Resource View?",
          options: ["Do tworzenia okna", "Do bindowania tekstury jako zasobu dla shadera", "Do kompilacji HLSL", "Do ustawiania viewportu"],
          answer: 1,
          explain: "SRV opisuje teksturę lub bufor tak, aby shader mógł go odczytać."
        },
        {
          q: "Co oznacza RowPitch przy mapowaniu tekstury?",
          options: ["Liczbę mipmap", "Rozmiar wiersza w pamięci, często większy niż width * bpp", "Liczbę samplerów", "Głębokość bufora"],
          answer: 1,
          explain: "RowPitch to rzeczywisty rozmiar wiersza w pamięci, uwzględniający wyrównanie."
        },
        {
          q: "Co zrobić po DXGI_ERROR_DEVICE_REMOVED?",
          options: ["Zignorować błąd", "Odtworzyć device i zasoby", "Zmienić format tekstury", "Wyłączyć vsync"],
          answer: 1,
          explain: "Po utracie urządzenia trzeba odtworzyć device oraz wszystkie zależne zasoby i widoki."
        }
      ]
    }
  });
})();
