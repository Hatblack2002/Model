# HELIOS-M4 — Sonda Orbital de Inspección (Asset 3D Game-Ready)

Asset de ejemplo generado **100% por código** con **Baku `0.7.5` (Blender `5.3.0` + Psychoscript)**, con geometría paramétrica biselada, cavidades reales, simetría `+X / -X` con inversión de winding (sin escalas negativas), mapas PBR PNG embebidos y 3 clips de animación NLA listos para Godot, Unity y Three.js.

## Dimensiones reales y orientación

- Escala: **1:1 en metros**
- Envergadura total (`X`): **1.65 m** (entre bordes exteriores de góndolas entubadas)
- Longitud total (`Y` Blender / `Z` glTF): **~0.94 m**
- Altura con mástil de radar: **~0.76 m**
- Orientación exportada (glTF 2.0): `+Y` arriba, `+Z` frente, `+X` estribor
- Base de apoyo: patines con zapatas de caucho asentadas a `Y = 0.0 m`

## Estadísticas de malla

- Archivo: `public/assets/helios_m4.glb` (**1.3 MB**)
- Objetos / mallas: **103** (110 nodos con pivotes)
- Triángulos totales: **10,616**
- Vértices: **5,484**
- Validación Baku (`scene.validate`): **0 errores, 0 advertencias**

| Objeto principal | Triángulos | Material |
| :--- | ---: | :--- |
| `Nacelle_Shroud_Port` / `Stbd` | 648 c/u | `Mat_Hull_Ceramic` |
| `Radar_Dish_Reflector` | 448 | `Mat_Hull_Ceramic` |
| `Nose_Optical_Collar` | 336 | `Mat_Chassis_Slate` |
| `Gimbal_Camera_Barrel` | 288 | `Mat_Chassis_Slate` |
| `Nacelle_Intake_Lip_Port` / `Stbd` | 288 c/u | `Mat_Chassis_Slate` |
| `Radar_Dish_Foil` | 288 | `Mat_Thermal_Foil` |
| `Aft_Nozzle_Port` / `Stbd` | 264 c/u | `Mat_Frame_Titanium` |
| `Gimbal_Optic_Lens` | 240 | `Mat_Optic_Lens` |

## Materiales PBR embebidos (15 imágenes PNG)

- `Mat_Hull_Ceramic` — Albedo sRGB, Roughness lineal, Normal Sobel **512×512** (intensidad `0.24`), clearcoat `0.36`.
- `Mat_Chassis_Slate` — Albedo sRGB, Roughness lineal, Normal Sobel **256×256** (intensidad `0.22`).
- `Mat_Frame_Titanium` — Aluminio/titanio cepillado **256×256**, metalicidad `0.94`, normal `0.14`.
- `Mat_Accent_Ochre` — Esmalte industrial ocre **256×256**, clearcoat `0.38`, normal `0.20`.
- `Mat_Thermal_Foil` — Lámina térmica dorada arrugada **256×256**, metalicidad `0.96`, normal `0.42`.
- Acabados complementarios: `Mat_Ring_Brass`, `Mat_Grip_Rubber`, `Mat_Optic_Lens`, `Mat_Emissive_Cyan`, `Mat_Emissive_Amber`, `Mat_Beacon_Port`, `Mat_Beacon_Stbd`.

## Clips de animación embebidos (24 fps)

| Clip | Duración | Tipo | Pivotes animados |
| :--- | ---: | :--- | :--- |
| `Flight_Hover` | 2.0 s | Loop | `Rotor_Stbd`, `Rotor_Port` |
| `Sensor_Sweep` | 4.0 s | Loop | `Gimbal_Yaw`, `Gimbal_Pitch`, `Radar_Mast` |
| `Payload_Deploy` | 2.5 s | One-shot | `BayDoor_Starboard`, `BayDoor_Port` |

## Regeneración por consola

```sh
ROOT="$(pwd)/baku-assets/helios-m4"
ba --session helios_build script --timeout_ms 600000 --root "$ROOT" --module_paths "$ROOT" --path "build_helios.js"
cp "$ROOT/helios_m4.glb" public/assets/helios_m4.glb
```

## Origen de la geometría

- **100% procedural (Baku + Psychoscript)**: al no adjuntarse un boceto CAD de entrada, todas las dimensiones y siluetas fueron definidas paramétricamente en `dimensions.js`.
