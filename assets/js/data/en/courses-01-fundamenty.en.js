/* VERTEX — English course: DirectX foundations (dx11) */
window.WIZJA_LANG = "en";
(function () {
  const { p, h, lead, list, steps, tip, warn, note, keys, quote, code, exercise, l, c } = window.VD;

  c({
    id: "fundamenty",
    title: "DirectX foundations",
    subtitle: "How the GPU thinks, how the pipeline works and where to start in Visual Studio.",
    level: "Basics",
    hours: 3,
    palette: ["#34d399","#0ea5e9"],
    motif: "pipeline",
    icon: "compass",
    description: "Before you write your first line of rendering code, you need to understand what the GPU actually does. This course introduces the concepts of API, driver, pipeline, device, swap chain and resource discipline.",
    outcomes: [
      "You understand the difference between DirectX, driver and engine.",
      "You know what device, context and swap chain are.",
      "You configure the project in Visual Studio and read the HRESULT errors."
    ],
    modules: [
        {
          title: "Mental model",
          lessons: [
          l("d1-01", "What is DirectX and how does the GPU think?", 32, 60, "DirectX is the negotiation layer between your code, driver, and hardware.", [
            lead("DirectX does not draw the image for you. It gives you a set of commands that the GPU executes asynchronously, and you are responsible for ensuring that the data and states are in the right place at the right time."),
            p("The biggest mistake beginners make is treating DirectX like a game engine. It's a low-level API. There are no scenes, cameras or footage. There is a graphics device, a work queue, and resources. You build the rest yourself or use a ready-made framework."),
            h("Three layers you need to separate"),
            list(
              "<strong>Application</strong> — Your C++ code: you decide what to draw and when.",
              "<strong>API and driver</strong> — DirectX translates commands into the language of a specific GPU.",
              "<strong>Hardware</strong> — Thousands of cores executing shaders in parallel."
            ),
            p("The GPU is optimized for massive parallelism. The vertex shader runs for each vertex, the pixel shader runs for each fragment. You don't write a loop — you write a program that the GPU will run hundreds of thousands of times."),
            h("Graphics pipeline at a glance"),
            steps(
              "Input Assembler reads the vertex and index buffers.",
              "Vertex Shader transforms positions into clipping space.",
              "Rasterizer converts triangles into screen fragments.",
              "Pixel Shader counts the color of each fragment.",
              "Output Merger combines the output with the color and depth buffers."
            ),
            tip("Think in terms of data", "Instead of \"draw the model\", think: \"bind the buffer, set the format, call draw\". The GPU doesn't know the concept of a model — it knows resources and commands."),
            warn("DirectX 11 and 12 are two different worlds. In 11 the driver does a lot for you. In 12 you manage memory, barriers and synchronization explicitly. This course starts from 11 precisely because it shows the pipeline without this complexity."),
            exercise("Concept map", "Write down the three layers and five stages of the pipeline in your notes. Don't copy — describe them in your own words, as if you were explaining to a friend.", "You are exchanging application/API/hardware layers", "You describe the stages of the pipeline", "You know what a shader is")
          ]),
          l("d1-02", "Visual Studio, Windows SDK and first project", 38, 60, "Configuration that saves hours: linker, debug layer and shader compilation.", [
            lead("DirectX is part of Windows. You don't install \"DirectX SDK\". You need Visual Studio, Windows SDK and proper linking of system libraries."),
            h("What to install"),
            list(
              "Visual Studio 2022 with <strong>Desktop development with C++</strong> workload.",
              "Windows 10/11 SDK — Provides DirectX headers and libraries.",
              "Optional PIX for Windows for frame analysis.",
              "Optional RenderDoc for resource preview and draw calls."
            ),
            p("In a new C++ project (Console App or Empty Project), add <code>d3d11.lib</code>, <code>dxgi.lib</code> and <code>d3dcompiler.lib</code> to the linker. The headers are <code>&lt;d3d11.h&gt;</code>, <code>&lt;dxgi.h&gt;</code> and <code>&lt;d3dcompiler.h&gt;</code>."),
            code("C++", "linker — additional dependencies", `// Project Properties → Linker → Input → Additional Dependencies
d3d11.lib
dxgi.lib
d3dcompiler.lib

// or in code:
#pragma comment(lib, "d3d11.lib")
#pragma comment(lib, "dxgi.lib")
#pragma comment(lib, "d3dcompiler.lib")`),
            h("Debug Layer is your best friend"),
            p("Enable the debug layer before writing the first draw call. It reports incompatible formats, resource leaks, and erroneous states — often before you see a black screen."),
            code("C++", "creating device with debug layer", `UINT flags = 0;
#ifdef _DEBUG
flags |= D3D11_CREATE_DEVICE_DEBUG;
#endif

D3D11CreateDevice(
  nullptr, D3D_DRIVER_TYPE_HARDWARE, nullptr, flags,
  nullptr, 0, D3D11_SDK_VERSION,
  &device, nullptr, &context);`),
            keys(
              ["F5", "Run with debugger"],
              ["Ctrl+Shift+B", "Build the project"],
              ["Ctrl+Alt+E", "Exceptions window"],
              ["Ctrl+Alt+W", "Watch — check variables"]
            ),
            tip("Start from the console, not the window", "You can do the first device and swap chain tests in the console. Only then add Win32 and the message loop. Fewer things at once means finding the error faster."),
            warn("Do not mix DirectX SDK with Windows SDK. The old DirectX SDK is outdated and conflicts with the new headers. All you need is Windows SDK."),
            exercise("Starter project", "Create an empty C++ project, add linking and try to create a device with the debug layer. Run in Visual Studio and check for errors in Output.", "The project is compiling", "Device is being created", "Debug layer does not report errors")
          ]),
          l("d1-03", "Device, context and swap chain", 42, 60, "Three objects that connect your code to the window and screen.", [
            lead("Device is a resource factory. Context is a command tape. Swap chain is a mechanism for presenting an image in a window. Without understanding these three, each next step will be magical."),
            h("Device and immediate context"),
            p("<strong>Device</strong> creates textures, buffers, shaders and states. <strong>Immediate context</strong> executes commands and binds resources. In DirectX 11 you have one main context, so the order of calls matters."),
            code("C++", "device, context and swap chain", `DXGI_SWAP_CHAIN_DESC scd = {};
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
            h("Back buffer and render target view"),
            p("Swap chain has a back buffer. To render to it, you create a <strong>Render Target View</strong>. This is a \"handle\" that tells output merger where to save the color."),
            code("C++", "RTV from back buffer", `ID3D11Texture2D* backBuffer = nullptr;
swapChain->GetBuffer(0, __uuidof(ID3D11Texture2D), (void**)&backBuffer);
device->CreateRenderTargetView(backBuffer, nullptr, &rtv);
backBuffer->Release();

context->OMSetRenderTargets(1, &rtv, nullptr);`),
            p("The frame has a simple rhythm: clear target, set viewport, draw scene, present buffer. Present replaces buffers and waits according to the synchronization mode."),
            code("C++", "frame loop", `float clear[4] = { 0.05f, 0.07f, 0.10f, 1.0f };
context->ClearRenderTargetView(rtv, clear);
// ... draw calls ...
swapChain->Present(1, 0); // vsync`),
            tip("Vsync is not a detail", "Present(1, 0) synchronizes with refresh. Present(0, 0) gives the maximum number of frames, but may cause tearing. Use vsync to learn and measure frame time."),
            warn("Always free back buffer after GetBuffer. Forgotten Release is a leak that the debug layer will show as a live COM object."),
            exercise("Empty window", "Run the Win32 application with device and swap chain. Clear the screen with color and invoke Present. Change the color and see if the reaction is immediate.", "The window opens", "The background has the selected color", "Present works without errors")
          ]),
          l("d1-04", "HRESULT, COM and resource discipline", 34, 60, "Why almost every DirectX function returns an error code and what to do about it.", [
            lead("DirectX does not throw exceptions. Returns HRESULT. If you ignore it, the error will appear much later — as a black screen or crashes on shutdown."),
            h("HRESULT in practice"),
            p("<code>S_OK</code> indicates success. <code>FAILED(hr)</code> says something went wrong. For diagnosis, use <code>_com_error</code> or the <code>DXGetErrorString</code> function. In production code, add a macro that logs the file and line."),
            code("C++", "checking the result", `template <class T>
inline void ThrowIfFailed(HRESULT hr, T* result) {
  if (FAILED(hr)) {
    // logger here, __FILE__, __LINE__, hr
    throw std::runtime_error("DirectX call failed");
  }
}

ThrowIfFailed(device->CreateBuffer(&desc, nullptr, &buffer), buffer);`),
            h("COM and ComPtr"),
            p("DirectX resources are COM objects with a reference counter. Manual <code>Release()</code> is error-prone. Use <code>Microsoft::WRL::ComPtr</code> — releases automatically and clearly transfers ownership."),
            code("C++", "ComPtr", `#include <wrl/client.h>
using Microsoft::WRL::ComPtr;

ComPtr<ID3D11Device> device;
ComPtr<ID3D11DeviceContext> context;
ComPtr<IDXGISwapChain> swapChain;

// GetAddressOf() only if the API is to store a pointer
ThrowIfFailed(D3D11CreateDevice(
  nullptr, D3D_DRIVER_TYPE_HARDWARE, nullptr, flags,
  nullptr, 0, D3D11_SDK_VERSION,
  device.GetAddressOf(), nullptr, context.GetAddressOf()));`),
            h("Release order"),
            p("Unload in the reverse order of creation: views and buffers first, then devices. Context and swap chain also before device. If the debug layer reports leaks, check that you don't keep references in containers."),
            tip("Log every FAILED", "Even in the prototype. One HRESULT message saves half an hour of guessing whether the problem is shader, format, or state."),
            warn("Don't use GoTo to failure as your only strategy. In modern C++, RAII and exceptions are safer, and when debugging you will stop at the error point anyway."),
            exercise("Resource audit", "Add ComPtr to all resources in your prototype and the HRESULT logging macro. Run from debug layer and check Output on shutdown.", "No manual Release", "Errors are logged", "No leaks when closed")
          ])
          ]
        }
    ],
    quiz: {
      title: "Quiz: DirectX Fundamentals",
      questions: [
        {
          q: "What is immediate context responsible for in DirectX 11?",
          options: ["Creates a system window", "Executes commands and binds resources", "Compresses textures to DDS", "Manages the Windows license"],
          answer: 1,
          explain: "Device creates resources, and immediate context executes rendering commands and sets state."
        },
        {
          q: "What do most DirectX functions return instead of an exception?",
          options: ["bool", "HRESULT", "std::error_code", "nullptr"],
          answer: 1,
          explain: "HRESULT is the result code. You check success with SUCCEEDED, error with FAILED."
        },
        {
          q: "What is swap chain used for?",
          options: ["For shader compilation", "To present the rendered image in a window", "For writing .obj files", "For stack allocation"],
          answer: 1,
          explain: "Swap chain stores buffers and swaps them with Present, showing the image in the window."
        },
        {
          q: "Why use ComPtr?",
          options: ["Speeds up the GPU", "Automatically manages the COM reference counter", "Replaces shaders", "Enables ray tracing"],
          answer: 1,
          explain: "ComPtr releases the object at the appropriate moment and protects against leaks and double release."
        }
      ]
    }
  });
})();
