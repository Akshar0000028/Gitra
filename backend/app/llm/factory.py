import os

from langchain_core.language_models import BaseChatModel
from langchain_nvidia_ai_endpoints import ChatNVIDIA

from app.core.config import get_settings

settings = get_settings()

# NVIDIA API Catalog models (https://build.nvidia.com)
NVIDIA_MODELS = {
    "nvidia/nemotron-3-nano-30b-a3b": {
        "label": "NVIDIA Nemotron 3 Nano 30B",
        "description": "Efficient reasoning and agentic tasks — recommended default",
        "recommended": True,
    },
    "nvidia/nemotron-3-super-120b-a12b": {
        "label": "NVIDIA Nemotron 3 Super 120B",
        "description": "Highest quality — best for complex coding tasks",
        "recommended": False,
    },
    "meta/llama-3.1-8b-instruct": {
        "label": "Meta Llama 3.1 8B Instruct",
        "description": "Fast and capable general-purpose model",
        "recommended": False,
    },
}


def get_llm(model: str | None = None) -> BaseChatModel:
    """Return ChatNVIDIA backed by the NVIDIA API Catalog."""
    if not settings.nvidia_api_key:
        raise ValueError("NVIDIA_API_KEY is required — get one free at https://build.nvidia.com")

    os.environ["NVIDIA_API_KEY"] = settings.nvidia_api_key

    return ChatNVIDIA(
        model=model or settings.nvidia_model,
        api_key=settings.nvidia_api_key,
        temperature=settings.nvidia_temperature,
    )


def resolve_model(model: str | None = None) -> str:
    return model or settings.nvidia_model


def list_models() -> list[dict]:
    return [
        {
            "id": model_id,
            "label": info["label"],
            "description": info["description"],
            "recommended": info["recommended"],
        }
        for model_id, info in NVIDIA_MODELS.items()
    ]
