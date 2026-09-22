from flask_cors import CORS
from flask import Flask, jsonify

from db import mysql
from routes.progress import progress_bp
from routes.ai import ai_bp
from routes.study_plan import study_plan_bp

app = Flask(__name__)
CORS(app)

# MySQL configuration
app.config["MYSQL_HOST"] = "127.0.0.1"
app.config["MYSQL_USER"] = "root"
app.config["MYSQL_PASSWORD"] = "ashmita"
app.config["MYSQL_DB"] = "studysync"
app.config["MYSQL_PORT"] = 3306

# Initialize ONE MySQL connection
mysql.init_app(app)

# Register progress routes
app.register_blueprint(progress_bp)
app.register_blueprint(ai_bp)
app.register_blueprint(study_plan_bp)


@app.route("/")
def home():
    return "StudySync AI Backend is Running!"


@app.route("/api/test-db")
def test_db():

    cursor = mysql.connection.cursor()

    cursor.execute("SELECT DATABASE()")

    result = cursor.fetchone()

    cursor.close()

    return jsonify({
        "database": result[0]
    })


if __name__ == "__main__":
    app.run(debug=True)