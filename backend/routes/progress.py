from flask import Blueprint, jsonify

from db import mysql


progress_bp = Blueprint("progress", __name__)


@progress_bp.route("/api/progress/<int:user_id>", methods=["GET"])
def get_progress(user_id):

    cursor = mysql.connection.cursor()

    # Total topics
    cursor.execute("""
        SELECT COUNT(*)
        FROM Topics t
        JOIN Subjects s ON t.subject_id = s.id
        WHERE s.user_id = %s
    """, (user_id,))

    total_topics = cursor.fetchone()[0]

    # Completed topics
    cursor.execute("""
        SELECT COUNT(*)
        FROM Topics t
        JOIN Subjects s ON t.subject_id = s.id
        WHERE s.user_id = %s
        AND t.completed = TRUE
    """, (user_id,))

    completed_topics = cursor.fetchone()[0]

    # Total study tasks
    cursor.execute("""
        SELECT COUNT(*)
        FROM Study_Schedule ss
        JOIN Topics t ON ss.topic_id = t.id
        JOIN Subjects s ON t.subject_id = s.id
        WHERE s.user_id = %s
    """, (user_id,))

    total_tasks = cursor.fetchone()[0]

    # Completed study tasks
    cursor.execute("""
        SELECT COUNT(*)
        FROM Study_Schedule ss
        JOIN Topics t ON ss.topic_id = t.id
        JOIN Subjects s ON t.subject_id = s.id
        WHERE s.user_id = %s
        AND ss.status = 'completed'
    """, (user_id,))

    completed_tasks = cursor.fetchone()[0]

    cursor.close()

    # Calculate topic progress
    if total_topics > 0:
        topic_progress = (completed_topics / total_topics) * 100
    else:
        topic_progress = 0

    # Calculate task progress
    if total_tasks > 0:
        task_progress = (completed_tasks / total_tasks) * 100
    else:
        task_progress = 0

    # Calculate overall progress
    if total_topics > 0 or total_tasks > 0:
        overall_progress = (topic_progress + task_progress) / 2
    else:
        overall_progress = 0

    return jsonify({
        "user_id": user_id,

        "total_topics": total_topics,
        "completed_topics": completed_topics,
        "pending_topics": total_topics - completed_topics,
        "topic_progress": round(topic_progress, 2),

        "total_tasks": total_tasks,
        "completed_tasks": completed_tasks,
        "pending_tasks": total_tasks - completed_tasks,
        "task_progress": round(task_progress, 2),

        "overall_progress": round(overall_progress, 2)
    })

@progress_bp.route("/api/progress/subjects/<int:user_id>", methods=["GET"])
def get_subject_progress(user_id):

    cursor = mysql.connection.cursor()

    cursor.execute("""
        SELECT
            s.id,
            s.name,
            COUNT(t.id) AS total_topics,
            SUM(CASE WHEN t.completed = TRUE THEN 1 ELSE 0 END) AS completed_topics
        FROM Subjects s
        LEFT JOIN Topics t ON s.id = t.subject_id
        WHERE s.user_id = %s
        GROUP BY s.id, s.name
    """, (user_id,))

    subjects = cursor.fetchall()

    cursor.close()

    result = []

    for subject in subjects:

        subject_id = subject[0]
        subject_name = subject[1]
        total_topics = subject[2]
        completed_topics = subject[3] or 0

        if total_topics > 0:
            percentage = (completed_topics / total_topics) * 100
        else:
            percentage = 0

        result.append({
            "subject_id": subject_id,
            "subject": subject_name,
            "total_topics": total_topics,
            "completed_topics": completed_topics,
            "pending_topics": total_topics - completed_topics,
            "percentage": round(percentage, 2)
        })

    return jsonify(result)

