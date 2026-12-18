/* VERTEX — English course: First triangle (dx11) */
window.WIZJA_LANG = "en";
(function () {
  const { p, h, lead, list, steps, tip, warn, note, keys, quote, code, exercise, l, c } = window.VD;

  c({
    id: "pierwszy-trojkat",
    title: "First triangle",
    subtitle: "From the vertex buffer, to HLSL, to the first draw call.",
    level: "Basics",
    hours: 3,
    palette: ["#22d3ee","#34d399"],
    motif: "triangle",
    icon: "play",
    description: "The most important milestone in graphic design: a self-drawn triangle. This course walks you through buffers, input layout, shaders, rasterization, and the drawing loop.",
    outcomes: [
      "You create a vertex and index buffer.",
      "You write and compile a vertex and pixel shader in HLSL.",
      "You understand viewport, rasterizer and draw call."
    ],
    modules: [
        {
          title: "Data and shaders",
          lessons: [
          l("d2-01", "Vertex buffer and input layout", 40, 60, "The GPU needs to know how to read your vertices — and from where.", [
            lead("A triangle has three vertices. Before the GPU draws them, you need to describe their arrangement in memory and tell the Input Assembler which fields are position and which are color."),
            h("Vertex structure"),
            p("The simplest vertex has a position in local space and a color. Alignment matters: keep the fields in their natural order and avoid padding surprises."),
            code("C++", "vertex and buffer", `struct Vertex {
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
            p("Input layout maps structure fields to shader semantics. Must match the vertex shader signature. If something doesn't match, the debug layer will report an error and the screen will remain black."),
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
            tip("Count offset in bytes", "The second parameter is the offset in bytes, not the field index. The XMFLOAT3 position is 12 bytes, so the color starts at 12."),
            warn("Do not confuse NDC position with world position. In the first triangle, enter coordinates in the range -1..1 and do not multiply them by the matrix — unless you are consciously testing transformations."),
            exercise("Triangle in colors", "Build a vertex buffer with three colors and an input layout. Run in Visual Studio and check for layout creation errors.", "The buffer is created", "Layout agrees with VS", "No errors in Output")
          ]),
          l("d2-02", "HLSL shaders: vertex and pixel", 44, 60, "Two small programs that the GPU runs for each vertex and fragment.", [
            lead("Vertex shader transforms vertex data. The pixel shader counts the color of the fragment. In the simplest triangle, a few lines are enough, but the semantics must be exact."),
            h("Vertex shader"),
            p("The input corresponds to the input layout. The output must contain a position with <code>SV_Position</code> semantics — the rasterizer will use this to determine where to draw the vertex."),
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
            p("Pixel shader gets interpolated values. The color is mixed on the surface of the triangle. The return type must match the format of the render target — most often <code>float4</code>."),
            code("HLSL", "triangle.ps.hlsl", `struct PSInput {
  float4 position : SV_Position;
  float4 color    : COLOR;
};

float4 PSMain(PSInput input) : SV_Target {
  return input.color;
}`),
            h("Runtime compilation"),
            p("For learning purposes, you can compile shaders via <code>D3DCompile</code>. In production it is better to compile offline and load the blob, but for starters the function in the code is convenient."),
            code("C++", "D3DCompile", `ComPtr<ID3DBlob> vsBlob, psBlob, errorBlob;

HRESULT hr = D3DCompileFromFile(
  L"triangle.vs.hlsl", nullptr, nullptr,
  "VSMain", "vs_5_0",
  D3DCOMPILE_DEBUG | D3DCOMPILE_SKIP_OPTIMIZATION,
  0, &vsBlob, &errorBlob);

if (FAILED(hr) && errorBlob) {
  OutputDebugStringA((char*)errorBlob->GetBufferPointer());
}`),
            tip("Compile with debug on startup", "The D3DCOMPILE_DEBUG and SKIP_OPTIMIZATION flags provide clearer errors and easier debugging. You will enable optimization later."),
            warn("COLOR semantics in VS and PS must be consistent. Different semantic names or different types are a common cause of a black screen."),
            exercise("Two shaders", "Compile VS and PS, create shader objects and bind them. Set the input layout and check if compilation goes through.", "VS compiles", "PS compiles", "Errors go to Output")
          ]),
          l("d2-03", "Rasterizer, viewport and states", 36, 60, "How the triangle from the cropping space lands on the pixels.", [
            lead("Rasterizer converts triangle into fragments. This is where culling, fill mode and depth come into play. The default states are reasonable, but you need to know what they do."),
            h("Clipping space"),
            p("After the vertex shader, the position goes to clip space. The GPU divides by W and maps the result to the viewport. Coordinates outside the trimming body are truncated. Therefore, the triangle with positions -1..1 fills the screen only when W = 1."),
            h("Rasterizer states"),
            list(
              "<strong>FillMode</strong> — solid, wireframe or point.",
              "<strong>CullMode</strong> — back, front or none. By default, back-face culling.",
              "<strong>FrontCounterClockwise</strong> — Specifies which side is front.",
              "<strong>DepthClipEnable</strong> — Z-clip.",
              "<strong>ScissorEnable</strong> — limit the drawing area."
            ),
            code("C++", "rasterizer state", `D3D11_RASTERIZER_DESC rd = {};
rd.FillMode = D3D11_FILL_SOLID;
rd.CullMode = D3D11_CULL_BACK;
rd.FrontCounterClockwise = FALSE;
rd.DepthClipEnable = TRUE;

device->CreateRasterizerState(&rd, &rasterState);
context->RSSetState(rasterState.Get());`),
            h("Viewport"),
            p("Viewport maps coordinates from NDC to window pixels. Set it every time you resize. A forgotten viewport is one of the most common reasons for \"you can't see anything\"."),
            code("C++", "viewport", `D3D11_VIEWPORT vp = {};
vp.Width = (float)width;
vp.Height = (float)height;
vp.MinDepth = 0.0f;
vp.MaxDepth = 1.0f;
context->RSSetViewports(1, &vp);`),
            tip("First the wireframe", "If you don't see the triangle, set FillMode = WIREFRAME and turn off culling. You'll see if the geometry even reaches the rasterizer."),
            warn("Vertex order matters when culling. If the triangle disappears when back-face culling is engaged, it is probably in the opposite orientation."),
            exercise("States under control", "Run the triangle in solid and wireframe, change the culling and see when it disappears. Note which orientation is frontal.", "Wireframe is working", "Culling is understandable", "Viewport responds to resize")
          ]),
          l("d2-04", "Index buffer and first frame", 42, 60, "The triangle is just the beginning. It's time to draw the mesh and close the loop.", [
            lead("Index buffer allows you to share vertices between triangles. Instead of duplicating data, you provide indexes. This is the basis of every mesh, from the cube to the figure."),
            h("Indexes"),
            code("C++", "index buffer", `uint32_t indices[] = { 0, 1, 2 };

D3D11_BUFFER_DESC ibd = {};
ibd.Usage = D3D11_USAGE_IMMUTABLE;
ibd.ByteWidth = sizeof(indices);
ibd.BindFlags = D3D11_BIND_INDEX_BUFFER;

D3D11_SUBRESOURCE_DATA iinit = {};
iinit.pSysMem = indices;

device->CreateBuffer(&ibd, &iinit, &indexBuffer);`),
            h("Binding and drawing"),
            p("Before draw call, set the input layout, buffers, topology, shaders and constants. Binding order matters because context is stateful. One missing element can reset the entire picture."),
            code("C++", "draw indexed", `UINT stride = sizeof(Vertex), offset = 0;
context->IASetInputLayout(inputLayout.Get());
context->IASetVertexBuffers(0, 1, vertexBuffer.GetAddressOf(), &stride, &offset);
context->IASetIndexBuffer(indexBuffer.Get(), DXGI_FORMAT_R32_UINT, 0);
context->IASetPrimitiveTopology(D3D11_PRIMITIVE_TOPOLOGY_TRIANGLELIST);
context->VSSetShader(vertexShader.Get(), nullptr, 0);
context->PSSetShader(pixelShader.Get(), nullptr, 0);

context->DrawIndexed(3, 0, 0);
swapChain->Present(1, 0);`),
            h("A cube instead of a triangle"),
            p("With the triangle working, build a cube: 8 vertices and 36 indices. You will see how indexes save memory and how quickly the problem with invisible walls appears. Enable depth buffer before you assume the model is broken."),
            code("C++", "depth — minimum", `D3D11_TEXTURE2D_DESC dd = {};
dd.Width = width; dd.Height = height;
dd.MipLevels = 1; dd.ArraySize = 1;
dd.Format = DXGI_FORMAT_D32_FLOAT;
dd.SampleDesc.Count = 1;
dd.BindFlags = D3D11_BIND_DEPTH_STENCIL;

device->CreateTexture2D(&dd, nullptr, &depthTexture);
device->CreateDepthStencilView(depthTexture.Get(), nullptr, &dsv);
context->OMSetRenderTargets(1, rtv.GetAddressOf(), dsv.Get());`),
            tip("Draw a frame, not a \"scene\"", "You don't need a scene manager at this stage. One DrawFrame function, with a clear order: clear, bind, draw, present. Only then abstractions."),
            warn("If nothing is visible after adding the depth buffer, check whether the clear depth is set to 1.0, whether the comparison function is LESS and whether the depth view is actually connected to the output merger."),
            exercise("Cube", "Build a cube with an index buffer and a depth buffer. Rotate it in time by changing the matrix in constant buffer. Run in Visual Studio.", "The cube has correct faces", "Depth buffer works", "The rotation is smooth")
          ])
          ]
        }
    ],
    quiz: {
      title: "Quiz: First Triangle",
      questions: [
        {
          q: "What does the input layout do?",
          options: ["Compresses textures", "Maps vertex buffer fields to shader semantics", "Sets the window resolution", "Creates a swap chain"],
          answer: 1,
          explain: "The input layout describes how the GPU should read vertex data and which shader semantics should it be assigned to."
        },
        {
          q: "Which semantics is required in the output of a vertex shader?",
          options: ["COLOR", "TEXCOORD", "SV_Position", "SV_Target"],
          answer: 2,
          explain: "SV_Position tells the rasterizer where a vertex is in the crop space."
        },
        {
          q: "Why use index buffer?",
          options: ["To duplicate vertices", "To share vertices between triangles", "To compile shaders", "To enable vsync"],
          answer: 1,
          explain: "Indexes allow a single vertex to participate in multiple triangles, saving memory and work."
        },
        {
          q: "What happens when the triangle has the opposite orientation with back-face culling enabled?",
          options: ["Will be drawn twice", "Will disappear", "Will change color", "Will increase the resolution"],
          answer: 1,
          explain: "Back-face culling rejects triangles that are backwards, so such a triangle will not be rasterized."
        }
      ]
    }
  });
})();
