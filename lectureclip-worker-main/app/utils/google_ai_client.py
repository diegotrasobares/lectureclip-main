from google import genai
from typing import Literal
from dotenv import load_dotenv
import os
load_dotenv()

class GoogleAiClient:
    def __init__(self):
        self.api_key = os.getenv("GOOGLE_API_KEY")
        self.client = None

    def _ensure_client(self):
        if self.client is None:
            if not self.api_key:
                raise ValueError("GOOGLE_API_KEY is required in config")
            self.client = genai.Client()

    def call(self, prompt, type: Literal["flash", "pro", "flash-2.0", "flash-lite-2.0"] = "flash", temperature=0.2):
        self._ensure_client() 
        try:
           
            model_chains = {
                "flash": ["gemini-2.5-flash", "gemini-2.5-pro", "gemini-2.0-flash"],
                "pro": ["gemini-2.5-pro", "gemini-2.5-flash", "gemini-2.0-flash"],
                "flash-2.0": ["gemini-2.0-flash", "gemini-2.5-flash", "gemini-2.5-pro"],
                "flash-lite-2.0": ["gemini-2.0-flash-lite", "gemini-2.0-flash", "gemini-2.5-flash"]
            }
            
            models_to_try = model_chains.get(type, model_chains["pro"])
            
            last_error = None
            for model_name in models_to_try:
                try:
                    response = self.client.models.generate_content(
                        model=model_name,
                        contents=prompt,
                        config={
                            "temperature": temperature,
                        }
                    )
                    response_text = response.text.strip()
                    return response_text
                except Exception as e:
                    last_error = e
                    print(f"⚠️ Error with model '{model_name}': {e}. Trying next model...")
                    continue
            
            print(f"❌ All models failed. Last error: {last_error}")
            return None
            
        except Exception as e:
            print(f"❌ Error calling Google Gemini AI: {e}")
            return None
