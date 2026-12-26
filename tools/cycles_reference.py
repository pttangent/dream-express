#!/usr/bin/env python3
"""Render a small, deterministic Cycles reference image from a scene JSON file.

The JSON deliberately stays close to the data consumed by the Three.js/C++
viewer.  Its coordinates are right-handed, Y-up, -Z-forward coordinates.  The
Blender scene is Z-up, so every point/vector is converted with ``(x, -z, y)``.
``sun`` is a vector from the scene toward the sun, so the light's emitted
direction is its negation after that conversion.

Usage (from the repository root)::

    /Applications/Blender.app/Contents/MacOS/Blender \
        -b --factory-startup --python tools/cycles_reference.py -- \
        .work/10.json .work/truth.png [samples=128] [width=1280]

The optional arguments may also be plain positional numbers (``128 1280``).
The PNG is written at the requested path and a linear 16-bit OpenEXR is written
next to it with the same stem.
"""

from __future__ import annotations

import json
import math
import os
import struct
import sys
from typing import Any, Iterable, Mapping, Sequence

import bpy
from mathutils import Vector


DEFAULT_ALBEDO = (0.45, 0.45, 0.45)
DEFAULT_ROUGHNESS = 0.72
DEFAULT_METALLIC = 0.0
DEFAULT_CAMERA_FOV = 60.0
DEFAULT_WIDTH = 1280
DEFAULT_SAMPLES = 128


def _finite(value: Any, default: float = 0.0) -> float:
    """Return a finite float without allowing malformed JSON to poison a scene."""

    try:
        result = float(value)
    except (TypeError, ValueError):
        return default
    return result if math.isfinite(result) else default


def _vec3(value: Any, fallback: Sequence[float]) -> tuple[float, float, float]:
    if not isinstance(value, (list, tuple)) or len(value) < 3:
        return (float(fallback[0]), float(fallback[1]), float(fallback[2]))
    return (_finite(value[0], fallback[0]), _finite(value[1], fallback[1]), _finite(value[2], fallback[2]))


def _positive_vec3(value: Any, fallback: Sequence[float]) -> tuple[float, float, float]:
    result = _vec3(value, fallback)
    return (max(0.0, result[0]), max(0.0, result[1]), max(0.0, result[2]))


def _to_blender(value: Sequence[float]) -> tuple[float, float, float]:
    """Convert the input's right-handed Y-up frame into Blender's Z-up frame."""

    return (float(value[0]), -float(value[2]), float(value[1]))


def _set_input(node: Any, names: Iterable[str], value: Any) -> bool:
    """Set the first socket present in a Blender version's node API."""

    for name in names:
        socket = node.inputs.get(name)
        if socket is not None:
            socket.default_value = value
            return True
    return False


def _normalised_radiance(rgb: Sequence[float]) -> tuple[tuple[float, float, float], float]:
    """Represent an arbitrary linear RGB radiance with a colour and strength.

    Blender's light colour UI is bounded on some versions.  Factoring out the
    largest component keeps values above one intact while preserving the exact
    RGB product (colour * strength).
    """

    values = tuple(max(0.0, _finite(channel)) for channel in rgb[:3])
    strength = max(values)
    if strength <= 0.0:
        return (0.0, 0.0, 0.0), 0.0
    return tuple(channel / strength for channel in values), strength


def _clear_scene() -> None:
    """Remove startup objects while leaving the user's filesystem untouched."""

    for obj in list(bpy.data.objects):
        bpy.data.objects.remove(obj, do_unlink=True)


def _material_values(payload: Any) -> tuple[tuple[float, float, float], float, float, tuple[float, float, float], str]:
    if not isinstance(payload, Mapping):
        payload = {}
    albedo = _positive_vec3(payload.get("albedo"), DEFAULT_ALBEDO)
    roughness = max(0.0, min(1.0, _finite(payload.get("rough", payload.get("roughness", DEFAULT_ROUGHNESS)), DEFAULT_ROUGHNESS)))
    metallic = max(0.0, min(1.0, _finite(payload.get("metal", payload.get("metallic", DEFAULT_METALLIC)), DEFAULT_METALLIC)))
    emission = _positive_vec3(payload.get("emission"), (0.0, 0.0, 0.0))
    kind = str(payload.get("kind", "")).strip().lower()
    return albedo, roughness, metallic, emission, kind


