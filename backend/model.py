import pandas as pd
import torch
import joblib
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder
from transformers import DistilBertTokenizerFast, DistilBertForSequenceClassification
from transformers import Trainer, TrainingArguments
from datasets import Dataset
from statsmodels.tsa.arima.model import ARIMA
import warnings
warnings.filterwarnings('ignore')

MODEL_PATH = "models/category_model"

tokenizer = DistilBertTokenizerFast.from_pretrained("distilbert-base-uncased")


def load_dataset():
    df = pd.read_csv("transactions_dataset_3000.csv")

    # Map columns: prefer raw_message -> transaction_text
    if "transaction_text" not in df.columns:
        df["transaction_text"] = df["raw_message"] if "raw_message" in df.columns else df.iloc[:, 0]

    if "category" not in df.columns:
        df["category"] = df.iloc[:, -1]

    df = df[["transaction_text", "category"]].dropna()

    return df


def preprocess_data(df):
    label_encoder = LabelEncoder()
    df["label"] = label_encoder.fit_transform(df["category"])

    # Ensure transaction_text is string for the tokenizer
    df["transaction_text"] = df["transaction_text"].astype(str)

    train_texts, val_texts, train_labels, val_labels = train_test_split(
        df["transaction_text"],
        df["label"],
        test_size=0.1,
        random_state=42
    )

    train_encodings = tokenizer(list(train_texts), truncation=True, padding=True)
    val_encodings = tokenizer(list(val_texts), truncation=True, padding=True)

    train_dataset = Dataset.from_dict({
        "input_ids": train_encodings["input_ids"],
        "attention_mask": train_encodings["attention_mask"],
        "labels": train_labels.tolist()
    })

    val_dataset = Dataset.from_dict({
        "input_ids": val_encodings["input_ids"],
        "attention_mask": val_encodings["attention_mask"],
        "labels": val_labels.tolist()
    })

    return train_dataset, val_dataset, label_encoder


def train_model():
    df = load_dataset()
    train_dataset, val_dataset, label_encoder = preprocess_data(df)

    num_labels = df["category"].nunique()

    model = DistilBertForSequenceClassification.from_pretrained(
        "distilbert-base-uncased",
        num_labels=num_labels
    )

    training_args = TrainingArguments(
        output_dir="./results",
        num_train_epochs=3,
        per_device_train_batch_size=8,
        per_device_eval_batch_size=8,
        logging_dir="./logs",
        evaluation_strategy="epoch",
        save_strategy="epoch"
    )

    trainer = Trainer(
        model=model,
        args=training_args,
        train_dataset=train_dataset,
        eval_dataset=val_dataset,
        tokenizer=tokenizer
    )

    trainer.train()

    model.save_pretrained(MODEL_PATH)
    tokenizer.save_pretrained(MODEL_PATH)
    joblib.dump(label_encoder, f"{MODEL_PATH}/label_encoder.pkl")

    print("Model trained and saved successfully")


def load_model():
    model = DistilBertForSequenceClassification.from_pretrained(MODEL_PATH)
    tokenizer_local = DistilBertTokenizerFast.from_pretrained(MODEL_PATH)
    label_encoder = joblib.load(f"{MODEL_PATH}/label_encoder.pkl")

    model.eval()

    return model, tokenizer_local, label_encoder


# Optimized Keyword Categorization Mapping
CATEGORY_KEYWORDS = {
    "Living Expenses": [
        "rent", "maintenance", "electricity", "water", "gas", "utility bill", "home loan", "emi",
        "power bill", "bescom", "tpddl", "adani power", "building maintenance"
    ],
    "Food & Groceries": [
        "zomato", "swiggy", "blinkit", "zepto", "bigbasket", "groceries", "supermarket",
        "restaurant", "dining", "cafe", "mcdonalds", "kfc", "starbucks", "bakery", "instamart"
    ],
    "Transportation": [
        "uber", "ola", "rapido", "namma yatri", "fuel", "petrol", "diesel", "cng", "parking",
        "metro", "bus", "train", "railway", "irctc", "automotive", "vehicle", "mechanic"
    ],
    "Utilities & Bills": [
        "mobile", "recharge", "airtel", "jio", "vi", "vodafone", "internet", "wifi", "broadband",
        "dth", "netflix", "prime video", "disney", "spotify", "bill payment", "act fibernet"
    ],
    "Shopping": [
        "amazon", "flipkart", "myntra", "ajio", "meesho", "clothing", "electronics", "gadget",
        "fashion", "apparel", "malabar", "tanishq", "reliance digital", "croma", "ikea", "decathlon"
    ],
    "Education": [
        "school", "college", "university", "fees", "course", "udemy", "coursera", "bookstore",
        "stationery", "library", "tuition", "education", "exam fee"
    ],
    "Healthcare": [
        "hospital", "doctor", "medicine", "pharmacy", "apollo", "pharmeasy", "health insurance",
        "clinic", "dentist", "medical", "lab test", "diagnostics"
    ],
    "Entertainment & Lifestyle": [
        "movie", "pvr", "inox", "bookmyshow", "concert", "event", "gym", "fitness", "vacation",
        "hotel", "makemytrip", "goibibo", "airbnb", "club", "bar", "pub", "hobbies", "gaming"
    ]
}

