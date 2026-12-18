/* VERTEX — English course: Light and shadows (dx11) */
window.WIZJA_LANG = "en";
(function () {
  const { p, h, lead, list, steps, tip, warn, note, keys, quote, code, exercise, l, c } = window.VD;

  c({
    id: "swiatlo",
    title: "Light and shadows",
    subtitle: "Normals, lighting models, shadow maps and correct tone.",
    level: "Intermediate",
    hours: 3,
    palette: ["#a3e635","#14b8a6"],
    motif: "light",
    icon: "sun",
    description: "Geometry and textures are not yet a painting. This course teaches you how to count light in a shader, how to build shadow maps, and why HDR and tonemapping change everything.",
    outcomes: [
      "You count the lighting in the world space and view.",
      "You implement Blinn-Phong and depth map shadows.",
      "You understand HDR, exposure and tonemapping."
    ],
    modules: [
        {
          title: "Physics in shader",
          lessons: [
          l("d5-01", "Normals and spaces", 38, 60, "Light depends on direction. You need to know what space you are counting in.", [
            lead("The normal is a vector perpendicular to the surface. If you mix up the space — world, view, tangent — the lighting will start to \"escape\" as the camera rotates."),
            h("Three spaces"),
            list(
              "<strong>Local</strong> — model coordinates.",
              "<strong>World</strong> — common stage layout; here you usually count directional light.",
              "<strong>View</strong> — camera at the beginning of the layout; convenient for specular and screen effects."
            ),
            p("Normally you transform with the world matrix, but with non-uniform scaling you need the inverse of the transpose. Otherwise, the normals cease to be perpendicular to the surface."),
            code("HLSL", "normal to the world", `float3x3 normalMatrix = (float3x3)worldInverseTranspose;

VSOutput VSMain(VSInput input) {
  VSOutput output;
  float4 worldPos = mul(float4(input.position, 1.0f), world);
  output.worldPos = worldPos.xyz;
  output.normal = normalize(mul(input.normal, normalMatrix));
  output.position = mul(worldPos, viewProjection);
  return output;
}`),
            h("Direction to the light"),
            p("For directional light, the vector is constant. For the point one you count <code>normalize(lightPos — worldPos)</code>. Always normalize after interpolation — interpolated normals do not have length 1."),
            code("HLSL", "direction and distance", `float3 L = normalize(lightPosition - input.worldPos);
float distance = length(lightPosition - input.worldPos);
float attenuation = 1.0f / (1.0f + 0.1f * distance + 0.01f * distance * distance);`),
            tip("Draw normals", "In debug mode, return <code>normal * 0.5 + 0.5</code> as color. You will immediately see whether the vectors are correct and whether the normal map is not reversed."),
            warn("Don't count light in local space if there is light in the world. This is a classic mistake that only looks good for the object at the origin."),
            exercise("Normal visualization", "Add a debug mode that displays world normals. Rotate the model and check if the colors change according to the orientation.", "Normals are normalized", "Scaling does not spoil direction", "Debug works")
          ]),
          l("d5-02", "Blinn-Phong and materials", 42, 60, "Three ingredients that create a readable form: ambient, diffuse and specular.", [
            lead("Blinn-Phong is not physically correct, but he is great at teaching relationships. You will understand the difference between scattered light and reflection before moving on to PBR."),
            h("Model"),
            p("Diffuse depends on the angle between the normal and the light direction. Specular from the angle between the normal and the half vector. Ambient means minimal visibility in the shade — it does not replace global lighting."),
            code("HLSL", "Blinn-Phong", `float3 N = normalize(input.normal);
float3 L = normalize(lightDir);
float3 V = normalize(cameraPos - input.worldPos);
float3 H = normalize(L + V);

float NdotL = saturate(dot(N, L));
float NdotH = saturate(dot(N, H));

float3 diffuse = albedo * lightColor * NdotL;
float3 specular = lightColor * pow(NdotH, shininess) * specularStrength;
float3 ambient = albedo * ambientColor;

float3 color = ambient + diffuse + specular;`),
            h("Material is not only color"),
            list(
              "Shininess controls the size of the reflex.",
              "SpecularStrength — Its intensity.",
              "Albedo should be linear.",
              "Ambient set low; too high kills the contrast."
            ),
            h("Many lights"),
            p("Instead of copying the code, keep the array of lights in a constant buffer and sum the contribution in a loop. Beware of register limit and pixel cost."),
            code("HLSL", "sum of lights", `float3 result = ambient;
[unroll]
for (int i = 0; i < lightCount; ++i) {
  float3 L = normalize(lights[i].position - input.worldPos);
  float NdotL = saturate(dot(N, L));
  result += albedo * lights[i].color * NdotL;
}`),
            tip("Start with one light", "Only when one light gives a clear form, add the second one. Lots of dim lights quickly turn the scene into flat noise."),
            warn("Don't use ambient to \"save\" dark places. If the shadow is unreadable, add fill light or reflection, rather than raising the ambient globally."),
            exercise("Three lights", "Build a scene with key, fill and rim. Change the intensity and color of each light. Save the settings that give you the best readability.", "Key draws a form", "Fill does not kill shadow", "Rim separates the silhouette")
          ]),
          l("d5-03", "Shadow maps and PCF", 46, 60, "Shadow is a question: whether, from the point of view of light, something obscures this fragment.", [
            lead("Shadow mapping renders the scene from a light perspective and records the depth. In the second pass, you compare the depth of the fragment with the map. If it's further away, it's in the shadow."),
            h("First pass"),
            steps(
              "Create a depth texture (e.g. D32_FLOAT) and a DSV view.",
              "Build a view and light projection matrix.",
              "Render the scene to a depth map with a simple shader.",
              "Bind map as SRV in main run."
            ),
            code("HLSL", "shadow pass — VS", `VSOutput VSMain(VSInput input) {
  VSOutput output;
  output.position = mul(float4(input.position, 1.0f),
                        lightViewProjection);
  return output;
}

// PS may return void — only the depth is saved.`),
            h("Second pass"),
            p("In a pixel shader, transform the world position to light space, make a perspective division and compare the depth with the map. Add bias to avoid acne."),
            code("HLSL", "shadow with bias", `float4 lightPos = mul(float4(input.worldPos, 1.0f), lightViewProjection);
float3 proj = lightPos.xyz / lightPos.w;
float2 uv = proj.xy * 0.5f + 0.5f;
uv.y = 1.0f - uv.y;

float depth = shadowMap.Sample(samplerPoint, uv).r;
float bias = max(0.0025f * (1.0f - dot(N, L)), 0.0005f);
float shadow = (proj.z - bias > depth) ? 0.0f : 1.0f;`),
            h("PCF — Soft Edges"),
            p("Instead of one comparison, make several in the neighborhood and average them. This is Percentage Closer Filtering. The cost goes up, but the shade is no longer jagged."),
            code("HLSL", "PCF 3x3", `float shadow = 0.0f;
float2 texel = 1.0f / shadowMapSize;
for (int y = -1; y <= 1; ++y)
  for (int x = -1; x <= 1; ++x) {
    float d = shadowMap.Sample(samplerPoint, uv + float2(x, y) * texel).r;
    shadow += (proj.z - bias > d) ? 0.0f : 1.0f;
  }
shadow /= 9.0f;`),
            tip("Bias depends on the angle", "The further the surface is turned away from the light, the greater the bias needed. Constant bias either spoils the shadow contact or does not remove the acne."),
            warn("Shadow acne and peter-panning are two ends of the same scale. Too little bias gives streaks, too much bias takes the shadow away from the object."),
            exercise("Shadow Map", "Add a directional shadow to the triangle scene. Compare the effect with fixed and angle-dependent bias. Enable PCF 3×3.", "The shadow is visible", "No acne", "The edges are soft")
          ]),
          l("d5-04", "HDR, exposure and tonemapping", 36, 60, "Why an image rendered in LDR looks flat.", [
            lead("Light can have values ​​greater than 1. If you save it to plain UNORM, anything above 1 will be truncated. HDR preserves these values ​​and tonemapping maps them to the screen."),
            h("Render target HDR"),
            p("Use the format <code>R16G16B16A16_FLOAT</code>. The sun, reflections and emission can have values ​​of 5, 20 or 100. Only at the end you decide how to show them on the monitor."),
            code("C++", "HDR target", `DXGI_FORMAT hdrFormat = DXGI_FORMAT_R16G16B16A16_FLOAT;
// texture, RTV and SRV in this format
// after render: fullscreen tonemapping pass`),
            h("Exposure and curve"),
            p("Exposure scales the scene: <code>color * exposure</code>. Tonemapping compresses the range. ACES gives a cinematic contrast, Reinhard is simpler, and linear filters burn out quickly."),
            code("HLSL", "ACES — Simplification", `float3 ACESFilm(float3 x) {
  const float a = 2.51f, b = 0.03f, c = 2.43f;
  const float d = 0.59f, e = 0.14f;
  return saturate((x * (a * x + b)) / (x * (c * x + d) + e));
}

float3 hdr = sceneTex.Sample(samplerLinear, uv).rgb;
float3 mapped = ACESFilm(hdr * exposure);
float3 srgb = pow(mapped, 1.0f / 2.2f);
return float4(srgb, 1.0f);`),
            h("Bloom in one sentence"),
            p("Bloom extracts bright areas, blurs them and adds them back. This is an optical effect, not mandatory. First, master the correct tone and exposure."),
            tip("Compare before and after", "Take a screenshot without and with tonemapping. You will see how much information you lose by cutting HDR to 0..1."),
            warn("Do not apply gamma twice. If the texture is sRGB and then you manually do pow(1/2.2), the color will become too light and washed out."),
            exercise("Tonemapping", "Render the scene to HDR and add a full screen pass with exposure and ACES. Compare with direct writing to LDR.", "HDR is not clipped", "Exposure works", "ACES gives contrast")
          ])
          ]
        }
    ],
    quiz: {
      title: "Quiz: Light and Shadows",
      questions: [
        {
          q: "Why does normal need to be normalized after interpolation?",
          options: ["To increase the number of pixels", "Because interpolated vectors do not have length 1", "To enable culling", "To change the texture format"],
          answer: 1,
          explain: "Linear interpolation between normalized vectors produces a vector with length less than 1."
        },
        {
          q: "What does a shadow map store?",
          options: ["Scene color", "Depth from the light's perspective", "Normal map", "Exposure level"],
          answer: 1,
          explain: "Shadow map is a depth buffer rendered from the light's point of view."
        },
        {
          q: "Why is bias used in shadow mapping?",
          options: ["To speed up compilation", "To reduce shadow acne", "To increase the resolution", "To disable culling"],
          answer: 1,
          explain: "Bias shifts the depth comparison, reducing surface self-shading."
        },
        {
          q: "Why do we render to HDR?",
          options: ["To reduce memory", "To keep light values greater than 1", "To avoid shaders", "To disable vsync"],
          answer: 1,
          explain: "Float formats store a wide range of brightness, which is then compressed by tonemapping."
        }
      ]
    }
  });
})();
