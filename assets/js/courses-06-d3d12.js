/* VERTEX — kurs 06: DirectX 12 — podstawy */
(function () {
  const { p, h, lead, list, steps, tip, warn, note, keys, quote, code, exercise, l, c } = window.VD;

  c({
    id: "d3d12-podstawy",
    title: "DirectX 12 — podstawy",
    subtitle: "Jawny device, kolejki, command listy i synchronizacja klatek.",
    level: "Średni",
    hours: 4,
    palette: ["#3b82f6", "#8b5cf6"],
    motif: "command",
    icon: "grid",
    description: "DirectX 12 oddaje Ci kontrolę, którą w 11 miał sterownik. Ten kurs wprowadza model jawny: kolejki, allocatory, command listy, fences i bariery — bez skrótów, które później bolą.",
    outcomes: [
      "Rozumiesz model jawny i frames in flight.",
      "Tworzysz device, queue, swap chain i fence.",
      "Nagrywasz i wykonujesz command listy oraz ustawiasz bariery."
    ],
    modules: [
      {
        title: "Nowy model pracy",
        lessons: [
          l("e1-01", "Dlaczego DirectX 12 jest inny", 40, 60, "Więcej kontroli oznacza więcej odpowiedzialności — i więcej miejsc, w których można się pomylić.", [
            lead("W DirectX 11 sterownik analizował Twoje wywołania i układał je w optymalną pracę. W 12 robisz to sam. Nagrywasz command listy, zarządzasz pamięcią i jawnie przełączasz stany zasobów."),
            h("Co zniknęło, a co zostało"),
            list(
              "Nie ma immediate contextu, który wykonuje wszystko od razu.",
              "Nie ma automatycznego zarządzania stanem między draw callami.",
              "Nie ma ukrytego tworzenia zasobów przez sterownik.",
              "Jest za to przewidywalność i niższy narzut na CPU."
            ),
            p("DirectX 12 ma sens, gdy CPU staje się wąskim gardłem albo potrzebujesz zaawansowanych technik: bindless, indirect, ray tracingu. Do prostego prototypu 11 nadal jest wygodniejsze."),
            h("Podstawowe obiekty"),
            list(
              "<strong>Device</strong> — fabryka zasobów i PSO.",
              "<strong>Command queue</strong> — kolejka pracy GPU.",
              "<strong>Command allocator</strong> — pamięć dla command listy.",
              "<strong>Command list</strong> — nagrany zestaw poleceń.",
              "<strong>Fence</strong> — synchronizacja CPU/GPU."
            ),
            tip("Myśl klatkami w locie", "Nie czekaj na GPU po każdej klatce. Przygotuj 2–3 komplety allocatorów i buforów, a fence pilnuje, którego kompletu możesz bezpiecznie użyć ponownie."),
            warn("W DirectX 12 nie ma magicznego „Bind wszystko”. Jeśli zapomnisz ustawić root signature, PSO albo deskryptora, dostaniesz błąd walidacji albo czarny ekran — bez domyślnych wartości."),
            exercise("Lista różnic", "Zapisz pięć rzeczy, które w 11 robił sterownik, a w 12 robisz Ty. Wróć do tej listy po każdym kolejnym kursie.", "Rozumiesz model jawny", "Znasz rolę fence", "Wiesz, kiedy 12 ma sens")
          ]),
          l("e1-02", "Device, queue i swap chain", 46, 60, "Minimalny start w D3D12: bez tego nie wykonasz ani jednego polecenia.", [
            lead("Start w DirectX 12 jest dłuższy niż w 11, ale każdy element ma jasny cel. Najpierw device i kolejka, potem swap chain i heap render targetów."),
            h("Device"),
            code("C++", "D3D12CreateDevice", `ComPtr<ID3D12Device> device;
#ifdef _DEBUG
ComPtr<ID3D12Debug> debug;
D3D12GetDebugInterface(IID_PPV_ARGS(&debug));
debug->EnableDebugLayer();
#endif

ThrowIfFailed(D3D12CreateDevice(
  nullptr, D3D_FEATURE_LEVEL_11_0,
  IID_PPV_ARGS(&device)));`),
            h("Command queue"),
            p("Kolejka przyjmuje command listy. Typ <code>DIRECT</code> obsługuje grafikę, compute i kopiowanie. Osobne kolejki COPY i COMPUTE pozwalają na równoległość, ale komplikują synchronizację."),
            code("C++", "kolejka", `D3D12_COMMAND_QUEUE_DESC qd = {};
qd.Type = D3D12_COMMAND_QUEUE_TYPE_DIRECT;
qd.Priority = D3D12_COMMAND_QUEUE_PRIORITY_NORMAL;
qd.Flags = D3D12_COMMAND_QUEUE_FLAG_NONE;

ComPtr<ID3D12CommandQueue> queue;
device->CreateCommandQueue(&qd, IID_PPV_ARGS(&queue));`),
            h("Swap chain"),
            p("Swap chain tworzysz przez DXGI factory. W DirectX 12 najczęściej używa się <code>DXGI_SWAP_EFFECT_FLIP_DISCARD</code> i 2–3 buforów. Potem tworzysz RTV w deskryptorowym heapie."),
            code("C++", "swap chain", `DXGI_SWAP_CHAIN_DESC1 scd = {};
scd.Width = width;
scd.Height = height;
scd.Format = DXGI_FORMAT_R8G8B8A8_UNORM;
scd.SampleDesc.Count = 1;
scd.BufferUsage = DXGI_USAGE_RENDER_TARGET_OUTPUT;
scd.BufferCount = 3;
scd.SwapEffect = DXGI_SWAP_EFFECT_FLIP_DISCARD;

ComPtr<IDXGISwapChain1> swap1;
factory->CreateSwapChainForHwnd(
  queue.Get(), hwnd, &scd, nullptr, nullptr, &swap1);
swap1.As(&swapChain);`),
            h("Fence"),
            p("Fence to licznik, który GPU podnosi po wykonaniu pracy. CPU czeka na wartość. To podstawa synchronizacji i ochrony przed nadpisaniem zasobów używanych przez GPU."),
            code("C++", "fence", `ComPtr<ID3D12Fence> fence;
device->CreateFence(0, D3D12_FENCE_FLAG_NONE, IID_PPV_ARGS(&fence));
HANDLE event = CreateEvent(nullptr, FALSE, FALSE, nullptr);

queue->Signal(fence.Get(), fenceValue);
if (fence->GetCompletedValue() < fenceValue) {
  fence->SetEventOnCompletion(fenceValue, event);
  WaitForSingleObject(event, INFINITE);
}`),
            tip("Nazwij obiekty", "Ustaw <code>SetName</code> na device, kolejce, teksturach i PSO. Debug layer i PIX pokażą wtedy konkretne nazwy zamiast adresów."),
            warn("Nie ustawiaj BufferCount = 2 i jednocześnie oczekuj płynności przy ciężkich klatkach. Trzy bufory dają GPU więcej czasu, zanim CPU zacznie nadpisywać obraz."),
            exercise("Szkielet D3D12", "Utwórz device, kolejkę, swap chain i fence. Wyczyść back buffer i zaprezentuj go. Uruchom z debug layer.", "Device i queue powstają", "Swap chain ma 3 bufory", "Present działa")
          ]),
          l("e1-03", "Command list, allocator i wykonanie", 48, 60, "Nagrywanie pracy i wysyłanie jej do GPU.", [
            lead("Command list to nagranie poleceń. Allocator to pamięć, w której nagranie żyje. Kolejka wykonuje zamkniętą listę. Bez fence'ów szybko nadpiszesz dane, których GPU jeszcze używa."),
            h("Trzy obiekty"),
            list(
              "<strong>Allocator</strong> — nie może być resetowany, gdy powiązana lista jest w użyciu.",
              "<strong>Command list</strong> — nagrywasz, zamykasz, wykonujesz.",
              "<strong>Queue</strong> — przyjmuje listy i synchronizuje przez fence."
            ),
            code("C++", "nagranie klatki", `allocator->Reset();
commandList->Reset(allocator.Get(), nullptr);

commandList->ResourceBarrier(1, &CD3DX12_RESOURCE_BARRIER::Transition(
  renderTarget.Get(),
  D3D12_RESOURCE_STATE_PRESENT,
  D3D12_RESOURCE_STATE_RENDER_TARGET));

const float clear[4] = { 0.05f, 0.07f, 0.10f, 1.0f };
commandList->ClearRenderTargetView(rtvHandle, clear, 0, nullptr);

commandList->ResourceBarrier(1, &CD3DX12_RESOURCE_BARRIER::Transition(
  renderTarget.Get(),
  D3D12_RESOURCE_STATE_RENDER_TARGET,
  D3D12_RESOURCE_STATE_PRESENT));

commandList->Close();
ID3D12CommandList* lists[] = { commandList.Get() };
queue->ExecuteCommandLists(1, lists);
swapChain->Present(1, 0);`),
            h("Frames in flight"),
            p("Zamiast jednego kompletu allocator/list/bufferów użyj tablicy o rozmiarze 2 lub 3. Po Present poczekaj na fence sprzed N klatek, zanim ruszysz ten sam slot. To pozwala CPU wyprzedzać GPU bez wyścigów."),
            code("C++", "ring buforów", `const UINT frameCount = 3;
UINT frameIndex = swapChain->GetCurrentBackBufferIndex();

// przed resetem slotu:
if (fence->GetCompletedValue() < fenceValues[frameIndex]) {
  fence->SetEventOnCompletion(fenceValues[frameIndex], event);
  WaitForSingleObject(event, INFINITE);
}

allocator[frameIndex]->Reset();
commandList->Reset(allocator[frameIndex].Get(), nullptr);`),
            h("Kolejność ma znaczenie"),
            p("Barrier przed renderem, clear, draw, barrier do PRESENT, Close, Execute, Present, Signal. Każdy krok ma swoje miejsce. Pomylona kolejność to albo błąd walidacji, albo migotanie."),
            tip("Zacznij od jednej klatki", "Zanim dodasz frames in flight, uruchom pojedynczą klatkę i Present. Dopiero potem rozbuduj o ring i fence. Mniej zmiennych naraz."),
            warn("Reset allocatora, gdy command listy nadal są w kolejce, to undefined behavior. Debug layer może tego nie wychwycić od razu, a obraz będzie losowo znikać."),
            exercise("Pętla D3D12", "Zbuduj pętlę z allocatorem, command listą i fence. Wyczyść ekran i zaprezentuj. Dodaj drugi slot i sprawdź, czy nie ma błędów.", "Lista się nagrywa", "Fence czeka poprawnie", "Brak wyścigów")
          ]),
          l("e1-04", "Bariery i stany zasobów", 44, 60, "Jawna synchronizacja dostępu do pamięci — najważniejszy nawyk w D3D12.", [
            lead("W DirectX 12 zasób ma stan. Zanim użyjesz go jako render target, musisz przejść z PRESENT lub COMMON. GPU nie zgadnie, co masz na myśli. Bariera to Twoja deklaracja."),
            h("Najczęstsze stany"),
            list(
              "<strong>COMMON</strong> — domyślny, elastyczny, ale nie zawsze najszybszy.",
              "<strong>RENDER_TARGET</strong> — zapis koloru.",
              "<strong>DEPTH_WRITE</strong> — zapis głębi.",
              "<strong>DEPTH_READ</strong> — odczyt głębi, np. w shaderze.",
              "<strong>PIXEL_SHADER_RESOURCE</strong> — tekstura czytana w PS.",
              "<strong>COPY_DEST</strong> / <strong>COPY_SOURCE</strong> — transfer.",
              "<strong>PRESENT</strong> — gotowe do prezentacji."
            ),
            h("Bariera przejścia"),
            code("C++", "ResourceBarrier", `D3D12_RESOURCE_BARRIER barrier = {};
barrier.Type = D3D12_RESOURCE_BARRIER_TYPE_TRANSITION;
barrier.Flags = D3D12_RESOURCE_BARRIER_FLAG_NONE;
barrier.Transition.pResource = texture.Get();
barrier.Transition.Subresource = D3D12_RESOURCE_BARRIER_ALL_SUBRESOURCES;
barrier.Transition.StateBefore = D3D12_RESOURCE_STATE_COPY_DEST;
barrier.Transition.StateAfter = D3D12_RESOURCE_STATE_PIXEL_SHADER_RESOURCE;

commandList->ResourceBarrier(1, &barrier);`),
            h("Bariery UAV i aliasingu"),
            p("Bariera UAV chroni dostęp do tego samego zasobu w różnych shaderach. Bariera aliasingu jest potrzebna, gdy dwa zasoby współdzielą tę samą pamięć. Nie używaj ich „na wszelki wypadek” — każda ma koszt."),
            code("C++", "UAV barrier", `D3D12_RESOURCE_BARRIER uav = {};
uav.Type = D3D12_RESOURCE_BARRIER_TYPE_UAV;
uav.UAV.pResource = texture.Get();
commandList->ResourceBarrier(1, &uav);`),
            tip("Rysuj stany w debugu", "Dodaj asercje, które sprawdzają oczekiwany stan przed użyciem zasobu. W większym projekcie to oszczędza dni szukania migoczących błędów."),
            warn("Bariera to nie flush i nie czekanie na GPU. To deklaracja zależności. Nie zastępuje fence'a i nie naprawia wyścigu między klatkami."),
            exercise("Ścieżka zasobu", "Prześledź cykl życia back buffera: PRESENT → RENDER_TARGET → PRESENT. Dodaj teksturę kopiowaną do SRV i ustaw wszystkie bariery.", "Stany są poprawne", "Brak błędów walidacji", "Obraz się nie migocze")
          ])
        ]
      }
    ],
    quiz: {
      title: "Quiz: DirectX 12 — podstawy",
      questions: [
        {
          q: "Czym jest command allocator w DirectX 12?",
          options: ["Kolejką GPU", "Pamięcią, w której przechowywane jest nagranie command listy", "Formatem tekstury", "Rodzajem shadera"],
          answer: 1,
          explain: "Allocator dostarcza pamięć dla command listy i nie może być resetowany, gdy lista jest w użyciu."
        },
        {
          q: "Do czego służy fence?",
          options: ["Do kompilacji HLSL", "Do synchronizacji CPU i GPU", "Do filtrowania tekstur", "Do tworzenia okna"],
          answer: 1,
          explain: "Fence to licznik ukończenia pracy, na który CPU może poczekać."
        },
        {
          q: "Co robi bariera przejścia zasobu?",
          options: ["Zmienia rozdzielczość", "Deklaruje zmianę stanu zasobu przed użyciem", "Kopiuje teksturę", "Tworzy PSO"],
          answer: 1,
          explain: "Bariera mówi GPU, w jakim stanie zasób będzie używany, np. z PRESENT na RENDER_TARGET."
        },
        {
          q: "Po co stosuje się frames in flight?",
          options: ["Aby zwiększyć rozdzielczość", "Aby CPU mógł przygotować kolejne klatki, gdy GPU pracuje", "Aby wyłączyć vsync", "Aby zredukować liczbę shaderów"],
          answer: 1,
          explain: "Kilka kompletów zasobów pozwala nakładać pracę CPU i GPU bez nadpisywania danych w użyciu."
        }
      ]
    }
  });
})();
