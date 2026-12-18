/* VERTEX — English course: Textures and materials (dx11) */
window.WIZJA_LANG = "en";
(function () {
  const { p, h, lead, list, steps, tip, warn, note, keys, quote, code, exercise, l, c } = window.VD;

  c({
    id: "tekstury",
    title: "Textures and materials",
    subtitle: "Formats, mipmaps, PBR maps and loading data without guessing.",
    level: "Basics+",
    hours: 3,
    palette: ["#4ade80","#22d3ee"],
    motif: "texture",
    icon: "image",
    description: "Texture is not just color. These are format, color space, mipmaps and channels. This course teaches you how to prepare your data so that your material looks good at any distance.",
    outcomes: [
      "You choose the texture format for the intended use.",
      "You understand mipmaps, LOD and anisotropy.",
      "You prepare PBR maps and load them via WIC or DDS."
    ],
    modules: [
        {
          title: "Format and quality",
          lessons: [
          l("d4-01", "Formats and color space", 36, 60, "UNORM, SRGB and HDR — why colors can be twice as bright.", [
            lead("The texture format tells the GPU how to interpret the bytes. The same file can be an sRGB color, a linear mask, or a normal vector. Confusing these roles is the most common reason for \"washed\" materials."),
            h("Most important formats"),
            list(
              "<strong>R8G8B8A8_UNORM</strong> — linear data, e.g. masks and roughness.",
              "<strong>R8G8B8A8_UNORM_SRGB</strong> — albedo color; GPU converts to linear on sampling.",
              "<strong>R16G16B16A16_FLOAT</strong> — HDR, intermediate buffers, values greater than 1.",
              "<strong>R8_UNORM</strong> — single masks, saves memory."
            ),
            p("Save the albedo color in sRGB. Normal, roughness, metallic and AO are linear data — do not mark them as sRGB. Getting it wrong can change the contrast of the entire scene."),
            h("Conversion in practice"),
            code("C++", "format selection", `DXGI_FORMAT albedoFormat = DXGI_FORMAT_R8G8B8A8_UNORM_SRGB;
DXGI_FORMAT dataFormat   = DXGI_FORMAT_R8G8B8A8_UNORM;
DXGI_FORMAT hdrFormat    = DXGI_FORMAT_R16G16B16A16_FLOAT;`),
            tip("Keep the color in sRGB until the end", "Render in linear space and convert to sRGB during presentation. Then the light is added physically correctly."),
            warn("Don't use sRGB for normals. Changing the space will distort the vectors and the lighting will look random."),
            exercise("Format audit", "Look through the textures in your project and mark each one as albedo, data, or HDR. Correct the formats if any are in the wrong space.", "Albedo is sRGB", "The data is linear", "HDR is in float format")
          ]),
          l("d4-02", "Mipmaps, LOD and anisotropy", 34, 60, "Why does texture flicker in the distance and how to prevent it.", [
            lead("A mipmap is a reduced copy of a texture. The GPU selects the appropriate level based on the UV derivatives. Without mipmaps, distant surfaces alias and lose detail."),
            h("mipmap chain"),
            p("Levels halve: 1024, 512, 256... up to 1×1. With three-line filtering, the GPU interpolates between two adjacent levels, so the transitions are smooth."),
            code("C++", "mipmap generation", `D3D11_TEXTURE2D_DESC td = {};
td.Width = width; td.Height = height;
td.MipLevels = 0; // full mip chain
td.ArraySize = 1;
td.Format = DXGI_FORMAT_R8G8B8A8_UNORM_SRGB;
td.SampleDesc.Count = 1;
td.Usage = D3D11_USAGE_DEFAULT;
td.BindFlags = D3D11_BIND_SHADER_RESOURCE |
               D3D11_BIND_RENDER_TARGET;
td.MiscFlags = D3D11_RESOURCE_MISC_GENERATE_MIPS;

device->CreateTexture2D(&td, nullptr, &texture);
device->CreateShaderResourceView(texture.Get(), nullptr, &srv);
context->GenerateMips(srv.Get());`),
            h("Anisotropy"),
            p("Anisotropic filtering samples more in the direction escaping into the screen. This is especially important for floors and long surfaces. Set <code>MaxAnisotropy = 16</code> and filter <code>ANISOTROPIC</code>."),
            code("C++", "anisotropic sampler", `D3D11_SAMPLER_DESC sd = {};
sd.Filter = D3D11_FILTER_ANISOTROPIC;
sd.MaxAnisotropy = 16;
sd.AddressU = sd.AddressV = sd.AddressW = D3D11_TEXTURE_ADDRESS_WRAP;
sd.MinLOD = 0.0f;
sd.MaxLOD = D3D11_FLOAT32_MAX;`),
            tip("Mipmaps for UI too", "UI textures drawn to scale also use mipmaps. Without them, small text flickers with every movement."),
            warn("MipLevels = 0 does not always mean a complete string. Check the GENERATE_MIPS flag and whether the texture has BindFlags allowing for a render target."),
            exercise("Test dismissed", "Disable mipmaps and compare the floor with those enabled. Then change the filter from linear to anisotropic and evaluate the quality by angle.", "Aliasing is visible without mipmaps", "Anisotropy improves the floor", "There is no flickering")
          ]),
          l("d4-03", "Normal, roughness and metallic", 40, 60, "Channels that describe a surface rather than its color.", [
            lead("A PBR material is a set of data: albedo, normal, roughness, metallic and often AO. Each map has a different role and different color space requirements."),
            h("Normal map"),
            p("Normal records the direction in tangent space. The X and Y channels are in 0..1, so you decode them to -1..1. The Z channel is usually positive. Normals are not a color — do not set them to sRGB."),
            code("HLSL", "normal in PS", `float3 SampleNormal(float2 uv) {
  float3 n = normalTex.Sample(samplerLinear, uv).xyz;
  n = n * 2.0f - 1.0f;
  return normalize(n);
}`),
            h("Roughness and metallic"),
            p("Roughness describes micro-scattering: 0 is mirror, 1 is matte. Metallic tells you whether the surface is a conductor. In most materials the values ​​are intermediate. Leave the extreme values ​​for demonstration."),
            list(
              "Plastic: metallic 0, roughness 0.3–0.6.",
              "Pure metal: metallic 1, roughness 0.1–0.4.",
              "Fabric: metallic 0, roughness 0.8–1.0.",
              "Leather: metallic 0, roughness 0.4–0.7, delicate normal."
            ),
            h("Channel packing"),
            p("It is common to pack roughness, metallic and AO into one RGBA to save textures. Remember that all channels must be linear and described in the material."),
            tip("Start with values, not maps", "First, set sensible roughness/metallic constants. Only then add maps. It's easier to assess whether a map really brings value."),
            warn("Too strong normal is the most common mistake for beginners. If the surface looks like plastic wrap, reduce the strength of the normal by half."),
            exercise("Material from scratch", "Build three materials: plastic, metal and fabric. Use the same lights and compare roughness/metallic and normal.", "The three materials are distinguishable", "Normals are linear", "Roughness makes sense")
          ]),
          l("d4-04", "Loading textures: WIC and DDS", 42, 60, "From file on disk to SRV, with compression and no leaks.", [
            lead("You don't need to write a PNG decoder. Windows has WIC and DirectX likes DDS. The choice depends on whether comfort or charging time and memory are important."),
            h("WIC — Flexible"),
            p("Windows Imaging Component supports PNG, JPEG, TIFF and other formats. You load the frame, convert it to 32-bit format and copy it to the texture. It's convenient in the editor and prototype."),
            code("C++", "WIC — sketch", `ComPtr<IWICImagingFactory> wic;
CoCreateInstance(CLSID_WICImagingFactory, nullptr, CLSCTX_INPROC_SERVER,
  IID_PPV_ARGS(&wic));

ComPtr<IWICBitmapDecoder> decoder;
wic->CreateDecoderFromFilename(L"albedo.png", nullptr,
  GENERIC_READ, WICDecodeMetadataCacheOnLoad, &decoder);

ComPtr<IWICBitmapFrameDecode> frame;
decoder->GetFrame(0, &frame);

ComPtr<IWICFormatConverter> converter;
wic->CreateFormatConverter(&converter);
converter->Initialize(frame.Get(), GUID_WICPixelFormat32bppRGBA,
  WICBitmapDitherTypeNone, nullptr, 0.0, WICBitmapPaletteTypeCustom);`),
            h("DDS — fast and blocky"),
            p("DDS stores compressed BC formats (BC1, BC3, BC5, BC7) and mipmaps. Suitable for large texture sets. BC7 gives great albedo quality, BC5 works well for normal people."),
            list(
              "BC1 — suit without alpha, the smallest.",
              "BC3 — color + alpha.",
              "BC5 — Dual Channel Normal.",
              "BC7 — best color quality, higher encoding cost."
            ),
            h("Order"),
            steps(
              "Load data or decode file.",
              "Create texture in target format.",
              "Copy pixels including RowPitch.",
              "Create an SRV and, if necessary, generate mipmaps.",
              "Release staging and temp data."
            ),
            tip("Keep sources out of build", "Store PNG files in the repository or source directory, and generate DDS in the pipeline. Then the build does not depend on graphical tools."),
            warn("Don't load the same file multiple times for each object. Cache textures by track and share SRV. You will save memory and loading time."),
            exercise("Loader", "Write a function to load PNG via WIC into a texture and display it on the quad. Then save the same image as DDS BC7 and compare the loading time.", "PNG works", "DDS works", "There is a texture cache")
          ])
          ]
        }
    ],
    quiz: {
      title: "Quiz: textures and materials",
      questions: [
        {
          q: "Which format is appropriate for an albedo map?",
          options: ["R8G8B8A8_UNORM", "R8G8B8A8_UNORM_SRGB", "R8_UNORM", "D32_FLOAT"],
          answer: 1,
          explain: "Albedo is a color, so it should be in sRGB. Data such as roughness remains linear."
        },
        {
          q: "What are mipmaps for?",
          options: ["For compressing geometry", "To reduce aliasing of textures in the distance", "To increase the number of draw calls", "For writing normals"],
          answer: 1,
          explain: "Mipmaps are successive, smaller copies of the texture, selected based on distance and UV derivatives."
        },
        {
          q: "What texture format is best for a normal map?",
          options: ["BC1", "BC3", "BC5", "BC7 with sRGB"],
          answer: 2,
          explain: "BC5 stores two channels with good quality, which is enough for normals in the tangent space."
        },
        {
          q: "Do we mark the roughness map as sRGB?",
          options: ["Yes, always", "No, it's linear data", "For metals only", "DirectX 12 only"],
          answer: 1,
          explain: "Roughness, metallic, AO and normal are linear data, not colors."
        }
      ]
    }
  });
})();
