/* VERTEX — English course: Ray tracing in DirectX (dx12) */
window.WIZJA_LANG = "en";
(function () {
  const { p, h, lead, list, steps, tip, warn, note, keys, quote, code, exercise, l, c } = window.VD;

  c({
    id: "dxr",
    title: "Ray tracing in DirectX",
    subtitle: "Acceleration structures, DXR shaders and hybrid rendering.",
    level: "Advanced",
    hours: 4,
    palette: ["#a78bfa","#22d3ee"],
    motif: "ray",
    icon: "target",
    description: "DirectX Raytracing changes the way you think about rendering: instead of rasterizing everything, you send rays. This course demonstrates BLAS, TLAS, shader tables, and a practical hybrid approach.",
    outcomes: [
      "You understand the difference between BLAS and TLAS.",
      "You write ray generation, closest hit and miss shader.",
      "You are building a hybrid render with DXR shadows and reflections."
    ],
    modules: [
        {
          title: "Rays in practice",
          lessons: [
          l("e5-01", "How DXR works", 40, 60, "Ray tracing is a nearest hit query, not a magic renderer.", [
            lead("DXR does not replace the graphics pipeline. Adds the ability to send rays and trigger shaders on hit. In practice, rasterization is combined with ray tracing."),
            h("Three pillars"),
            list(
              "<strong>Acceleration structure</strong> — a structure that accelerates ray tests.",
              "<strong>Ray tracing pipeline</strong> — ray generation shaders, hit, miss.",
              "<strong>Shader binding table</strong> — mapping shaders to hits."
            ),
            p("Radius is origin, direction, tmin and tmax. The GPU checks intersections with geometry in BLAS/TLAS and calls the appropriate shader. You decide what to do with the hit."),
            h("Applications"),
            list(
              "Real-time shadows and reflections.",
              "Ambient occlusion and global illumination.",
              "Offline or hybrid ray tracing.",
              "Effects requiring precise visibility."
            ),
            code("HLSL", "TraceRay", `RayDesc ray;
ray.Origin = cameraPos;
ray.Direction = normalize(worldPos - cameraPos);
ray.TMin = 0.001f;
ray.TMax = 1000.0f;

Payload payload;
TraceRay(scene, RAY_FLAG_NONE, 0xFF, 0, 0, 0, ray, payload);`),
            tip("Start with the shadows", "Shadows are the simplest application of DXR: one ray from a point to a light. The effect is visible and the implementation is smaller than full path tracing."),
            warn("Ray tracing is not free. Each ray costs money. Too many rays per pixel will kill the frame even on a powerful GPU."),
            exercise("Concept map", "Draw a flow: BLAS → TLAS → TraceRay → hit/miss → color. Add where the shadow ray would appear in your renderer.", "You understand BLAS/TLAS", "You know the role of the SBT", "You know where to attach the shade")
          ]),
          l("e5-02", "BLAS and TLAS", 46, 60, "Two structures that determine ray tracing performance.", [
            lead("BLAS describes a single geometry. TLAS describes instances in a scene and references BLAS. This hierarchy allows you to quickly discard entire groups of triangles."),
            h("BLAS"),
            p("You build BLAS from vertex buffers and index buffers. It is either immutable or updated (refit). For animated meshes, a refit can be cheaper than a full rebuild."),
            code("C++", "BLAS geometry", `D3D12_RAYTRACING_GEOMETRY_DESC geo = {};
geo.Type = D3D12_RAYTRACING_GEOMETRY_TYPE_TRIANGLES;
geo.Triangles.VertexBuffer.StartAddress = vertexBuffer->GetGPUVirtualAddress();
geo.Triangles.VertexBuffer.StrideInBytes = sizeof(Vertex);
geo.Triangles.VertexCount = vertexCount;
geo.Triangles.IndexBuffer = indexBuffer->GetGPUVirtualAddress();
geo.Triangles.IndexCount = indexCount;
geo.Triangles.IndexFormat = DXGI_FORMAT_R32_UINT;
geo.Flags = D3D12_RAYTRACING_GEOMETRY_FLAG_OPAQUE;`),
            h("TLAS"),
            p("TLAS consists of instances. Each instance has a transform, mask, and index to BLAS. This is where you decide which objects are visible to the rays."),
            code("C++", "TLAS instance", `D3D12_RAYTRACING_INSTANCE_DESC inst = {};
inst.InstanceID = 0;
inst.InstanceContributionToHitGroupIndex = 0;
inst.InstanceMask = 0xFF;
inst.Transform = { 1,0,0,0, 0,1,0,0, 0,0,1,0 };
inst.AccelerationStructure = blas->GetGPUVirtualAddress();`),
            h("Construction"),
            steps(
              "Query sizes via GetRaytracingAccelerationStructurePrebuildInfo.",
              "Alk the scratch and result buffers in the UAV heap.",
              "Call BuildRaytracingAccelerationStructure in the command list.",
              "Set up a UAV barrier and use the structure in the shader."
            ),
            tip("Build asynchronously", "Large BLAS take a long time to build. Execute them on a compute queue or in the background, away from the critical frame path."),
            warn("Before using the structure in TraceRay, you need to set up the UAV barrier. Without it, the GPU may read incomplete data and hang."),
            exercise("Scene with two BLAS", "Build a dual-grid BLAS and a dual-instance TLAS. Check in PIX that the structures have the correct sizes.", "BLAS arise", "TLAS has two instances", "The barriers are set")
          ]),
          l("e5-03", "Ray generation, closest hit and miss", 48, 60, "Three shaders that turn ray into color.", [
            lead("Ray generation shader runs per pixel or dispatch. Sends out a beam. Closest hit calculates the color of the hit. Miss decides what you see when the beam doesn't hit anything."),
            h("Ray generation"),
            code("HLSL", "raygen", `[shader("raygeneration")]
void RayGen() {
  uint2 pixel = DispatchRaysIndex().xy;
  float2 uv = (pixel + 0.5f) / DispatchRaysDimensions().xy;

  RayDesc ray;
  ray.Origin = cameraPos;
  ray.Direction = normalize(rayDirFromUV(uv));
  ray.TMin = 0.001f;
  ray.TMax = 10000.0f;

  Payload payload = { float3(0,0,0), 1.0f };
  TraceRay(tlas, RAY_FLAG_NONE, 0xFF, 0, 0, 0, ray, payload);
  output[pixel] = float4(payload.color, 1.0f);
}`),
            h("Closest hit"),
            p("You get hit attributes: barycentric coordinates, primitive index, instance. Based on this, you calculate normal, UV and material, and then light."),
            code("HLSL", "closest hit", `[shader("closesthit")]
void ClosestHit(inout Payload payload, in Attributes attr) {
  float3 bary = attr.barycentrics;
  float3 n = normalize(interpolateNormal(bary));
  float3 lightDir = normalize(sunDir);

  float ndotl = saturate(dot(n, lightDir));
  payload.color = albedo * ndotl;
}`),
            h("Miss"),
            code("HLSL", "miss", `[shader("miss")]
void Miss(inout Payload payload) {
  payload.color = environmentColor;
}`),
            h("Shader binding table"),
            p("SBT maps shaders to records. Wrong offset in SBT is one of the most common DXR errors — the ray hits the wrong geometry or the shader does not start at all."),
            tip("Start with one material", "Make your first ray tracer with one hit and miss shader. Only then add multiple materials and SBT records."),
            warn("Payload must be defined consistently across raygen, closest hit and miss. Different structures in different shaders are undefined behavior."),
            exercise("First ray", "Write raygen, closest hit and miss for one bullet. Display hit and background color. Run in Visual Studio with the debug layer.", "The beam hits the ball", "Miss returns the background", "No SBT errors")
          ]),
          l("e5-04", "Hybrid render and denoise", 44, 60, "Rasterize where it's fast. Rays where they provide quality.", [
            lead("Full real-time path tracing is expensive. Hybrid combines rasterization with rays: you rasterize G-buffer and then count shadows, reflections or AO with rays."),
            h("Hybrid pipeline"),
            steps(
              "Rasterize scene to G-buffer (albedo, normal, depth).",
              "Build or update TLAS.",
              "Send shadow/reflection rays from a full screen pass.",
              "Denoise the result and combine with the image.",
              "Tonemap and present."
            ),
            code("HLSL", "shadow from a ray", `float3 ShadowRay(float3 position, float3 normal) {
  RayDesc ray;
  ray.Origin = position + normal * 0.01f;
  ray.Direction = sunDir;
  ray.TMin = 0.0f;
  ray.TMax = 1000.0f;

  ShadowPayload payload = { 1.0f };
  TraceRay(tlas, RAY_FLAG_ACCEPT_FIRST_HIT_AND_END_SEARCH,
    0xFF, 0, 0, 0, ray, payload);
  return payload.visibility;
}`),
            h("Denoising"),
            p("Few samples per pixel produce noise. Denoiser uses G-buffer, history and statistics to smooth the image without blurring the edges. It can be temporal or spatial."),
            list(
              "Temporal denoiser needs motion and history vectors.",
              "Surround works on one frame, but blurs detail.",
              "Combine denoise with TAA to stabilize the result.",
              "Watch out for ghosting and loss of fine shadows."
            ),
            h("Ray budget"),
            p("One shadow radius per pixel is often a good start. Count reflections at a lower resolution and smooth them out. Don't try path tracing with multiple reflections at once."),
            tip("Compare with reference", "Make an offline version with a large number of samples and compare the hybrid. Without references, it's easy to get used to mistakes."),
            warn("Denoiser will not repair bad input. If the normal or depth is incorrect, artifacts will remain. First refine the G-buffer."),
            exercise("DXR Shadows", "Add shadow rays to the rasterized render. Compare with shadow maps. Measure GPU cost and evaluate quality.", "Shadows are correct", "The cost is measurable", "No noise after denoise")
          ])
          ]
        }
    ],
    quiz: {
      title: "Quiz: ray tracing in DirectX",
      questions: [
        {
          q: "What is BLAS?",
          options: ["Vertex buffer", "Accelerating structure for a single geometry", "Texture format", "Copy queue"],
          answer: 1,
          explain: "BLAS describes a single geometry and is used to quickly test radii."
        },
        {
          q: "What is TLAS used for?",
          options: ["For scene instance description and BLAS references", "For shader compilation", "For depth recording", "To create a window"],
          answer: 0,
          explain: "TLAS groups instances and points to BLAS to create a scene hierarchy."
        },
        {
          q: "Which shader calculates the hit color?",
          options: ["ray generation", "closest hit", "miss", "vertex"],
          answer: 1,
          explain: "Closest hit triggers on the closest hit and counts the color or further bounces."
        },
        {
          q: "What does a denoiser do?",
          options: ["Increases the number of rays", "Reduces noise from a small number of samples", "Compresses textures", "Builds BLAS"],
          answer: 1,
          explain: "Denoiser smoothes noise using G-buffer, history or statistics."
        }
      ]
    }
  });
})();