def _make_material(name: str, payload: Any):
    """Create one linear-colour Principled material, with grain for cast/floor."""

    albedo, roughness, metallic, emission, kind = _material_values(payload)
    material = bpy.data.materials.new(name=f"CyclesReference_{name}")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    links = material.node_tree.links
    nodes.clear()

    output = nodes.new("ShaderNodeOutputMaterial")
    output.name = "Material Output"
    output.location = (420.0, 0.0)
    bsdf = nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.name = "Physically Based Surface"
    bsdf.location = (40.0, 0.0)

    _set_input(bsdf, ("Base Color",), (*albedo, 1.0))
    _set_input(bsdf, ("Roughness",), roughness)
    _set_input(bsdf, ("Metallic",), metallic)
    # Blender 4+ split the old Emission socket into colour and strength.  The
    # fallback keeps this script useful with older Blender installations too.
    if not _set_input(bsdf, ("Emission Color",), (*emission, 1.0)):
        _set_input(bsdf, ("Emission",), (*emission, 1.0))
    _set_input(bsdf, ("Emission Strength",), 1.0)
    links.new(bsdf.outputs["BSDF"], output.inputs["Surface"])

    # Cast concrete and floor finishes get a very small, scale-stable grain.
    # This is procedural, uses no external assets, and leaves other material
    # kinds untouched so that metal/emissive test materials remain predictable.
    if kind in {"cast", "floor", "screed", "concrete"}:
        texture_coordinate = nodes.new("ShaderNodeTexCoord")
        texture_coordinate.name = "Object grain coordinates"
        texture_coordinate.location = (-640.0, -180.0)

        noise = nodes.new("ShaderNodeTexNoise")
        noise.name = "Subtle aggregate grain"
        noise.location = (-430.0, -160.0)
        noise.noise_dimensions = "3D"
        _set_input(noise, ("Scale",), 95.0)
        _set_input(noise, ("Detail",), 2.0)
        _set_input(noise, ("Roughness",), 0.58)
        if texture_coordinate.outputs.get("Generated") is not None:
            links.new(texture_coordinate.outputs["Generated"], noise.inputs["Vector"])

        bump = nodes.new("ShaderNodeBump")
        bump.name = "Microscopic surface relief"
        bump.location = (-20.0, -220.0)
        _set_input(bump, ("Strength",), 0.055 if kind in {"floor", "screed"} else 0.045)
        _set_input(bump, ("Distance",), 0.0015 if kind in {"floor", "screed"} else 0.002)
        links.new(noise.outputs["Fac"], bump.inputs["Height"])
        links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

        # Vary roughness by only a few hundredths around the supplied value.
        # A Map Range clamps the result to the physically meaningful interval.
        variation = min(0.08, 2.0 * min(roughness, 1.0 - roughness))
        if variation > 0.0:
            rough_map = nodes.new("ShaderNodeMapRange")
            rough_map.name = "Subtle roughness variation"
            rough_map.location = (-10.0, 120.0)
            rough_map.clamp = True
            _set_input(rough_map, ("From Min",), 0.0)
            _set_input(rough_map, ("From Max",), 1.0)
            _set_input(rough_map, ("To Min",), max(0.0, roughness - variation * 0.5))
            _set_input(rough_map, ("To Max",), min(1.0, roughness + variation * 0.5))
            links.new(noise.outputs["Fac"], rough_map.inputs["Value"])
            links.new(rough_map.outputs["Result"], bsdf.inputs["Roughness"])

    return material


