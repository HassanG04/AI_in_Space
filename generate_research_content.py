"""
generate_research_content.py  -  Research Questions + Q&A (Feature 9)

الأوامر:
    python generate_research_content.py questions --dictionary catalog/column_dictionary.csv
        -> kb/research_questions.json   (من قوالب، من غير LLM)

    python generate_research_content.py qa --dry-run
        -> kb/qa/qa_prompts.jsonl       (برومبتات تنسخيها في أي شات AI)

    python generate_research_content.py qa --n-docs 150
        -> kb/qa/qa_pairs.jsonl         (بيستخدم Anthropic API: محتاج ANTHROPIC_API_KEY)

التثبيت للـ qa: pip install anthropic
"""
import argparse
import csv
import json
import os
import random
import re
import time
from pathlib import Path

DATASETS = {
    "koi": ("the Kepler KOI cumulative table", "بيانات كبلر (KOI)", "cumulative"),
    "toi": ("the TESS TOI table", "بيانات TESS (TOI)", "toi"),
}

# عمود -> (اسم إنجليزي، اسم عربي)
LABELS = {
    "koi_period": ("orbital period", "الفترة المدارية"),
    "koi_prad": ("planet radius", "نصف قطر الكوكب"),
    "koi_depth": ("transit depth", "عمق العبور"),
    "koi_model_snr": ("signal-to-noise ratio", "نسبة الإشارة للضوضاء"),
    "koi_steff": ("host star temperature", "درجة حرارة النجم"),
    "koi_duration": ("transit duration", "مدة العبور"),
    "koi_teq": ("equilibrium temperature", "درجة الحرارة التوازنية"),
    "koi_insol": ("insolation flux", "الإشعاع الواصل للكوكب"),
    "koi_impact": ("impact parameter", "معامل التصادم"),
    "koi_srad": ("stellar radius", "نصف قطر النجم"),
    "koi_score": ("disposition score", "درجة التصنيف"),
    "pl_orbper": ("orbital period", "الفترة المدارية"),
    "pl_rade": ("planet radius", "نصف قطر الكوكب"),
    "pl_trandep": ("transit depth", "عمق العبور"),
    "pl_trandurh": ("transit duration", "مدة العبور"),
    "pl_eqt": ("equilibrium temperature", "درجة الحرارة التوازنية"),
    "pl_insol": ("insolation flux", "الإشعاع الواصل للكوكب"),
    "st_teff": ("host star temperature", "درجة حرارة النجم"),
    "st_rad": ("stellar radius", "نصف قطر النجم"),
    "st_tmag": ("TESS magnitude (brightness)", "سطوع النجم (Tmag)"),
}

PAIRS = {
    "koi": [("koi_period", "koi_prad"), ("koi_depth", "koi_model_snr"), ("koi_steff", "koi_prad"),
            ("koi_duration", "koi_period"), ("koi_teq", "koi_prad"), ("koi_insol", "koi_prad"),
            ("koi_impact", "koi_prad"), ("koi_srad", "koi_prad")],
    "toi": [("pl_orbper", "pl_rade"), ("pl_trandep", "pl_rade"), ("st_teff", "pl_rade"),
            ("pl_trandurh", "pl_orbper"), ("pl_eqt", "pl_rade"), ("pl_insol", "pl_rade"),
            ("st_tmag", "pl_trandep"), ("st_rad", "pl_rade")],
}
SINGLES = {
    "koi": ["koi_period", "koi_prad", "koi_depth", "koi_model_snr", "koi_teq", "koi_steff"],
    "toi": ["pl_orbper", "pl_rade", "pl_trandep", "st_teff", "st_tmag"],
}
GROUPS = {  # (عمود التصنيف، أعمدة رقمية نقارن بيها)
    "koi": ("koi_disposition", ["koi_period", "koi_prad", "koi_depth", "koi_model_snr", "koi_duration", "koi_score"]),
    "toi": ("tfopwg_disp", ["pl_orbper", "pl_rade", "pl_trandep", "st_tmag"]),
}
CLASSIF = {
    "koi": ("koi_disposition", ["koi_period", "koi_depth", "koi_prad", "koi_model_snr",
                                "koi_fpflag_nt", "koi_fpflag_ss", "koi_fpflag_co", "koi_fpflag_ec"]),
    "toi": ("tfopwg_disp", ["pl_orbper", "pl_trandep", "pl_rade", "st_tmag", "st_teff"]),
}


def lab(c):
    return LABELS.get(c, (c, c))


