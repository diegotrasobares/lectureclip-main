import os
import wave
from google import genai
from google.genai import types


AVAILABLE_VOICES = {
    "charon": {"name": "Charon", "gender": "male", "description": "Informative"},
    "fenrir": {"name": "Fenrir", "gender": "male", "description": "Excitable"},
    "leda": {"name": "Leda", "gender": "female", "description": "Youthful"},
    "aoede": {"name": "Aoede", "gender": "female", "description": "Breezy"},
    "kore": {"name": "Kore", "gender": "neutral", "description": "Firm"},
}




class Narrator:

    def __init__(self):
        self.api_key = os.getenv("TTS_API_KEY")
        if not self.api_key:
            raise ValueError("TTS_API_KEY environment variable is required")
        
        self.client = genai.Client(api_key=self.api_key)
        self.models = ["gemini-2.5-flash-preview-tts", "gemini-2.5-pro"]

    def call(
        self,
        text: str,
        voice_name: str = "Kore",
        output_audio_path: str = "output.wav",
        language_code: str = "es"
    ) -> str:
        if not text or not text.strip():
            raise ValueError("Text cannot be empty")
        
        last_error = None
        
        for model in self.models:
            try:
                print(f"Generating speech with voice '{voice_name}' using model '{model}'...")
                
                response = self.client.models.generate_content(
                    model=model,
                    contents=text,
                    config=types.GenerateContentConfig(
                        response_modalities=["AUDIO"],
                        speech_config=types.SpeechConfig(
                            voice_config=types.VoiceConfig(
                                prebuilt_voice_config=types.PrebuiltVoiceConfig(
                                    voice_name=voice_name,
                                )
                            )
                        ),
                    )
                )
                
                audio_data = response.candidates[0].content.parts[0].inline_data.data
                self._save_wav_file(output_audio_path, audio_data)
                
                print(f"Audio generated: {output_audio_path}")
                return output_audio_path
                
            except Exception as e:
                last_error = e
                print(f"⚠️ Error with model '{model}': {str(e)}. Trying next model...")
                continue
        
        raise RuntimeError(f"Failed to generate speech with all models. Last error: {str(last_error)}")
    
    def _save_wav_file(self, filename: str, pcm_data: bytes, channels: int = 1, rate: int = 24000, sample_width: int = 2) -> None:
        with wave.open(filename, "wb") as wf:
            wf.setnchannels(channels)
            wf.setsampwidth(sample_width)
            wf.setframerate(rate)
            wf.writeframes(pcm_data)