def _build_mesh(scene_data: Mapping[str, Any], skip_proxies: bool = False):
    """Build all supplied polygons as one flat-shaded mesh object."""

    vertices: list[tuple[float, float, float]] = []
    polygons: list[list[int]] = []
    polygon_material_names: list[str] = []
    faces = scene_data.get("faces", [])
    if not isinstance(faces, list):
        faces = []

    for face in faces:
        if not isinstance(face, Mapping):
            continue
        if skip_proxies and face.get("proxy"):
            continue
        points = face.get("p")
        if not isinstance(points, list) or len(points) < 3:
            continue
        face_vertices: list[tuple[float, float, float]] = []
        for point in points:
            if not isinstance(point, (list, tuple)) or len(point) < 3:
                face_vertices = []
                break
            face_vertices.append(_to_blender((_finite(point[0]), _finite(point[1]), _finite(point[2]))))
        if len(face_vertices) < 3:
            continue
        start = len(vertices)
        vertices.extend(face_vertices)
        polygons.append(list(range(start, start + len(face_vertices))))
        polygon_material_names.append(str(face.get("mat", "__default__")))

    mesh = bpy.data.meshes.new("CyclesReferenceSharedMesh")
    mesh.from_pydata(vertices, [], polygons)
    mesh.update(calc_edges=True)
    # Duplicated per-face vertices plus use_smooth=False makes flat normals
    # unambiguous even when neighbouring faces meet at an acute angle.
    for polygon in mesh.polygons:
        polygon.use_smooth = False

    obj = bpy.data.objects.new("CyclesReferenceSurfaces", mesh)
    bpy.context.scene.collection.objects.link(obj)

    material_payloads = scene_data.get("materials", {})
    if not isinstance(material_payloads, Mapping):
        material_payloads = {}
    material_names: list[str] = [str(key) for key in material_payloads.keys()]
    for material_name in polygon_material_names:
        if material_name not in material_names:
            material_names.append(material_name)
    if not material_names:
        material_names.append("__default__")

    material_indices: dict[str, int] = {}
    for material_name in material_names:
        payload = material_payloads.get(material_name, {})
        material_indices[material_name] = len(obj.data.materials)
        obj.data.materials.append(_make_material(material_name, payload))

    for polygon, material_name in zip(mesh.polygons, polygon_material_names):
        polygon.material_index = material_indices.get(material_name, 0)
    return obj


def _make_visible_material(name: str, payload: Any, has_vertex_colors: bool):
    """Translate a small Three.js material description into a Cycles shader."""

    if not isinstance(payload, Mapping):
        payload = {}
    albedo = _positive_vec3(payload.get("color"), (1.0, 1.0, 1.0))
    roughness = max(0.0, min(1.0, _finite(payload.get("roughness"), 0.5)))
    metallic = max(0.0, min(1.0, _finite(payload.get("metalness"), 0.0)))
    opacity = max(0.0, min(1.0, _finite(payload.get("opacity"), 1.0)))
    emission = _positive_vec3(payload.get("emission"), (0.0, 0.0, 0.0))

    material = bpy.data.materials.new(name=f"CyclesReferenceVisible_{name}")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    links = material.node_tree.links
    nodes.clear()

    output = nodes.new("ShaderNodeOutputMaterial")
    output.name = "Visible Material Output"
    output.location = (520.0, 0.0)
    bsdf = nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.name = "Visible Physically Based Surface"
    bsdf.location = (180.0, 0.0)
    _set_input(bsdf, ("Base Color",), (*albedo, 1.0))
    _set_input(bsdf, ("Roughness",), roughness)
    _set_input(bsdf, ("Metallic",), metallic)
    if not _set_input(bsdf, ("Emission Color",), (*emission, 1.0)):
        _set_input(bsdf, ("Emission",), (*emission, 1.0))
    _set_input(bsdf, ("Emission Strength",), 1.0)

    if has_vertex_colors:
        try:
            colour = nodes.new("ShaderNodeVertexColor")
            colour.layer_name = "color"
            colour.location = (-120.0, 100.0)
            links.new(colour.outputs["Color"], bsdf.inputs["Base Color"])
        except Exception:
            # ShaderNodeAttribute is retained by Blender builds which do not
            # expose the newer Vertex Color node.
            colour = nodes.new("ShaderNodeAttribute")
            colour.attribute_name = "color"
            colour.location = (-120.0, 100.0)
            if colour.outputs.get("Color") is not None:
                links.new(colour.outputs["Color"], bsdf.inputs["Base Color"])

    if opacity < 0.999 or bool(payload.get("transparent")):
        transparent = nodes.new("ShaderNodeBsdfTransparent")
        transparent.location = (170.0, -180.0)
        mix = nodes.new("ShaderNodeMixShader")
        mix.location = (390.0, -40.0)
        _set_input(mix, ("Fac",), opacity)
        links.new(transparent.outputs["BSDF"], mix.inputs[1])
        links.new(bsdf.outputs["BSDF"], mix.inputs[2])
        links.new(mix.outputs["Shader"], output.inputs["Surface"])
    else:
        links.new(bsdf.outputs["BSDF"], output.inputs["Surface"])
    return material