# ------------------------------------------------------------------ questions
def make_questions(valid_cols=None) -> list:
    out = []

    def add(ds, en, ar, cols, kind, diff, method):
        if valid_cols is not None:
            have = valid_cols.get(DATASETS[ds][2], set())
            if any(c not in have for c in cols):
                return
        out.append({"id": f"{ds}-Q{len(out) + 1:03d}", "dataset": ds, "question_en": en,
                    "question_ar": ar, "columns_needed": cols, "analysis_type": kind,
                    "difficulty": diff, "suggested_method": method,
                    "data_origin": "synthetic_template"})

    for ds, (ds_en, ds_ar, _) in DATASETS.items():
        gcol, _ = GROUPS[ds]
        for a, b in PAIRS[ds]:
            (a_en, a_ar), (b_en, b_ar) = lab(a), lab(b)
            add(ds, f"Is there a relationship between {a_en} ({a}) and {b_en} ({b}) in {ds_en}?",
                f"هل في علاقة بين {a_ar} ({a}) و{b_ar} ({b}) في {ds_ar}؟",
                [a, b], "correlation", "medium", "scatter plot (log scale) + Spearman correlation")
            add(ds, f"How does {b_en} ({b}) change with {a_en} ({a}), and does the pattern differ by {gcol}?",
                f"إزاي بيتغير {b_ar} ({b}) مع {a_ar} ({a})، وهل النمط بيختلف حسب {gcol}؟",
                [a, b, gcol], "grouped_correlation", "hard", "scatter colored by group + per-group correlation")
        for a in SINGLES[ds]:
            a_en, a_ar = lab(a)
            add(ds, f"What does the distribution of {a_en} ({a}) look like in {ds_en}?",
                f"شكل توزيع {a_ar} ({a}) عامل إزاي في {ds_ar}؟",
                [a], "distribution", "easy", "histogram + describe()")
            add(ds, f"Are there outliers in {a_en} ({a}), and are they data errors or interesting objects?",
                f"في قيم شاذة في {a_ar} ({a})؟ وهل هي أخطاء في البيانات ولا أجرام تستاهل الدراسة؟",
                [a], "outliers", "medium", "boxplot + IQR rule, then inspect flagged rows")
        for a in GROUPS[ds][1]:
            a_en, a_ar = lab(a)
            add(ds, f"How does {a_en} ({a}) differ between the groups of {gcol}?",
                f"{a_ar} ({a}) بيختلف إزاي بين مجموعات {gcol}؟",
                [a, gcol], "group_comparison", "medium", "boxplot per group + Kruskal-Wallis test")
        tcol, feats = CLASSIF[ds]
        add(ds, f"Can {tcol} be predicted from {', '.join(feats)}?",
            f"هل نقدر نتنبأ بـ {tcol} من {', '.join(feats)}؟",
            feats + [tcol], "classification", "hard", "train/test split + random forest, check feature importance")
    return out


def load_dictionary_cols(path: str) -> dict:
    have = {}
    with open(path, encoding="utf-8-sig") as f:
        for r in csv.DictReader(f):
            have.setdefault(r["table_name"], set()).add(r["column_name"])
    return have


def cmd_questions(args):
    valid = load_dictionary_cols(args.dictionary) if args.dictionary and Path(args.dictionary).exists() else None
    if valid is None:
        print("[warn] مفيش قاموس: مش هتحقق من أسماء الأعمدة")
    qs = make_questions(valid)
    out = Path(args.kb_dir) / "research_questions.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(qs, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"[saved] {out} ({len(qs)} سؤال)")


# ------------------------------------------------------------------ Q&A
def read_jsonl(p: Path) -> list:
    if not p.exists():
        return []
    return [json.loads(x) for x in p.read_text(encoding="utf-8").splitlines() if x.strip()]


def build_prompt(doc: dict, bilingual: bool, n: int) -> str:
    if bilingual:
        keys = ('"question_en", "answer_en", "question_ar", "answer_ar", '
                '"difficulty" (easy|medium|hard), "datasets_needed" (list from ["koi","toi","none"])')
        lang_rule = ("Write every question and answer in BOTH English and Arabic. The Arabic must be clear "
                     "Modern Standard Arabic and must say the same thing as the English; keep technical terms "
                     "and column names (e.g. koi_period) in English.")
    else:
        keys = ('"question_en", "answer_en", '
                '"difficulty" (easy|medium|hard), "datasets_needed" (list from ["koi","toi","none"])')
        lang_rule = "Write in English."
    return (
        "You are helping build a Q&A dataset for an exoplanet research assistant.\n\n"
        f'Source text:\n"""\n{doc["text"][:2000]}\n"""\n\n'
        f"Write {n} question-answer pairs that a researcher or student might ask, whose answers are "
        "fully supported by the source text above.\n"
        "Rules: answer ONLY from the text; do not invent numbers or facts; "
        "if the text supports no good question, return [].\n"
        f"{lang_rule}\n"
        f"Return ONLY a JSON array of objects with keys: {keys}."
    )


