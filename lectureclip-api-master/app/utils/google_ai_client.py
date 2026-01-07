from google import genai
from typing import Literal
from dotenv import load_dotenv
import os
load_dotenv()
class GoogleAiClient:
    def __init__(self):
        self.api_key = os.getenv("GOOGLE_API_KEY")
        if not self.api_key:
            raise ValueError("GOOGLE_API_KEY is required in config")
        
        self.client = genai.Client()

    def call(self, prompt, type: Literal["flash", "pro", "flash-2.0", "flash-lite-2.0"] = "flash", temperature=0.2):
        try:
            # Mapping of models but using FREE TIER on all of them
            model_map = {
                "flash": "gemini-2.5-flash",
                "pro": "gemini-2.5-pro",
                "flash-2.0": "gemini-2.0-flash",
                "flash-lite-2.0": "gemini-2.0-flash-lite"
            }
            
            model_name = model_map.get(type, "gemini-2.5-pro")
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
                print(f"⚠️ Error with model '{model_name}': {e}. Retrying with alternate model.")
                alt_type = "pro" if type == "flash" else "flash"
                alt_model_name = model_map[alt_type]
                try:
                    response = self.client.models.generate_content(
                        model=alt_model_name,
                        contents=prompt,
                        config={
                            "temperature": temperature,
                        }
                    )
                    response_text = response.text.strip()
                    return response_text
                except Exception as e2:
                    print(f"❌ Error with alternate model '{alt_model_name}': {e2}")
                    return None
            
        except Exception as e:
            print(f"❌ Error calling Google Gemini AI: {e}")
            return None