import os
import google.generativeai as genai

print("Program started with Gemini LLM...")

GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY")
genai.configure(api_key=GEMINI_API_KEY)


def get_teacher_reply(user_text: str) -> str:
    """
    Gemini-powered natural spoken English teacher.
    Designed for PHONE conversation (Twilio).
    """

    prompt = f"""
You are a friendly English teacher speaking to a student on a PHONE CALL.
The student may make small grammar or word mistakes.

The student said:
"{user_text}"

Your reply MUST sound natural and spoken.

Rules:
- Speak like a real human teacher.
- Do NOT use bullet points, numbering, or colons.
- Use short, simple sentences.
- Total length: maximum 2–3 sentences.

What to do:
1. Gently say the corrected sentence (only if there is a mistake).
2. Briefly explain the mistake in very simple spoken English (optional).
3. Ask ONE friendly follow-up question.

Examples of GOOD replies:
"You should say, I went to the market yesterday. When you talk about the past, use went. What did you buy there?"
"That sentence is correct. What do you usually do in the morning?"

Now reply naturally.
"""

    try:
        model = genai.GenerativeModel("models/gemini-flash-latest")
        response = model.generate_content(prompt)

        # Clean output for Twilio TTS
        reply_text = response.text.strip().replace("\n", " ")
        return reply_text

    except Exception as e:
        print("Error calling Gemini:", e)
        return (
            
            "Sorry, I had trouble understanding that. "
            "Can you please say again?"
        )
    