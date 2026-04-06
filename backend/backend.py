from flask import Flask, request, jsonify
from flask_cors import CORS
from model import predict_category, predict_category_batch, forecast_expenses
from models import db, User, Report, Feedback, bcrypt
import os

app = Flask(__name__)
CORS(app)

# Database Configuration
basedir = os.path.abspath(os.path.dirname(__file__))
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///' + os.path.join(basedir, 'instance', 'spendiq.db')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db.init_app(app)
bcrypt.init_app(app)

# Create database and tables
with app.app_context():
    if not os.path.exists(os.path.join(basedir, 'instance')):
        os.makedirs(os.path.join(basedir, 'instance'))
    db.create_all()

@app.route("/")
def home():
    return {"message": "SpendIQ Backend running successfully"}

@app.route("/register", methods=["POST"])
def register():
    data = request.json
    if not data or not data.get('username') or not data.get('email') or not data.get('password'):
        return jsonify({"error": "Missing required fields"}), 400
    
    if User.query.filter_by(username=data['username']).first() or User.query.filter_by(email=data['email']).first():
        return jsonify({"error": "User already exists"}), 400
    
    new_user = User(username=data['username'], email=data['email'])
    new_user.set_password(data['password'])
    db.session.add(new_user)
    db.session.commit()
    
    return jsonify({"message": "User registered successfully"}), 201

@app.route("/login", methods=["POST"])
def login():
    data = request.json
    if not data or not data.get('email') or not data.get('password'):
        return jsonify({"error": "Missing email or password"}), 400
    
    # Bypass: Allow any credentials
    email = data.get('email')
    username = email.split('@')[0] if '@' in email else "User"
    
    # Try to find user in DB if exists, otherwise return a dummy
    user = User.query.filter_by(email=email).first()
    
    return jsonify({
        "message": "Login successful (Bypassed)",
        "user": {
            "id": user.id if user else 999,
            "username": user.username if user else username,
            "email": email
        }
    }), 200

@app.route("/reports", methods=["POST"])
def save_report():
    data = request.json
    if not data or not data.get('user_id') or not data.get('filename'):
        return jsonify({"error": "Missing report data"}), 400
    
    report = Report(
        user_id=data['user_id'],
        filename=data['filename'],
        summary_data=data.get('summary_data')
    )
    db.session.add(report)
    db.session.commit()
    
    return jsonify({"message": "Report saved successfully"}), 201

@app.route("/feedback", methods=["POST"])
def save_feedback():
    data = request.json
    if not data or not data.get('email') or not data.get('message'):
        return jsonify({"error": "Missing feedback data"}), 400
    
    feedback = Feedback(
        email=data['email'],
        name=data.get('name'),
        message=data['message']
    )
    db.session.add(feedback)
    db.session.commit()
    
    return jsonify({"message": "Feedback submitted successfully"}), 201

@app.route("/predict", methods=["POST"])
def predict():
    data = request.json or {}
    text = data.get("text", "")

    if not text:
        return jsonify({"error": "Missing 'text' in request body"}), 400

    category = predict_category(text)
    return jsonify({"category": category})


@app.route("/predict-batch", methods=["POST"])
def predict_batch():
    data = request.json or {}
    texts = data.get("texts", [])

    if not texts or not isinstance(texts, list):
        return jsonify({"error": "Missing or invalid 'texts' array in request body"}), 400

    try:
        results = predict_category_batch(texts)
    except Exception as e:
        return jsonify({"error": str(e)}), 500

    return jsonify({"results": results})


@app.route("/forecast", methods=["GET"])
def forecast():
    try:
        months = int(request.args.get("months", 3))
        forecast_data = forecast_expenses(months)
        return jsonify({"forecast": forecast_data})
    except Exception as e:
        return jsonify({"error": str(e)}), 500


if __name__ == "__main__":
    print("Starting SpendIQ backend server...")
    app.run(host="127.0.0.1", port=5000, debug=True)