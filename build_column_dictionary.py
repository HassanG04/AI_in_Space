"""
build_column_dictionary.py
بيطلع column_dictionary.csv / .json من NASA Exoplanet Archive

الطريقة 1 (الأساسية): TAP_SCHEMA.columns  -> وصف رسمي لكل عمود بشكل منظم
الطريقة 2 (احتياطي):  scraping لصفحات الـ docs لو الطريقة 1 فشلت

الاستخدام:
    pip install pandas requests lxml beautifulsoup4 html5lib
    python build_column_dictionary.py --out ./catalog
"""
import argparse
import io
import json
import re
from pathlib import Path

import pandas as pd
import requests

TAP_URL = "https://exoplanetarchive.ipac.caltech.edu/TAP/sync"

# اسم الجدول في TAP -> اسم بنستخدمه عندنا
TABLES = {
    "cumulative": "KOI (Kepler)",
    "toi": "TOI (TESS)",
    "ps": "Planetary Systems",
    "pscomppars": "Planetary Systems Composite",
}

# صفحات الـ docs (للطريقة الاحتياطية)
DOC_PAGES = {
    "cumulative": "https://exoplanetarchive.ipac.caltech.edu/docs/API_kepcandidate_columns.html",
    "toi": "https://exoplanetarchive.ipac.caltech.edu/docs/API_TOI_columns.html",
    "ps": "https://exoplanetarchive.ipac.caltech.edu/docs/API_PS_columns.html",
}

HEADERS = {"User-Agent": "Mozilla/5.0 (student project; column dictionary builder)"}


def from_tap_schema() -> pd.DataFrame:
    names = ",".join(f"'{t}'" for t in TABLES)
    query = (
        "select table_name, column_name, description, unit, datatype "
        f"from TAP_SCHEMA.columns where table_name in ({names})"
    )
    r = requests.get(TAP_URL, params={"query": query, "format": "csv"},
                     headers=HEADERS, timeout=120)
    r.raise_for_status()
    df = pd.read_csv(io.StringIO(r.text))
    if df.empty:
        raise ValueError("TAP_SCHEMA رجّع نتيجة فاضية")
    df.columns = [c.lower() for c in df.columns]
    df["label"] = ""
    df["source_url"] = TAP_URL + " (TAP_SCHEMA.columns)"
    return df


def clean_name(s) -> str:
    return re.sub(r"[†\s]+", "", str(s))


def from_doc_pages(only=None) -> pd.DataFrame:
    frames = []
    for table, url in DOC_PAGES.items():
        if only is not None and table not in only:
            continue
        try:
            html = requests.get(url, headers=HEADERS, timeout=60).text
            tables = pd.read_html(io.StringIO(html))
        except Exception as e:
            print(f"[skip] {table}: {e}")
            continue
        for t in tables:
            t.columns = [str(c).strip() for c in t.columns]
            col_name = next((c for c in t.columns if "column name" in c.lower()), None)
            desc = next((c for c in t.columns if c.lower() == "description"), None)
            label = next((c for c in t.columns if "label" in c.lower()), None)
            if not col_name or not desc:
                continue
            part = pd.DataFrame({
                "table_name": table,
                "column_name": t[col_name].map(clean_name),
                "label": t[label] if label else "",
                "description": t[desc],
            })
            # الوحدة غالباً جوه الـ label بين [ ]  مثلاً "Orbital Period [days]"
            part["unit"] = part["label"].astype(str).str.extract(r"\[(.+?)\]")[0]
            part["datatype"] = ""
            part["source_url"] = url
            frames.append(part)
    if not frames:
        raise ValueError("ملقيتش جداول في صفحات الـ docs")
    return pd.concat(frames, ignore_index=True)


def enrich(df: pd.DataFrame) -> pd.DataFrame:
    df = df.dropna(subset=["column_name"]).copy()
    df["column_name"] = df["column_name"].astype(str)
    df["dataset"] = df["table_name"].map(TABLES).fillna(df["table_name"])
    # أعمدة الـ uncertainty (err1 = upper, err2 = lower)
    df["is_uncertainty"] = df["column_name"].str.contains(r"_err[12]$")
    df["base_column"] = df["column_name"].str.replace(r"_err[12]$", "", regex=True)
    df["description"] = df["description"].fillna("").astype(str).str.strip()
    df["unit"] = df["unit"].fillna("")
    df["source"] = "nasa_official"
    # حقول هتتولّد بعدين لـ Feature 10 (شرح بمستويات)
    for c in ("explain_beginner", "explain_highschool", "explain_university", "arabic_description"):
        df[c] = ""
    cols = ["table_name", "dataset", "column_name", "label", "description", "unit",
            "datatype", "is_uncertainty", "base_column", "source", "source_url",
            "arabic_description", "explain_beginner", "explain_highschool", "explain_university"]
    return df[cols].drop_duplicates(subset=["table_name", "column_name"]).reset_index(drop=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default="./catalog")
    ap.add_argument("--force-scrape", action="store_true", help="استخدمي الـ scraping مباشرة")
    args = ap.parse_args()
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)

    df = None
    if not args.force_scrape:
        try:
            df = from_tap_schema()
            print(f"[ok] TAP_SCHEMA: {len(df)} عمود")
        except Exception as e:
            print(f"[warn] TAP_SCHEMA فشل ({e}) -> هجرب الـ scraping")
    if df is None:
        df = from_doc_pages()
        print(f"[ok] scraping: {len(df)} عمود")
    else:
        # أي جدول ناقص من TAP_SCHEMA نكمّله من صفحة الـ docs
        missing = [t for t in DOC_PAGES if t not in set(df["table_name"])]
        if missing:
            print(f"[warn] جداول ناقصة من TAP_SCHEMA: {missing} -> scraping")
            try:
                extra = from_doc_pages(only=missing)
                df = pd.concat([df, extra], ignore_index=True)
                print(f"[ok] اتضاف {len(extra)} عمود من الـ docs")
            except Exception as e:
                print(f"[error] فشل تكميل {missing}: {e}")

    df = enrich(df)
    df.to_csv(out / "column_dictionary.csv", index=False, encoding="utf-8-sig")
    (out / "column_dictionary.json").write_text(
        json.dumps(df.to_dict(orient="records"), ensure_ascii=False, indent=2), encoding="utf-8")

    print("\nعدد الأعمدة لكل جدول:")
    print(df.groupby("table_name").size().to_string())
    empty = (df["description"] == "").sum()
    print(f"\nأعمدة من غير وصف: {empty}  (راجعيها يدوي)")


if __name__ == "__main__":
    main()
