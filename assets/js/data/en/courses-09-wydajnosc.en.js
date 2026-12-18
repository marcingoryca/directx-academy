/* VERTEX — English course: Performance and scale (dx12) */
window.WIZJA_LANG = "en";
(function () {
  const { p, h, lead, list, steps, tip, warn, note, keys, quote, code, exercise, l, c } = window.VD;

  c({
    id: "wydajnosc",
    title: "Performance and scale",
    subtitle: "Measure before you optimize. Then remove bottlenecks.",
    level: "Advanced",
    hours: 4,
    palette: ["#38bdf8","#a78bfa"],
    motif: "perf",
    icon: "zap",
    description: "Rendering is not just an image. This is the frame time budget. This course teaches you how to measure GPU and CPU, limit draw calls, use instancing, bindless, and manage memory wisely.",
    outcomes: [
      "You diagnose bottleneck using PIX and timers.",
      "You use instancing and indirect draw.",
      "You understand residency, streaming and descriptor indexing."
    ],
    modules: [
        {
          title: "Measurement and bottlenecks",
          lessons: [
          l("e4-01", "Measure, don't guess", 40, 60, "PIX, query timers and the question: what really limits the frame.", [
            lead("Optimization without measurement is guesswork. Frame may be limited by CPU, GPU, memory bandwidth or timing. Each of these cases requires a different response."),
            h("PIX and frame capture"),
            p("PIX shows event list, GPU time, resource status and draw calls. Instead of reading code, you look at the actual work. This is the first tool when a cage is taking too long."),
            h("Timestamp queries"),
            p("Insert timestamps before and after the section. The GPU will record how long it actually lasted. You will read the result via buffer readback, usually with a delay of several frames."),
            code("C++", "query timer", `D3D12_QUERY_HEAP_DESC qh = {};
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
              "High CPU — Too many draw calls, PSO, barriers or allocations.",
              "High GPU — overdraw, expensive shaders, no mipmaps, too large textures.",
              "Stall — CPU waits for GPU via fence or Map.",
              "Memory — thrashing, no residency, too large buffers."
            ),
            tip("Change one thing at a time", "Make a copy of the scene, change one variable and measure again. Optimizing several things at once makes it impossible to judge what helped."),
            warn("Don't trust FPS in debug build. Debug layer, shaders without optimization and additional validations distort the image. Aim for Release."),
            exercise("Frame profile", "Capture a frame in PIX and record the three most expensive GPU events. Then measure the CPU and GPU time separately.", "You know the most expensive pass", "You know if the bottleneck is CPU or GPU", "You have a reference point")
          ]),
          l("e4-02", "Draw call overhead and instancing", 44, 60, "Fewer calls, more work at once.", [
            lead("Each draw call has a CPU cost: validation, state setting, recording. Thousands of small objects kill the frame, even if the GPU gets bored. Instancing allows you to draw multiple copies with one command."),
            h("Instancing"),
            p("Instead of a separate draw call for each object, you pass a matrix array and index it by <code>SV_InstanceID</code>. The geometry is shared and the differences reside in the instance data."),
            code("HLSL", "instance", `struct InstanceData {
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
            code("C++", "one draw", `commandList->DrawIndexedInstanced(
  indexCount,   // indexes per instance
  instanceCount,
  0, 0, 0);`),
            h("Indirect"),
            p("Indirect draw moves drawing parameters to the GPU buffer. The GPU can generate or modify them, and the CPU does not need to know the number of objects. This is the basis of modern culling and LOD systems."),
            code("C++", "ExecuteIndirect", `commandList->ExecuteIndirect(
  commandSignature.Get(),
  maxCommands,
  argumentBuffer.Get(), 0,
  countBuffer.Get(), 0);`),
            tip("Sort by condition", "Group objects by PSO and material. Even with instancing, state switching is expensive. Sorting is free optimization."),
            warn("Instancing won't help if each instance has a different shader or different textures. Then you need a bindless or atlas."),
            exercise("Instance Forest", "Draw 1000 identical objects separately and then with one DrawIndexedInstanced. Compare CPU time and event count in PIX.", "Instancing works", "The number of draw calls is decreasing", "Visually, it makes no difference")
          ]),
          l("e4-03", "Bindless and descriptor indexing", 46, 60, "Dynamically addressed descriptors — less binding, more flexibility.", [
            lead("Bindless is an approach in which the shader itself selects a descriptor from a large array. Instead of binding the texture before each object, you pass an index. This reduces CPU overhead and opens the door to GPU-driven rendering."),
            h("Requirements"),
            list(
              "Shader Model 6.6 or appropriate extension support.",
              "Descriptor heap with shader-visible flag.",
              "Resource descriptor heap available in HLSL.",
              "Discipline in index and lifecycle management."
            ),
            code("HLSL", "ResourceDescriptorHeap", `Texture2D albedo = ResourceDescriptorHeap[material.albedoIndex];
SamplerState samp = SamplerDescriptorHeap[material.samplerIndex];

float4 color = albedo.Sample(samp, input.uv);`),
            h("Index management"),
            p("Each material gets a stable index. When the texture is released, the slot cannot be used by the GPU on the fly. You need a versioning or delayed release system."),
            code("C++", "slot allocation", `struct MaterialHandle {
  uint32_t albedo;
  uint32_t normal;
  uint32_t sampler;
};

// descriptorIndex = wolny slot w heapie
device->CreateShaderResourceView(texture.Get(), &srv,
  heap->GetCPUDescriptorHandleForHeapStart(),
  descriptorIndex);`),
            h("When not bindless"),
            p("A small project with several dozen materials does not need bindless. Regular descriptor tables are simpler and sufficient. Bindless makes sense with thousands of materials or a GPU-driven pipeline."),
            tip("Start with the materials board", "Even without full bindless you can keep material indexes in a structured buffer. This prepares the code for a future without revolution."),
            warn("Bindless makes debugging harder. An index error may point to a random texture or cause a GPU fault. Log index mappings in development mode."),
            exercise("Material table", "Build a structured buffer with material indexes and select texture dynamically. First use a regular table, then try descriptor indexing.", "The indexes are stable", "Shader selects material", "No validation errors")
          ]),
          l("e4-04", "Memory, residency and streaming", 42, 60, "GPU has limited memory. You need to know what to keep and what to throw away.", [
            lead("Textures and meshes do not fit in VRAM forever. Residency is about managing what is currently needed. Streaming loads data in the background rather than locking a frame."),
            h("Memory budget"),
            p("Set a budget for textures, geometry, and intermediate buffers. Monitor allocations. The biggest surprises are usually mipmaps and staging copies, which double the size of the resource."),
            code("C++", "budget — draft", `D3D12_QUERY_DATA_VIDEO_MEMORY_INFO info = {};
// ask DXGI about your local budget and current usage
// schedule allocations with headroom for intermediate buffers`),
            h("Residency"),
            p("The driver may evict a resource if it runs out of memory. You decide what has priority. In D3D12, the residency API and copy queues are used for this purpose."),
            h("Streaming"),
            steps(
              "Divide the world into cells or levels of detail.",
              "Load data asynchronously on COPY queue.",
              "Create resources in the background, away from the critical path.",
              "Replace only after the copy is complete and the barrier is complete.",
              "Release old data after frames end on the fly."
            ),
            code("C++", "ring upload", `// a large upload buffer where you copy CPU data
// offset grows; once it's full you wait for the fence
uint64_t offset = ring.alloc(size, alignment);
memcpy(ring.cpu + offset, src, size);
commandList->CopyBufferRegion(dst, dstOffset,
  ring.resource.Get(), offset, size);`),
            tip("Measure allocations, not just FPS", "High FPS while streaming continuously may hide increasing memory usage. Log peak usage and resource counts."),
            warn("Do not free the resource while the GPU can read it. Fence and frames in flight are mandatory, otherwise you will get crash or image corruption."),
            exercise("Texture budget", "Count the size of all mipmap textures and compare to budget. Find the largest texture and check if you really need it at full resolution.", "You know memory usage", "Mipmaps are included", "You have a streaming plan")
          ])
          ]
        }
    ],
    quiz: {
      title: "Quiz: Performance and Scale",
      questions: [
        {
          q: "What does DrawIndexedInstanced do?",
          options: ["Compiles shaders", "Draws multiple instances of one geometry with one call", "Creates a swap chain", "Changes the texture format"],
          answer: 1,
          explain: "Instancing allows you to draw multiple copies of the grid with different instance data in one draw call."
        },
        {
          q: "What is ExecuteIndirect used for?",
          options: ["For reading textures", "To perform draw calls with parameters in the GPU buffer", "To create a window", "For tonemapping"],
          answer: 1,
          explain: "ExecuteIndirect moves drawing arguments to GPU memory, which enables GPU-driven rendering."
        },
        {
          q: "What are the benefits of bindless?",
          options: ["Automatic mipmaps", "Dynamic descriptor selection by shader", "Larger window resolution", "No PSO needed"],
          answer: 1,
          explain: "The shader can index the descriptor table, limiting binding on the CPU side."
        },
        {
          q: "Why do I have to wait to release a resource?",
          options: ["To increase FPS", "Because the GPU can still read it", "To change the format", "To compile the shader"],
          answer: 1,
          explain: "Without synchronization, the GPU may read freed memory, leading to errors."
        }
      ]
    }
  });
})();
