"""Download pinned, checksummed Hugging Face initializations for the paired RGB experiment."""
import argparse
import hashlib
from pathlib import Path
import os

import requests

SOURCES = {
    "sentinel": ("torchgeo/resnet18_sentinel2_rgb_moco", "d39326d30542fa9f6e034f457316e1d16cacd4cb",
                 "resnet18_sentinel2_rgb_moco-e3a335e3.pth", "e3a335e38d1d189ad3b0eba4be4004a9c52c5e846317b6737ac9f0fac57e1ac8"),
    "imagenet": ("timm/resnet18.a1_in1k", "491b427b45c94c7fb0e78b5474cc919aff584bbf",
                 "pytorch_model.bin", "1d92fca7bc19313523ad23dff7f89800791baa592f40366537a829bd436e5e14"),
}


def fetch(out):
    out.mkdir(parents=True, exist_ok=True)
    for key, (repo, rev, filename, checksum) in SOURCES.items():
        target = out / (key + ".pth")
        if target.exists() and hashlib.sha256(target.read_bytes()).hexdigest() == checksum:
            continue
        temp = target.with_suffix(".partial")
        url = f"https://huggingface.co/{repo}/resolve/{rev}/{filename}"
        with requests.get(url, stream=True, timeout=(20, 90)) as response:
            response.raise_for_status()
            with temp.open("wb") as stream:
                for chunk in response.iter_content(2**20):
                    stream.write(chunk)
        if hashlib.sha256(temp.read_bytes()).hexdigest() != checksum:
            raise ValueError(f"Downloaded {key} weights failed checksum")
        os.replace(temp, target)
        print(f"Verified {key} weights", flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("out", type=Path)
    fetch(parser.parse_args().out)
