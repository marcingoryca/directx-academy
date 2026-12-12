/* VERTEX — kurs 02: Pierwszy trójkąt */
(function () {
  const { p, h, lead, list, steps, tip, warn, note, keys, quote, code, exercise, l, c } = window.VD;

  c({
    id: "pierwszy-trojkat",
    title: "Pierwszy trójkąt",
    subtitle: "Od bufora wierzchołków, przez HLSL, po pierwszy draw call.",
    level: "Podstawy",
    hours: 3,
    palette: ["#22d3ee", "#34d399"],
    motif: "triangle",
    icon: "play",
    description: "Najważniejszy kamień milowy w grafice: samodzielnie narysowany trójkąt. Ten kurs przeprowadza przez bufory, input layout, shadery, rasteryzację i pętlę rysowania.",
    outcomes: [
      "Tworzysz vertex i index buffer.",
      "Piszesz i kompilujesz vertex oraz pixel shader w HLSL.",
      "Rozumiesz viewport, rasterizer i draw call."
    ],
    modules: [
      {
        title: "Dane i shadery",
        lessons: [
          l("d2-01", "Vertex buffer i input layout", 40, 60, "GPU musi wiedzieć, jak czytać Twoje wierzchołki — i skąd.", [
            lead("Trójkąt to trzy wierzchołki. Zanim GPU je narysuje, musisz opisać ich układ w pamięci i powiedzieć Input Assemblerowi, które pola są pozycją, a które kolorem."),
            h("Struktura wierzchołka"),
            p("Najprostszy wierzchołek ma pozycję w przestrzeni lokalnej i kolor. Wyrównanie ma znaczenie: trzymaj pola w naturalnym porządku i unikaj niespodzianek z paddingiem."),
            code("C++", "vertex i buffer", `struct Vertex {
  DirectX::XMFLOAT3 position;
  DirectX::XMFLOAT4 color;
};

Vertex vertices[] = {
  { {  0.0f,  0.5f, 0.0f }, { 1, 0, 0, 1 } },
  { {  0.5f, -0.5f, 0.0f }, { 0, 1, 0, 1 } },
  { { -0.5f, -0.5f, 0.0f }, { 0, 0, 1, 1 } }
};

D3D11_BUFFER_DESC bd = {};
bd.Usage = D3D11_USAGE_IMMUTABLE;
bd.ByteWidth = sizeof(vertices);
bd.BindFlags = D3D11_BIND_VERTEX_BUFFER;

D3D11_SUBRESOURCE_DATA init = {};
init.pSysMem = vertices;

device->CreateBuffer(&bd, &init, &vertexBuffer);`),
            h("Input layout"),
            p("Input layout mapuje pola struktury na semantyki shadera. Musi zgadzać się z sygnaturą vertex shadera. Jeśli coś się nie zgadza, debug layer zgłosi błąd, a ekran pozostanie czarny."),
            code("C++", "input layout", `D3D11_INPUT_ELEMENT_DESC layout[] = {
  { "POSITION", 0, DXGI_FORMAT_R32G32B32_FLOAT, 0, 0,
    D3D11_INPUT_PER_VERTEX_DATA, 0 },
  { "COLOR", 0, DXGI_FORMAT_R32G32B32A32_FLOAT, 0, 12,
    D3D11_INPUT_PER_VERTEX_DATA, 0 }
};

device->CreateInputLayout(
  layout, _countof(layout),
  vsBlob->GetBufferPointer(), vsBlob->GetBufferSize(),
  &inputLayout);`),
            tip("Offset licz w bajtach", "Drugi parametr to offset w bajtach, nie indeks pola. Pozycja XMFLOAT3 zajmuje 12 bajtów, więc kolor zaczyna się od 12."),
            warn("Nie mieszaj pozycji w NDC z pozycją świata. W pierwszym trójkącie podaj współrzędne w przedziale -1..1 i nie mnoż ich przez macierz — chyba że świadomie testujesz transformacje."),
            exercise("Trójkąt w kolorach", "Zbuduj vertex buffer z trzema kolorami i input layout. Uruchom w Visual Studio i sprawdź, czy nie ma błędów tworzenia layoutu.", "Bufor powstaje", "Layout zgadza się z VS", "Brak błędów w Output")
          ]),
          l("d2-02", "Shadery HLSL: vertex i pixel", 44, 60, "Dwa małe programy, które GPU uruchamia dla każdego wierzchołka i fragmentu.", [
            lead("Vertex shader przekształca dane wierzchołka. Pixel shader liczy kolor fragmentu. W najprostszym trójkącie wystarczy kilka linii, ale semantyki muszą być dokładne."),
            h("Vertex shader"),
            p("Wejście odpowiada input layoutowi. Wyjście musi zawierać pozycję z semantyką <code>SV_Position</code> — rasterizer użyje jej do ustalenia, gdzie narysować wierzchołek."),
            code("HLSL", "triangle.vs.hlsl", `struct VSInput {
  float3 position : POSITION;
  float4 color    : COLOR;
};

struct VSOutput {
  float4 position : SV_Position;
  float4 color    : COLOR;
};

VSOutput VSMain(VSInput input) {
  VSOutput output;
  output.position = float4(input.position, 1.0f);
  output.color = input.color;
  return output;
}`),
            h("Pixel shader"),
            p("Pixel shader dostaje interpolowane wartości. Kolor jest mieszany na powierzchni trójkąta. Zwracany typ musi pasować do formatu render targetu — najczęściej <code>float4</code>."),
            code("HLSL", "triangle.ps.hlsl", `struct PSInput {
  float4 position : SV_Position;
  float4 color    : COLOR;
};

float4 PSMain(PSInput input) : SV_Target {
  return input.color;
}`),
            h("Kompilacja w czasie działania"),
            p("Do nauki możesz kompilować shadery przez <code>D3DCompile</code>. W produkcji lepiej kompilować offline i ładować blob, ale na start funkcja w kodzie jest wygodna."),
            code("C++", "D3DCompile", `ComPtr<ID3DBlob> vsBlob, psBlob, errorBlob;

HRESULT hr = D3DCompileFromFile(
  L"triangle.vs.hlsl", nullptr, nullptr,
  "VSMain", "vs_5_0",
  D3DCOMPILE_DEBUG | D3DCOMPILE_SKIP_OPTIMIZATION,
  0, &vsBlob, &errorBlob);

if (FAILED(hr) && errorBlob) {
  OutputDebugStringA((char*)errorBlob->GetBufferPointer());
}`),
            tip("Kompiluj z debugiem na starcie", "Flagi D3DCOMPILE_DEBUG i SKIP_OPTIMIZATION dają czytelniejsze błędy i łatwiejsze debugowanie. Optymalizację włączysz później."),
            warn("Semantyka COLOR w VS i PS musi być spójna. Różne nazwy semantyk albo inne typy to częsta przyczyna czarnego ekranu."),
            exercise("Dwa shadery", "Skompiluj VS i PS, utwórz obiekty shaderów i zbinduj je. Ustaw input layout i sprawdź, czy kompilacja przechodzi.", "VS się kompiluje", "PS się kompiluje", "Błędy trafiają do Output")
          ]),
          l("d2-03", "Rasterizer, viewport i stany", 36, 60, "Jak trójkąt z przestrzeni przycinania trafia na piksele.", [
            lead("Rasterizer zamienia trójkąt na fragmenty. To tutaj decydują się culling, fill mode i głębia. Domyślne stany są rozsądne, ale musisz wiedzieć, co robią."),
            h("Przestrzeń przycinania"),
            p("Po vertex shaderze pozycja trafia do clip space. GPU dzieli przez W i mapuje wynik na viewport. Współrzędne poza bryłą przycinania są obcinane. Dlatego trójkąt z pozycjami -1..1 wypełnia ekran tylko wtedy, gdy W = 1."),
            h("Stany rasteryzera"),
            list(
              "<strong>FillMode</strong> — solid, wireframe lub point.",
              "<strong>CullMode</strong> — back, front lub none. Domyślnie back-face culling.",
              "<strong>FrontCounterClockwise</strong> — określa, która strona jest przednia.",
              "<strong>DepthClipEnable</strong> — przycinanie po Z.",
              "<strong>ScissorEnable</strong> — ograniczenie obszaru rysowania."
            ),
            code("C++", "rasterizer state", `D3D11_RASTERIZER_DESC rd = {};
rd.FillMode = D3D11_FILL_SOLID;
rd.CullMode = D3D11_CULL_BACK;
rd.FrontCounterClockwise = FALSE;
rd.DepthClipEnable = TRUE;

device->CreateRasterizerState(&rd, &rasterState);
context->RSSetState(rasterState.Get());`),
            h("Viewport"),
            p("Viewport mapuje współrzędne z NDC na piksele okna. Ustaw go przy każdej zmianie rozmiaru. Zapomniany viewport to jeden z najczęstszych powodów „nic nie widać”."),
            code("C++", "viewport", `D3D11_VIEWPORT vp = {};
vp.Width = (float)width;
vp.Height = (float)height;
vp.MinDepth = 0.0f;
vp.MaxDepth = 1.0f;
context->RSSetViewports(1, &vp);`),
            tip("Najpierw wireframe", "Jeśli nie widzisz trójkąta, ustaw FillMode = WIREFRAME i wyłącz culling. Zobaczysz, czy geometria w ogóle dociera do rasteryzera."),
            warn("Kolejność wierzchołków ma znaczenie przy cullingu. Jeśli trójkąt znika po włączeniu back-face cullingu, prawdopodobnie ma odwrotną orientację."),
            exercise("Stany pod kontrolą", "Uruchom trójkąt w solid i wireframe, zmień culling i sprawdź, kiedy znika. Zanotuj, która orientacja jest przednia.", "Wireframe działa", "Culling jest zrozumiały", "Viewport reaguje na resize")
          ]),
          l("d2-04", "Index buffer i pierwsza klatka", 42, 60, "Trójkąt to dopiero początek. Czas narysować siatkę i domknąć pętlę.", [
            lead("Index buffer pozwala współdzielić wierzchołki między trójkątami. Zamiast powielać dane, podajesz indeksy. To podstawa każdej siatki — od sześcianu po postać."),
            h("Indeksy"),
            code("C++", "index buffer", `uint32_t indices[] = { 0, 1, 2 };

D3D11_BUFFER_DESC ibd = {};
ibd.Usage = D3D11_USAGE_IMMUTABLE;
ibd.ByteWidth = sizeof(indices);
ibd.BindFlags = D3D11_BIND_INDEX_BUFFER;

D3D11_SUBRESOURCE_DATA iinit = {};
iinit.pSysMem = indices;

device->CreateBuffer(&ibd, &iinit, &indexBuffer);`),
            h("Bindowanie i draw"),
            p("Przed draw call ustaw input layout, bufory, topologię, shadery i stałe. Kolejność bindowania ma znaczenie, bo context jest stanowy. Jeden brakujący element potrafi wyzerować cały obraz."),
            code("C++", "draw indexed", `UINT stride = sizeof(Vertex), offset = 0;
context->IASetInputLayout(inputLayout.Get());
context->IASetVertexBuffers(0, 1, vertexBuffer.GetAddressOf(), &stride, &offset);
context->IASetIndexBuffer(indexBuffer.Get(), DXGI_FORMAT_R32_UINT, 0);
context->IASetPrimitiveTopology(D3D11_PRIMITIVE_TOPOLOGY_TRIANGLELIST);
context->VSSetShader(vertexShader.Get(), nullptr, 0);
context->PSSetShader(pixelShader.Get(), nullptr, 0);

context->DrawIndexed(3, 0, 0);
swapChain->Present(1, 0);`),
            h("Sześcian zamiast trójkąta"),
            p("Gdy trójkąt działa, zbuduj sześcian: 8 wierzchołków i 36 indeksów. Zobaczysz, jak indeksy oszczędzają pamięć i jak szybko pojawia się problem z niewidocznymi ścianami. Włącz depth buffer, zanim uznasz, że model jest zepsuty."),
            code("C++", "głębia — minimum", `D3D11_TEXTURE2D_DESC dd = {};
dd.Width = width; dd.Height = height;
dd.MipLevels = 1; dd.ArraySize = 1;
dd.Format = DXGI_FORMAT_D32_FLOAT;
dd.SampleDesc.Count = 1;
dd.BindFlags = D3D11_BIND_DEPTH_STENCIL;

device->CreateTexture2D(&dd, nullptr, &depthTexture);
device->CreateDepthStencilView(depthTexture.Get(), nullptr, &dsv);
context->OMSetRenderTargets(1, rtv.GetAddressOf(), dsv.Get());`),
            tip("Rysuj ramkę, nie „scenę”", "Na tym etapie nie potrzebujesz menedżera scen. Jedna funkcja DrawFrame, w niej jasna kolejność: clear, bind, draw, present. Dopiero potem abstrakcje."),
            warn("Jeśli po dodaniu depth buffera nic nie widać, sprawdź, czy clear depth ustawia 1.0, czy funkcja porównania to LESS i czy depth view jest faktycznie podpięty do output merger."),
            exercise("Sześcian", "Zbuduj sześcian z index bufferem i depth bufferem. Obróć go w czasie, zmieniając macierz w constant buffer. Uruchom w Visual Studio.", "Sześcian ma poprawne ściany", "Depth buffer działa", "Rotacja jest płynna")
          ])
        ]
      }
    ],
    quiz: {
      title: "Quiz: pierwszy trójkąt",
      questions: [
        {
          q: "Co robi input layout?",
          options: ["Kompresuje tekstury", "Mapuje pola bufora wierzchołków na semantyki shadera", "Ustawia rozdzielczość okna", "Tworzy swap chain"],
          answer: 1,
          explain: "Input layout opisuje, jak GPU ma czytać dane wierzchołków i którym semantykom shadera je przypisać."
        },
        {
          q: "Która semantyka jest wymagana na wyjściu vertex shadera?",
          options: ["COLOR", "TEXCOORD", "SV_Position", "SV_Target"],
          answer: 2,
          explain: "SV_Position mówi rasterizerowi, gdzie znajduje się wierzchołek w przestrzeni przycinania."
        },
        {
          q: "Po co używać index buffer?",
          options: ["Aby powielać wierzchołki", "Aby współdzielić wierzchołki między trójkątami", "Aby kompilować shadery", "Aby włączyć vsync"],
          answer: 1,
          explain: "Indeksy pozwalają jednemu wierzchołkowi brać udział w wielu trójkątach, oszczędzając pamięć i pracę."
        },
        {
          q: "Co się stanie, gdy trójkąt ma odwrotną orientację przy włączonym back-face cullingu?",
          options: ["Zostanie narysowany podwójnie", "Zniknie", "Zmieni kolor", "Zwiększy rozdzielczość"],
          answer: 1,
          explain: "Back-face culling odrzuca trójkąty odwrócone tyłem, więc taki trójkąt nie trafi do rasteryzacji."
        }
      ]
    }
  });
})();