def _build_visible_meshes(path: str):
    """Load source-owned room detail exported by mesh-reference.mjs."""

    with open(path, "r", encoding="utf-8") as handle:
        payload = json.load(handle)
    if not isinstance(payload, Mapping) or not isinstance(payload.get("meshes"), list):
        raise ValueError(f"visible mesh export is malformed: {path}")

    objects: list[Any] = []
    for mesh_index, entry in enumerate(payload["meshes"]):
        if not isinstance(entry, Mapping):
            continue
        raw_positions = entry.get("positions")
        if not isinstance(raw_positions, list) or len(raw_positions) < 9 or len(raw_positions) % 3:
            continue
        vertex_count = len(raw_positions) // 3
        vertices = [
            _to_blender((
                _finite(raw_positions[i * 3]),
                _finite(raw_positions[i * 3 + 1]),
                _finite(raw_positions[i * 3 + 2]),
            ))
            for i in range(vertex_count)
        ]
        raw_indices = entry.get("index")
        if not isinstance(raw_indices, list) or len(raw_indices) < 3 or len(raw_indices) % 3:
            raw_indices = list(range(vertex_count - vertex_count % 3))
        polygons: list[tuple[int, int, int]] = []
        for start in range(0, len(raw_indices) - 2, 3):
            try:
                indices = tuple(int(raw_indices[start + offset]) for offset in range(3))
            except (TypeError, ValueError):
                continue
            if all(0 <= index < vertex_count for index in indices):
                polygons.append(indices)
        if not polygons:
            continue

        mesh = bpy.data.meshes.new(f"CyclesReferenceVisibleMesh_{mesh_index}")
        mesh.from_pydata(vertices, [], polygons)
        mesh.update(calc_edges=True)
        for polygon in mesh.polygons:
            polygon.use_smooth = True

        raw_normals = entry.get("normals")
        if isinstance(raw_normals, list) and len(raw_normals) >= vertex_count * 3:
            loop_normals = []
            for loop in mesh.loops:
                i = loop.vertex_index * 3
                # The exporter keeps source meshes in the browser's Y-up
                # frame, just like room JSON.  Normals need the same handed
                # frame conversion as positions before becoming Blender
                # split-loop custom normals; leaving them untouched makes
                # otherwise smooth spheres and the chute read faceted.
                loop_normals.append(_to_blender((
                    _finite(raw_normals[i]),
                    _finite(raw_normals[i + 1]),
                    _finite(raw_normals[i + 2]),
                )))
            try:
                mesh.normals_split_custom_set(loop_normals)
            except (AttributeError, RuntimeError, TypeError):
                pass

        raw_colors = entry.get("colors")
        has_vertex_colors = isinstance(raw_colors, list) and len(raw_colors) >= vertex_count * 3
        if has_vertex_colors:
            colour_attribute = mesh.color_attributes.new(name="color", type="FLOAT_COLOR", domain="POINT")
            for vertex_index in range(vertex_count):
                i = vertex_index * 3
                colour_attribute.data[vertex_index].color = (
                    max(0.0, _finite(raw_colors[i])),
                    max(0.0, _finite(raw_colors[i + 1])),
                    max(0.0, _finite(raw_colors[i + 2])),
                    1.0,
                )

        obj = bpy.data.objects.new(str(entry.get("name", f"visible-{mesh_index}")), mesh)
        bpy.context.scene.collection.objects.link(obj)
        obj.data.materials.append(_make_visible_material(
            f"{mesh_index}_{obj.name}", entry.get("material", {}), has_vertex_colors
        ))
        objects.append(obj)
    if not objects:
        raise ValueError(f"visible mesh export contains no usable meshes: {path}")
    print(f"Loaded {len(objects)} room-4 visible meshes from {os.path.abspath(path)}")
    return objects


def _make_ball_material():
    """Use object colour so all linked sphere instances share one material."""

    material = bpy.data.materials.new("CyclesReferencePitBallMaterial")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    links = material.node_tree.links
    nodes.clear()
    output = nodes.new("ShaderNodeOutputMaterial")
    output.location = (420.0, 0.0)
    bsdf = nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.location = (150.0, 0.0)
    _set_input(bsdf, ("Roughness",), 0.30)
    _set_input(bsdf, ("Metallic",), 0.012)
    object_info = nodes.new("ShaderNodeObjectInfo")
    object_info.location = (-120.0, 80.0)
    colour_socket = object_info.outputs.get("Color")
    if colour_socket is not None:
        links.new(colour_socket, bsdf.inputs["Base Color"])
    links.new(bsdf.outputs["BSDF"], output.inputs["Surface"])
    return material