@progress_bp.route("/api/progress/tasks/<int:user_id>", methods=["GET"])
def get_task_progress(user_id):

    cursor = mysql.connection.cursor()

    # Total study tasks
    cursor.execute("""
        SELECT COUNT(*)
        FROM Study_Schedule ss
        JOIN Topics t ON ss.topic_id = t.id
        JOIN Subjects s ON t.subject_id = s.id
        WHERE s.user_id = %s
    """, (user_id,))

    total_tasks = cursor.fetchone()[0]

    # Completed study tasks
    cursor.execute("""
        SELECT COUNT(*)
        FROM Study_Schedule ss
        JOIN Topics t ON ss.topic_id = t.id
        JOIN Subjects s ON t.subject_id = s.id
        WHERE s.user_id = %s
        AND LOWER(ss.status) = 'completed'
    """, (user_id,))

    completed_tasks = cursor.fetchone()[0]

    cursor.close()

    pending_tasks = total_tasks - completed_tasks

    if total_tasks > 0:
        task_progress = (completed_tasks / total_tasks) * 100
    else:
        task_progress = 0

    return jsonify({
        "user_id": user_id,
        "total_tasks": total_tasks,
        "completed_tasks": completed_tasks,
        "pending_tasks": pending_tasks,
        "task_progress": round(task_progress, 2)
    })

@progress_bp.route("/api/dashboard/<int:user_id>", methods=["GET"])
def get_dashboard(user_id):

    cursor = mysql.connection.cursor()

    # -----------------------------
    # Overall topic progress
    # -----------------------------
    cursor.execute("""
        SELECT
            COUNT(t.id),
            COALESCE(SUM(CASE WHEN t.completed = TRUE THEN 1 ELSE 0 END), 0)
        FROM Topics t
        JOIN Subjects s ON t.subject_id = s.id
        WHERE s.user_id = %s
    """, (user_id,))

    topic_data = cursor.fetchone()

    total_topics = topic_data[0]
    completed_topics = topic_data[1]

    # -----------------------------
    # Overall task progress
    # -----------------------------
    cursor.execute("""
        SELECT
            COUNT(ss.id),
            COALESCE(
                SUM(
                    CASE
                        WHEN LOWER(ss.status) = 'completed'
                        THEN 1
                        ELSE 0
                    END
                ),
                0
            )
        FROM Study_Schedule ss
        JOIN Topics t ON ss.topic_id = t.id
        JOIN Subjects s ON t.subject_id = s.id
        WHERE s.user_id = %s
    """, (user_id,))

    task_data = cursor.fetchone()

    total_tasks = task_data[0]
    completed_tasks = task_data[1]

    # -----------------------------
    # Subject-wise progress
    # -----------------------------
    cursor.execute("""
        SELECT
            s.id,
            s.name,
            COUNT(t.id),
            COALESCE(
                SUM(
                    CASE
                        WHEN t.completed = TRUE
                        THEN 1
                        ELSE 0
                    END
                ),
                0
            )
        FROM Subjects s
        LEFT JOIN Topics t ON s.id = t.subject_id
        WHERE s.user_id = %s
        GROUP BY s.id, s.name
    """, (user_id,))

    subjects = cursor.fetchall()

    cursor.close()

    # -----------------------------
    # Calculate percentages
    # -----------------------------
    if total_topics > 0:
        topic_progress = (completed_topics / total_topics) * 100
    else:
        topic_progress = 0

    if total_tasks > 0:
        task_progress = (completed_tasks / total_tasks) * 100
    else:
        task_progress = 0

    if total_topics > 0 or total_tasks > 0:
        overall_progress = (topic_progress + task_progress) / 2
    else:
        overall_progress = 0

    # -----------------------------
    # Prepare subject data
    # -----------------------------
    subject_list = []

    for subject in subjects:

        subject_id = subject[0]
        subject_name = subject[1]
        total = subject[2]
        completed = subject[3]

        if total > 0:
            percentage = (completed / total) * 100
        else:
            percentage = 0

        subject_list.append({
            "subject_id": subject_id,
            "subject": subject_name,
            "total_topics": total,
            "completed_topics": completed,
            "pending_topics": total - completed,
            "percentage": round(percentage, 2)
        })

    # -----------------------------
    # Final dashboard response
    # -----------------------------
    return jsonify({
        "user_id": user_id,

        "overall_progress": round(overall_progress, 2),

        "topics": {
            "total": total_topics,
            "completed": completed_topics,
            "pending": total_topics - completed_topics,
            "progress": round(topic_progress, 2)
        },

        "tasks": {
            "total": total_tasks,
            "completed": completed_tasks,
            "pending": total_tasks - completed_tasks,
            "progress": round(task_progress, 2)
        },

        "subjects": subject_list
    })