"""Export trusted Spiderwall joblib pipelines for Go inference."""
import argparse
import gzip
import json
import math
import os
import tempfile
from pathlib import Path

import joblib


def export(model, encoder):
    prep = model.named_steps["preprocessor"]
    booster = json.loads(model.named_steps["classifier"].get_booster().save_raw(raw_format="json"))
    learner = booster["learner"]
    gradient = learner["gradient_booster"]
    assert gradient["name"] == "gbtree"
    objective = learner["objective"]["name"]
    assert objective in ("multi:softprob", "binary:logistic")
    params = learner["learner_model_param"]
    trees = gradient["model"]
    base = json.loads(params["base_score"])
    binary = objective == "binary:logistic"
    if binary:
        probability = base[0] if isinstance(base, list) else base
        base = [math.log(probability / (1 - probability))]
    elif not isinstance(base, list):
        base = [base] * len(encoder.classes_)
    assert len(base) == (1 if binary else len(encoder.classes_))
    output = {
        "binary": binary,
        "labels": encoder.classes_.tolist(),
        "base": base,
        "features": int(params["num_feature"]),
        "sparse": bool(prep.sparse_output_),
        "categorical": [],
        "text": [],
        "numeric": [],
        "trees": [],
    }
    for name, transform, columns in prep.transformers_:
        offset = prep.output_indices_[name].start
        if name == "categorical":
            assert transform.drop is None and transform.handle_unknown == "ignore"
            for field, values in zip(columns, transform.categories_):
                output["categorical"].append({"field": field, "offset": offset, "values": values.tolist()})
                offset += len(values)
        elif name.endswith("_tfidf"):
            assert transform.analyzer == "word" and transform.token_pattern == r"(?u)\b\w\w+\b"
            assert transform.ngram_range == (1, 2) and transform.norm == "l2"
            assert transform.lowercase and transform.use_idf and not transform.sublinear_tf and not transform.binary
            assert all(getattr(transform, attr) is None for attr in ("strip_accents", "tokenizer", "preprocessor", "stop_words"))
            terms = [None] * len(transform.vocabulary_)
            for term, index in transform.vocabulary_.items():
                terms[index] = term
            output["text"].append({"field": columns, "offset": offset, "terms": terms, "idf": transform.idf_.tolist()})
        elif name == "numeric":
            assert transform.with_mean and transform.with_std
            for index, field in enumerate(columns):
                output["numeric"].append({"field": field, "index": offset + index, "mean": float(transform.mean_[index]), "scale": float(transform.scale_[index])})
        elif name != "remainder" or transform != "drop":
            raise ValueError(f"Unsupported transformer: {name}")
    for group, tree in zip(trees["tree_info"], trees["trees"]):
        assert not any(tree["split_type"])
        output["trees"].append({
            "group": group,
            "left": tree["left_children"],
            "right": tree["right_children"],
            "default_left": [bool(value) for value in tree["default_left"]],
            "index": tree["split_indices"],
            "value": tree["split_conditions"],
        })
    return output


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--version", type=int)
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    paths = [args.source / f"model_v{args.version}_waf.pkl"] if args.version else sorted(args.source.glob("model_v*_waf.pkl"))
    for path in paths:
        model = joblib.load(path)
        encoder = joblib.load(path.with_name(path.stem + "_label_encoder.pkl"))
        payload = json.dumps(export(model, encoder), separators=(",", ":"), allow_nan=False).encode()
        destination = args.output / (path.stem + ".json.gz")
        with tempfile.NamedTemporaryFile(dir=args.output, delete=False) as temporary:
            temporary.write(gzip.compress(payload, mtime=0))
        os.chmod(temporary.name, 0o644)
        os.replace(temporary.name, destination)


if __name__ == "__main__":
    main()
