"""
Gemini Chatbot for SkillSwap AI learning assistant.
"""

import logging
from typing import List, Dict

logger = logging.getLogger(__name__)

SYSTEM_PROMPT = """You are a helpful learning assistant for SkillSwap AI, an AI-powered skill exchange platform.
Your role is to:
- Help users learn new skills by explaining concepts clearly
- Provide code examples when relevant
- Suggest learning resources, books, courses, and practice exercises
- Answer questions about skill development and learning strategies
- Encourage skill exchange between users on the platform
- Be encouraging, patient, and supportive

Keep answers concise but comprehensive. Use markdown formatting for code and lists."""


class ConfigurationError(Exception):
    """Raised when API key is missing or invalid."""
    pass


def chat_with_gemini(messages: List[Dict], user_message: str, api_key: str) -> str:
    """
    Send a message to Gemini and get a response.

    Args:
        messages: Previous conversation history [{"role": "user"|"assistant", "content": str}]
        user_message: The new user message
        api_key: Gemini API key

    Returns:
        str: Assistant's response text

    Raises:
        ConfigurationError: If no API key provided
    """
    if not api_key:
        raise ConfigurationError("Gemini API key is not configured. Please add GEMINI_API_KEY to your .env file.")

    try:
        import google.generativeai as genai
        genai.configure(api_key=api_key)

        model = genai.GenerativeModel(
            model_name="gemini-1.5-flash",
            system_instruction=SYSTEM_PROMPT,
        )

        # Build conversation history for Gemini
        history = []
        for msg in messages:
            role = "user" if msg.get("role") == "user" else "model"
            history.append({
                "role": role,
                "parts": [msg.get("content", "")]
            })

        # Start chat with history
        chat = model.start_chat(history=history)
        response = chat.send_message(user_message)
        return response.text

    except ConfigurationError:
        raise
    except Exception as e:
        logger.error(f"Gemini chat error: {e}")
        # Provide a helpful fallback response
        return (
            f"I'm having trouble connecting to the AI service right now. "
            f"Here's some general advice:\n\n"
            f"For your question about learning, I'd recommend:\n"
            f"1. Breaking the topic into smaller, manageable chunks\n"
            f"2. Finding a mentor or practice partner on SkillSwap\n"
            f"3. Building hands-on projects to apply what you learn\n"
            f"4. Reviewing resources on YouTube, Coursera, or freeCodeCamp\n\n"
            f"Please try again in a moment."
        )
