import speech_recognition as sr
import pyttsx3
from teacher_text import get_teacher_reply   # reuse your Gemini teacher


def speak_text(text: str):
    """Speak the given text using a fresh TTS engine each time."""
    print("[DEBUG] Speaking now...")

    # New engine for every call (more stable on some systems)
    engine = pyttsx3.init()
    engine.setProperty('rate', 170)
    engine.setProperty('volume', 1.0)

    engine.say(text)
    engine.runAndWait()
    engine.stop()

    print("[DEBUG] Done speaking.")


def speech_to_text_from_mic() -> str:
    r = sr.Recognizer()

    with sr.Microphone() as source:
        print("\n🎤 Speak now...")
        r.adjust_for_ambient_noise(source, duration=0.5)
        audio = r.listen(source)

    try:
        text = r.recognize_google(audio)
        print("You said (recognized):", text)
        return text
    except Exception as e:
        print("Could not understand:", e)
        return ""


def main():
    print("🎙️ Voice English Teacher (Gemini-powered)")
    print("Say 'exit' to stop.")
    print("-" * 50)

    # Start-up test
    speak_text("Hello, I am your English teacher. Let's start speaking.")

    while True:
        user_text = speech_to_text_from_mic()

        if not user_text:
            continue

        if user_text.lower().strip() == "exit":
            print("Goodbye!")
            speak_text("Goodbye, it was nice talking to you.")
            break

        # Get AI teacher reply from Gemini
        reply = get_teacher_reply(user_text)

        print("\nTeacher reply:\n" + reply)
        print("-" * 50)

        # Speak only the 'Correct' and 'Question' lines (short, clear)
        lines = reply.splitlines()
        to_speak_parts = []
        for line in lines:
            if line.startswith("Correct:") or line.startswith("Question:"):
                to_speak_parts.append(line)

        if not to_speak_parts:
            to_speak = reply.replace("\n", " ")
        else:
            to_speak = " ".join(to_speak_parts)

        speak_text(to_speak)


if __name__ == "__main__":
    main()
