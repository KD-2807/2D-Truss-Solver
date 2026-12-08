"""Pure document edits, also compiled for the browser by scripts/build_editing.py."""
from __future__ import annotations


def _index(keys):
    result = {}
    for key in keys:
        result["id:" + key] = True
    return result


def _available_id(used, prefix, number):
    while "id:" + prefix + str(number) in used:
        number += 1
    return prefix + str(number)


def next_id(rows, prefix, used_extra=None):
    used = _index([row.get("id", "") for row in rows])
    if used_extra is not None:
        for item in used_extra:
            used["id:" + item] = True
    result = _available_id(used, prefix, len(rows) + 1)
    if used_extra is not None:
        used_extra.add(result)
    return result


def valid_row_id(rows, index, candidate):
    if not candidate:
        return False
    for position, row in enumerate(rows):
        if position != index and row.get("id") == candidate:
            return False
    return True


def member_exists(members, point_a, point_b):
    for row in members:
        start, end = row.get("start_point"), row.get("end_point")
        if (start == point_a and end == point_b) or (start == point_b and end == point_a):
            return True
    return False


def _number(value):
    if isinstance(value, bool):
        return None
    if isinstance(value, str):
        value = value.strip()
        if not value:
            return None
        for char in value:
            if char not in "0123456789eE+-.":
                return None
    elif value is None or isinstance(value, list) or isinstance(value, dict):
        return None
    try:
        number = float(value)
    except ValueError:
        return None
    if abs(number) < float("Infinity"):
        return number
    return None


def find_coincident_point(points, x, y, tolerance=1e-5):
    for point in points:
        px, py = _number(point.get("x")), _number(point.get("y"))
        if px is not None and py is not None:
            if (px - x) ** 2 + (py - y) ** 2 <= tolerance ** 2:
                return point
    return None


def delete_entities(data, point_ids=(), member_ids=()):
    nodes = _index(point_ids)
    members = _index(member_ids)
    result = dict(data)
    result["points"] = [p for p in data.get("points", []) if "id:" + p.get("id", "") not in nodes]
    result["members"] = [m for m in data.get("members", [])
                         if "id:" + m.get("id", "") not in members
                         and "id:" + m.get("start_point", "") not in nodes
                         and "id:" + m.get("end_point", "") not in nodes]
    for table in ["loads", "supports"]:
        result[table] = [r for r in data.get(table, []) if "id:" + r.get("point", "") not in nodes]
    return result


def extract_subgraph(data, point_ids, member_ids):
    selected = _index(point_ids)
    chosen = _index(member_ids)
    members = []
    for member in data.get("members", []):
        a, b = "id:" + member.get("start_point", ""), "id:" + member.get("end_point", "")
        if "id:" + member.get("id", "") in chosen or (a in selected and b in selected):
            members.append(dict(member))
            selected[a] = True
            selected[b] = True
    points = []
    for point in data.get("points", []):
        if "id:" + point.get("id", "") in selected:
            x, y = _number(point.get("x")), _number(point.get("y"))
            if x is not None and y is not None:
                row = dict(point)
                row["x"], row["y"] = x, y
                points.append(row)
    result = {"points": points, "members": members}
    for table in ["loads", "supports"]:
        result[table] = [dict(row) for row in data.get(table, []) if "id:" + row.get("point", "") in selected]
    return result


def rename_references(data, table, old_id, new_id):
    if not old_id or not new_id or old_id == new_id:
        return
    if table == "points":
        references = [["members", "start_point"], ["members", "end_point"],
                      ["loads", "point"], ["supports", "point"]]
    elif table == "materials":
        references = [["members", "material"]]
    else:
        return
    for collection, field in references:
        for row in data[collection]:
            if row.get(field) == old_id:
                row[field] = new_id


def _rounded(value):
    # Six decimal places with the same tie rule in both runtimes.
    scaled = abs(value) * 1000000
    rounded = (scaled + 0.5) // 1 / 1000000
    return -rounded if value < 0 else rounded


def _reflect(x, y, dx, dy):
    length2 = dx * dx + dy * dy
    if length2 < 1e-12:
        return [x, y]
    k = 2 * (x * dx + y * dy) / length2
    return [k * dx - x, k * dy - y]


def _append_row(data, indexes, table, prefix, fields):
    if table not in indexes:
        indexes[table] = _index([r.get("id", "") for r in data[table]])
    used = indexes[table]
    key = _available_id(used, prefix, len(data[table]) + 1)
    used["id:" + key] = True
    fields["id"], fields["name"] = key, key
    data[table].append(fields)
    return key


