/* VERTEX — kurs 01: Fundamenty DirectX (DirectX 11) */
(function () {
  const { p, h, lead, list, steps, tip, warn, note, keys, quote, code, exercise, l, c } = window.VD;

  c({
    id: "fundamenty",
    title: "Fundamenty DirectX",
    subtitle: "Jak myśli GPU, jak działa pipeline i od czego zacząć w Visual Studio.",
    level: "Podstawy",
    hours: 3,
    palette: ["#34d399", "#0ea5e9"],
    motif: "pipeline",
    icon: "compass",
    description: "Zanim napiszesz pierwszą linię kodu renderującego, musisz zrozumieć, co naprawdę robi GPU. Ten kurs porządkuje pojęcia: API, sterownik, pipeline, device, swap chain i dyscyplina zasobów.",
    outcomes: [
      "Rozumiesz różnicę między DirectX, sterownikiem i silnikiem.",
      "Wiesz, czym są device, context i swap chain.",
      "Konfigurujesz projekt w Visual Studio i czytasz błędy HRESULT."
    ],
    modules: [
      {
        title: "Model mentalny",
        lessons: [
          l("d1-01", "Czym jest DirectX i jak myśli GPU", 32, 60, "DirectX to warstwa negocjacji między Twoim kodem, sterownikiem i sprzętem.", [
            lead("DirectX nie rysuje obrazu za Ciebie. Daje Ci zestaw poleceń, które GPU wykonuje asynchronicznie, a Ty odpowiadasz za to, żeby dane i stany były w odpowiednim miejscu w odpowiednim czasie."),
            p("Największy błąd początkujących to traktowanie DirectX jak silnika gry. To niskopoziomowe API. Nie ma scen, kamer ani materiałów. Jest urządzenie graficzne, kolejka pracy i zasoby. Resztę budujesz sam albo bierzesz gotowy framework."),
            h("Trzy warstwy, które musisz rozdzielać"),
            list(
              "<strong>Aplikacja</strong> — Twój kod w C++: decydujesz, co i kiedy narysować.",
              "<strong>API i sterownik</strong> — DirectX tłumaczy polecenia na język konkretnego GPU.",
              "<strong>Sprzęt</strong> — tysiące rdzeni wykonujących shadery równolegle."
            ),
            p("GPU jest zoptymalizowane pod masowy paralelizm. Vertex shader uruchamia się dla każdego wierzchołka, pixel shader dla każdego fragmentu. Nie piszesz pętli — piszesz program, który GPU uruchomi setki tysięcy razy."),
            h("Pipeline graficzny w skrócie"),
            steps(
              "Input Assembler czyta bufory wierzchołków i indeksów.",
              "Vertex Shader przekształca pozycje do przestrzeni przycinania.",
              "Rasterizer zamienia trójkąty na fragmenty ekranu.",
              "Pixel Shader liczy kolor każdego fragmentu.",
              "Output Merger łączy wynik z buforami koloru i głębi."
            ),
            tip("Myśl kategoriami danych", "Zamiast „narysuj model” myśl: „zbinduj bufor, ustaw format, wywołaj draw”. GPU nie zna pojęcia modelu — zna zasoby i polecenia."),
            warn("DirectX 11 i 12 to dwa różne światy. W 11 sterownik dużo robi za Ciebie. W 12 zarządzasz pamięcią, barierami i synchronizacją jawnie. Ten kurs zaczyna od 11 właśnie dlatego, że pokazuje pipeline bez tej złożoności."),
            exercise("Mapa pojęć", "Zapisz w notatkach trzy warstwy i pięć etapów pipeline'u. Nie kopiuj — opisz je własnymi słowami, tak jakbyś tłumaczył koledze.", "Wymieniasz warstwy aplikacja/API/sprzęt", "Opisujesz etapy pipeline'u", "Wiesz, czym jest shader")
          ]),
          l("d1-02", "Visual Studio, Windows SDK i pierwszy projekt", 38, 60, "Konfiguracja, która oszczędza godziny: linker, debug layer i kompilacja shaderów.", [
            lead("DirectX jest częścią Windows. Nie instalujesz „DirectX SDK”. Potrzebujesz Visual Studio, Windows SDK i poprawnego linkowania bibliotek systemowych."),
            h("Co zainstalować"),
            list(
              "Visual Studio 2022 z workloadem <strong>Desktop development with C++</strong>.",
              "Windows 10/11 SDK — daje nagłówki i biblioteki DirectX.",
              "Opcjonalnie PIX for Windows do analizy klatek.",
              "Opcjonalnie RenderDoc do podglądu zasobów i draw calli."
            ),
            p("W nowym projekcie C++ (Console App lub Empty Project) dodaj do linkera <code>d3d11.lib</code>, <code>dxgi.lib</code> i <code>d3dcompiler.lib</code>. Nagłówki to <code>&lt;d3d11.h&gt;</code>, <code>&lt;dxgi.h&gt;</code> i <code>&lt;d3dcompiler.h&gt;</code>."),
            code("C++", "linker — dodatkowe zależności", `// Project Properties → Linker → Input → Additional Dependencies
d3d11.lib
dxgi.lib
d3dcompiler.lib

// albo w kodzie:
#pragma comment(lib, "d3d11.lib")
#pragma comment(lib, "dxgi.lib")
#pragma comment(lib, "d3dcompiler.lib")`),
            h("Debug Layer to Twój najlepszy przyjaciel"),
            p("Włącz warstwę debugowania, zanim napiszesz pierwszy draw call. Zgłasza niezgodne formaty, wycieki zasobów i błędne stany — często zanim zobaczysz czarny ekran."),
            code("C++", "tworzenie device z debug layer", `UINT flags = 0;
#ifdef _DEBUG
flags |= D3D11_CREATE_DEVICE_DEBUG;
#endif

D3D11CreateDevice(
  nullptr, D3D_DRIVER_TYPE_HARDWARE, nullptr, flags,
  nullptr, 0, D3D11_SDK_VERSION,
  &device, nullptr, &context);`),
            keys(
              ["F5", "Uruchom z debuggerem"],
              ["Ctrl+Shift+B", "Zbuduj projekt"],
              ["Ctrl+Alt+E", "Okno wyjątków"],
              ["Ctrl+Alt+W", "Watch — podejrzyj zmienne"]
            ),
            tip("Zacznij od konsoli, nie od okna", "Pierwsze testy device i swap chainu możesz zrobić w konsoli. Dopiero potem dodaj Win32 i pętlę komunikatów. Mniej rzeczy naraz znaczy szybsze znalezienie błędu."),
            warn("Nie mieszaj DirectX SDK z Windows SDK. Stary DirectX SDK jest przestarzały i konfliktuje z nowymi nagłówkami. Wystarczy Windows SDK."),
            exercise("Projekt startowy", "Utwórz pusty projekt C++, dodaj linkowanie i spróbuj utworzyć device z debug layer. Uruchom w Visual Studio i sprawdź, czy nie ma błędów w Output.", "Projekt się kompiluje", "Device powstaje", "Debug layer nie zgłasza błędów")
          ]),
          l("d1-03", "Device, context i swap chain", 42, 60, "Trzy obiekty, które łączą Twój kod z oknem i ekranem.", [
            lead("Device to fabryka zasobów. Context to taśma poleceń. Swap chain to mechanizm prezentacji obrazu w oknie. Bez zrozumienia tej trójki każdy kolejny krok będzie magiczny."),
            h("Device i immediate context"),
            p("<strong>Device</strong> tworzy tekstury, bufory, shadery i stany. <strong>Immediate context</strong> wykonuje polecenia i binduje zasoby. W DirectX 11 masz jeden główny context, więc kolejność wywołań ma znaczenie."),
            code("C++", "device, context i swap chain", `DXGI_SWAP_CHAIN_DESC scd = {};
scd.BufferCount = 2;
scd.BufferDesc.Format = DXGI_FORMAT_R8G8B8A8_UNORM;
scd.BufferDesc.Width = width;
scd.BufferDesc.Height = height;
scd.BufferUsage = DXGI_USAGE_RENDER_TARGET_OUTPUT;
scd.OutputWindow = hwnd;
scd.SampleDesc.Count = 1;
scd.Windowed = TRUE;
scd.SwapEffect = DXGI_SWAP_EFFECT_FLIP_DISCARD;

D3D11CreateDeviceAndSwapChain(
  nullptr, D3D_DRIVER_TYPE_HARDWARE, nullptr, flags,
  nullptr, 0, D3D11_SDK_VERSION,
  &scd, &swapChain, &device, nullptr, &context);`),
            h("Back buffer i render target view"),
            p("Swap chain posiada bufor tylny. Żeby renderować do niego, tworzysz <strong>Render Target View</strong>. To „uchwyt” mówiący output mergerowi, gdzie zapisać kolor."),
            code("C++", "RTV z back bufferu", `ID3D11Texture2D* backBuffer = nullptr;
swapChain->GetBuffer(0, __uuidof(ID3D11Texture2D), (void**)&backBuffer);
device->CreateRenderTargetView(backBuffer, nullptr, &rtv);
backBuffer->Release();

context->OMSetRenderTargets(1, &rtv, nullptr);`),
            p("Klatka ma prosty rytm: wyczyść cel, ustaw viewport, narysuj scenę, zaprezentuj bufor. Present podmienia bufory i czeka zgodnie z trybem synchronizacji."),
            code("C++", "pętla klatki", `float clear[4] = { 0.05f, 0.07f, 0.10f, 1.0f };
context->ClearRenderTargetView(rtv, clear);
// ... draw calls ...
swapChain->Present(1, 0); // vsync`),
            tip("Vsync to nie detal", "Present(1, 0) synchronizuje z odświeżaniem. Present(0, 0) daje maksymalną liczbę klatek, ale może powodować tearing. Do nauki używaj vsync i mierz czas klatki."),
            warn("Zawsze zwalniaj back buffer po GetBuffer. Zapomniany Release to wyciek, który debug layer pokaże jako żywy obiekt COM."),
            exercise("Puste okno", "Uruchom aplikację Win32 z device i swap chainem. Wyczyść ekran kolorem i wywołaj Present. Zmień kolor i sprawdź, czy reakcja jest natychmiastowa.", "Okno się otwiera", "Tło ma wybrany kolor", "Present działa bez błędów")
          ]),
          l("d1-04", "HRESULT, COM i dyscyplina zasobów", 34, 60, "Dlaczego prawie każda funkcja DirectX zwraca kod błędu i co z nim zrobić.", [
            lead("DirectX nie rzuca wyjątków. Zwraca HRESULT. Jeśli go ignorujesz, błąd pojawi się znacznie później — jako czarny ekran albo crashe przy zamykaniu."),
            h("HRESULT w praktyce"),
            p("<code>S_OK</code> oznacza sukces. <code>FAILED(hr)</code> mówi, że coś poszło nie tak. Do diagnozy użyj <code>_com_error</code> albo funkcji <code>DXGetErrorString</code>. W kodzie produkcyjnym dodaj makro, które loguje plik i linię."),
            code("C++", "sprawdzanie wyniku", `template <class T>
inline void ThrowIfFailed(HRESULT hr, T* result) {
  if (FAILED(hr)) {
    // tutaj logger, __FILE__, __LINE__, hr
    throw std::runtime_error("DirectX call failed");
  }
}

ThrowIfFailed(device->CreateBuffer(&desc, nullptr, &buffer), buffer);`),
            h("COM i ComPtr"),
            p("Zasoby DirectX to obiekty COM z licznikiem referencji. Ręczne <code>Release()</code> jest podatne na błędy. Używaj <code>Microsoft::WRL::ComPtr</code> — zwalnia automatycznie i czytelnie przekazuje własność."),
            code("C++", "ComPtr", `#include <wrl/client.h>
using Microsoft::WRL::ComPtr;

ComPtr<ID3D11Device> device;
ComPtr<ID3D11DeviceContext> context;
ComPtr<IDXGISwapChain> swapChain;

// GetAddressOf() tylko wtedy, gdy API ma zapisać wskaźnik
ThrowIfFailed(D3D11CreateDevice(
  nullptr, D3D_DRIVER_TYPE_HARDWARE, nullptr, flags,
  nullptr, 0, D3D11_SDK_VERSION,
  device.GetAddressOf(), nullptr, context.GetAddressOf()));`),
            h("Kolejność zwalniania"),
            p("Zwalniaj w odwrotnej kolejności do tworzenia: najpierw widoki i bufory, potem device. Context i swap chain również przed device. Jeśli debug layer zgłasza wycieki, sprawdź, czy nie trzymasz referencji w kontenerach."),
            tip("Loguj każdy FAILED", "Nawet w prototypie. Jeden komunikat z kodem HRESULT oszczędza pół godziny zgadywania, czy problem jest w shaderze, formacie czy stanie."),
            warn("Nie używaj GoTo na porażkę jako jedynej strategii. W nowoczesnym C++ RAII i wyjątki są bezpieczniejsze, a przy debugowaniu i tak zatrzymasz się w miejscu błędu."),
            exercise("Audyt zasobów", "Dodaj ComPtr do wszystkich zasobów w swoim prototypie i makro logujące HRESULT. Uruchom z debug layer i sprawdź Output przy zamknięciu.", "Brak ręcznych Release", "Błędy są logowane", "Brak wycieków przy zamknięciu")
          ])
        ]
      }
    ],
    quiz: {
      title: "Quiz: fundamenty DirectX",
      questions: [
        {
          q: "Za co odpowiada immediate context w DirectX 11?",
          options: ["Tworzy okno systemowe", "Wykonuje polecenia i binduje zasoby", "Kompresuje tekstury do DDS", "Zarządza licencją Windows"],
          answer: 1,
          explain: "Device tworzy zasoby, a immediate context wykonuje polecenia renderowania i ustawia stan."
        },
        {
          q: "Co zwraca większość funkcji DirectX zamiast wyjątku?",
          options: ["bool", "HRESULT", "std::error_code", "nullptr"],
          answer: 1,
          explain: "HRESULT to kod wyniku. Sukces sprawdzasz przez SUCCEEDED, błąd przez FAILED."
        },
        {
          q: "Do czego służy swap chain?",
          options: ["Do kompilacji shaderów", "Do prezentacji wyrenderowanego obrazu w oknie", "Do zapisu plików .obj", "Do alokacji stosu"],
          answer: 1,
          explain: "Swap chain przechowuje bufory i podmienia je przy Present, pokazując obraz w oknie."
        },
        {
          q: "Dlaczego warto używać ComPtr?",
          options: ["Przyspiesza GPU", "Automatycznie zarządza licznikiem referencji COM", "Zastępuje shadery", "Włącza ray tracing"],
          answer: 1,
          explain: "ComPtr zwalnia obiekt w odpowiednim momencie i chroni przed wyciekami oraz podwójnym Release."
        }
      ]
    }
  });
})();
