"""Build or check the shipped browser assets derived from the Python model editor."""
import argparse
import ast
import json
from pathlib import Path
import runpy

from pscript import py2js

ROOT = Path(__file__).resolve().parents[1]
STATIC = ROOT / "trussapp/services/static"


def browser_editing():
    source = (ROOT / "trussapp/core/editing.py").read_text(encoding="utf-8")
    functions = [node for node in ast.parse(source).body if isinstance(node, ast.FunctionDef)]
    body = "\n\n".join(ast.get_source_segment(source, node) for node in functions)
    exports = ", ".join(node.name for node in functions if not node.name.startswith("_"))
    return (
        "// Generated from core/editing.py by scripts/build_editing.py.\n"
        + "const Editing = (() => {\n" + py2js(body)
        + "\nreturn {" + exports + "};\n})();\n"
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    defaults = runpy.run_path(str(ROOT / "trussapp/core/defaults.py"))
    outputs = {
        STATIC / "js/editing.js": browser_editing(),
        STATIC / "defaults.json": json.dumps({"material": defaults["default_material"]()}, indent=2) + "\n",
    }
    for target, content in outputs.items():
        if args.check:
            if not target.exists() or target.read_text(encoding="utf-8") != content:
                raise SystemExit(f"{target.name} is stale. Run python scripts/build_editing.py")
        else:
            target.write_text(content, encoding="utf-8", newline="\n")


if __name__ == "__main__":
    main()
