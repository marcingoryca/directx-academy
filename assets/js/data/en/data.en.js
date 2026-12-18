/* ============================================================
   VERTEX — English data: paths and achievements
   Loaded after data.js and before i18n.js.
   ============================================================ */
window.VERTEX_DATA = window.VERTEX_DATA || {};

window.VERTEX_DATA.enPaths = [
  {
    "id": "dx11",
    "label": "Track 01",
    "title": "DirectX 11 — foundations",
    "accent": "green",
    "description": "Understand the graphics pipeline and write your first renderer in D3D11: from device and swap chain to light, textures and shadows. Perfect start before DirectX 12.",
    "courses": [
      "fundamenty",
      "pierwszy-trojkat",
      "zasoby",
      "tekstury",
      "swiatlo"
    ]
  },
  {
    "id": "dx12",
    "label": "Track 02",
    "title": "DirectX 12 — Production",
    "accent": "blue",
    "description": "Enter the explicit D3D12 model: command lists, descriptors, PSO, barriers and synchronization. Then HDR, PBR, performance and ray tracing in DXR.",
    "courses": [
      "d3d12-podstawy",
      "deskryptory",
      "nowoczesny-render",
      "wydajnosc",
      "dxr"
    ]
  }
];

window.VERTEX_DATA.enAchievements = [
  {"id": "first-shader", "title": "First shader", "desc": "Complete your first lesson.", "icon": "spark"},
  {"id": "warm-up", "title": "Warm-up", "desc": "Complete 5 lessons.", "icon": "zap"},
  {"id": "half-way", "title": "Halfway there", "desc": "Complete 20 lessons.", "icon": "target"},
  {"id": "course-clear", "title": "Passed", "desc": "Complete any course in its entirety.", "icon": "award"},
  {"id": "perfect", "title": "Flawless", "desc": "Get 100% on the quiz.", "icon": "star"},
  {"id": "triangle", "title": "First triangle", "desc": "Complete the first triangle course.", "icon": "play"},
  {"id": "modern", "title": "New pipeline", "desc": "Complete the DirectX 12 Basics course.", "icon": "grid"},
  {"id": "bindless", "title": "No limits", "desc": "Complete the Efficiency and Scale course.", "icon": "layers"},
  {"id": "raytracer", "title": "Ray tracer", "desc": "Complete the ray tracing course.", "icon": "camera"},
  {"id": "streak", "title": "Rhythm", "desc": "Study 3 days in a row.", "icon": "flame"},
  {"id": "collector", "title": "Collector", "desc": "Complete two courses.", "icon": "layers"},
  {"id": "master", "title": "Master of graphics", "desc": "Complete all lessons on the platform.", "icon": "trophy"}
];
