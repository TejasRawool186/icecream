"""
AI provider abstraction and prompt templates for ICECREAM.
"""

from app.ai.provider import AIProvider, AIProviderError, GeminiFlashProvider, TokenUsage, get_ai_provider

__all__ = [
    "AIProvider",
    "AIProviderError",
    "GeminiFlashProvider",
    "TokenUsage",
    "get_ai_provider",
]

