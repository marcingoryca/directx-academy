/* VERTEX — English course: Modern render (dx12) */
window.WIZJA_LANG = "en";
(function () {
  const { p, h, lead, list, steps, tip, warn, note, keys, quote, code, exercise, l, c } = window.VD;

  c({
    id: "nowoczesny-render",
    title: "Modern render",
    subtitle: "HDR, PBR, post-processing and production-level image quality.",
    level: "Advanced",
    hours: 4,
    palette: ["#818cf8","#34d399"],
    motif: "hdr",
    icon: "camera",
    description: "You have geometry, light and textures. It's time to assemble it into a render that looks modern: linear HDR, physical materials, full-screen effects, and conscious anti-aliasing choices.",
    outcomes: [
      "You are building an HDR and tonemapping chain.",
      "You implement PBR material from GGX and IBL.",
      "You add bloom, SSAO and select AA."
    ],
    modules: [
        {
          title: "Cinematic image",
          lessons: [
          l("e3-01", "HDR and color chaining", 42, 60, "Linear work, exposure and conversion only at the end.", [
            lead("A modern renderer counts light linearly, in HDR, and converts it to sRGB only during presentation. Any prior projection to 0..1 destroys the information."),
            h("Chain"),
            steps(
              "Render the scene to R16G16B16A16_FLOAT.",
              "Apply effects in linear space.",
              "Perform exposure and tonemapping.",
              "Convert the result to sRGB and save to the back buffer."
            ),
            p("Albedo textures are sRGB, so the GPU converts them to linear when downsampling. Data textures remain linear. Mixing these spaces is the most common reason for a \"gray\" image."),
            code("HLSL", "HDR presentation", `float3 hdr = hdrTex.Sample(samplerLinear, uv).rgb;
float3 mapped = ACESFilm(hdr * exposure);
float3 srgb = LinearToSRGB(mapped);
return float4(srgb, 1.0f);`),
            code("HLSL", "LinearToSRGB", `float3 LinearToSRGB(float3 c) {
  return c <= 0.0031308f
    ? c * 12.92f
    : 1.055f * pow(c, 1.0f / 2.4f) - 0.055f;
}`),
            tip("One conversion point", "Keep the conversion to sRGB in one place — at the end. If you do it in several shaders, sooner or later you will double the gamut."),
            warn("Do not save HDR to UNORM. Anything above 1 will be clipped and reflections will lose detail. Use float format."),
            exercise("Color control", "Make a simple gradient and pass it through the linear chain and direct write. Compare histogram or pixel values.", "HDR preserves range", "Conversion comes at the end", "No double gamma")
          ]),
          l("e3-02", "PBR: GGX and Fresnel", 48, 60, "Why metal looks like metal and plastic looks like plastic.", [
            lead("PBR is not a single pattern. This is a set of assumptions: energy is conserved, Fresnel describes angle reflection, and the GGX microfacet distribution models roughness."),
            h("Three functions"),
            list(
              "<strong>D</strong> — distribution of GGX microfacets, dependent on roughness.",
              "<strong>G</strong> — geometric damping, prevents excess energy.",
              "<strong>F</strong> — Fresnel, reflection increases at grazing angles."
            ),
            p("In the metallic/roughness model, albedo is the diffuse color for dielectrics, and for metals it becomes the reflection color (F0). That's why metal has no diffuse."),
            code("HLSL", "GGX", `float D_GGX(float NdotH, float roughness) {
  float a = roughness * roughness;
  float a2 = a * a;
  float d = NdotH * NdotH * (a2 - 1.0f) + 1.0f;
  return a2 / (PI * d * d);
}

float3 F_Schlick(float VdotH, float3 F0) {
  return F0 + (1.0f - F0) * pow(1.0f - VdotH, 5.0f);
}`),
            h("IBL"),
            p("Image-based lighting is an HDR environmental map. Diffuse comes from the diffuse irradiance, specular from the preflirted map and BRDF LUT. This is the biggest leap in quality with the smallest code."),
            code("HLSL", "approximate IBL", `float3 irradiance = envDiffuse.Sample(samplerLinear, N).rgb;
float3 reflection = envSpecular.Sample(samplerLinear,
  reflect(-V, N)).rgb;
float3 F = F_Schlick(saturate(dot(N, V)), F0);
float3 specular = reflection * (F0 * brdf.x + brdf.y);`),
            tip("Calibrate on known material", "Before you make a complicated scene, check the plastic, metal and smooth surface. If these three are readable, the rest will be predictable."),
            warn("Roughness cannot be zero in bareback GGX. Dividing by zero will give NaN and black spots. Limit the minimum value, e.g. to 0.04."),
            exercise("Three bullets", "Render three spheres: dielectric, metal and rough metal. Use the same HDRI. Match roughness and metallic.", "Metal has no diffuser", "Fresnel works", "No NaN")
          ]),
          l("e3-03", "Postprocessing: bloom and SSAO", 44, 60, "Full screen effects that add depth — as long as you don't overdo it.", [
            lead("Postprocessing means streaks in the finished image. Bloom spreads bright areas, SSAO adds contact shading, and composite brings everything together into a coherent whole."),
            h("Bloom"),
            steps(
              "Extract pixels above the brightness threshold.",
              "Blur them on several levels (downsample + blur).",
              "Sum levels with weights.",
              "Add the result to the scene before tonemapping."
            ),
            code("HLSL", "bloom threshold", `float3 c = hdrTex.Sample(samplerLinear, uv).rgb;
float luminance = dot(c, float3(0.2126f, 0.7152f, 0.0722f));
float contribution = saturate((luminance - threshold) / knee);
return float4(c * contribution, 1.0f);`),
            h("SSAO"),
            p("Screen-space ambient occlusion samples the depth around the pixel and checks how many samples are occluded. The result is multiplied by ambient or IBL. It's a cheap contact effect, but it has artifacts at the edges of the screen."),
            code("HLSL", "SSAO draft", `float occlusion = 0.0f;
for (int i = 0; i < 16; ++i) {
  float3 samplePos = reconstructPosition(uv + offsets[i]);
  float sampleDepth = depthTex.Sample(samplerPoint, uv + offsets[i]).r;
  if (sampleDepth < samplePos.z - bias)
    occlusion += 1.0f;
}
occlusion = 1.0f - occlusion / 16.0f;`),
            h("Composite"),
            p("The order matters: SSAO before lighting or as an ambient multiplier, bloom after lighting, tonemapping last. Changing the order changes the physical meaning."),
            tip("Less is more", "Bloom with a strength of 0.05–0.15 looks more mature than an aggressive effect. Set SSAO to add contact, not paint black spots."),
            warn("SSAO calculated after tonemapping looks bad because it operates on compressed values. Keep them in linear HDR."),
            exercise("Postprocessing chain", "Add bloom with three levels of blur and depth-based SSAO. Compare the image with and without effects.", "Bloom doesn't burn through", "SSAO gives contact", "Pass order is correct")
          ]),
          l("e3-04", "MSAA, TAA and image quality", 40, 60, "Each anti-aliasing has a cost and characteristic artifacts.", [
            lead("MSAA samples the geometry multiple times, TAA spreads the samples over time. There is no perfect solution — there is a choice between edge quality, blur and cost."),
            h("MSAA"),
            p("MSAA works in the rasterization stage: more samples per pixel, then resolve. It deals well with geometry edges, but not with shader aliasing (e.g. thin meshes). In D3D12 it requires separate resources and resolve."),
            code("C++", "MSAA — Configuration", `DXGI_SAMPLE_DESC sample = {};
sample.Count = 4;
sample.Quality = 0;

// MSAA + RTV texture, then ResolveSubresource to 1x texture
commandList->ResolveSubresource(
  resolved.Get(), 0, msaaTexture.Get(), 0,
  DXGI_FORMAT_R8G8B8A8_UNORM);`),
            h("YEAH"),
            p("Temporal AA shifts the projection by sub-pixel jitter in each frame and combines the history. It gives smooth edges and stabilizes effects, but may blur motion and leave ghosting."),
            list(
              "Projection jitter by a fraction of a pixel.",
              "Reprojection of history based on camera and object movement.",
              "Clamp history to reduce ghosting.",
              "Disable TAA for UI and sharp elements if necessary."
            ),
            h("Choice"),
            p("For the editor and models, MSAA is sometimes sufficient. For games with movement, TAA gives more. In ray tracing, TAA is often combined with a denoiser. Always judge on a moving image, not just a freeze frame."),
            tip("Test on the move", "Anti-aliasing is evaluated in motion. A static shot can hide ghosting, flickering and blurring that spoil the impression."),
            warn("Do not combine MSAA with postprocessing without resolve. Full screen effects do not read MSAA textures directly — resolve samples first."),
            exercise("AA comparison", "Render the same scene without AA, with MSAA 4× and with TAA. Record a short camera movement and assess stability and sharpness.", "MSAA smoothes the edges", "TAA stabilizes the image", "You know the cost of both")
          ])
          ]
        }
    ],
    quiz: {
      title: "Quiz: Modern Render",
      questions: [
        {
          q: "In what space should lighting take place?",
          options: ["sRGB", "Linear", "HSL", "Byte"],
          answer: 1,
          explain: "Light calculations are performed linearly; conversion to sRGB is a presentation step."
        },
        {
          q: "What does the Fresnel function in PBR describe?",
          options: ["Texture color", "Increased reflection at grazing angles", "The number of mipmaps", "Depth format"],
          answer: 1,
          explain: "Fresnel describes how the contribution of reflection increases when viewed from a large angle."
        },
        {
          q: "When should tonemapping be performed?",
          options: ["Before lighting", "After lighting and effects, before saving to sRGB", "When loading textures", "Instead of vsync"],
          answer: 1,
          explain: "Tonemapping compresses linear HDR at the end of the chain, before converting to sRGB."
        },
        {
          q: "What is the difference between TAA and MSAA?",
          options: ["TAA samples over time, MSAA samples per pixel", "TAA only runs on the CPU", "MSAA does not smooth edges", "There is no difference"],
          answer: 0,
          explain: "TAA combines frames over time, and MSAA performs multiple samples per pixel in one frame."
        }
      ]
    }
  });
})();