def _build_pit_balls(path: str):
    """Create 8,470 linked UV-sphere instances from .work/pit.geom."""

    with open(path, "rb") as handle:
        raw = handle.read()
    if len(raw) % 4:
        raise ValueError(f"pit geometry is not float32-aligned: {path}")
    float_count = len(raw) // 4
    values = struct.unpack(f"<{float_count}f", raw)
    if float_count % 7:
        raise ValueError(f"pit geometry must contain 4 position/radius + 3 colour floats per ball: {path}")
    count = float_count // 7
    if count != 8470:
        raise ValueError(f"expected 8470 pit balls, found {count}")

    # One shared mesh and one shared shader keep the 8,470 object instances
    # compact in Cycles while preserving each pigment through Object Info.
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=1.0)
    prototype = bpy.context.object
    sphere_mesh = prototype.data
    sphere_mesh.name = "CyclesReferencePitBallSphere"
    for polygon in sphere_mesh.polygons:
        polygon.use_smooth = True
    material = _make_ball_material()
    sphere_mesh.materials.append(material)
    collection = bpy.data.collections.new("CyclesReferencePitBalls")
    bpy.context.scene.collection.children.link(collection)
    bpy.context.collection.objects.unlink(prototype)
    collection.objects.link(prototype)

    objects: list[Any] = []
    for ball_index in range(count):
        obj = prototype if ball_index == 0 else bpy.data.objects.new(
            f"PitBall_{ball_index + 1:04d}", sphere_mesh
        )
        if ball_index > 0:
            collection.objects.link(obj)
        position = ball_index * 4
        colour = count * 4 + ball_index * 3
        obj.location = _to_blender(values[position:position + 3])
        radius = max(0.0001, _finite(values[position + 3], 0.075))
        obj.scale = (radius, radius, radius)
        obj.color = (
            max(0.0, _finite(values[colour])),
            max(0.0, _finite(values[colour + 1])),
            max(0.0, _finite(values[colour + 2])),
            1.0,
        )
        objects.append(obj)
    print(f"Loaded {len(objects)} instanced pit spheres from {os.path.abspath(path)}")
    return objects


def _build_camera(scene_data: Mapping[str, Any], width: int, height: int):
    camera_payload = scene_data.get("camera", {})
    if not isinstance(camera_payload, Mapping):
        camera_payload = {}
    eye = _to_blender(_vec3(camera_payload.get("eye"), (0.0, 1.6, 5.0)))
    target = _to_blender(_vec3(camera_payload.get("target"), (0.0, 1.6, 0.0)))
    direction = Vector(target) - Vector(eye)
    if direction.length < 1.0e-9:
        raise ValueError("camera.eye and camera.target must be different points")

    camera_data = bpy.data.cameras.new("CyclesReferenceCamera")
    camera_data.type = "PERSP"
    # Vertical sensor fit makes fov mean the requested vertical angle even for
    # the fixed 16:9 output aspect ratio.
    camera_data.sensor_fit = "VERTICAL"
    camera_data.sensor_height = 24.0
    fov = max(1.0, min(179.0, _finite(camera_payload.get("fov"), DEFAULT_CAMERA_FOV)))
    camera_data.lens = camera_data.sensor_height / (2.0 * math.tan(math.radians(fov) * 0.5))
    camera_data.clip_start = 0.01
    camera_data.clip_end = 100000.0

    camera = bpy.data.objects.new("CyclesReferenceCamera", camera_data)
    bpy.context.scene.collection.objects.link(camera)
    camera.location = eye
    # Blender cameras look down -Z.  Keeping +Y as the tracking up axis gives
    # the requested zero-roll orientation for ordinary passage views.
    camera.rotation_mode = "QUATERNION"
    camera.rotation_quaternion = direction.normalized().to_track_quat("-Z", "Y")
    return camera


def _build_world(scene_data: Mapping[str, Any]):
    sky = _positive_vec3(scene_data.get("sky"), (0.0, 0.0, 0.0))
    world = bpy.data.worlds.new("CyclesReferenceWorld")
    world.use_nodes = True
    nodes = world.node_tree.nodes
    links = world.node_tree.links
    nodes.clear()

    output = nodes.new("ShaderNodeOutputWorld")
    output.location = (320.0, 0.0)
    background = nodes.new("ShaderNodeBackground")
    background.name = "Constant linear sky radiance"
    background.location = (40.0, 80.0)
    sky_colour, sky_strength = _normalised_radiance(sky)
    _set_input(background, ("Color",), (*sky_colour, 1.0))
    _set_input(background, ("Strength",), sky_strength)
    links.new(background.outputs["Background"], output.inputs["Surface"])

    bpy.context.scene.world = world
    return world