def parse_json_array(text: str, bilingual: bool = True) -> list:
    m = re.search(r"\[.*\]", text, re.S)
    if not m:
        return []
    try:
        data = json.loads(m.group(0))
    except json.JSONDecodeError:
        return []
    need = ["question_en", "answer_en"] + (["question_ar", "answer_ar"] if bilingual else [])
    return [d for d in data if isinstance(d, dict) and all(d.get(k) for k in need)]


def call_llm(client, model: str, prompt: str) -> str:
    msg = client.messages.create(model=model, max_tokens=1500,
                                 messages=[{"role": "user", "content": prompt}])
    return "".join(b.text for b in msg.content if b.type == "text")


def cmd_qa(args):
    random.seed(args.seed)
    bilingual = args.lang == "bilingual"
    raw = Path(args.kb_dir) / "raw"
    arxiv, cols = read_jsonl(raw / "arxiv.jsonl"), read_jsonl(raw / "columns.jsonl")
    if not arxiv and not cols:
        raise SystemExit("مفيش مستندات في kb/raw. شغّلي kb_builder.py fetch الأول.")
    n_ax = min(len(arxiv), int(args.n_docs * 0.7))
    n_co = min(len(cols), args.n_docs - n_ax)
    docs = random.sample(arxiv, n_ax) + random.sample(cols, n_co)

    outdir = Path(args.kb_dir) / "qa"
    outdir.mkdir(parents=True, exist_ok=True)

    if args.dry_run:
        path = outdir / "qa_prompts.jsonl"
        with path.open("w", encoding="utf-8") as f:
            for d in docs:
                f.write(json.dumps({"doc_id": d["id"],
                                    "prompt": build_prompt(d, bilingual, args.pairs_per_doc)},
                                   ensure_ascii=False) + "\n")
        print(f"[saved] {path}. انسخي كل prompt في أي شات AI واحفظي الـ JSON اللي يرجع.")
        return

    if not os.environ.get("ANTHROPIC_API_KEY"):
        raise SystemExit("محتاجة ANTHROPIC_API_KEY في الـ environment. أو استخدمي --dry-run.")
    import anthropic
    client = anthropic.Anthropic()
    path = outdir / "qa_pairs.jsonl"
    total = 0
    with path.open("w", encoding="utf-8") as f:
        for i, d in enumerate(docs, 1):
            try:
                pairs = parse_json_array(
                    call_llm(client, args.model, build_prompt(d, bilingual, args.pairs_per_doc)), bilingual)
            except Exception as e:
                print(f"[warn] {d['id']}: {e}")
                continue
            for p in pairs:
                total += 1
                f.write(json.dumps({
                    "id": f"qa-{total:05d}",
                    "question_en": p["question_en"], "answer_en": p["answer_en"],
                    "question_ar": p.get("question_ar", ""), "answer_ar": p.get("answer_ar", ""),
                    "difficulty": p.get("difficulty", "medium"),
                    "datasets_needed": p.get("datasets_needed", ["none"]),
                    "source_doc_id": d["id"], "source_url": d.get("url", ""),
                    "data_origin": "synthetic_llm", "reviewed": False,
                }, ensure_ascii=False) + "\n")
            time.sleep(0.5)
            if i % 10 == 0:
                print(f"[qa] {i}/{len(docs)} مستند، {total} زوج")
    print(f"[saved] {path} ({total} زوج)")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--kb-dir", default="./kb")
    sub = ap.add_subparsers(dest="cmd", required=True)
    q = sub.add_parser("questions")
    q.add_argument("--dictionary", default="catalog/column_dictionary.csv")
    q.set_defaults(func=cmd_questions)
    a = sub.add_parser("qa")
    a.add_argument("--n-docs", type=int, default=150)
    a.add_argument("--pairs-per-doc", type=int, default=2)
    a.add_argument("--lang", choices=["bilingual", "en"], default="bilingual",
                   help="bilingual = إنجليزي وعربي مع بعض (الافتراضي)، en = إنجليزي بس")
    a.add_argument("--model", default="claude-sonnet-5-5")
    a.add_argument("--seed", type=int, default=42)
    a.add_argument("--dry-run", action="store_true")
    a.set_defaults(func=cmd_qa)
    args = ap.parse_args()
    args.func(args)


if __name__ == "__main__":
    main()
