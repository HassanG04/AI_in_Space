"""
kb_builder.py  -  بناء الـ Knowledge Base للـ RAG (Feature 9)

3 أوامر:
    python kb_builder.py fetch   # يسحب المصادر ويحفظها في kb/raw/*.jsonl
    python kb_builder.py index   # يقطّع + embeddings + يخزن في ChromaDB
    python kb_builder.py search "what is a false positive in transit detection"

التثبيت:
    pip install requests beautifulsoup4 pandas chromadb sentence-transformers

المصادر اللي بيجمعها:
    1) arXiv abstracts (أبحاث exoplanets)
    2) Column dictionary  (catalog/column_dictionary.csv - اللي عملتيه قبل كده)
    3) Dataset catalog    (catalog/dataset_catalog.json   - اللي عملتيه قبل كده)
    4) صفحات ويب من لستة URLs تحطيها إنتي (اختياري)
"""
import argparse
import json
import time
import urllib.parse
import xml.etree.ElementTree as ET
from pathlib import Path

ATOM = "{http://www.w3.org/2005/Atom}"
ARXIV_URL = "https://export.arxiv.org/api/query"
HEADERS = {"User-Agent": "student-project-kb-builder (academic use)"}

# بنستخدم موديل متعدد اللغات عشان الأسئلة ممكن تيجي بالعربي
EMBED_MODEL = "paraphrase-multilingual-MiniLM-L12-v2"
COLLECTION = "nasa_kb"

ARXIV_QUERIES = [
    'all:"transit photometry" AND cat:astro-ph.EP',
    'all:"exoplanet false positive" AND cat:astro-ph.EP',
    'all:"TESS" AND all:"candidate vetting"',
    'all:"Kepler" AND all:"eclipsing binary" AND all:"false positive"',
    'all:"light curve" AND all:"planet candidate" AND all:"machine learning"',
    'all:"transit detection" AND cat:astro-ph.IM',
    'all:"habitable zone" AND cat:astro-ph.EP',
    'all:"radial velocity" AND all:"follow-up" AND all:"TESS"',
]


# ---------------------------------------------------------------- helpers
def write_jsonl(path: Path, rows: list):
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8") as f:
        for r in rows:
            f.write(json.dumps(r, ensure_ascii=False) + "\n")
    print(f"[saved] {path} ({len(rows)} docs)")


def read_jsonl(path: Path) -> list:
    with path.open(encoding="utf-8") as f:
        return [json.loads(line) for line in f if line.strip()]


def chunk_text(text: str, size: int = 300, overlap: int = 50) -> list:
    """تقطيع بالكلمات. الـ abstracts القصيرة بتطلع chunk واحد."""
    words = text.split()
    if len(words) <= size:
        return [text.strip()] if text.strip() else []
    chunks, step = [], size - overlap
    for i in range(0, len(words), step):
        piece = words[i:i + size]
        if piece:
            chunks.append(" ".join(piece))
        if i + size >= len(words):
            break
    return chunks


# ---------------------------------------------------------------- arXiv
def parse_arxiv(xml_text: str) -> list:
    root = ET.fromstring(xml_text)
    out = []
    for e in root.findall(ATOM + "entry"):
        url = e.findtext(ATOM + "id", "").strip()
        aid = url.rsplit("/abs/", 1)[-1]
        title = " ".join(e.findtext(ATOM + "title", "").split())
        summary = " ".join(e.findtext(ATOM + "summary", "").split())
        published = e.findtext(ATOM + "published", "")[:10]
        if not summary:
            continue
        out.append({
            "id": f"arxiv:{aid}",
            "source_type": "arxiv",
            "title": title,
            "url": url,
            "year": int(published[:4]) if published[:4].isdigit() else 0,
            "text": f"{title}. {summary}",
            "data_origin": "real",
        })
    return out