def _build_sun(scene_data: Mapping[str, Any]):
    direction_toward_sun = Vector(_to_blender(_vec3(scene_data.get("sun"), (0.35, 0.8, 0.25))))
    if direction_toward_sun.length < 1.0e-9:
        direction_toward_sun = Vector((0.0, 1.0, 0.0))
    direction_toward_sun.normalize()
    sun_rgb = _positive_vec3(scene_data.get("sunRGB"), (0.0, 0.0, 0.0))
    sun_colour, sun_strength = _normalised_radiance(sun_rgb)

    light_data = bpy.data.lights.new("CyclesReferenceSun", type="SUN")
    light_data.energy = sun_strength
    light_data.color = sun_colour
    # A small angular diameter keeps contact shadows from looking numerically
    # razor-thin while remaining a directional sun, rather than an extra lamp.
    light_data.angle = math.radians(0.5)

    light_object = bpy.data.objects.new("CyclesReferenceSun", light_data)
    bpy.context.scene.collection.objects.link(light_object)
    # ``sun`` points from the scene toward the sun; emitted rays travel back
    # along -sun.  A Blender Sun emits along its local -Z axis.
    light_object.rotation_mode = "QUATERNION"
    light_object.rotation_quaternion = (-direction_toward_sun).to_track_quat("-Z", "Y")
    return light_object


def _bounds_from_vertices(vertices: Sequence[Sequence[float]]) -> tuple[Vector, Vector] | None:
    if not vertices:
        return None
    minimum = Vector((float("inf"), float("inf"), float("inf")))
    maximum = Vector((float("-inf"), float("-inf"), float("-inf")))
    for vertex in vertices:
        point = Vector(vertex)
        minimum.x = min(minimum.x, point.x)
        minimum.y = min(minimum.y, point.y)
        minimum.z = min(minimum.z, point.z)
        maximum.x = max(maximum.x, point.x)
        maximum.y = max(maximum.y, point.y)
        maximum.z = max(maximum.z, point.z)
    return minimum, maximum


def _room_bounds(scene_data: Mapping[str, Any], mesh_object: Any) -> tuple[Vector, Vector]:
    """Return a Blender-frame room box for the optional finite fog volume."""

    width = _finite(scene_data.get("width"), 0.0)
    room_height = _finite(scene_data.get("height"), 0.0)
    front = _finite(scene_data.get("front"), 0.0)
    back = _finite(scene_data.get("back"), 0.0)
    if width > 0.0 and room_height > 0.0 and abs(front - back) > 1.0e-9:
        # Input room dimensions are in the source Y-up frame: x is centred at
        # zero, y starts at the floor, and z runs from front to back.
        source_corners = [
            (sx * width * 0.5, sy * room_height, sz)
            for sx in (-1.0, 1.0)
            for sy in (0.0, 1.0)
            for sz in (min(front, back), max(front, back))
        ]
        blender_corners = [_to_blender(corner) for corner in source_corners]
        bounds = _bounds_from_vertices(blender_corners)
        if bounds is not None:
            minimum, maximum = bounds
            # A centimetre skin prevents coincident room surfaces from
            # numerically clipping the volume while keeping the fog bounded.
            margin = 0.01
            return minimum - Vector((margin, margin, margin)), maximum + Vector((margin, margin, margin))

    mesh_vertices = [vertex.co[:] for vertex in getattr(mesh_object.data, "vertices", [])]
    bounds = _bounds_from_vertices(mesh_vertices)
    if bounds is None:
        # A small fallback box still makes fog usable for an empty test scene.
        return Vector((-5.0, -5.0, -1.0)), Vector((5.0, 5.0, 5.0))
    minimum, maximum = bounds
    margin = 0.01
    return minimum - Vector((margin, margin, margin)), maximum + Vector((margin, margin, margin))


