/* VERTEX — English course: DirectX 12 — Basics (dx12) */
window.WIZJA_LANG = "en";
(function () {
  const { p, h, lead, list, steps, tip, warn, note, keys, quote, code, exercise, l, c } = window.VD;

  c({
    id: "d3d12-podstawy",
    title: "DirectX 12 — Basics",
    subtitle: "Explicit device, queues, command lists and frame synchronization.",
    level: "Intermediate",
    hours: 4,
    palette: ["#3b82f6","#8b5cf6"],
    motif: "command",
    icon: "grid",
    description: "DirectX 12 gives you back the control that the 11 driver had. This course introduces the explicit model: queues, allocators, command lists, fences and barriers — without shortcuts that hurt later.",
    outcomes: [
      "You understand the explicit model and frames in flight.",
      "You create device, queue, swap chain and fence.",
      "You record and execute command lists and set up barriers."
    ],
    modules: [
        {
          title: "New work model",
          lessons: [
          l("e1-01", "Why DirectX 12 is different", 40, 60, "More control means more responsibility – and more places to go wrong.", [
            lead("In DirectX 11, the driver analyzed your calls and arranged them to work optimally. In 12 you do it yourself. You record command lists, manage memory and explicitly switch resource states."),
            h("What's gone and what's left"),
            list(
              "There is no immediate context that does everything at once.",
              "There is no automatic state management between draw calls.",
              "There is no hidden resource creation by the driver.",
              "However, there is predictability and lower CPU overhead."
            ),
            p("DirectX 12 makes sense when the CPU becomes a bottleneck or you need advanced techniques: bindless, indirect, ray tracing. For a simple prototype 11 is still more convenient."),
            h("Basic objects"),
            list(
              "<strong>Device</strong> — Resource Factory and PSO.",
              "<strong>Command queue</strong> — GPU work queue.",
              "<strong>Command allocator</strong> — memory for the command list.",
              "<strong>Command list</strong> — a recorded set of commands.",
              "<strong>Fence</strong> — CPU/GPU synchronization."
            ),
            tip("Think in frames on the fly", "Don't wait for the GPU after every frame. Prepare 2-3 sets of allocators and buffers, and fence keeps track of which set you can safely reuse."),
            warn("There is no magic \"Bind All\" in DirectX 12. If you forget to set the root signature, PSO or descriptor, you will get a validation error or a black screen — with no default values."),
            exercise("List of differences", "Write down five things that the driver did in 11 and you do in 12. Return to this list after each subsequent course.", "You understand the explicit model", "You know the role of fence", "You know when 12 makes sense")
          ]),
          l("e1-02", "Device, queue and swap chain", 46, 60, "Minimal start in D3D12: without it you won't be able to execute a single command.", [
            lead("Startup in DirectX 12 is longer than in 11, but each element has a clear purpose. First device and queue, then swap chain and heap render targets."),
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
            p("The queue accepts command lists. The <code>DIRECT</code> type supports graphics, compute and copying. Separate COPY and COMPUTE queues allow for parallelism, but complicate synchronization."),
            code("C++", "queue", `D3D12_COMMAND_QUEUE_DESC qd = {};
qd.Type = D3D12_COMMAND_QUEUE_TYPE_DIRECT;
qd.Priority = D3D12_COMMAND_QUEUE_PRIORITY_NORMAL;
qd.Flags = D3D12_COMMAND_QUEUE_FLAG_NONE;

ComPtr<ID3D12CommandQueue> queue;
device->CreateCommandQueue(&qd, IID_PPV_ARGS(&queue));`),
            h("Swap chain"),
            p("You create the swap chain via DXGI factory. DirectX 12 most often uses <code>DXGI_SWAP_EFFECT_FLIP_DISCARD</code> and 2-3 buffers. Then you create RTV in the descriptor heap."),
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
            p("Fence is a counter that the GPU raises when work is done. The CPU is waiting for a value. This is the basis for synchronization and protection against overwriting resources used by the GPU."),
            code("C++", "fence", `ComPtr<ID3D12Fence> fence;
device->CreateFence(0, D3D12_FENCE_FLAG_NONE, IID_PPV_ARGS(&fence));
HANDLE event = CreateEvent(nullptr, FALSE, FALSE, nullptr);

queue->Signal(fence.Get(), fenceValue);
if (fence->GetCompletedValue() < fenceValue) {
  fence->SetEventOnCompletion(fenceValue, event);
  WaitForSingleObject(event, INFINITE);
}`),
            tip("Name the objects", "Set <code>SetName</code> on device, queue, textures and PSO. Debug layer and PIX will then show specific names instead of addresses."),
            warn("Don't set BufferCount = 2 and expect smoothness at heavy frames. Three buffers give the GPU more time before the CPU starts overwriting the image."),
            exercise("D3D12 skeleton", "Create device, queue, swap chain and fence. Clear the back buffer and present it. Run from the debug layer.", "Device and queue are created", "Swap chain has 3 buffers", "Present works")
          ]),
          l("e1-03", "Command list, allocator and execution", 48, 60, "Recording work and sending it to the GPU.", [
            lead("Command list is a recording of commands. The Allocator is the memory in which the recording lives. The queue executes a closed list. Without fences, you will quickly overwrite data that the GPU is still using."),
            h("Three objects"),
            list(
              "<strong>Allocator</strong> — Cannot be reset while the associated list is in use.",
              "<strong>Command list</strong> — record, close, execute.",
              "<strong>Queue</strong> — accepts lists and synchronizes via fence."
            ),
            code("C++", "recording a frame", `allocator->Reset();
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
            p("Instead of one set of allocator/list/buffers, use an array of size 2 or 3. After Present, wait for a fence from N frames before moving the same slot. This allows the CPU to overtake the GPU without racing."),
            code("C++", "buffer ring", `const UINT frameCount = 3;
UINT frameIndex = swapChain->GetCurrentBackBufferIndex();

// before resetting the slot:
if (fence->GetCompletedValue() < fenceValues[frameIndex]) {
  fence->SetEventOnCompletion(fenceValues[frameIndex], event);
  WaitForSingleObject(event, INFINITE);
}

allocator[frameIndex]->Reset();
commandList->Reset(allocator[frameIndex].Get(), nullptr);`),
            h("The order matters"),
            p("Barrier before render, clear, draw, barrier to PRESENT, Close, Execute, Present, Signal. Every step has its place. A confused order is either a validation error or flickering."),
            tip("Start with one frame", "Before adding frames in flight, run a single frame and Present. Only then expand it with a ring and fence. Fewer variables at once."),
            warn("Resetting allocator while command lists are still queued is undefined behavior. The debug layer may not catch this right away and the image will randomly disappear."),
            exercise("D3D12 loop", "Build a loop with allocator, command list and fence. Clear your screen and present. Add a second slot and check for errors.", "The list is being recorded", "Fence checks correctly", "No racing")
          ]),
          l("e1-04", "Barriers and resource states", 44, 60, "Explicit memory access synchronization — the most important habit in D3D12.", [
            lead("In DirectX 12, the resource has a state. Before you use it as a render target, you need to switch from PRESENT or COMMON. The GPU won't guess what you mean. The barrier is your declaration."),
            h("Most common conditions"),
            list(
              "<strong>COMMON</strong> — Default, flexible, but not always the fastest.",
              "<strong>RENDER_TARGET</strong> — color save.",
              "<strong>DEPTH_WRITE</strong> — depth recording.",
              "<strong>DEPTH_READ</strong> — depth reading, e.g. in a shader.",
              "<strong>PIXEL_SHADER_RESOURCE</strong> — texture read in PS.",
              "<strong>COPY_DEST</strong> / <strong>COPY_SOURCE</strong> — transfer.",
              "<strong>PRESENT</strong> — ready for presentation."
            ),
            h("Passage barrier"),
            code("C++", "ResourceBarrier", `D3D12_RESOURCE_BARRIER barrier = {};
barrier.Type = D3D12_RESOURCE_BARRIER_TYPE_TRANSITION;
barrier.Flags = D3D12_RESOURCE_BARRIER_FLAG_NONE;
barrier.Transition.pResource = texture.Get();
barrier.Transition.Subresource = D3D12_RESOURCE_BARRIER_ALL_SUBRESOURCES;
barrier.Transition.StateBefore = D3D12_RESOURCE_STATE_COPY_DEST;
barrier.Transition.StateAfter = D3D12_RESOURCE_STATE_PIXEL_SHADER_RESOURCE;

commandList->ResourceBarrier(1, &barrier);`),
            h("UAV and aliasing barriers"),
            p("UAV barrier protects access to the same resource in different shaders. An aliasing barrier is needed when two resources share the same memory. Don't use them \"just in case\" — each has a cost."),
            code("C++", "UAV barrier", `D3D12_RESOURCE_BARRIER uav = {};
uav.Type = D3D12_RESOURCE_BARRIER_TYPE_UAV;
uav.UAV.pResource = texture.Get();
commandList->ResourceBarrier(1, &uav);`),
            tip("Draw states in debug", "Add assertions that check the expected state before using the resource. In a larger project, this saves days of searching for flickering bugs."),
            warn("The barrier is not flushing and not waiting for the GPU. This is a dependency declaration. It does not replace fence and does not fix race between frames."),
            exercise("Resource path", "Follow the life cycle of the back buffer: PRESENT → RENDER_TARGET → PRESENT. Add a texture copied to SRV and set all barriers.", "The states are correct", "No validation errors", "The image does not flicker")
          ])
          ]
        }
    ],
    quiz: {
      title: "Quiz: DirectX 12 Basics",
      questions: [
        {
          q: "What is command allocator in DirectX 12?",
          options: ["GPU queue", "The memory where the command list recording is stored", "Texture format", "A kind of shader"],
          answer: 1,
          explain: "The allocator provides memory for the command list and cannot be reset while the list is in use."
        },
        {
          q: "What is a fence for?",
          options: ["For HLSL compilation", "For CPU and GPU synchronization", "For texture filtering", "To create a window"],
          answer: 1,
          explain: "Fence is a job completion counter that the CPU can wait for."
        },
        {
          q: "What does a resource passage barrier do?",
          options: ["Changes the resolution", "Declares a change in the state of a resource before use", "Copies a texture", "Creates a PSO"],
          answer: 1,
          explain: "The barrier tells the GPU in what state the resource will be used, e.g. from PRESENT to RENDER_TARGET."
        },
        {
          q: "Why are frames in flight used?",
          options: ["To increase the resolution", "So that the CPU can prepare subsequent frames while the GPU is running", "To disable vsync", "To reduce the number of shaders"],
          answer: 1,
          explain: "Multiple sets of resources allow you to stack CPU and GPU work without overwriting data in use."
        }
      ]
    }
  });
})();
