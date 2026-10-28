"""
rules_engine.py  -  Missing Evidence + Next-Step Guidance (Feature 9)

بيقرأ missing_evidence_rules.json ويطبّقها على صف (candidate) من KOI أو TOI.

الأوامر:
    python rules_engine.py validate --dictionary catalog/column_dictionary.csv
    python rules_engine.py stats --csv koi_cumulative.csv --dataset koi
    python rules_engine.py demo

كاستخدام في كود الـ Assistant:
    from rules_engine import load_rules, find_missing_evidence, summarize
    rules = load_rules("missing_evidence_rules.json")
    fired = find_missing_evidence(row_dict, "koi", rules)
    print(summarize(fired))
"""
import argparse
import csv
import json
import math
from collections import Counter
from pathlib import Path

SEVERITY_ORDER = {"high": 0, "medium": 1, "low": 2}
TABLE_NAME = {"koi": "cumulative", "toi": "toi"}
DEFAULT_RULES = Path(__file__).with_name("missing_evidence_rules.json")


def load_rules(path=DEFAULT_RULES) -> list:
    return json.loads(Path(path).read_text(encoding="utf-8"))["rules"]


def is_null(v) -> bool:
    if v is None:
        return True
    if isinstance(v, float) and math.isnan(v):
        return True
    return isinstance(v, str) and v.strip() == ""


def check(cond: dict, row: dict) -> bool:
    v = row.get(cond["col"])
    op = cond["op"]
    if op == "isnull":
        return is_null(v)
    if op == "notnull":
        return not is_null(v)
    if is_null(v):
        return False  # أي مقارنة على قيمة ناقصة = False
    val = cond.get("value")
    if op == "in":
        return str(v).strip().upper() in [str(x).upper() for x in val]
    if isinstance(val, str):
        s = str(v).strip().upper()
        return s == val.upper() if op == "eq" else s != val.upper()
    try:
        x = float(v)
    except (TypeError, ValueError):
        return False
    return {"eq": x == val, "ne": x != val, "gt": x > val,
            "ge": x >= val, "lt": x < val, "le": x <= val}[op]


def find_missing_evidence(row: dict, dataset: str, rules: list) -> list:
    fired = [r for r in rules
             if r["dataset"] == dataset and all(check(c, row) for c in r["when"])]
    return sorted(fired, key=lambda r: SEVERITY_ORDER[r["severity"]])


def summarize(fired: list, lang: str = "en") -> dict:
    msg, step = f"message_{lang}", f"next_step_{lang}"
    return {
        "n_issues": len(fired),
        "high_severity": sum(r["severity"] == "high" for r in fired),
        "issues": [{"id": r["id"], "severity": r["severity"], "message": r[msg]} for r in fired],
        "evidence_needed": sorted({e for r in fired for e in r["evidence_needed"]}),
        "next_steps": [r[step] for r in fired],
    }


# ------------------------------------------------------------------ commands
def cmd_validate(args):
    """بيتأكد إن كل عمود مستخدم في الـ rules موجود فعلاً في القاموس."""
    have = {}
    with open(args.dictionary, encoding="utf-8-sig") as f:
        for r in csv.DictReader(f):
            have.setdefault(r["table_name"], set()).add(r["column_name"])
    bad = 0
    for r in load_rules(args.rules):
        table = TABLE_NAME[r["dataset"]]
        for c in r["when"]:
            if c["col"] not in have.get(table, set()):
                bad += 1
                print(f"[MISSING] {r['id']}: العمود {c['col']} مش موجود في جدول {table}")
    print("\nكل الأعمدة موجودة." if bad == 0 else f"\n{bad} عمود محتاج مراجعة (عدّلي الاسم أو احذفي الـ rule).")


def cmd_stats(args):
    """بيطبّق الـ rules على ملف CSV كامل ويطلع كام مرة كل rule اشتغلت."""
    import pandas as pd
    df = pd.read_csv(args.csv, comment="#", low_memory=False)
    rules = load_rules(args.rules)
    counts, per_row = Counter(), []
    for row in df.to_dict(orient="records"):
        fired = find_missing_evidence(row, args.dataset, rules)
        per_row.append(len(fired))
        counts.update(r["id"] for r in fired)
    print(f"{len(df)} صف. عدد المرات اللي كل rule اشتغلت فيها:\n")
    for r in rules:
        if r["dataset"] == args.dataset:
            print(f"{r['id']:8} {r['severity']:7} {counts[r['id']]:6}  ({counts[r['id']] / len(df):.1%})")
    print(f"\nمتوسط عدد الملاحظات لكل صف: {sum(per_row) / len(per_row):.2f}")
    print("لو rule اشتغلت على كل الصفوف أو على ولا صف، العتبة (threshold) أو اسم العمود غالباً غلط.")


def cmd_demo(args):
    rules = load_rules(args.rules)
    sample = {
        "koi_disposition": "CANDIDATE", "koi_fpflag_nt": 0, "koi_fpflag_ss": 1,
        "koi_fpflag_co": 0, "koi_fpflag_ec": 0, "koi_model_snr": 5.2,
        "koi_prad": float("nan"), "koi_depth": 800,
    }
    res = summarize(find_missing_evidence(sample, "koi", rules), lang="ar")
    print(json.dumps(res, ensure_ascii=False, indent=2))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--rules", default=str(DEFAULT_RULES))
    sub = ap.add_subparsers(dest="cmd")
    v = sub.add_parser("validate")
    v.add_argument("--dictionary", default="catalog/column_dictionary.csv")
    v.set_defaults(func=cmd_validate)
    s = sub.add_parser("stats")
    s.add_argument("--csv", required=True)
    s.add_argument("--dataset", choices=["koi", "toi"], required=True)
    s.set_defaults(func=cmd_stats)
    d = sub.add_parser("demo")
    d.set_defaults(func=cmd_demo)
    args = ap.parse_args()
    (args.func if args.cmd else cmd_demo)(args)


if __name__ == "__main__":
    main()