def fetch_arxiv(per_query: int = 100) -> list:
    import requests
    seen, docs = set(), []
    for q in ARXIV_QUERIES:
        got = 0
        for start in range(0, per_query, 100):
            params = {
                "search_query": q, "start": start,
                "max_results": min(100, per_query - start),
                "sortBy": "relevance",
            }
            try:
                r = requests.get(ARXIV_URL, params=params, headers=HEADERS, timeout=60)
                r.raise_for_status()
                items = parse_arxiv(r.text)
            except Exception as e:
                print(f"[warn] arXiv query فشلت: {q[:40]}... ({e})")
                break
            for d in items:
                if d["id"] not in seen:
                    seen.add(d["id"])
                    docs.append(d)
                    got += 1
            time.sleep(3)  # arXiv بيطلب فاصل بين الطلبات
        print(f"[arxiv] {q[:50]}... -> {got} جديد")
    return docs


# ---------------------------------------------------------------- web pages
def fetch_web(urls: list) -> list:
    import requests
    from bs4 import BeautifulSoup
    docs = []
    for url in urls:
        try:
            r = requests.get(url, headers=HEADERS, timeout=60)
            r.raise_for_status()
        except Exception as e:
            print(f"[warn] {url}: {e}")
            continue
        soup = BeautifulSoup(r.text, "html.parser")
        for tag in soup(["script", "style", "nav", "footer", "header", "aside"]):
            tag.decompose()
        title = (soup.title.string or url).strip() if soup.title else url
        parts = [t.get_text(" ", strip=True) for t in soup.find_all(["h1", "h2", "h3", "p", "li"])]
        text = "\n".join(p for p in parts if len(p) > 30)
        if len(text) < 200:
            print(f"[skip] {url}: محتوى قليل")
            continue
        docs.append({
            "id": f"web:{urllib.parse.quote(url, safe='')[:120]}",
            "source_type": "web", "title": title, "url": url, "year": 0,
            "text": text, "data_origin": "real",
        })
        print(f"[web] {url} ({len(text.split())} كلمة)")
        time.sleep(1)
    return docs


# ---------------------------------------------------------------- local docs
def load_column_dictionary(path: Path) -> list:
    import pandas as pd
    if not path.exists():
        print(f"[skip] {path} مش موجود")
        return []
    d = pd.read_csv(path).fillna("")
    d = d[(d["description"].astype(str).str.len() > 0) & (~d["is_uncertainty"].astype(bool))]
    docs = []
    for r in d.itertuples():
        unit = f" Unit: {r.unit}." if r.unit else ""
        docs.append({
            "id": f"col:{r.table_name}:{r.column_name}",
            "source_type": "column_dictionary",
            "title": f"{r.column_name} ({r.dataset})",
            "url": r.source_url, "year": 0,
            "text": f"Column {r.column_name} in the {r.dataset} table. {r.description}{unit}",
            "data_origin": "real",
        })
    return docs


def load_dataset_catalog(path: Path) -> list:
    if not path.exists():
        print(f"[skip] {path} مش موجود")
        return []
    docs = []
    for c in json.loads(path.read_text(encoding="utf-8")):
        text = (f"Dataset {c['name']} ({c.get('mission', '')}, layer {c.get('layer', '')}). "
                f"{c.get('description', '')} Rows: {c.get('rows')}. "
                f"Key columns: {', '.join(c.get('key_columns', []))}. "
                f"Good for: {', '.join(c.get('good_for', []))}.")
        docs.append({
            "id": f"dataset:{c['name']}", "source_type": "dataset_catalog",
            "title": c["name"], "url": "", "year": 0, "text": text,
            "data_origin": "platform",
        })
    return docs


