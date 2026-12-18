/* VERTEX — English course: Resources and memory (dx11) */
window.WIZJA_LANG = "en";
(function () {
  const { p, h, lead, list, steps, tip, warn, note, keys, quote, code, exercise, l, c } = window.VD;

  c({
    id: "zasoby",
    title: "Resources and memory",
    subtitle: "Constant buffers, textures, mapping and sensible GPU memory management.",
    level: "Basics+",
    hours: 3,
    palette: ["#5eead4","#3b82f6"],
    motif: "buffer",
    icon: "layers",
    description: "Geometry without data is just a shape. This course shows how to transfer matrices, textures and other data to the GPU and how to avoid cluttering the memory with copies.",
    outcomes: [
      "You create and update a constant buffer.",
      "You understand the difference between DEFAULT, DYNAMIC and STAGING.",
      "You bind textures and samplers and respond to resize."
    ],
    modules: [
        {
          title: "Data for GPU",
          lessons: [
          l("d3-01", "Constant buffer and 16 byte alignment", 38, 60, "Matrices, colors, and parameters must enter the shader in a predictable arrangement.", [
            lead("Constant buffer is a small piece of memory that the shader reads equally for all vertices or pixels. This is a natural place for transformation matrices, light color and time."),
            h("Structure on the C++ side"),
            p("HLSL aligns data in fixed buffers to 16 bytes. It is safest to design structures so that each member has natural alignment and the whole is a multiple of 16."),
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
            h("Update"),
            p("For a dynamic buffer, use <code>Map</code> with <code>D3D11_MAP_WRITE_DISCARD</code>, save the data and unmap. Discard allows the driver to give away a new chunk of memory without waiting for the GPU."),
            code("C++", "Map and memcpy", `D3D11_MAPPED_SUBRESOURCE mapped = {};
context->Map(constantBuffer.Get(), 0, D3D11_MAP_WRITE_DISCARD, 0, &mapped);
memcpy(mapped.pData, &constants, sizeof(constants));
context->Unmap(constantBuffer.Get(), 0);

context->VSSetConstantBuffers(0, 1, constantBuffer.GetAddressOf());
context->PSSetConstantBuffers(0, 1, constantBuffer.GetAddressOf());`),
            h("HLSL website"),
            code("HLSL", "cbuffer", `cbuffer Scene : register(b0) {
  float4x4 worldViewProjection;
  float4 lightDirection;
  float4 lightColor;
  float time;
};

float4 PSMain(PSInput input) : SV_Target {
  return lightColor;
}`),
            tip("Register b0 is a contract", "The binding slot in C++ and register(b0) in HLSL must match. If the shader is reading bad data, check the register and structure size first."),
            warn("Don't pack data haphazardly. Hidden padding in HLSL is a classic bug where half of the matrix is ​​valid and the other half is garbage."),
            exercise("Matrix in shader", "Add a rotation matrix to the triangle in the constant buffer and rotate it over time. Run in Visual Studio and check if the motion is smooth.", "The buffer has correct alignment", "Map/Unmap works", "The shader sees the matrix")
          ]),
          l("d3-02", "Textures and samplers", 42, 60, "How to feed an image to the shader and how to filter its pixels.", [
            lead("A texture is an image in GPU memory. The sampler describes how to read it: filtering, addressing and mipmap level. Without a sampler, the texture is useless."),
            h("Shader Resource View"),
            p("You create the texture as <code>ID3D11Texture2D</code> and bind <code>Shader Resource View</code> to the shader. SRV describes the format and way of interpreting data."),
            code("C++", "SRV and sampler", `D3D11_TEXTURE2D_DESC td = {};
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
            h("Binding"),
            code("C++", "PSSetShaderResources", `context->PSSetShaderResources(0, 1, srv.GetAddressOf());
context->PSSetSamplers(0, 1, sampler.GetAddressOf());`),
            h("HLSL"),
            code("HLSL", "Texture2D", `Texture2D albedo : register(t0);
SamplerState linearWrap : register(s0);

float4 PSMain(PSInput input) : SV_Target {
  return albedo.Sample(linearWrap, input.uv);
}`),
            tip("Mipmaps are not an option", "Without mipmaps, the texture in the distance flickers. Generating a mipmap chain takes a few lines and the difference in quality is huge."),
            warn("Do not bind the same texture as both SRV and render target. The debug layer will report a conflict and the behavior may be undefined."),
            exercise("Textured triangle", "Add UV to the vertices, load a small image and display it on a triangle. Change the sampler to point and compare.", "UV reaches PS", "The texture is visible", "Filtering makes a difference")
          ]),
          l("d3-03", "Mapping, staging and copying", 40, 60, "When to write to the buffer directly and when to write via copy.", [
            lead("Not all GPU memory allows writing to the CPU. The choice of usage determines performance and whether you will get access to the data. This is one of the most important decisions when it comes to resources."),
            h("Three modes"),
            list(
              "<strong>DEFAULT</strong> — The fastest GPU memory. CPU has no access; you update via copy.",
              "<strong>DYNAMIC</strong> — Good for frequently changed buffers. CPU writes via Map.",
              "<strong>STAGING</strong> — Bridge to read or copy. It does not bind to the pipeline."
            ),
            p("Textures are most often DEFAULT and immutable. Constant buffers — dynamic. You can read back the results from the GPU by staging and <code>CopyResource</code>."),
            h("Texture update"),
            code("C++", "UpdateSubresource", `D3D11_BOX box = {};
box.left = x; box.top = y; box.front = 0;
box.right = x + w; box.bottom = y + h; box.back = 1;

context->UpdateSubresource(
  texture.Get(), 0, &box,
  srcPixels, srcRowPitch, 0);`),
            h("Reading from GPU"),
            code("C++", "staging readback", `D3D11_TEXTURE2D_DESC sd = textureDesc;
sd.Usage = D3D11_USAGE_STAGING;
sd.BindFlags = 0;
sd.CPUAccessFlags = D3D11_CPU_ACCESS_READ;
device->CreateTexture2D(&sd, nullptr, &staging);

context->CopyResource(staging.Get(), texture.Get());
D3D11_MAPPED_SUBRESOURCE mapped = {};
context->Map(staging.Get(), 0, D3D11_MAP_READ, 0, &mapped);
// read mapped.pData, keeping RowPitch in mind
context->Unmap(staging.Get(), 0);`),
            tip("RowPitch is not width", "Pitch may be larger than width * bytesPerPixel due to alignment. Always iterate over rows using RowPitch."),
            warn("Map with WRITE_DISCARD on DEFAULT buffer will fail. Check CPUAccessFlags and Usage before looking for a shader error."),
            exercise("Update on the fly", "Change the pixel color of the texture via UpdateSubresource and check the effect. Then read the texture through staging and compare the values.", "The update is working", "Readback returns data", "Pitch is included")
          ]),
          l("d3-04", "Resize, device loss and order", 36, 60, "What to do when the window resizes or the GPU disappears.", [
            lead("The application must survive window resizing, minimization, and device loss. This is not a theory — without it, sooner or later you will see an Alt+Tab crash."),
            h("Resize swap chain"),
            steps(
              "Free RTV and DSV associated with the old back buffer.",
              "Call ResizeBuffers with the new width and height.",
              "Get a new back buffer and create views.",
              "Set a new viewport and update the projection matrix."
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
            h("Lost device"),
            p("A driver change, hibernation, or GPU error may return <code>DXGI_ERROR_DEVICE_REMOVED</code>. Then don't try to repair a single resource — restore the device and all dependent objects."),
            code("C++", "check the reason", `HRESULT reason = device->GetDeviceRemovedReason();
switch (reason) {
  case DXGI_ERROR_DEVICE_HUNG:
  case DXGI_ERROR_DEVICE_REMOVED:
  case DXGI_ERROR_DEVICE_RESET:
    // restore device and resources
    break;
}`),
            tip("Keep a list of resources", "A small registry of textures, buffers and shaders makes it easy to recover after a device loss. Don't try to reconstruct everything manually at the point of error."),
            warn("Do not call ResizeBuffers while any view still holds a reference to the back buffer. Debug layer will immediately indicate the problem."),
            exercise("Resistant resize", "Run the application and repeatedly resize the window, minimize and restore. Check Output and Memory.", "No crashes", "The image scales correctly", "Resources are being released")
          ])
          ]
        }
    ],
    quiz: {
      title: "Quiz: Resources and Memory",
      questions: [
        {
          q: "Which usage allows the CPU to write to the buffer via Map?",
          options: ["D3D11_USAGE_DEFAULT", "D3D11_USAGE_IMMUTABLE", "D3D11_USAGE_DYNAMIC", "D3D11_USAGE_STAGING"],
          answer: 2,
          explain: "The DYNAMIC buffer from CPU_ACCESS_WRITE can be updated via Map, usually from WRITE_DISCARD."
        },
        {
          q: "What is the Shader Resource View for?",
          options: ["To create a window", "To bind a texture as a shader resource", "For HLSL compilation", "To set the viewport"],
          answer: 1,
          explain: "SRV describes a texture or buffer so that the shader can read it."
        },
        {
          q: "What does RowPitch mean for texture mapping?",
          options: ["The number of mipmaps", "The size of a line in memory, often greater than width * bpp", "Number of samplers", "Buffer depth"],
          answer: 1,
          explain: "RowPitch is the actual size of a row in memory, taking alignment into account."
        },
        {
          q: "What to do after DXGI_ERROR_DEVICE_REMOVED?",
          options: ["Ignore the error", "Restore device and resources", "Change texture format", "Disable vsync"],
          answer: 1,
          explain: "After losing a device, you need to restore the device and all dependent resources and views."
        }
      ]
    }
  });
})();
