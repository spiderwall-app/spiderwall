"""Fit and export a Spiderwall model without Django or network access."""
import argparse
import gzip
import json
from pathlib import Path

import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.metrics import accuracy_score, precision_score, recall_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import LabelEncoder, OneHotEncoder, StandardScaler
from xgboost import XGBClassifier

from export_models import export


NUMERIC_COLUMNS = [
    "length", "sql_keyword_count", "xss_keyword_count", "traversal_count",
    "special_char_count", "encoded_char_count",
]
COLUMNS = ["method", *NUMERIC_COLUMNS, "classification"]
METHODS = {"GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS", "CONNECT", "TRACE"}
LABELS = {
    "0", "1", "ALLOW", "CLEAN", "ATTACK", "BLOCK", "BLOCKED", "BLACKLIST",
    "CAPTCHA", "CHALLENGE", "CHALLENGE_PASSED", "ERROR", "RATE_LIMIT", "THREAT_INTELLIGENCE",
}


def prepared(path):
    # Ignore text columns even when consuming an older saved dataset.
    source = pd.read_csv(
        path, dtype=str, keep_default_na=False, usecols=lambda name: name in COLUMNS
    ).reindex(columns=COLUMNS, fill_value="")
    source["method"] = source["method"].str.strip().str.upper()
    source["method"] = source["method"].where(source["method"].isin(METHODS), "")
    source["classification"] = source["classification"].str.strip().str.upper()
    source = source[source["classification"].isin(LABELS)].copy()
    for name in NUMERIC_COLUMNS:
        values = source[name]
        if name == "length":
            values = values.str.replace(r"^Content-Length:\s*", "", regex=True)
        source[name] = pd.to_numeric(values, errors="coerce").fillna(0).clip(0, 16 * 1024 * 1024).astype("int64")
    return source


def train(logs, previous, output):
    frames = [prepared(logs)]
    if previous:
        frames.insert(0, prepared(previous))
    dataset = pd.concat(frames, ignore_index=True)
    dataset = dataset[dataset["classification"].str.strip().ne("")]
    counts = dataset["classification"].value_counts()
    dataset = dataset[dataset["classification"].isin(counts[counts >= 2].index)].reset_index(drop=True)
    labels = LabelEncoder()
    target = labels.fit_transform(dataset["classification"])
    if len(labels.classes_) < 2:
        raise ValueError("Training requires at least two classes with multiple records each.")

    features = dataset.drop(columns="classification")
    X_train, X_test, y_train, y_test = train_test_split(
        features, target, test_size=0.25, random_state=0, stratify=target
    )
    transformers = [
        ("categorical", OneHotEncoder(handle_unknown="ignore"), ["method"]),
        ("numeric", StandardScaler(), NUMERIC_COLUMNS),
    ]
    objective = {"objective": "binary:logistic", "eval_metric": "logloss"}
    if len(labels.classes_) > 2:
        objective = {"objective": "multi:softprob", "eval_metric": "mlogloss", "num_class": len(labels.classes_)}
    pipeline = Pipeline([
        ("preprocessor", ColumnTransformer(transformers, remainder="drop")),
        ("classifier", XGBClassifier(
            n_estimators=300, max_depth=8, learning_rate=0.05, subsample=0.8,
            colsample_bytree=0.8, random_state=0, n_jobs=2, **objective
        )),
    ])
    pipeline.fit(X_train, y_train)
    predictions = pipeline.predict(X_test)
    score = {
        "accuracy": accuracy_score(y_test, predictions),
        "precision": precision_score(y_test, predictions, average="weighted", zero_division=0),
        "recall": recall_score(y_test, predictions, average="weighted", zero_division=0),
        "training_records": len(dataset),
        "classes": labels.classes_.tolist(),
    }
    with gzip.open(output / "model.json.gz", "wt", encoding="utf-8") as artifact:
        json.dump(export(pipeline, labels), artifact, separators=(",", ":"), allow_nan=False)
    dataset.to_csv(output / "dataset.csv", index=False)
    print(json.dumps(score, allow_nan=False))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--logs", required=True, type=Path)
    parser.add_argument("--previous", type=Path)
    parser.add_argument("--output", required=True, type=Path)
    args = parser.parse_args()
    train(args.logs, args.previous, args.output)
