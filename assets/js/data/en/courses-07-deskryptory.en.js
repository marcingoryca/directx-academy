/* VERTEX — English course: Descriptors and root signature (dx12) */
window.WIZJA_LANG = "en";
(function () {
  const { p, h, lead, list, steps, tip, warn, note, keys, quote, code, exercise, l, c } = window.VD;

  c({
    id: "deskryptory",
    title: "Descriptors and root signature",
    subtitle: "How D3D12 binds resources to shaders — explicitly and quickly.",
    level: "Intermediate",
    hours: 4,
    palette: ["#60a5fa","#22d3ee"],
    motif: "descriptor",
    icon: "list",
    description: "There is no automatic binding in DirectX 12. Descriptors, heaps, root signature and PSO form the contract between the CPU and GPU. This course organizes this contract.",
    outcomes: [
      "You create a heap descriptor and CBV/SRV/UAV views.",
      "You design the root signature and descriptor table.",
      "You build PSO and bind textures and samplers."
    ],
    modules: [
        {
          title: "Shader contract",
          lessons: [
          l("e2-01", "Heap descriptors", 42, 60, "Descriptors are small descriptions of resources. Heap is their magazine.", [
            lead("The descriptor tells the GPU where the buffer or texture lies and how to interpret it. In DirectX 12 you manage heaps and offsets yourself. This gives you control, but requires discipline."),
            h("Descriptor types"),
            list(
              "<strong>CBV</strong> — constant buffer view.",
              "<strong>SRV</strong> — shader resource view, e.g. texture.",
              "<strong>UAV</strong> — unordered access, shader recording.",
              "<strong>Sampler</strong> — description of filtering and addressing."
            ),
            p("Heap has size and increment. The offset of the next descriptor is <code>index * increment</code>. Confusing offsets is one of the most common mistakes in D3D12."),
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
            h("Creating an SRV"),
            code("C++", "SRV for texture", `D3D12_SHADER_RESOURCE_VIEW_DESC srv = {};
srv.Format = DXGI_FORMAT_R8G8B8A8_UNORM_SRGB;
srv.ViewDimension = D3D12_SRV_DIMENSION_TEXTURE2D;
srv.Shader4ComponentMapping = D3D12_DEFAULT_SHADER_4_COMPONENT_MAPPING;
srv.Texture2D.MipLevels = textureDesc.MipLevels;

device->CreateShaderResourceView(texture.Get(), &srv, cpu);`),
            tip("Keep the offset map", "A small structure with indexes of descriptors (albedo, normal, roughness) avoids magic numbers. Name the slots and count them in one place."),
            warn("Heap SHADER_VISIBLE is needed for binding in command list. CPU-visible only heap is used to create descriptors and copy them to the visible heap."),
            exercise("Heap with three SRVs", "Create a heap and three SRV descriptors for albedo, normal and roughness. List the offsets and check if they increase by increment.", "Heap has the correct flags", "Offsets are calculated correctly", "SRVs are created without errors")
          ]),
          l("e2-02", "Root signature", 46, 60, "Agreement on the parameters the shader will see.", [
            lead("Root signature describes what data the shader will receive and in what form: root constants, descriptor table or inline descriptors. Must match HLSL and PSO."),
            h("Three kinds of parameters"),
            list(
              "<strong>Root constants</strong> — small values entered directly into the command list.",
              "<strong>Descriptor table</strong> — range of descriptors in the heap, e.g. 4 SRV.",
              "<strong>Root descriptor</strong> — A single CBV/SRV/UAV specified by the GPU address."
            ),
            p("Root constants are fastest for small data. Descriptor table wins when you bind multiple textures. Root descriptor is convenient, but limits flexibility."),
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
            h("Serialization"),
            code("C++", "blob and root signature", `ComPtr<ID3DBlob> blob, error;
D3D12SerializeRootSignature(&rs, D3D_ROOT_SIGNATURE_VERSION_1,
  &blob, &error);

ComPtr<ID3D12RootSignature> rootSig;
device->CreateRootSignature(0, blob->GetBufferPointer(),
  blob->GetBufferSize(), IID_PPV_ARGS(&rootSig));`),
            h("Static sampler"),
            p("You can define the sampler in the root signature as static. It's convenient and quick when you don't need to dynamically change filtering. Then it does not take up a slot in the heap."),
            tip("Start with the simplest contract", "One CBV and one textured descriptor table will last a long time. Expand the root signature only when there is a real need."),
            warn("The root signature must be set before the PSO and before the draw call. You won't set it \"later\" — the command list requires it at the time of recording."),
            exercise("Shader contract", "Design a root signature with a CBV in b0 and a table of three SRVs. Compile HLSL that uses these registers. Check if serialization passes.", "The registers match", "Root signature is created", "PSO accepts the contract")
          ]),
          l("e2-03", "Pipeline State Object", 48, 60, "PSO is a frozen state of the pipeline — and the most important performance object.", [
            lead("There are not hundreds of individual states in DirectX 12. There is PSO: a set of shaders, input layout, rasterizer, blend and depth stencil. You create it once, use it many times."),
            h("What does PSO contain?"),
            list(
              "Root signature.",
              "Vertex and pixel shader (and other stages if any).",
              "Input layout.",
              "Rasterizer, blend and depth stencil state.",
              "Render target formats and sampling."
            ),
            p("PSO is created on the CPU and can be expensive. Good practice: create them at startup or asynchronously, cache and sort objects by PSO to reduce switching."),
            code("C++", "PSO — sketch", `D3D12_GRAPHICS_PIPELINE_STATE_DESC pso = {};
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
            h("PSO Cache"),
            p("Each combination of shaders, formats and states is a separate PSO. Instead of creating them in the render loop, build a keymap and create the missing ones at startup. In a large project, the number of PSOs grows rapidly."),
            code("C++", "usage", `commandList->SetPipelineState(pipeline.Get());
commandList->SetGraphicsRootSignature(rootSig.Get());
commandList->IASetPrimitiveTopology(D3D_PRIMITIVE_TOPOLOGY_TRIANGLELIST);
commandList->DrawIndexedInstanced(indexCount, 1, 0, 0, 0);`),
            tip("Name the PSO", "Name type \"PBR_Opaque_MSAA4\" in PIX saves time. Without names, the PSO list is anonymous indicators."),
            warn("PSO must match render target formats. If you change the HDR format to another format, the old PSO will no longer be valid and you will get an error."),
            exercise("Two PSOs", "Create PSO for opaque and wireframe. Switch them in frame and see if they both draw correctly.", "Both PSOs are being created", "Switching works", "No validation errors")
          ]),
          l("e2-04", "Textures and samplers in D3D12", 44, 60, "Descriptor table, heap sampler and first steps towards bindless.", [
            lead("In DirectX 12, you bind the texture via a descriptor in the heap and a scope in the root signature. The sampler can be static or a separate heap. This is the foundation for more flexible systems."),
            h("Table binding"),
            p("Set the heap descriptor in the command list, then pass the GPU offset to the table. The scope in the root signature tells how many descriptors the shader can read."),
            code("C++", "SetDescriptorHeaps and table", `ID3D12DescriptorHeap* heaps[] = { srvHeap.Get() };
commandList->SetDescriptorHeaps(1, heaps);

D3D12_GPU_DESCRIPTOR_HANDLE table = srvHeap->GetGPUDescriptorHandleForHeapStart();
table.ptr += materialIndex * increment;

commandList->SetGraphicsRootDescriptorTable(1, table);`),
            h("HLSL"),
            code("HLSL", "three textures", `Texture2D albedo   : register(t0);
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
            p("When you need multiple samplers, create a SAMPLER heap and bind by table. For most materials, a few static samplers in the root signature are enough."),
            h("Towards the bindless"),
            p("Descriptor indexing allows the shader to select a descriptor dynamically. This is great convenience, but requires hardware support and discipline in managing indexes. We'll come back to this in the performance course."),
            tip("Group materials", "Arrange material descriptors in one heap and bind the range to the material. Less SetGraphicsRootDescriptorTable means less CPU overhead."),
            warn("Do not bind descriptor table outside the allocated range. The debug layer will report an error, but without it the behavior may be random."),
            exercise("Three maps", "Bind albedo, normal and roughness via descriptor table. Check that the shader is reading the correct channels and that the colors are correct.", "The table works", "The channels match", "The material looks correct")
          ])
          ]
        }
    ],
    quiz: {
      title: "Quiz: descriptors and root signature",
      questions: [
        {
          q: "What does the SRV descriptor describe?",
          options: ["Shader compilation method", "The resource read by the shader and its interpretation", "Window format", "Frame order"],
          answer: 1,
          explain: "SRV points to a resource and describes how the shader should read it."
        },
        {
          q: "Which root signature parameter is best for a small array?",
          options: ["Descriptor table", "Root constants", "Sampler heap", "PSO cache"],
          answer: 1,
          explain: "Root constants go directly into the command list — they are fast for small data."
        },
        {
          q: "What does PSO contain?",
          options: ["Textures only", "Shaders, input layout, render target states and formats", "Vertex buffer only", "Just a round"],
          answer: 1,
          explain: "PSO freezes the complete state of the graphics pipeline."
        },
        {
          q: "Why create a PSO in advance?",
          options: ["To reduce the resolution", "To avoid expensive creation in the render loop", "To disable culling", "To increase the number of draw calls"],
          answer: 1,
          explain: "Creating PSOs is expensive, so they are cached and created outside the critical loop."
        }
      ]
    }
  });
})();