# ---------------------------------------------------------------- commands
def cmd_fetch(args):
    kb = Path(args.kb_dir) / "raw"
    if not args.skip_arxiv:
        write_jsonl(kb / "arxiv.jsonl", fetch_arxiv(args.per_query))
    if args.urls and Path(args.urls).exists():
        urls = [u.strip() for u in Path(args.urls).read_text().splitlines()
                if u.strip() and not u.startswith("#")]
        write_jsonl(kb / "web.jsonl", fetch_web(urls))
    cat = Path(args.catalog_dir)
    write_jsonl(kb / "columns.jsonl", load_column_dictionary(cat / "column_dictionary.csv"))
    write_jsonl(kb / "datasets.jsonl", load_dataset_catalog(cat / "dataset_catalog.json"))


def cmd_index(args):
    import chromadb
    from sentence_transformers import SentenceTransformer

    raw = sorted((Path(args.kb_dir) / "raw").glob("*.jsonl"))
    if not raw:
        raise SystemExit("مفيش ملفات في kb/raw. شغّلي fetch الأول.")
    ids, texts, metas = [], [], []
    for f in raw:
        for doc in read_jsonl(f):
            for i, ch in enumerate(chunk_text(doc["text"], args.chunk_size, args.overlap)):
                ids.append(f"{doc['id']}::{i}")
                texts.append(ch)
                metas.append({
                    "doc_id": doc["id"], "source_type": doc["source_type"],
                    "title": doc["title"][:300], "url": doc["url"] or "",
                    "year": int(doc["year"]), "data_origin": doc["data_origin"],
                })
    print(f"[index] {len(texts)} chunk من {len(raw)} ملف. جاري الـ embedding...")

    model = SentenceTransformer(EMBED_MODEL)
    client = chromadb.PersistentClient(path=str(Path(args.kb_dir) / "chroma"))
    try:
        client.delete_collection(COLLECTION)
    except Exception:
        pass
    col = client.create_collection(COLLECTION, metadata={"hnsw:space": "cosine"})
    B = 128
    for i in range(0, len(texts), B):
        emb = model.encode(texts[i:i + B], normalize_embeddings=True).tolist()
        col.add(ids=ids[i:i + B], documents=texts[i:i + B],
                metadatas=metas[i:i + B], embeddings=emb)
    print(f"[done] المخزن جاهز: {col.count()} chunk في {args.kb_dir}/chroma")


def cmd_search(args):
    import chromadb
    from sentence_transformers import SentenceTransformer
    model = SentenceTransformer(EMBED_MODEL)
    col = chromadb.PersistentClient(path=str(Path(args.kb_dir) / "chroma")).get_collection(COLLECTION)
    q = model.encode([args.query], normalize_embeddings=True).tolist()
    res = col.query(query_embeddings=q, n_results=args.k)
    for doc, meta, dist in zip(res["documents"][0], res["metadatas"][0], res["distances"][0]):
        print(f"\n--- [{meta['source_type']}] {meta['title']}  (distance={dist:.3f})")
        print(meta["url"])
        print(doc[:300] + ("..." if len(doc) > 300 else ""))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--kb-dir", default="./kb")
    ap.add_argument("--catalog-dir", default="./catalog")
    sub = ap.add_subparsers(dest="cmd", required=True)

    f = sub.add_parser("fetch")
    f.add_argument("--per-query", type=int, default=100, help="عدد أبحاث arXiv لكل query")
    f.add_argument("--urls", default="urls.txt", help="ملف فيه لينكات صفحات ويب (سطر لكل لينك)")
    f.add_argument("--skip-arxiv", action="store_true")
    f.set_defaults(func=cmd_fetch)

    i = sub.add_parser("index")
    i.add_argument("--chunk-size", type=int, default=300)
    i.add_argument("--overlap", type=int, default=50)
    i.set_defaults(func=cmd_index)

    s = sub.add_parser("search")
    s.add_argument("query")
    s.add_argument("-k", type=int, default=5)
    s.set_defaults(func=cmd_search)

    args = ap.parse_args()
    args.func(args)


if __name__ == "__main__":
    main()
