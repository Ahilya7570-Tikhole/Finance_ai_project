from model import predict_category

test_cases = [
    ("Payment for Rent", "Living Expenses"),
    ("Electricity Bill Paid", "Living Expenses"),
    ("Zomato order", "Food & Groceries"),
    ("BigBasket Groceries", "Food & Groceries"),
    ("Uber Ride", "Transportation"),
    ("Airtel Recharge", "Utilities & Bills"),
    ("Amazon Shopping", "Shopping"),
    ("School Fees paid", "Education"),
    ("Doctor Visit", "Healthcare"),
    ("PVR Cinemas", "Entertainment & Lifestyle"),
    ("Random Transaction", "Entertainment & Lifestyle"), # Might fall back to ML/Other
]

def test():
    print(f"{'Text':<30} | {'Expected':<25} | {'Actual':<25} | {'Result'}")
    print("-" * 100)
    for text, expected in test_cases:
        actual = predict_category(text)
        result = "✅" if actual == expected else "❌"
        print(f"{text:<30} | {expected:<25} | {actual:<25} | {result}")

if __name__ == "__main__":
    test()
