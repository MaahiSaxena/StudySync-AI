from flask import Blueprint, jsonify
from db import mysql
from datetime import date

study_plan_bp = Blueprint("study_plan", __name__)


@study_plan_bp.route("/api/study-plan/<int:user_id>", methods=["GET"])
def get_study_plan(user_id):

    cursor = mysql.connection.cursor()

    cursor.execute("""
        SELECT
            t.id,
            t.name,
            t.difficulty,
            t.estimated_hours,
            s.name AS subject,
            s.exam_date
        FROM Topics t
        JOIN Subjects s ON t.subject_id = s.id
        WHERE s.user_id = %s
        AND t.completed = FALSE
    """, (user_id,))

    topics = cursor.fetchall()
    cursor.close()

    study_plan = []

    today = date.today()

    for topic in topics:

        topic_id = topic[0]
        topic_name = topic[1]
        difficulty = topic[2]
        estimated_hours = topic[3]
        subject = topic[4]
        exam_date = topic[5]

        # Calculate days remaining for exam
        if exam_date:
            days_remaining = (exam_date - today).days
        else:
            days_remaining = 999

        # Calculate priority
        priority = (difficulty * 10) + estimated_hours

        # Give higher priority to exams that are closer
        if days_remaining <= 7:
            priority += 50
        elif days_remaining <= 14:
            priority += 30
        elif days_remaining <= 30:
            priority += 10

        study_plan.append({
            "topic_id": topic_id,
            "topic": topic_name,
            "subject": subject,
            "difficulty": difficulty,
            "estimated_hours": estimated_hours,
            "exam_date": str(exam_date) if exam_date else None,
            "days_remaining": days_remaining,
            "priority": priority
        })

    # Highest priority first
    study_plan.sort(
        key=lambda x: x["priority"],
        reverse=True
    )

    return jsonify({
        "user_id": user_id,
        "study_plan": study_plan
    })