def _build_fog_volume(scene_data: Mapping[str, Any], mesh_object: Any):
    """Create a finite, volume-only room box when ``fog`` is requested."""

    fog = max(0.0, _finite(scene_data.get("fog"), 0.0))
    if fog <= 0.0:
        return None
    minimum, maximum = _room_bounds(scene_data, mesh_object)
    x0, y0, z0 = minimum
    x1, y1, z1 = maximum
    vertices = [
        (x0, y0, z0),
        (x1, y0, z0),
        (x1, y1, z0),
        (x0, y1, z0),
        (x0, y0, z1),
        (x1, y0, z1),
        (x1, y1, z1),
        (x0, y1, z1),
    ]
    faces = [
        (0, 1, 2, 3),
        (4, 7, 6, 5),
        (0, 4, 5, 1),
        (1, 5, 6, 2),
        (2, 6, 7, 3),
        (4, 0, 3, 7),
    ]
    mesh = bpy.data.meshes.new("CyclesReferenceFogVolumeMesh")
    mesh.from_pydata(vertices, [], [tuple(reversed(face)) for face in faces])
    mesh.update(calc_edges=True)
    material = bpy.data.materials.new("CyclesReferenceFogVolumeMaterial")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    links = material.node_tree.links
    nodes.clear()
    output = nodes.new("ShaderNodeOutputMaterial")
    volume = nodes.new("ShaderNodeVolumeScatter")
    volume.name = "Bounded homogeneous mist"
    _set_input(volume, ("Color",), (1.0, 1.0, 1.0, 1.0))
    _set_input(volume, ("Density",), fog)
    _set_input(volume, ("Anisotropy",), 0.0)
    links.new(volume.outputs["Volume"], output.inputs["Volume"])
    fog_object = bpy.data.objects.new("CyclesReferenceFogVolume", mesh)
    bpy.context.scene.collection.objects.link(fog_object)
    fog_object.data.materials.append(material)
    return fog_object


def _configure_cycles(scene, samples: int) -> str:
    scene.render.engine = "CYCLES"
    scene.cycles.samples = max(1, samples)
    if hasattr(scene.cycles, "preview_samples"):
        scene.cycles.preview_samples = max(1, min(samples, 32))
    if hasattr(scene.cycles, "use_denoising"):
        scene.cycles.use_denoising = True
    for attribute, value in (
        ("max_bounces", 8),
        ("diffuse_bounces", 4),
        ("glossy_bounces", 4),
        ("transmission_bounces", 4),
        ("volume_bounces", 2),
    ):
        if hasattr(scene.cycles, attribute):
            setattr(scene.cycles, attribute, value)

    # Request Metal on Apple hardware.  The explicit device inspection keeps
    # the script usable on a CPU-only Blender build rather than failing before
    # it can produce a diagnostic image.
    device_message = "CPU fallback"
    try:
        preferences = bpy.context.preferences.addons["cycles"].preferences
        preferences.compute_device_type = "METAL"
        preferences.get_devices()
        devices = list(getattr(preferences, "devices", []))
        metal_devices = [device for device in devices if "METAL" in str(getattr(device, "type", "")).upper() or "METAL" in str(getattr(device, "name", "")).upper()]
        if metal_devices:
            for device in devices:
                device.use = device in metal_devices
            scene.cycles.device = "GPU"
            device_message = "Metal GPU"
        else:
            scene.cycles.device = "CPU"
    except Exception as exc:  # Blender builds without a Cycles device can land here.
        scene.cycles.device = "CPU"
        print(f"Cycles Metal setup unavailable ({exc}); using CPU.")
    return device_message


def _parse_arguments(argv: Sequence[str]) -> tuple[str, str, int, int]:
    if "--" in argv:
        args = list(argv[argv.index("--") + 1 :])
    else:
        args = list(argv[1:])
    if len(args) < 2:
        raise ValueError(
            "usage: blender -b --factory-startup --python tools/cycles_reference.py -- "
            "scene.json output.png [samples=128] [width=1280]"
        )

    input_path = args[0]
    output_path = args[1]
    samples = DEFAULT_SAMPLES
    width = DEFAULT_WIDTH
    positional_numbers: list[int] = []
    for argument in args[2:]:
        text = str(argument).strip()
        key, separator, raw_value = text.partition("=")
        if separator:
            try:
                numeric = int(float(raw_value))
            except ValueError:
                continue
            if key.lower().lstrip("-") == "samples":
                samples = numeric
            elif key.lower().lstrip("-") == "width":
                width = numeric
            continue
        try:
            positional_numbers.append(int(float(text)))
        except ValueError:
            continue
    if positional_numbers:
        samples = positional_numbers[0]
    if len(positional_numbers) > 1:
        width = positional_numbers[1]
    return input_path, output_path, max(1, samples), max(1, width)


