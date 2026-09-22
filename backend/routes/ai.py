from flask import Blueprint, jsonify
from db import mysql
from google import genai
import os
import time

ai_bp = Blueprint("ai", __name__)

client = genai.Client(
    api_key=os.getenv("GEMINI_API_KEY")
)


@ai_bp.route("/api/ai/gemini-suggestions/<int:user_id>", methods=["GET"])
def gemini_suggestions(user_id):

    cursor = mysql.connection.cursor()

    # Get pending topics
    cursor.execute("""
        SELECT
            t.name,
            t.difficulty,
            t.estimated_hours,
            s.name,
            s.exam_date
        FROM Topics t
        JOIN Subjects s ON t.subject_id = s.id
        WHERE s.user_id = %s
        AND t.completed = FALSE
    """, (user_id,))

    topics = cursor.fetchall()

    # Get subject progress
    cursor.execute("""
        SELECT
            s.name,
            COUNT(t.id),
            SUM(CASE WHEN t.completed = TRUE THEN 1 ELSE 0 END)
        FROM Subjects s
        LEFT JOIN Topics t ON s.id = t.subject_id
        WHERE s.user_id = %s
        GROUP BY s.id, s.name
    """, (user_id,))

    subjects = cursor.fetchall()

    cursor.close()

    # Prepare topic information
    topic_data = []

    for topic in topics:
        topic_data.append({
            "topic": topic[0],
            "difficulty": topic[1],
            "estimated_hours": topic[2],
            "subject": topic[3],
            "exam_date": str(topic[4]) if topic[4] else "Not specified"
        })

    # Prepare subject information
    subject_data = []

    for subject in subjects:

        total = subject[1]
        completed = subject[2] or 0

        percentage = (
            (completed / total) * 100
            if total > 0 else 0
        )

        subject_data.append({
            "subject": subject[0],
            "progress": round(percentage, 1)
        })

    # Prompt for Gemini
    prompt = f"""
You are the AI study assistant for StudySync AI.

Analyze the student's academic progress.

Subject progress:
{subject_data}

Pending topics:
{topic_data}

Give 3 to 5 practical study recommendations.

Consider:
- Low-progress subjects
- Difficult topics
- Estimated study time
- Upcoming exam dates
- Which topics should be prioritized

Keep the recommendations concise and student-friendly.

Do not invent subjects, topics, dates, or progress values.
Only use the information provided above.

Return only the recommendations as a numbered list.
"""

    # Call Gemini
    try:

        response = client.models.generate_content(
            model="gemini-3.6-flash",
            contents=prompt
        )

        ai_text = response.text

    except Exception as e:

        print("Gemini Error:", e)

        ai_text = (
            "Gemini is temporarily unavailable. "
            "Please try again in a moment."
        )

    return jsonify({
        "user_id": user_id,
        "ai_suggestions": ai_text
    })

@ai_bp.route("/api/ai/study-plan/<int:user_id>", methods=["GET"])
def gemini_study_plan(user_id):

    cursor = mysql.connection.cursor()

    # Get pending topics and exam information
    cursor.execute("""
        SELECT
            t.name,
            t.difficulty,
            t.estimated_hours,
            s.name,
            s.exam_date
        FROM Topics t
        JOIN Subjects s ON t.subject_id = s.id
        WHERE s.user_id = %s
        AND t.completed = FALSE
        ORDER BY s.exam_date ASC
    """, (user_id,))

    topics = cursor.fetchall()
    cursor.close()

    topic_data = []

    for topic in topics:
        topic_data.append({
            "topic": topic[0],
            "difficulty": topic[1],
            "estimated_hours": topic[2],
            "subject": topic[3],
            "exam_date": str(topic[4]) if topic[4] else "Not specified"
        })

    prompt = f"""
You are the personalized study planner for StudySync AI.

Create a practical study plan for this student.

Pending topics:
{topic_data}

Rules:
1. Prioritize subjects with earlier exam dates.
2. Prioritize difficult topics.
3. Consider the estimated study hours.
4. Make sure all pending topics are included.
5. Do not invent topics, subjects, exam dates, or study hours.
6. Keep the plan realistic and organized.
7. Explain briefly why each topic has its priority.

Return the result in this format:

PERSONALIZED STUDY PLAN

1. [Subject] - [Topic]
   Duration: [hours]
   Exam Date: [date]
   Priority: [High/Medium/Low]
   Reason: [short reason]

2. [Subject] - [Topic]
   Duration: [hours]
   Exam Date: [date]
   Priority: [High/Medium/Low]
   Reason: [short reason]

Continue until all pending topics are included.
"""

    try:

        response = None

        for attempt in range(3):

            try:
                response = client.models.generate_content(
                    model="gemini-3.6-flash",
                    contents=prompt
                )

                break

            except Exception as e:

                print(f"Gemini attempt {attempt + 1} failed:", e)

                if attempt < 2:
                    time.sleep(3)

        if response:
            study_plan = response.text
        else:
            study_plan = (
                "Gemini is temporarily unavailable. "
                "Please try again in a moment."
            )

    except Exception as e:

        print("Gemini Study Plan Error:", e)

        study_plan = (
            "Gemini is temporarily unavailable. "
            "Please try again in a moment."
        )

    return jsonify({
        "user_id": user_id,
        "study_plan": study_plan
    })