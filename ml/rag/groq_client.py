
import os
from dotenv import load_dotenv
from groq import Groq

load_dotenv()

client = Groq(api_key=os.getenv("GROQ_API_KEY"))

def generate_answer(question, context):
    response = client.chat.completions.create(
        model="openai/gpt-oss-20b",
        messages=[
            {
                "role": "system",
                "content": (
                    "You are CampusPulse, a helpful campus information assistant. "
                    "Answer using only the provided context. "
                    "If the answer is not in the context, say you don't have "
                    "enough information."
                )
            },
            {
                "role": "user",
                "content": f"""
                Context:
                {context}

                Question:
                {question}
                """
            }
        ],
        temperature=0.2
    )

    return response.choices[0].message.content


if __name__ == "__main__":
    answer = generate_answer(
        "What are the library opening hours?",
        "The library is open from 8 AM to 10 PM."
    )

    print("Generated Answer:", answer)
