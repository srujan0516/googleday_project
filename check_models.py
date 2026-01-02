import os
genai.configure(api_key=os.environ.get("GEMINI_API_KEY"))

models = genai.list_models()

for model in models:
    print(model.name, model.supported_generation_methods)
