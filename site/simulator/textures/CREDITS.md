# Texture credits

- `fanion_9e.webp`: from the Godot port (`assets/textures/insignia/fanion_9e.png`).
- `ground_<kind>_<size>.webp` (2026-12-03): packed by `tools/terrain-tex.py` from Poly Haven textures, all CC0 1.0
  (https://creativecommons.org/publicdomain/zero/1.0/), downloaded at 1K (JPG, colour and OpenGL normal map):
  - `grass`: Sparse Grass (`sparse_grass`), https://polyhaven.com/a/sparse_grass
  - `earth`: Dirt Floor (`dirt_floor`), https://polyhaven.com/a/dirt_floor
  - `mud`: Brown Mud 02 (`brown_mud_02`), https://polyhaven.com/a/brown_mud_02
  - `road`: Park Dirt (`park_dirt`), https://polyhaven.com/a/park_dirt
  The original JPGs (9.1 MB in all) are not kept in the repository; to rebuild, download the `*_diff_1k.jpg` and
  `*_nor_gl_1k.jpg` of each into one folder and run `python3 -I tools/terrain-tex.py <folder> textures`.
