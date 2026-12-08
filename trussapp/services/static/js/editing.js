// Generated from core/editing.py by scripts/build_editing.py.
const Editing = (() => {
var _pyfunc_abs = Math.abs;
var _pyfunc_dict = function (x) {
    var t, i, keys, r={};
    if (Array.isArray(x)) {
        for (i=0; i<x.length; i++) {
            t=x[i]; r[t[0]] = t[1];
        }
    } else {
        keys = Object.keys(x);
        for (i=0; i<keys.length; i++) {
            t=keys[i]; r[t] = x[t];
        }
    }
    return r;
};
var _pyfunc_enumerate = function (iter) { // nargs: 1
    var i, res=[];
    if ((typeof iter==="object") && (!Array.isArray(iter))) {iter = Object.keys(iter);}
    for (i=0; i<iter.length; i++) {res.push([i, iter[i]]);}
    return res;
};
var _pyfunc_float = Number;
var _pyfunc_op_add = function (a, b) { // nargs: 2
    if (Array.isArray(a) && Array.isArray(b)) {
        return a.concat(b);
    } return a + b;
};
var _pyfunc_op_contains = function op_contains (a, b) { // nargs: 2
    if (b == null) {
    } else if (Array.isArray(b)) {
        for (var i=0; i<b.length; i++) {if (_pyfunc_op_equals(a, b[i]))
                                           return true;}
        return false;
    } else if (b.constructor === Object) {
        for (var k in b) {if (a == k) return true;}
        return false;
    } else if (b.constructor == String) {
        return b.indexOf(a) >= 0;
    } var e = Error('Not a container: ' + b); e.name='TypeError'; throw e;
};
var _pyfunc_op_equals = function op_equals (a, b) { // nargs: 2
    var a_type = typeof a;
    // If a (or b actually) is of type string, number or boolean, we don't need
    // to do all the other type checking below.
    if (a_type === "string" || a_type === "boolean" || a_type === "number") {
        return a == b;
    }

    if (a == null || b == null) {
    } else if (Array.isArray(a) && Array.isArray(b)) {
        var i = 0, iseq = a.length == b.length;
        while (iseq && i < a.length) {iseq = op_equals(a[i], b[i]); i+=1;}
        return iseq;
    } else if (a.constructor === Object && b.constructor === Object) {
        var akeys = Object.keys(a), bkeys = Object.keys(b);
        akeys.sort(); bkeys.sort();
        var i=0, k, iseq = op_equals(akeys, bkeys);
        while (iseq && i < akeys.length)
            {k=akeys[i]; iseq = op_equals(a[k], b[k]); i+=1;}
        return iseq;
    } return a == b;
};
var _pyfunc_op_mult = function (a, b) { // nargs: 2
    if ((typeof a === 'number') + (typeof b === 'number') === 1) {
        if (a.constructor === String) return _pymeth_repeat.call(a, b);
        if (b.constructor === String) return _pymeth_repeat.call(b, a);
        if (Array.isArray(b)) {var t=a; a=b; b=t;}
        if (Array.isArray(a)) {
            var res = []; for (var i=0; i<b; i++) res = res.concat(a);
            return res;
        }
    } return a * b;
};
var _pyfunc_str = String;
var _pyfunc_truthy = function (v) {
    if (v === null || typeof v !== "object") {return v;}
    else if (v.length !== undefined) {return v.length ? v : false;}
    else if (v.byteLength !== undefined) {return v.byteLength ? v : false;}
    else if (v.constructor !== Object) {return true;}
    else {return Object.getOwnPropertyNames(v).length ? v : false;}
};
var _pymeth_append = function (x) { // nargs: 1
    if (!Array.isArray(this)) return this.append.apply(this, arguments);
    this.push(x);
};
var _pymeth_get = function (key, d) { // nargs: 1 2
    if (this.constructor !== Object) return this.get.apply(this, arguments);
    if (this[key] !== undefined) {return this[key];}
    else if (d !== undefined) {return d;}
    else {return null;}
};
var _pymeth_repeat = function(count) { // nargs: 0
    if (this.repeat) return this.repeat(count);
    if (count < 1) return '';
    var result = '', pattern = this.valueOf();
    while (count > 1) {
        if (count & 1) result += pattern;
        count >>= 1, pattern += pattern;
    }
    return result + pattern;
};
var _pymeth_setdefault = function (key, d) { // nargs: 1 2
    if (this.constructor !== Object) return this.setdefault.apply(this, arguments);
    if (this[key] !== undefined) {return this[key];}
    else if (d !== undefined) { this[key] = d; return d;}
    else {return null;}
};
var _pymeth_strip = function (chars) { // nargs: 0 1
    if (this.constructor !== String) return this.strip.apply(this, arguments);
    chars = (chars === undefined) ? ' \t\r\n' : chars;
    var i, s1 = this, s2 = '', s3 = '';
    for (i=0; i<s1.length; i++) {
        if (chars.indexOf(s1[i]) < 0) {s2 = s1.slice(i); break;}
    } for (i=s2.length-1; i>=0; i--) {
        if (chars.indexOf(s2[i]) < 0) {s3 = s2.slice(0, i+1); break;}
    } return s3;
};
var _append_row, _available_id, _index, _mirror_supports, _number, _reflect, _rounded, _transform_loads, _transform_members, _transform_points, add_point, connect_point, delete_entities, extract_subgraph, find_coincident_point, member_exists, move_points, next_id, rename_references, set_support, transform_geometry, valid_row_id;
_index = function flx__index (keys) {
    var key, result, stub1_seq, stub2_itr;
    result = ({});
    stub1_seq = keys;
    if ((typeof stub1_seq === "object") && (!Array.isArray(stub1_seq))) { stub1_seq = Object.keys(stub1_seq);}
    for (stub2_itr = 0; stub2_itr < stub1_seq.length; stub2_itr += 1) {
        key = stub1_seq[stub2_itr];
        result["id:" + key] = true;
    }
    return result;
};

_available_id = function flx__available_id (used, prefix, number) {
    while (_pyfunc_op_contains((("id:" + prefix) + _pyfunc_str(number)), used)) {
        number += 1;
    }
    return _pyfunc_op_add(prefix, _pyfunc_str(number));
};

next_id = function flx_next_id (rows, prefix, used_extra) {
    var item, result, stub3_seq, stub4_itr, used;
    used_extra = (used_extra === undefined) ? null: used_extra;
    used = _index((function list_comprehension (iter0) {var res = [];var row, i0;if ((typeof iter0 === "object") && (!Array.isArray(iter0))) {iter0 = Object.keys(iter0);}for (i0=0; i0<iter0.length; i0++) {row = iter0[i0];{res.push(_pymeth_get.call(row, "id", ""));}}return res;}).call(this, rows));
    if ((used_extra !== null)) {
        stub3_seq = used_extra;
        if ((typeof stub3_seq === "object") && (!Array.isArray(stub3_seq))) { stub3_seq = Object.keys(stub3_seq);}
        for (stub4_itr = 0; stub4_itr < stub3_seq.length; stub4_itr += 1) {
            item = stub3_seq[stub4_itr];
            used["id:" + item] = true;
        }
    }
    result = _available_id(used, prefix, rows.length + 1);
    if ((used_extra !== null)) {
        used_extra.add(result);
    }
    return result;
};

valid_row_id = function flx_valid_row_id (rows, index, candidate) {
    var position, row, stub5_seq, stub6_itr, stub7_tgt;
    if ((!_pyfunc_truthy(candidate))) {
        return false;
    }
    stub5_seq = _pyfunc_enumerate(rows);
    if ((typeof stub5_seq === "object") && (!Array.isArray(stub5_seq))) { stub5_seq = Object.keys(stub5_seq);}
    for (stub6_itr = 0; stub6_itr < stub5_seq.length; stub6_itr += 1) {
        stub7_tgt = stub5_seq[stub6_itr];
        position = stub7_tgt[0]; row = stub7_tgt[1];
        if ((((!_pyfunc_op_equals(position, index))) && ((_pyfunc_op_equals(_pymeth_get.call(row, "id"), candidate))))) {
            return false;
        }
    }
    return true;
};

member_exists = function flx_member_exists (members, point_a, point_b) {
    var end, row, start, stub10_itr, stub8_, stub9_seq;
    stub9_seq = members;
    if ((typeof stub9_seq === "object") && (!Array.isArray(stub9_seq))) { stub9_seq = Object.keys(stub9_seq);}
    for (stub10_itr = 0; stub10_itr < stub9_seq.length; stub10_itr += 1) {
        row = stub9_seq[stub10_itr];
        stub8_ = [_pymeth_get.call(row, "start_point"), _pymeth_get.call(row, "end_point")];
        start = stub8_[0];end = stub8_[1];
        if ((((_pyfunc_op_equals(start, point_a) && _pyfunc_op_equals(end, point_b))) || (_pyfunc_op_equals(start, point_b) && _pyfunc_op_equals(end, point_a)))) {
            return true;
        }
    }
    return false;
};

_number = function flx__number (value) {
    var char, number, stub11_seq, stub12_itr;
    if ((Object.prototype.toString.call(value).slice(8,-1).toLowerCase() === 'boolean')) {
        return null;
    }
    if ((Object.prototype.toString.call(value).slice(8,-1).toLowerCase() === 'string')) {
        value = _pymeth_strip.call(value);
        if ((!_pyfunc_truthy(value))) {
            return null;
        }
        stub11_seq = value;
        if ((typeof stub11_seq === "object") && (!Array.isArray(stub11_seq))) { stub11_seq = Object.keys(stub11_seq);}
        for (stub12_itr = 0; stub12_itr < stub11_seq.length; stub12_itr += 1) {
            char = stub11_seq[stub12_itr];
            if ((!_pyfunc_op_contains(char, "0123456789eE+-."))) {
                return null;
            }
        }
    } else if (((value === null) || Array.isArray(value) || (Object.prototype.toString.call(value).slice(8,-1).toLowerCase() === 'object'))) {
        return null;
    }
    try {
        number = _pyfunc_float(value);
    } catch(err_2) {
        if (err_2 instanceof Error && err_2.name === "ValueError") {
            return null;
        } else { throw err_2; }
    }
    if ((_pyfunc_abs(number) < _pyfunc_float("Infinity"))) {
        return number;
    }
    return null;
};

find_coincident_point = function flx_find_coincident_point (points, x, y, tolerance) {
    var point, px, py, stub13_, stub14_seq, stub15_itr;
    tolerance = (tolerance === undefined) ? 1e-05: tolerance;
    stub14_seq = points;
    if ((typeof stub14_seq === "object") && (!Array.isArray(stub14_seq))) { stub14_seq = Object.keys(stub14_seq);}
    for (stub15_itr = 0; stub15_itr < stub14_seq.length; stub15_itr += 1) {
        point = stub14_seq[stub15_itr];
        stub13_ = [_number(_pymeth_get.call(point, "x")), _number(_pymeth_get.call(point, "y"))];
        px = stub13_[0];py = stub13_[1];
        if (((px !== null) && (py !== null))) {
            if (((_pyfunc_op_add((Math.pow((px - x), 2)), (Math.pow((py - y), 2)))) <= Math.pow(tolerance, 2))) {
                return point;
            }
        }
    }
    return null;
};

delete_entities = function flx_delete_entities (data, point_ids, member_ids) {
    var members, nodes, result, stub16_, stub16_i0, stub16_iter0, stub16_p, stub17_, stub17_i0, stub17_iter0, stub17_m, stub18_, stub18_i0, stub18_iter0, stub18_r, stub19_seq, stub20_itr, table;
    point_ids = (point_ids === undefined) ? []: point_ids;
    member_ids = (member_ids === undefined) ? []: member_ids;
    nodes = _index(point_ids);
    members = _index(member_ids);
    result = _pyfunc_dict(data);
    stub16_ = [];stub16_iter0 = _pymeth_get.call(data, "points", []);if ((typeof stub16_iter0 === "object") && (!Array.isArray(stub16_iter0))) {stub16_iter0 = Object.keys(stub16_iter0);}for (stub16_i0=0; stub16_i0<stub16_iter0.length; stub16_i0++) {stub16_p = stub16_iter0[stub16_i0];if (!((!_pyfunc_op_contains(("id:" + _pymeth_get.call(stub16_p, "id", "")), nodes)))) {continue;}{stub16_.push(stub16_p);}}
    result["points"] = stub16_;
    stub17_ = [];stub17_iter0 = _pymeth_get.call(data, "members", []);if ((typeof stub17_iter0 === "object") && (!Array.isArray(stub17_iter0))) {stub17_iter0 = Object.keys(stub17_iter0);}for (stub17_i0=0; stub17_i0<stub17_iter0.length; stub17_i0++) {stub17_m = stub17_iter0[stub17_i0];if (!((((!_pyfunc_op_contains(("id:" + _pymeth_get.call(stub17_m, "id", "")), members))) && ((!_pyfunc_op_contains(("id:" + _pymeth_get.call(stub17_m, "start_point", "")), nodes))) && ((!_pyfunc_op_contains(("id:" + _pymeth_get.call(stub17_m, "end_point", "")), nodes)))))) {continue;}{stub17_.push(stub17_m);}}
    result["members"] = stub17_;
    stub19_seq = ["loads", "supports"];
    if ((typeof stub19_seq === "object") && (!Array.isArray(stub19_seq))) { stub19_seq = Object.keys(stub19_seq);}
    for (stub20_itr = 0; stub20_itr < stub19_seq.length; stub20_itr += 1) {
        table = stub19_seq[stub20_itr];
        stub18_ = [];stub18_iter0 = _pymeth_get.call(data, table, []);if ((typeof stub18_iter0 === "object") && (!Array.isArray(stub18_iter0))) {stub18_iter0 = Object.keys(stub18_iter0);}for (stub18_i0=0; stub18_i0<stub18_iter0.length; stub18_i0++) {stub18_r = stub18_iter0[stub18_i0];if (!((!_pyfunc_op_contains(("id:" + _pymeth_get.call(stub18_r, "point", "")), nodes)))) {continue;}{stub18_.push(stub18_r);}}
        result[table] = stub18_;
    }
    return result;
};

extract_subgraph = function flx_extract_subgraph (data, point_ids, member_ids) {
    var a, b, chosen, member, members, point, points, result, row, selected, stub21_, stub22_seq, stub23_itr, stub24_, stub25_, stub26_seq, stub27_itr, stub28_, stub28_i0, stub28_iter0, stub29_seq, stub30_itr, table, x, y;
    selected = _index(point_ids);
    chosen = _index(member_ids);
    members = [];
    stub22_seq = _pymeth_get.call(data, "members", []);
    if ((typeof stub22_seq === "object") && (!Array.isArray(stub22_seq))) { stub22_seq = Object.keys(stub22_seq);}
    for (stub23_itr = 0; stub23_itr < stub22_seq.length; stub23_itr += 1) {
        member = stub22_seq[stub23_itr];
        stub21_ = ["id:" + _pymeth_get.call(member, "start_point", ""), "id:" + _pymeth_get.call(member, "end_point", "")];
        a = stub21_[0];b = stub21_[1];
        if (_pyfunc_truthy(((_pyfunc_op_contains(("id:" + _pymeth_get.call(member, "id", "")), chosen))) || (_pyfunc_op_contains(a, selected) && _pyfunc_op_contains(b, selected)))) {
            _pymeth_append.call(members, _pyfunc_dict(member));
            selected[a] = true;
            selected[b] = true;
        }
    }
    points = [];
    stub26_seq = _pymeth_get.call(data, "points", []);
    if ((typeof stub26_seq === "object") && (!Array.isArray(stub26_seq))) { stub26_seq = Object.keys(stub26_seq);}
    for (stub27_itr = 0; stub27_itr < stub26_seq.length; stub27_itr += 1) {
        point = stub26_seq[stub27_itr];
        if ((_pyfunc_op_contains(("id:" + _pymeth_get.call(point, "id", "")), selected))) {
            stub24_ = [_number(_pymeth_get.call(point, "x")), _number(_pymeth_get.call(point, "y"))];
            x = stub24_[0];y = stub24_[1];
            if (((x !== null) && (y !== null))) {
                row = _pyfunc_dict(point);
                stub25_ = [x, y];
                row["x"] = stub25_[0];row["y"] = stub25_[1];
                _pymeth_append.call(points, row);
            }
        }
    }
    result = ({points: points, members: members});
    stub29_seq = ["loads", "supports"];
    if ((typeof stub29_seq === "object") && (!Array.isArray(stub29_seq))) { stub29_seq = Object.keys(stub29_seq);}
    for (stub30_itr = 0; stub30_itr < stub29_seq.length; stub30_itr += 1) {
        table = stub29_seq[stub30_itr];
        stub28_ = [];stub28_iter0 = _pymeth_get.call(data, table, []);if ((typeof stub28_iter0 === "object") && (!Array.isArray(stub28_iter0))) {stub28_iter0 = Object.keys(stub28_iter0);}for (stub28_i0=0; stub28_i0<stub28_iter0.length; stub28_i0++) {row = stub28_iter0[stub28_i0];if (!((_pyfunc_op_contains(("id:" + _pymeth_get.call(row, "point", "")), selected)))) {continue;}{stub28_.push(_pyfunc_dict(row));}}
        result[table] = stub28_;
    }
    return result;
};

rename_references = function flx_rename_references (data, table, old_id, new_id) {
    var collection, field, references, row, stub31_seq, stub32_itr, stub33_seq, stub34_itr, stub35_tgt;
    if ((((!_pyfunc_truthy(old_id))) || ((!_pyfunc_truthy(new_id))) || _pyfunc_op_equals(old_id, new_id))) {
        return null;
    }
    if (_pyfunc_op_equals(table, "points")) {
        references = [["members", "start_point"], ["members", "end_point"], ["loads", "point"], ["supports", "point"]];
    } else if (_pyfunc_op_equals(table, "materials")) {
        references = [["members", "material"]];
    } else {
        return null;
    }
    stub33_seq = references;
    if ((typeof stub33_seq === "object") && (!Array.isArray(stub33_seq))) { stub33_seq = Object.keys(stub33_seq);}
    for (stub34_itr = 0; stub34_itr < stub33_seq.length; stub34_itr += 1) {
        stub35_tgt = stub33_seq[stub34_itr];
        collection = stub35_tgt[0]; field = stub35_tgt[1];
        stub31_seq = data[collection];
        if ((typeof stub31_seq === "object") && (!Array.isArray(stub31_seq))) { stub31_seq = Object.keys(stub31_seq);}
        for (stub32_itr = 0; stub32_itr < stub31_seq.length; stub32_itr += 1) {
            row = stub31_seq[stub32_itr];
            if ((_pyfunc_op_equals(_pymeth_get.call(row, field), old_id))) {
                row[field] = new_id;
            }
        }
    }
    return null;
};

_rounded = function flx__rounded (value) {
    var rounded, scaled;
    scaled = _pyfunc_op_mult(_pyfunc_abs(value), 1000000);
    rounded = (Math.floor((scaled + 0.5)/1)) / 1000000;
    return ((value < 0))? (-rounded) : (rounded);
};

_reflect = function flx__reflect (x, y, dx, dy) {
    var k, length2;
    length2 = _pyfunc_op_add(_pyfunc_op_mult(dx, dx), _pyfunc_op_mult(dy, dy));
    if ((length2 < (1e-12))) {
        return [x, y];
    }
    k = (_pyfunc_op_mult(2, (_pyfunc_op_add(_pyfunc_op_mult(x, dx), _pyfunc_op_mult(y, dy))))) / length2;
    return [_pyfunc_op_mult(k, dx) - x, _pyfunc_op_mult(k, dy) - y];
};

_append_row = function flx__append_row (data, indexes, table, prefix, fields) {
    var key, stub36_, used;
    if ((!_pyfunc_op_contains(table, indexes))) {
        indexes[table] = _index((function list_comprehension (iter0) {var res = [];var r, i0;if ((typeof iter0 === "object") && (!Array.isArray(iter0))) {iter0 = Object.keys(iter0);}for (i0=0; i0<iter0.length; i0++) {r = iter0[i0];{res.push(_pymeth_get.call(r, "id", ""));}}return res;}).call(this, data[table]));
    }
    used = indexes[table];
    key = _available_id(used, prefix, (data[table].length) + 1);
    used["id:" + key] = true;
    stub36_ = [key, key];
    fields["id"] = stub36_[0];fields["name"] = stub36_[1];
    _pymeth_append.call(data[table], fields);
    return key;
};

_transform_points = function flx__transform_points (data, group, offset, axis, indexes) {
    var dx, dy, existing, nodes, point, stub37_, stub38_, stub39_, stub40_, stub41_, stub42_, stub43_, stub44_, stub45_seq, stub46_itr, target, targets, welded, x, x0, x1, y, y0, y1;
    stub37_ = [[], ({}), ({})];
    nodes = stub37_[0];targets = stub37_[1];welded = stub37_[2];
    if ((axis !== null)) {
        stub38_ = axis;
        x0 = stub38_[0];y0 = stub38_[1];x1 = stub38_[2];y1 = stub38_[3];
        stub39_ = [x1 - x0, y1 - y0];
        dx = stub39_[0];dy = stub39_[1];
    }
    stub45_seq = group["points"];
    if ((typeof stub45_seq === "object") && (!Array.isArray(stub45_seq))) { stub45_seq = Object.keys(stub45_seq);}
    for (stub46_itr = 0; stub46_itr < stub45_seq.length; stub46_itr += 1) {
        point = stub45_seq[stub46_itr];
        stub40_ = [point["x"], point["y"]];
        x = stub40_[0];y = stub40_[1];
        if ((axis === null)) {
            stub41_ = [_pyfunc_op_add(x, offset[0]), _pyfunc_op_add(y, offset[1])];
            x = stub41_[0];y = stub41_[1];
        } else {
            stub42_ = _reflect(x - x0, y - y0, dx, dy);
            x = stub42_[0];y = stub42_[1];
            stub43_ = [_pyfunc_op_add(x, x0), _pyfunc_op_add(y, y0)];
            x = stub43_[0];y = stub43_[1];
        }
        stub44_ = [_rounded(x), _rounded(y)];
        x = stub44_[0];y = stub44_[1];
        existing = find_coincident_point(data["points"], x, y);
        if ((existing === null)) {
            target = _append_row(data, indexes, "points", "P", ({x: x, y: y}));
        } else {
            target = existing["id"];
            welded["id:" + target] = true;
        }
        targets["id:" + point["id"]] = target;
        _pymeth_append.call(nodes, target);
    }
    return [nodes, targets, welded];
};

_transform_members = function flx__transform_members (data, group, targets, material, indexes) {
    var a, b, mat, member, members, mid, neighbours, row, start, stub47_seq, stub48_itr, stub49_seq, stub50_itr;
    members = [];
    neighbours = ({});
    stub47_seq = data["members"];
    if ((typeof stub47_seq === "object") && (!Array.isArray(stub47_seq))) { stub47_seq = Object.keys(stub47_seq);}
    for (stub48_itr = 0; stub48_itr < stub47_seq.length; stub48_itr += 1) {
        row = stub47_seq[stub48_itr];
        start = "id:" + _pymeth_get.call(row, "start_point", "");
        _pymeth_setdefault.call(neighbours, start, ({}))["id:" + _pymeth_get.call(row, "end_point", "")] = true;
    }
    stub49_seq = group["members"];
    if ((typeof stub49_seq === "object") && (!Array.isArray(stub49_seq))) { stub49_seq = Object.keys(stub49_seq);}
    for (stub50_itr = 0; stub50_itr < stub49_seq.length; stub50_itr += 1) {
        member = stub49_seq[stub50_itr];
        a = _pymeth_get.call(targets, ("id:" + _pymeth_get.call(member, "start_point", "")));
        b = _pymeth_get.call(targets, ("id:" + _pymeth_get.call(member, "end_point", "")));
        if ((((!_pyfunc_truthy(a))) || ((!_pyfunc_truthy(b))) || _pyfunc_op_equals(a, b))) {
            continue;
        }
        if (_pyfunc_truthy(((_pyfunc_op_contains(("id:" + b), (_pymeth_get.call(neighbours, ("id:" + a), ({})))))) || (_pyfunc_op_contains(("id:" + a), (_pymeth_get.call(neighbours, ("id:" + b), ({}))))))) {
            continue;
        }
        mat = _pymeth_get.call(member, "material");
        if ((!_pyfunc_truthy(mat))) {
            if ((!_pyfunc_truthy(data["materials"]))) {
                _pymeth_append.call(data["materials"], _pyfunc_dict(material));
            }
            mat = data["materials"][0]["id"];
        }
        mid = _append_row(data, indexes, "members", "T", ({start_point: a, end_point: b, material: mat}));
        _pymeth_setdefault.call(neighbours, ("id:" + a), ({}))["id:" + b] = true;
        _pymeth_append.call(members, mid);
    }
    return members;
};

_transform_loads = function flx__transform_loads (data, group, targets, welded, axis, indexes) {
    var fx, fy, load, stub51_, stub52_, stub53_, stub54_seq, stub55_itr, target;
    stub54_seq = group["loads"];
    if ((typeof stub54_seq === "object") && (!Array.isArray(stub54_seq))) { stub54_seq = Object.keys(stub54_seq);}
    for (stub55_itr = 0; stub55_itr < stub54_seq.length; stub55_itr += 1) {
        load = stub54_seq[stub55_itr];
        target = _pymeth_get.call(targets, ("id:" + _pymeth_get.call(load, "point", "")));
        if ((((!_pyfunc_truthy(target))) || ((axis !== null) && ((_pyfunc_op_contains(("id:" + target), welded)))))) {
            continue;
        }
        stub51_ = [(_pyfunc_truthy(_number(_pymeth_get.call(load, "Fx")))) || 0, (_pyfunc_truthy(_number(_pymeth_get.call(load, "Fy")))) || 0];
        fx = stub51_[0];fy = stub51_[1];
        if ((axis !== null)) {
            stub52_ = _reflect(fx, fy, axis[2] - axis[0], axis[3] - axis[1]);
            fx = stub52_[0];fy = stub52_[1];
            stub53_ = [_rounded(fx), _rounded(fy)];
            fx = stub53_[0];fy = stub53_[1];
        }
        _append_row(data, indexes, "loads", "L", ({point: target, Fx: fx, Fy: fy}));
    }
    return null;
};

_mirror_supports = function flx__mirror_supports (data, group, targets, welded, indexes) {
    var occupied, stub56_seq, stub57_itr, support, target;
    occupied = _index((function list_comprehension (iter0) {var res = [];var row, i0;if ((typeof iter0 === "object") && (!Array.isArray(iter0))) {iter0 = Object.keys(iter0);}for (i0=0; i0<iter0.length; i0++) {row = iter0[i0];{res.push(_pymeth_get.call(row, "point", ""));}}return res;}).call(this, data["supports"]));
    stub56_seq = group["supports"];
    if ((typeof stub56_seq === "object") && (!Array.isArray(stub56_seq))) { stub56_seq = Object.keys(stub56_seq);}
    for (stub57_itr = 0; stub57_itr < stub56_seq.length; stub57_itr += 1) {
        support = stub56_seq[stub57_itr];
        target = _pymeth_get.call(targets, ("id:" + _pymeth_get.call(support, "point", "")));
        if ((_pyfunc_truthy(target) && ((!_pyfunc_op_contains(("id:" + target), welded))) && ((!_pyfunc_op_contains(("id:" + target), occupied))))) {
            _append_row(data, indexes, "supports", "S", ({point: target, type: support["type"]}));
            occupied["id:" + target] = true;
        }
    }
    return null;
};

transform_geometry = function flx_transform_geometry (data, group, offset, axis, material) {
    var indexes, members, nodes, stub58_, targets, welded;
    // Append a translated or reflected selection. Only reflections include supports.
    indexes = ({});
    stub58_ = _transform_points(data, group, offset, axis, indexes);
    nodes = stub58_[0];targets = stub58_[1];welded = stub58_[2];
    members = _transform_members(data, group, targets, material, indexes);
    _transform_loads(data, group, targets, welded, axis, indexes);
    if ((axis !== null)) {
        _mirror_supports(data, group, targets, welded, indexes);
    }
    return ({nodes: nodes, members: members});
};

add_point = function flx_add_point (data, x, y) {
    var key, point;
    key = next_id(data["points"], "P");
    point = ({id: key, name: key, x: _rounded(x), y: _rounded(y)});
    _pymeth_append.call(data["points"], point);
    return point;
};

move_points = function flx_move_points (data, updates) {
    var by_id, point, stub59_seq, stub60_itr, stub61_seq, stub62_itr, update;
    by_id = ({});
    stub59_seq = updates;
    if ((typeof stub59_seq === "object") && (!Array.isArray(stub59_seq))) { stub59_seq = Object.keys(stub59_seq);}
    for (stub60_itr = 0; stub60_itr < stub59_seq.length; stub60_itr += 1) {
        update = stub59_seq[stub60_itr];
        by_id["id:" + update["id"]] = update;
    }
    stub61_seq = data["points"];
    if ((typeof stub61_seq === "object") && (!Array.isArray(stub61_seq))) { stub61_seq = Object.keys(stub61_seq);}
    for (stub62_itr = 0; stub62_itr < stub61_seq.length; stub62_itr += 1) {
        point = stub61_seq[stub62_itr];
        update = _pymeth_get.call(by_id, ("id:" + point["id"]));
        if ((update !== null)) {
            point["x"] = _rounded(update["x"]);
            point["y"] = _rounded(update["y"]);
        }
    }
    return null;
};

set_support = function flx_set_support (data, point_id, kind) {
    var sid, stub63_seq, stub64_itr, support;
    stub63_seq = data["supports"];
    if ((typeof stub63_seq === "object") && (!Array.isArray(stub63_seq))) { stub63_seq = Object.keys(stub63_seq);}
    for (stub64_itr = 0; stub64_itr < stub63_seq.length; stub64_itr += 1) {
        support = stub63_seq[stub64_itr];
        if ((_pyfunc_op_equals(_pymeth_get.call(support, "point"), point_id))) {
            support["type"] = kind;
            return null;
        }
    }
    sid = next_id(data["supports"], "S");
    _pymeth_append.call(data["supports"], ({id: sid, name: sid, point: point_id, type: kind}));
    return null;
};

connect_point = function flx_connect_point (data, origin, x, y, snapped, material) {
    var existing, mid, target;
    // Connect an existing joint to a snapped, coincident or newly created joint.
    target = snapped;
    if ((!_pyfunc_truthy(target))) {
        existing = find_coincident_point(data["points"], x, y);
        if ((existing === null)) {
            target = add_point(data, x, y)["id"];
        } else {
            target = existing["id"];
        }
    }
    if ((((!_pyfunc_op_equals(target, origin))) && ((!_pyfunc_truthy(member_exists(data["members"], origin, target)))))) {
        if ((!_pyfunc_truthy(data["materials"]))) {
            _pymeth_append.call(data["materials"], _pyfunc_dict(material));
        }
        mid = next_id(data["members"], "T");
        _pymeth_append.call(data["members"], ({id: mid, name: mid, start_point: origin, end_point: target, material: data["materials"][0]["id"]}));
    }
    return null;
};

return {next_id, valid_row_id, member_exists, find_coincident_point, delete_entities, extract_subgraph, rename_references, transform_geometry, add_point, move_points, set_support, connect_point};
})();