def _save_outputs(scene, output_png: str) -> str:
    output_png = os.path.abspath(output_png)
    output_directory = os.path.dirname(output_png)
    if output_directory:
        os.makedirs(output_directory, exist_ok=True)
    exr_path = os.path.splitext(output_png)[0] + ".exr"

    scene.render.filepath = output_png
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.render.image_settings.color_depth = "8"
    scene.render.use_file_extension = True
    bpy.ops.render.render(write_still=True)

    # Reuse the completed Render Result instead of rendering the scene twice.
    # OpenEXR output is written in scene-linear space by Blender; 16-bit half
    # floats retain the high dynamic range needed for a reference image.
    scene.render.filepath = exr_path
    scene.render.image_settings.file_format = "OPEN_EXR"
    scene.render.image_settings.color_mode = "RGB"
    scene.render.image_settings.color_depth = "16"
    if hasattr(scene.render.image_settings, "exr_codec"):
        try:
            scene.render.image_settings.exr_codec = "ZIP"
        except (TypeError, ValueError):
            pass
    # Blender 5.x exposes the generic compression percentage as an integer;
    # do not assign the older string form to it.
    if hasattr(scene.render.image_settings, "compression"):
        try:
            scene.render.image_settings.compression = 15
        except (TypeError, ValueError):
            pass
    render_result = bpy.data.images.get("Render Result")
    if render_result is None:
        raise RuntimeError("Blender did not produce a Render Result")
    render_result.save_render(filepath=exr_path, scene=scene)
    return exr_path


def main() -> None:
    input_path, output_path, samples, width = _parse_arguments(sys.argv)
    input_path = os.path.abspath(input_path)
    with open(input_path, "r", encoding="utf-8") as handle:
        scene_data = json.load(handle)
    if not isinstance(scene_data, Mapping):
        raise ValueError("scene JSON must contain an object at the top level")

    height = max(1, int(round(width * 9.0 / 16.0)))
    _clear_scene()
    scene = bpy.context.scene
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = False
    scene.render.image_settings.color_mode = "RGB"

    # Keep the PNG pleasant to inspect while leaving OpenEXR scene-linear.
    # Factory startup currently uses AgX; the fallback supports older Blender.
    for view_transform in ("AgX", "Filmic", "Standard"):
        try:
            scene.view_settings.view_transform = view_transform
            break
        except (TypeError, ValueError):
            continue
    scene.view_settings.look = "None"
    scene.view_settings.exposure = 0.0
    scene.view_settings.gamma = 1.0

    room_id = scene_data.get("id")
    is_room4 = False
    try:
        is_room4 = int(room_id) == 4
    except (TypeError, ValueError):
        pass
    visible_mesh_path = os.path.splitext(input_path)[0] + "-visible.json"
    pit_geometry_path = os.path.join(os.path.dirname(input_path), "pit.geom")
    if is_room4 and not os.path.exists(visible_mesh_path):
        raise FileNotFoundError(
            f"room 4 requires {visible_mesh_path}; run tools/mesh-reference.mjs first"
        )
    if is_room4 and not os.path.exists(pit_geometry_path):
        raise FileNotFoundError(f"room 4 requires settled pit geometry: {pit_geometry_path}")

    # Room 4's Plan carries inexpensive GI/collision proxies for the chute and
    # kid props.  Once the source-owned visible meshes are present, omit those
    # faces so the real surfaces do not sit on top of duplicate boxes.
    mesh_object = _build_mesh(scene_data, skip_proxies=is_room4)
    if is_room4:
        _build_visible_meshes(visible_mesh_path)
        _build_pit_balls(pit_geometry_path)
    scene.camera = _build_camera(scene_data, width, height)
    _build_world(scene_data)
    _build_sun(scene_data)
    _build_fog_volume(scene_data, mesh_object)
    device_message = _configure_cycles(scene, samples)
    exr_path = _save_outputs(scene, output_path)
    print(f"Cycles reference written: {os.path.abspath(output_path)}")
    print(f"Linear 16-bit EXR written: {exr_path}")
    print(f"Resolution: {width}x{height}; samples: {samples}; device: {device_message}")


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print(f"cycles_reference.py: {exc}", file=sys.stderr)
        raise
