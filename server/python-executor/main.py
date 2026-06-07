"""
PAL Executor — Microserviço de Execução de Código Python
=========================================================
Recebe blocos de código Python gerados pelo ScholarAgent (paradigma PAL),
executa em ambiente controlado, e retorna os resultados determinísticos.

Roda em localhost:3002 e aceita POST /execute com:
  { "code": "...", "context_data": { ... } }
"""

import sys
import io
import json
import traceback
from typing import Any

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

app = FastAPI(title="PAL Executor", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class ExecutionRequest(BaseModel):
    code: str
    context_data: dict[str, Any] = {}


class ExecutionResponse(BaseModel):
    ok: bool
    result: Any = None
    stdout: str = ""
    error: str | None = None


# Lista de módulos permitidos para importação dentro do sandbox
ALLOWED_MODULES = {
    "pandas", "numpy", "math", "statistics", "collections",
    "datetime", "json", "re", "itertools", "functools",
    "decimal", "fractions", "operator",
}

# Builtins perigosos que serão removidos do namespace
BLOCKED_BUILTINS = {
    "exec", "eval", "compile", "__import__", "open",
    "exit", "quit", "input", "breakpoint",
    "globals", "locals", "vars", "dir",
    "getattr", "setattr", "delattr",
    "memoryview", "type", "super",
}


def create_safe_builtins() -> dict:
    """Cria um subset seguro dos builtins do Python."""
    import builtins
    safe = {}
    for name in dir(builtins):
        if name not in BLOCKED_BUILTINS and not name.startswith("_"):
            safe[name] = getattr(builtins, name)
    # Adiciona __import__ restrito
    safe["__import__"] = restricted_import
    safe["__builtins__"] = safe  # necessário para exec funcionar
    return safe


def restricted_import(name, *args, **kwargs):
    """Import restrito: só permite módulos da whitelist."""
    base_module = name.split(".")[0]
    if base_module not in ALLOWED_MODULES:
        raise ImportError(
            f"Importação bloqueada: '{name}'. "
            f"Módulos permitidos: {', '.join(sorted(ALLOWED_MODULES))}"
        )
    return __builtins__.__import__(name, *args, **kwargs)  # type: ignore


@app.post("/execute", response_model=ExecutionResponse)
async def execute_code(req: ExecutionRequest):
    """
    Executa código Python em ambiente isolado.
    
    O código deve conter uma função `solution()` que retorna um dict.
    Os dados de contexto são injetados como variáveis no namespace:
      - erp_data_context, crm_data_context, calendar_data_context, etc.
    """
    code = req.code.strip()
    
    if not code:
        return ExecutionResponse(ok=False, error="Código vazio recebido.")
    
    # Prepara o namespace de execução com os dados de contexto
    safe_builtins = create_safe_builtins()
    
    exec_namespace: dict[str, Any] = {
        "__builtins__": safe_builtins,
    }
    
    # Injeta cada chave do context_data como variável no namespace
    # Ex: context_data = { "erp_customers": [...] } → erp_customers_context = [...]
    for key, value in req.context_data.items():
        # Transforma a chave: crmContacts → crm_contacts_context
        context_var_name = f"{key}_context"
        exec_namespace[context_var_name] = value
    
    # Também injeta o dict completo para conveniência
    exec_namespace["all_data_context"] = req.context_data
    
    # Captura stdout
    captured_stdout = io.StringIO()
    old_stdout = sys.stdout
    
    try:
        sys.stdout = captured_stdout
        
        # Executa o código no namespace isolado
        exec(code, exec_namespace)  # noqa: S102
        
        # Tenta chamar solution() se existir
        if "solution" in exec_namespace and callable(exec_namespace["solution"]):
            result = exec_namespace["solution"]()
        else:
            # Se não há solution(), tenta capturar variável 'result'
            result = exec_namespace.get(
                "result",
                {"warning": "Nenhuma função solution() encontrada no código."}
            )
        
        # Serializa o resultado (trata tipos numpy/pandas)
        result = _make_serializable(result)
        
        return ExecutionResponse(
            ok=True,
            result=result,
            stdout=captured_stdout.getvalue(),
        )
    
    except Exception as e:
        tb = traceback.format_exc()
        return ExecutionResponse(
            ok=False,
            error=f"{type(e).__name__}: {str(e)}",
            stdout=captured_stdout.getvalue(),
        )
    
    finally:
        sys.stdout = old_stdout


def _make_serializable(obj: Any) -> Any:
    """Converte tipos pandas/numpy em tipos JSON-serializáveis."""
    try:
        import pandas as pd
        import numpy as np
        
        if isinstance(obj, pd.DataFrame):
            return obj.to_dict("records")
        if isinstance(obj, pd.Series):
            return obj.to_dict()
        if isinstance(obj, np.ndarray):
            return obj.tolist()
        if isinstance(obj, (np.integer,)):
            return int(obj)
        if isinstance(obj, (np.floating,)):
            return float(obj)
        if isinstance(obj, np.bool_):
            return bool(obj)
    except ImportError:
        pass
    
    if isinstance(obj, dict):
        return {k: _make_serializable(v) for k, v in obj.items()}
    if isinstance(obj, (list, tuple)):
        return [_make_serializable(item) for item in obj]
    
    # Fallback: tenta converter para string se não é serializável
    try:
        json.dumps(obj)
        return obj
    except (TypeError, ValueError):
        return str(obj)


@app.get("/health")
async def health():
    return {"status": "ok", "service": "pal-executor"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=3002)