def _transform_points(data, group, offset, axis, indexes):
    nodes, targets, welded = [], {}, {}
    if axis is not None:
        x0, y0, x1, y1 = axis
        dx, dy = x1 - x0, y1 - y0
    for point in group["points"]:
        x, y = point["x"], point["y"]
        if axis is None:
            x, y = x + offset[0], y + offset[1]
        else:
            x, y = _reflect(x - x0, y - y0, dx, dy)
            x, y = x + x0, y + y0
        x, y = _rounded(x), _rounded(y)
        existing = find_coincident_point(data["points"], x, y)
        if existing is None:
            target = _append_row(data, indexes, "points", "P", {"x": x, "y": y})
        else:
            target = existing["id"]
            welded["id:" + target] = True
        targets["id:" + point["id"]] = target
        nodes.append(target)

    return nodes, targets, welded


def _transform_members(data, group, targets, material, indexes):
    members = []
    neighbours = {}
    for row in data["members"]:
        start = "id:" + row.get("start_point", "")
        neighbours.setdefault(start, {})["id:" + row.get("end_point", "")] = True
    for member in group["members"]:
        a = targets.get("id:" + member.get("start_point", ""))
        b = targets.get("id:" + member.get("end_point", ""))
        if not a or not b or a == b:
            continue
        if "id:" + b in neighbours.get("id:" + a, {}) or "id:" + a in neighbours.get("id:" + b, {}):
            continue
        mat = member.get("material")
        if not mat:
            if not data["materials"]:
                data["materials"].append(dict(material))
            mat = data["materials"][0]["id"]
        mid = _append_row(data, indexes, "members", "T", {"start_point": a, "end_point": b, "material": mat})
        neighbours.setdefault("id:" + a, {})["id:" + b] = True
        members.append(mid)
    return members


def _transform_loads(data, group, targets, welded, axis, indexes):
    for load in group["loads"]:
        target = targets.get("id:" + load.get("point", ""))
        if not target or (axis is not None and "id:" + target in welded):
            continue
        fx, fy = _number(load.get("Fx")) or 0, _number(load.get("Fy")) or 0
        if axis is not None:
            fx, fy = _reflect(fx, fy, axis[2] - axis[0], axis[3] - axis[1])
            fx, fy = _rounded(fx), _rounded(fy)
        _append_row(data, indexes, "loads", "L", {"point": target, "Fx": fx, "Fy": fy})


def _mirror_supports(data, group, targets, welded, indexes):
    occupied = _index([row.get("point", "") for row in data["supports"]])
    for support in group["supports"]:
        target = targets.get("id:" + support.get("point", ""))
        if target and "id:" + target not in welded and "id:" + target not in occupied:
            _append_row(data, indexes, "supports", "S", {"point": target, "type": support["type"]})
            occupied["id:" + target] = True


def transform_geometry(data, group, offset, axis, material):
    """Append a translated or reflected selection. Only reflections include supports."""
    indexes = {}
    nodes, targets, welded = _transform_points(data, group, offset, axis, indexes)
    members = _transform_members(data, group, targets, material, indexes)
    _transform_loads(data, group, targets, welded, axis, indexes)
    if axis is not None:
        _mirror_supports(data, group, targets, welded, indexes)
    return {"nodes": nodes, "members": members}


def add_point(data, x, y):
    key = next_id(data["points"], "P")
    point = {"id": key, "name": key, "x": _rounded(x), "y": _rounded(y)}
    data["points"].append(point)
    return point


def move_points(data, updates):
    by_id = {}
    for update in updates:
        by_id["id:" + update["id"]] = update
    for point in data["points"]:
        update = by_id.get("id:" + point["id"])
        if update is not None:
            point["x"] = _rounded(update["x"])
            point["y"] = _rounded(update["y"])


def set_support(data, point_id, kind):
    for support in data["supports"]:
        if support.get("point") == point_id:
            support["type"] = kind
            return
    sid = next_id(data["supports"], "S")
    data["supports"].append({"id": sid, "name": sid, "point": point_id, "type": kind})


def connect_point(data, origin, x, y, snapped, material):
    """Connect an existing joint to a snapped, coincident or newly created joint."""
    target = snapped
    if not target:
        existing = find_coincident_point(data["points"], x, y)
        if existing is None:
            target = add_point(data, x, y)["id"]
        else:
            target = existing["id"]
    if target != origin and not member_exists(data["members"], origin, target):
        if not data["materials"]:
            data["materials"].append(dict(material))
        mid = next_id(data["members"], "T")
        data["members"].append({"id": mid, "name": mid, "start_point": origin,
                                "end_point": target, "material": data["materials"][0]["id"]})
