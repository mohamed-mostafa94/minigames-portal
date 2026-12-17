"""Read many committed blobs without launching a Git process per page."""
import atexit
from functools import lru_cache
from pathlib import Path
import subprocess


@lru_cache(maxsize=None)
def _reader(root):
    p = subprocess.Popen(['git', '-C', root, 'cat-file', '--batch'],
                         stdin=subprocess.PIPE, stdout=subprocess.PIPE)

    def close():
        p.stdin.close()
        p.stdout.close()
        p.wait()

    atexit.register(close)
    return p


def read_blob(root, revision, path):
    spec = f'{revision}:{path}'
    if '\n' in spec or '\r' in spec or '\0' in spec:
        raise ValueError('invalid object name')
    p = _reader(str(Path(root).resolve()))
    p.stdin.write(spec.encode() + b'\n')
    p.stdin.flush()
    header = p.stdout.readline().rstrip(b'\n')
    if header == spec.encode() + b' missing':
        return None
    parts = header.split(b' ')
    if len(parts) != 3 or parts[1] != b'blob':
        raise RuntimeError(f'git cat-file returned an invalid blob header for {spec}')
    size = int(parts[2])
    data = p.stdout.read(size)
    if len(data) != size or p.stdout.read(1) != b'\n':
        raise RuntimeError(f'git cat-file truncated {spec}')
    return data


def read_text(root, revision, path):
    data = read_blob(root, revision, path)
    return None if data is None else data.decode('utf-8')
