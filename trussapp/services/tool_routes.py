"""Stateless extension endpoints; original model/scene routes retain their contracts."""

from io import BytesIO
from dataclasses import asdict
from fastapi import Body, HTTPException, Request
from fastapi.responses import Response
from starlette.concurrency import run_in_threadpool
from ..core.serialization import truss_from_dict, truss_to_dict
from ..core.result_serialization import analysis_from_dict, analysis_to_dict
from ..core.validation import TrussValidator
from ..io.excel_reader import ExcelReader
from ..io.excel_writer import ExcelWriter
from ..presentation.force_plot import force_scene
from ..presentation.verification_panels import verification_tables
from ..presentation.i18n import Translator
from .limits import check_model_size
from .ports import SolverPort, ServiceError


def install_tools(app, solver: SolverPort):
    async def analyze_data(body, lang):
        check_model_size(body)
        truss = truss_from_dict(body)
        result_data = await solver.analyze(body)
        result = analysis_from_dict(result_data)
        t = Translator(lang)
        return {
            "analysis": analysis_to_dict(result),
            "tables": {
                k: asdict(v) for k, v in verification_tables(result, lang).items()
            },
            "valid": not TrussValidator().validate(truss),
            "issues": [t.issue(i) for i in result.issues],
            "scene": force_scene(truss, result, lang).to_dict(),
        }

    @app.post("/api/tools/analyze")
    async def analyze(body: dict = Body(...), lang: str = "en"):
        try:
            return await analyze_data(body, lang)
        except ServiceError as exc:
            raise HTTPException(502, exc.detail) from exc

    @app.post("/api/tools/import")
    async def import_excel(request: Request):
        raw = await request.body()
        truss = await run_in_threadpool(ExcelReader().read, BytesIO(raw))
        data = truss_to_dict(truss)
        check_model_size(data)
        return {"truss": data}

    @app.post("/api/tools/export")
    async def export(body: dict = Body(...), kind: str = "results"):
        check_model_size(body)
        truss = truss_from_dict(body)
        stream = BytesIO()
        writer = ExcelWriter()
        if kind == "input":
            writer.write_input(truss, stream)
        elif kind == "results":
            try:
                analysis_data = await solver.analyze(body)
            except ServiceError as exc:
                raise HTTPException(502, exc.detail) from exc
            writer.write_results(truss, analysis_from_dict(analysis_data), stream)
        else:
            raise HTTPException(400, "kind must be input or results")
        return Response(
            stream.getvalue(),
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={
                "Content-Disposition": f'attachment; filename="truss_{kind}.xlsx"'
            },
        )