# Mapping ML model labels to User preferred categories
MODEL_LABEL_MAPPING = {
    "Shopping": "Shopping",
    "Dining": "Food & Groceries",
    "Travel": "Entertainment & Lifestyle",
    "Groceries": "Food & Groceries",
    "Utilities": "Utilities & Bills",
    "Transport": "Transportation",
    "Health": "Healthcare",
    "Rent": "Living Expenses",
    "Education": "Education",
    "Entertainment": "Entertainment & Lifestyle"
}

def categorize_with_keywords(text):
    text = text.lower()
    for category, keywords in CATEGORY_KEYWORDS.items():
        if any(kw in text for kw in keywords):
            return category
    return None

def predict_category(text):
    # Rule 1: Keyword Matching (High precision)
    keyword_cat = categorize_with_keywords(text)
    if keyword_cat:
        return keyword_cat

    # Rule 2: ML Fallback
    try:
        model, tokenizer_local, label_encoder = load_model()
        inputs = tokenizer_local(
            text,
            return_tensors="pt",
            truncation=True,
            padding=True
        )

        with torch.no_grad():
            outputs = model(**inputs)

        predicted_class_id = torch.argmax(outputs.logits).item()
        ml_category = label_encoder.inverse_transform([predicted_class_id])[0]
        
        # Map ML label to User Category
        return MODEL_LABEL_MAPPING.get(ml_category, ml_category)
    except Exception:
        return "Other"


def predict_category_batch(texts, batch_size=64):
    """Load model once and predict all texts with hybrid keyword-ML logic."""
    results = [None] * len(texts)
    
    pending_texts = []
    pending_idx = []
    
    # Rule 1: Keyword Matching
    for i, t in enumerate(texts):
        t_str = str(t).strip()
        if not t_str:
            results[i] = {"text": "", "category": "Unknown"}
            continue
            
        keyword_cat = categorize_with_keywords(t_str)
        if keyword_cat:
            results[i] = {"text": t_str, "category": keyword_cat}
        else:
            # Mark for ML prediction
            pending_texts.append(t_str)
            pending_idx.append(i)

    if not pending_texts:
        return [r for r in results if r is not None]

    # Rule 2: ML Fallback
    try:
        model, tokenizer_local, label_encoder = load_model()
        
        for i in range(0, len(pending_texts), batch_size):
            chunk = pending_texts[i : i + batch_size]
            chunk_indices = pending_idx[i : i + batch_size]
            
            inputs = tokenizer_local(chunk, return_tensors="pt", truncation=True, padding=True)
            with torch.no_grad():
                outputs = model(**inputs)

            pred_ids = torch.argmax(outputs.logits, dim=1)
            ml_categories = label_encoder.inverse_transform(pred_ids.cpu().numpy())

            for k, ml_cat in enumerate(ml_categories):
                idx = chunk_indices[k]
                mapped_cat = MODEL_LABEL_MAPPING.get(ml_cat, ml_cat)
                results[idx] = {"text": chunk[k], "category": mapped_cat}
                
    except Exception as e:
        print(f"ML Batch Prediction failed: {e}")
        # Fallback for remaining pending items
        for i in pending_idx:
            if results[i] is None:
                results[i] = {"text": str(texts[i]), "category": "Other"}

    return [r for r in results if r is not None]


def forecast_expenses(months_ahead=3):
    df = pd.read_csv("transactions_dataset_3000.csv")
    
    # Parse dates
    df['date'] = pd.to_datetime(df['date'], errors='coerce')
    df = df.dropna(subset=['date'])
    
    # Filter debits (expenses)
    df_expenses = df[df['txn_type'] == 'debit']
    
    # Aggregate monthly expenses
    df_expenses['year_month'] = df_expenses['date'].dt.to_period('M')
    monthly_expenses = df_expenses.groupby('year_month')['amount'].sum().reset_index()
    monthly_expenses['year_month'] = monthly_expenses['year_month'].dt.to_timestamp()
    monthly_expenses = monthly_expenses.sort_values('year_month')
    
    # Fit ARIMA model
    model = ARIMA(monthly_expenses['amount'], order=(1, 1, 1))
    model_fit = model.fit()
    
    # Forecast next months
    forecast = model_fit.forecast(steps=months_ahead)
    
    # Generate future dates
    last_date = monthly_expenses['year_month'].max()
    future_dates = pd.date_range(start=last_date + pd.offsets.MonthBegin(1), periods=months_ahead, freq='MS')
    
    forecast_data = []
    for i, amount in enumerate(forecast):
        forecast_data.append({
            'month': future_dates[i].strftime('%Y-%m'),
            'predicted_expense': round(amount, 2)
        })
    
    return forecast_data


if __name__ == "__main__":
    train_model()