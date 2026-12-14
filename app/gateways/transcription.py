"""Transcription Module Gateway.

Provides a unified interface to the Speech-to-Text (STT) Subsystem:
- Translates audio buffers into partial and final transcripts
- Computes word confidence metrics and speech latency
"""

import io
import time
import wave
from typing import Dict, Any, Optional

import httpx

from app.config import settings
from app.core.errors import BadRequestError, UpstreamServiceError
from app.core.logging import logger

MAX_AUDIO_DURATION_SECONDS = 20
MAX_AUDIO_BYTES = 16_000 * 2 * MAX_AUDIO_DURATION_SECONDS


class TranscriptionGateway:
    """Gateway connecting Backend to the Speech-to-Text Subsystem."""

    def __init__(self):
        self._is_active = True
        self._default_phrases = [
            "Summarize the key points from the active lecture slide.",
            "Can you explain the mathematical derivation shown on the screen?",
            "Export these lecture notes into a structured PDF summary.",
            "Explain the difference between supervised and unsupervised learning.",
        ]
        self._phrase_index = 0

    async def transcribe(
        self,
        session_id: str,
        audio_chunk: Optional[Dict[str, Any]] = None,
        text_override: Optional[str] = None,
        audio_bytes: Optional[bytes] = None,
        language: Optional[str] = "en",
        correlation_id: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Transcribes configured live audio or returns a clearly demo-only transcript."""
        start_time = time.perf_counter()

        confidence: Optional[float] = None
        if text_override and text_override.strip():
            transcript_text = text_override
        elif settings.demo_mode or settings.STT_PROVIDER == "mock":
            transcript_text = self._default_phrases[self._phrase_index % len(self._default_phrases)]
            self._phrase_index += 1
            confidence = 0.985
        else:
            if not audio_bytes:
                raise BadRequestError(
                    message_safe_for_user="Audio is required for live transcription.",
                    details={"field": "audio_base64"},
                )
            transcript_text = await self._transcribe_openai(audio_bytes, language)

        elapsed_ms = round((time.perf_counter() - start_time) * 1000.0, 2)
        words_count = len(transcript_text.split())

        # Privacy Hygiene: Log ONLY safe operational metrics, never transcript text or audio content.
        logger.info(
            f"[TranscriptionGateway] Transcribed utterance for session '{session_id}' "
            f"(words={words_count}, is_final=True, latency={elapsed_ms}ms, corr={correlation_id})"
        )

        return {
            "session_id": session_id,
            "transcript": transcript_text,
            "is_final": True,
            "confidence": confidence,
            "language": language or "en",
            "latency_ms": elapsed_ms,
            "words_count": words_count,
        }

    async def _transcribe_openai(
        self,
        audio_bytes: bytes,
        language: Optional[str],
    ) -> str:
        if not audio_bytes or len(audio_bytes) % 2:
            raise BadRequestError(
                message_safe_for_user="Audio must be non-empty 16-bit PCM data.",
                details={"field": "audio_base64"},
            )
        if len(audio_bytes) > MAX_AUDIO_BYTES:
            raise BadRequestError(
                message_safe_for_user="Audio must not exceed the 20-second recording limit.",
                details={"field": "audio_base64", "max_bytes": MAX_AUDIO_BYTES},
            )
        api_key = settings.OPENAI_API_KEY or settings.AI_API_KEY
        if not api_key or not api_key.strip():
            raise UpstreamServiceError(
                "openai_whisper",
                failure_kind="missing_credentials",
            )

        wav_buffer = io.BytesIO()
        with wave.open(wav_buffer, "wb") as wav_file:
            wav_file.setnchannels(1)
            wav_file.setsampwidth(2)
            wav_file.setframerate(16_000)
            wav_file.writeframes(audio_bytes)

        form_data = {"model": settings.STT_MODEL, "response_format": "json"}
        if language:
            form_data["language"] = language
        try:
            async with httpx.AsyncClient(timeout=45.0) as client:
                response = await client.post(
                    "https://api.openai.com/v1/audio/transcriptions",
                    headers={"Authorization": f"Bearer {api_key.strip()}"},
                    data=form_data,
                    files={"file": ("voice.wav", wav_buffer.getvalue(), "audio/wav")},
                )
                response.raise_for_status()
        except httpx.HTTPStatusError as exc:
            logger.warning(
                "[TranscriptionGateway] Whisper request failed "
                f"(status={exc.response.status_code})"
            )
            raise UpstreamServiceError("openai_whisper", exc.response.status_code) from None
        except httpx.TimeoutException:
            logger.warning("[TranscriptionGateway] Whisper request timed out")
            raise UpstreamServiceError(
                "openai_whisper",
                failure_kind="timeout",
            ) from None
        except httpx.RequestError as exc:
            logger.warning(
                "[TranscriptionGateway] Whisper request failed "
                f"(error={type(exc).__name__})"
            )
            raise UpstreamServiceError("openai_whisper") from None

        try:
            data = response.json()
        except ValueError:
            raise UpstreamServiceError(
                "openai_whisper",
                response.status_code,
                failure_kind="malformed_response",
            ) from None
        transcript = data.get("text") if isinstance(data, dict) else None
        if not isinstance(transcript, str) or not transcript.strip():
            raise UpstreamServiceError(
                "openai_whisper",
                response.status_code,
                failure_kind="malformed_response",
            )
        return transcript.strip()

    async def health_check(self) -> Dict[str, Any]:
        """Returns the readiness status of the Transcription Subsystem."""
        return {
            "status": "healthy" if self._is_active else "unhealthy",
            "module": "transcription",
            "ready": self._is_active,
            "model": "demo-transcription" if settings.demo_mode else settings.STT_MODEL,
            "provider": "mock" if settings.demo_mode else settings.STT_PROVIDER,
            "language": "en",
        }


transcription_gateway = TranscriptionGateway()
