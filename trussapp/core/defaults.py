"""Canonical default values shared by the desktop and core workflows."""

DEFAULT_MATERIAL = {
    "id": "M1",
    "name": "M1",
    "A": 0.001,
    "E": 200.0,
    "density": 7850.0,
}


def default_material(*, as_strings: bool = False) -> dict:
    values = dict(DEFAULT_MATERIAL)
    if as_strings:
        return {key: (str(value) if key in {"A", "E", "density"} else value)
                for key, value in values.items()}
    return values
