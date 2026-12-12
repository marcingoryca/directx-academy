/* VERTEX — kurs 07: Deskryptory i root signature */
(function () {
  const { p, h, lead, list, steps, tip, warn, note, keys, quote, code, exercise, l, c } = window.VD;

  c({
    id: "deskryptory",
    title: "Deskryptory i root signature",
    subtitle: "Jak D3D12 wiąże zasoby ze shaderami — jawnie i szybko.",
    level: "Średni",
    hours: 4,
    palette: ["#60a5fa", "#22d3ee"],
    motif: "descriptor",
    icon: "list",
    description: "W DirectX 12 nie ma automatycznego bindowania. Deskryptory, heapy, root signature i PSO tworzą kontrakt między CPU a GPU. Ten kurs porządkuje ten kontrakt.",
    outcomes: [
      "Tworzysz descriptor heap i widoki CBV/SRV/UAV.",
      "Projektujesz root signature i descriptor table.",
      "Budujesz PSO oraz wiążesz tekstury i samplery."
    ],
    modules: [
      {
        title: "Kontrakt z shaderem",
        lessons: [
          l("e2-01", "Heap deskryptorów", 42, 60, "Deskryptory to małe opisy zasobów. Heap to ich magazyn.", [
            lead("Deskryptor mówi GPU, gdzie leży bufor lub tekstura i jak ją interpretować. W DirectX 12 sam zarządzasz heaps i offsetami. To daje kontrolę, ale wymaga dyscypliny."),
            h("Typy deskryptorów"),
            list(
              "<strong>CBV</strong> — constant buffer view.",
              "<strong>SRV</strong> — shader resource view, np. tekstura.",
              "<strong>UAV</strong> — unordered access, zapis z shadera.",
              "<strong>Sampler</strong> — opis filtrowania i adresowania."
            ),
            p("Heap ma rozmiar i increment. Offset kolejnego deskryptora to <code>index * increment</code>. Mylenie offsetów to jeden z najczęstszych błędów w D3D12."),
            code("C++", "descriptor heap", `D3D12_DESCRIPTOR_HEAP_DESC hd = {};
hd.Type = D3D12_DESCRIPTOR_HEAP_TYPE_CBV_SRV_UAV;
hd.NumDescriptors = 64;
hd.Flags = D3D12_DESCRIPTOR_HEAP_FLAG_SHADER_VISIBLE;

ComPtr<ID3D12DescriptorHeap> heap;
device->CreateDescriptorHeap(&hd, IID_PPV_ARGS(&heap));

UINT increment = device->GetDescriptorHandleIncrementSize(
  D3D12_DESCRIPTOR_HEAP_TYPE_CBV_SRV_UAV);

D3D12_CPU_DESCRIPTOR_HANDLE cpu = heap->GetCPUDescriptorHandleForHeapStart();
D3D12_GPU_DESCRIPTOR_HANDLE gpu = heap->GetGPUDescriptorHandleForHeapStart();`),
            h("Tworzenie SRV"),
            code("C++", "SRV dla tekstury", `D3D12_SHADER_RESOURCE_VIEW_DESC srv = {};
srv.Format = DXGI_FORMAT_R8G8B8A8_UNORM_SRGB;
srv.ViewDimension = D3D12_SRV_DIMENSION_TEXTURE2D;
srv.Shader4ComponentMapping = D3D12_DEFAULT_SHADER_4_COMPONENT_MAPPING;
srv.Texture2D.MipLevels = textureDesc.MipLevels;

device->CreateShaderResourceView(texture.Get(), &srv, cpu);`),
            tip("Trzymaj mapę offsetów", "Mała struktura z indeksami deskryptorów (albedo, normalna, roughness) pozwala uniknąć magicznych liczb. Nazwij sloty i licz je w jednym miejscu."),
            warn("Heap SHADER_VISIBLE jest potrzebny do bindowania w command list. Heap tylko CPU-visible służy do tworzenia deskryptorów i kopiowania ich do widocznego heapa."),
            exercise("Heap z trzema SRV", "Utwórz heap i trzy deskryptory SRV dla albedo, normalnej i roughness. Wypisz offsety i sprawdź, czy rosną o increment.", "Heap ma poprawne flagi", "Offsety są liczone poprawnie", "SRV powstają bez błędów")
          ]),
          l("e2-02", "Root signature", 46, 60, "Umowa o parametry, które zobaczy shader.", [
            lead("Root signature opisuje, jakie dane shader dostanie i w jakiej formie: stałe w rootcie, descriptor table albo deskryptory inline. Musi pasować do HLSL i do PSO."),
            h("Trzy rodzaje parametrów"),
            list(
              "<strong>Root constants</strong> — małe wartości wpisane bezpośrednio w command listę.",
              "<strong>Descriptor table</strong> — zakres deskryptorów w heapie, np. 4 SRV.",
              "<strong>Root descriptor</strong> — pojedynczy CBV/SRV/UAV wskazany adresem GPU."
            ),
            p("Root constants są najszybsze dla małych danych. Descriptor table wygrywa, gdy wiążesz wiele tekstur. Root descriptor jest wygodny, ale ogranicza elastyczność."),
            code("C++", "root signature", `D3D12_ROOT_PARAMETER params[2] = {};

params[0].ParameterType = D3D12_ROOT_PARAMETER_TYPE_CBV;
params[0].Descriptor.ShaderRegister = 0;
params[0].ShaderVisibility = D3D12_SHADER_VISIBILITY_ALL;

D3D12_DESCRIPTOR_RANGE range = {};
range.RangeType = D3D12_DESCRIPTOR_RANGE_TYPE_SRV;
range.NumDescriptors = 3;
range.BaseShaderRegister = 0;
range.OffsetInDescriptorsFromTableStart = 0;

params[1].ParameterType = D3D12_ROOT_PARAMETER_TYPE_DESCRIPTOR_TABLE;
params[1].DescriptorTable.NumDescriptorRanges = 1;
params[1].DescriptorTable.pDescriptorRanges = &range;
params[1].ShaderVisibility = D3D12_SHADER_VISIBILITY_PIXEL;

D3D12_ROOT_SIGNATURE_DESC rs = {};
rs.NumParameters = 2;
rs.pParameters = params;
rs.Flags = D3D12_ROOT_SIGNATURE_FLAG_ALLOW_INPUT_ASSEMBLER_INPUT_LAYOUT;`),
            h("Serializacja"),
            code("C++", "blob i root signature", `ComPtr<ID3DBlob> blob, error;
D3D12SerializeRootSignature(&rs, D3D_ROOT_SIGNATURE_VERSION_1,
  &blob, &error);

ComPtr<ID3D12RootSignature> rootSig;
device->CreateRootSignature(0, blob->GetBufferPointer(),
  blob->GetBufferSize(), IID_PPV_ARGS(&rootSig));`),
            h("Static sampler"),
            p("Sampler możesz zdefiniować w root signature jako statyczny. To wygodne i szybkie, gdy nie potrzebujesz dynamicznej zmiany filtrowania. Wtedy nie zajmuje slotu w heapie."),
            tip("Zacznij od najprostszej umowy", "Jeden CBV i jedna descriptor table z teksturami wystarczą na długo. Rozbudowuj root signature dopiero, gdy pojawia się realna potrzeba."),
            warn("Root signature musi być ustawiona przed PSO i przed draw call. Nie ustawisz jej „później” — command lista wymaga jej w momencie nagrywania."),
            exercise("Kontrakt shadera", "Zaprojektuj root signature z CBV w b0 i tabelą trzech SRV. Skompiluj HLSL, który używa tych rejestrów. Sprawdź, czy serializacja przechodzi.", "Rejestry się zgadzają", "Root signature powstaje", "PSO akceptuje umowę")
          ]),
          l("e2-03", "Pipeline State Object", 48, 60, "PSO to zamrożony stan pipeline'u — i najważniejszy obiekt wydajnościowy.", [
            lead("W DirectX 12 nie ma setek pojedynczych stanów. Jest PSO: komplet shaderów, input layoutu, rasteryzera, blendu i depth stencila. Tworzysz go raz, używasz wiele razy."),
            h("Co zawiera PSO"),
            list(
              "Root signature.",
              "Vertex i pixel shader (oraz inne etapy, jeśli są).",
              "Input layout.",
              "Rasterizer, blend i depth stencil state.",
              "Formaty render targetów i próbkowanie."
            ),
            p("PSO tworzy się na CPU i może być kosztowne. Dobra praktyka: twórz je na starcie lub asynchronicznie, cache'uj i sortuj obiekty według PSO, żeby ograniczyć przełączenia."),
            code("C++", "PSO — szkic", `D3D12_GRAPHICS_PIPELINE_STATE_DESC pso = {};
pso.pRootSignature = rootSig.Get();
pso.VS = { vsBlob->GetBufferPointer(), vsBlob->GetBufferSize() };
pso.PS = { psBlob->GetBufferPointer(), psBlob->GetBufferSize() };
pso.InputLayout = { layout, _countof(layout) };
pso.PrimitiveTopologyType = D3D12_PRIMITIVE_TOPOLOGY_TYPE_TRIANGLE;
pso.RTVFormats[0] = DXGI_FORMAT_R8G8B8A8_UNORM;
pso.NumRenderTargets = 1;
pso.SampleDesc.Count = 1;

pso.RasterizerState = CD3DX12_RASTERIZER_DESC(D3D12_DEFAULT);
pso.BlendState = CD3DX12_BLEND_DESC(D3D12_DEFAULT);
pso.DepthStencilState = CD3DX12_DEPTH_STENCIL_DESC(D3D12_DEFAULT);
pso.DSVFormat = DXGI_FORMAT_D32_FLOAT;

ComPtr<ID3D12PipelineState> pipeline;
device->CreateGraphicsPipelineState(&pso, IID_PPV_ARGS(&pipeline));`),
            h("Cache PSO"),
            p("Każda kombinacja shaderów, formatów i stanów to osobny PSO. Zamiast tworzyć je w pętli renderowania, zbuduj mapę kluczy i twórz brakujące przy starcie. W dużym projekcie liczba PSO rośnie szybko."),
            code("C++", "użycie", `commandList->SetPipelineState(pipeline.Get());
commandList->SetGraphicsRootSignature(rootSig.Get());
commandList->IASetPrimitiveTopology(D3D_PRIMITIVE_TOPOLOGY_TRIANGLELIST);
commandList->DrawIndexedInstanced(indexCount, 1, 0, 0, 0);`),
            tip("Nazwij PSO", "Nazwa typu „PBR_Opaque_MSAA4” w PIX oszczędza czas. Bez nazw lista PSO to anonimowe wskaźniki."),
            warn("PSO musi pasować do formatów render targetów. Jeśli zmienisz format HDR na inny, stary PSO przestanie być ważny i dostaniesz błąd."),
            exercise("Dwa PSO", "Utwórz PSO dla opaque i wireframe. Przełączaj je w klatce i sprawdź, czy oba rysują poprawnie.", "Oba PSO powstają", "Przełączanie działa", "Brak błędów walidacji")
          ]),
          l("e2-04", "Tekstury i samplery w D3D12", 44, 60, "Descriptor table, sampler heap i pierwsze kroki w stronę bindless.", [
            lead("W DirectX 12 teksturę wiążesz przez deskryptor w heapie i zakres w root signature. Sampler może być statyczny albo osobnym heapem. To fundament pod bardziej elastyczne systemy."),
            h("Bindowanie tabeli"),
            p("Ustaw descriptor heap w command list, a potem podaj offset GPU do tabeli. Zakres w root signature mówi, ile deskryptorów shader może odczytać."),
            code("C++", "SetDescriptorHeaps i tabela", `ID3D12DescriptorHeap* heaps[] = { srvHeap.Get() };
commandList->SetDescriptorHeaps(1, heaps);

D3D12_GPU_DESCRIPTOR_HANDLE table = srvHeap->GetGPUDescriptorHandleForHeapStart();
table.ptr += materialIndex * increment;

commandList->SetGraphicsRootDescriptorTable(1, table);`),
            h("HLSL"),
            code("HLSL", "trzy tekstury", `Texture2D albedo   : register(t0);
Texture2D normal   : register(t1);
Texture2D roughness: register(t2);
SamplerState linearWrap : register(s0);

float4 PSMain(PSInput input) : SV_Target {
  float3 base = albedo.Sample(linearWrap, input.uv).rgb;
  float3 n = normal.Sample(linearWrap, input.uv).xyz * 2.0f - 1.0f;
  float r = roughness.Sample(linearWrap, input.uv).r;
  return float4(base * r, 1.0f);
}`),
            h("Sampler heap"),
            p("Gdy potrzebujesz wielu samplerów, utwórz heap typu SAMPLER i bindowanie przez tabelę. Dla większości materiałów wystarczy kilka statycznych samplerów w root signature."),
            h("Ku bindless"),
            p("Descriptor indexing pozwala shaderowi wybrać deskryptor dynamicznie. To ogromna wygoda, ale wymaga wsparcia sprzętowego i dyscypliny w zarządzaniu indeksami. Wrócimy do tego w kursie o wydajności."),
            tip("Grupuj materiały", "Układaj deskryptory materiałów w jednym heapie i binduj zakres na materiał. Mniej SetGraphicsRootDescriptorTable to mniej narzutu CPU."),
            warn("Nie binduj descriptor table spoza zaalokowanego zakresu. Debug layer zgłosi błąd, ale bez niego zachowanie może być losowe."),
            exercise("Trzy mapy", "Zbinduj albedo, normalną i roughness przez descriptor table. Sprawdź, czy shader czyta właściwe kanały i czy kolory są poprawne.", "Tabela działa", "Kanały się zgadzają", "Materiał wygląda poprawnie")
          ])
        ]
      }
    ],
    quiz: {
      title: "Quiz: deskryptory i root signature",
      questions: [
        {
          q: "Co opisuje deskryptor SRV?",
          options: ["Sposób kompilacji shadera", "Zasób czytany przez shader i jego interpretację", "Format okna", "Kolejność klatek"],
          answer: 1,
          explain: "SRV wskazuje zasób i opisuje, jak shader ma go czytać."
        },
        {
          q: "Który parametr root signature jest najlepszy dla małej macierzy?",
          options: ["Descriptor table", "Root constants", "Sampler heap", "PSO cache"],
          answer: 1,
          explain: "Root constants wpisuje się bezpośrednio w command listę — są szybkie dla małych danych."
        },
        {
          q: "Co zawiera PSO?",
          options: ["Tylko tekstury", "Shadery, input layout, stany i formaty render targetów", "Tylko bufor wierzchołków", "Tylko kolejkę"],
          answer: 1,
          explain: "PSO zamraża komplet stanu pipeline'u graficznego."
        },
        {
          q: "Po co tworzyć PSO z wyprzedzeniem?",
          options: ["Aby zmniejszyć rozdzielczość", "Aby uniknąć kosztownego tworzenia w pętli renderowania", "Aby wyłączyć culling", "Aby zwiększyć liczbę draw calli"],
          answer: 1,
          explain: "Tworzenie PSO jest kosztowne, więc cache'uje się je i tworzy poza krytyczną pętlą."
        }
      ]
    }
  });
})();
