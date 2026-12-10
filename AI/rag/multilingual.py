"""Optional, local multilingual evidence retrieval. Catalog and encoder hashes bind the index."""
from functools import lru_cache
import hashlib
import json
from pathlib import Path

import numpy as np

MODEL = "intfloat/multilingual-e5-small"
REV = "614241f622f53c4eeff9890bdc4f31cfecc418b3"
ASSETS = {"model_qint8_avx512_vnni.onnx": "dd476dd0c2514e9b9be83aeb3853fac0763e0bdf4a71645407587d77c48a2d88",
          "tokenizer.json": "0b44a9d7b51c3c62626640cda0e2c2f70fdacdc25bbbd68038369d14ebdf4c39"}
INDEX = Path(__file__).resolve().parents[1] / "models/research-rag-v1/index.json"


def sha(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


class Encoder:
    def __init__(self, directory):
        import onnxruntime as ort
        from tokenizers import Tokenizer
        for name,digest in ASSETS.items():
            if sha(directory/name)!=digest:
                raise ValueError("Retrieval model checksum mismatch")
        self.tok=Tokenizer.from_file(str(directory/"tokenizer.json"))
        self.tok.enable_truncation(max_length=256)
        self.tok.enable_padding(pad_id=self.tok.token_to_id("<pad>"),pad_token="<pad>")
        settings=ort.SessionOptions()
        settings.intra_op_num_threads=3
        settings.inter_op_num_threads=1
        self.session=ort.InferenceSession(str(directory/"model_qint8_avx512_vnni.onnx"),settings,providers=["CPUExecutionProvider"])

    def encode(self,texts):
        result=[]
        for start in range(0,len(texts),8):
            enc=self.tok.encode_batch(texts[start:start+8])
            ids=np.asarray([e.ids for e in enc],dtype="int64")
            mask=np.asarray([e.attention_mask for e in enc],dtype="int64")
            inputs={"input_ids":ids,"attention_mask":mask,"token_type_ids":np.zeros_like(ids)}
            output=self.session.run(None,{n.name:inputs[n.name] for n in self.session.get_inputs()})[0]
            vec=(output*mask[:,:,None]).sum(1)/mask.sum(1)[:,None]
            result.append(vec/np.maximum(np.linalg.norm(vec,axis=1,keepdims=True),1e-12))
        return np.concatenate(result).astype("float32")


class EvidenceIndex:
    def __init__(self,directory,build=False):
        self.encoder=Encoder(directory)
        data=json.loads(INDEX.read_bytes())
        self.passages=data["passages"]
        self.windows=data["windows"]
        self.texts=[self.passages[w["passage"]]["title"]+". "+w["text"] for w in self.windows]
        path=directory/"nvip-research-vectors.npy"
        manifest=directory/"nvip-research-index.json"
        if build:
            vectors=self.encoder.encode(["passage: "+t for t in self.texts])
            part=path.with_suffix(".tmp")
            with part.open("wb") as file:
                np.save(file,vectors,allow_pickle=False)
            part.replace(path)
            manifest.write_text(json.dumps({"corpus":sha(INDEX),"encoder":REV,"vectors":sha(path)}))
        metadata=json.loads(manifest.read_bytes())
        if metadata!={"corpus":sha(INDEX),"encoder":REV,"vectors":sha(path)}:
            raise ValueError("Research index mismatch")
        self.vectors=np.load(path,allow_pickle=False,mmap_mode="r")
        if self.vectors.shape!=(len(self.windows),384):
            raise ValueError("Invalid research vector dimensions")

    def evidence(self,question,limit=3):
        scores=self.vectors @ self.encoder.encode(["query: "+question])[0]
        return self.from_ranking(np.argsort(-scores,kind="stable"),limit)

    def from_ranking(self,ranked,limit):
        found={}
        for i in ranked:
            w=self.windows[i]
            p=self.passages[w["passage"]]
            if p["passage_id"] in found: continue
            cite={k:p[k] for k in ("passage_id","document_id","title","source_url","locator","required_notice")}
            cite["quote"]=w["text"]
            found[p["passage_id"]]=cite
            if len(found)==limit: break
        return list(found.values())


@lru_cache(maxsize=1)
def get_index(directory):
    return EvidenceIndex(Path(directory))
