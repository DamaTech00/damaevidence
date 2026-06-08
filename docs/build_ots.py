"""
Constrói o arquivo .ots a partir dos receipts dos calendários OTS.
Usa apenas o pacote 'opentimestamps' (não o client com dependência bitcoin).
"""
import sys
import os

# Adiciona o site-packages ao path
sys.path.insert(0, r"C:\Users\ferda\AppData\Local\Python\pythoncore-3.14-64\Lib\site-packages")

from opentimestamps.core.timestamp import Timestamp, DetachedTimestampFile
from opentimestamps.core.timestamp import OpSHA256
from opentimestamps.core.serialize import StreamDeserializationContext, StreamSerializationContext

import io
import struct

# Hash SHA256 do arquivo autoria-prova.txt
FILE_HASH = bytes.fromhex("82565b172352c818e43ebe4075fe4e3f8a9abd8caffe4aa62e8209a918fdcda0")

DOCS_DIR = os.path.dirname(os.path.abspath(__file__))

# Ler receipts dos calendários
receipts = {}
for name in ["alice", "bob", "finney"]:
    path = os.path.join(DOCS_DIR, f"{name}-receipt.bin")
    if os.path.exists(path):
        with open(path, "rb") as f:
            receipts[name] = f.read()
        print(f"  {name}: {len(receipts[name])} bytes")
    else:
        print(f"  {name}: não encontrado, pulando")

# Montar o DetachedTimestampFile
detached = DetachedTimestampFile(OpSHA256(), Timestamp(FILE_HASH))

# Adicionar cada receipt como sub-timestamp via deserialização
for name, receipt_bytes in receipts.items():
    try:
        ctx = StreamDeserializationContext(io.BytesIO(receipt_bytes))
        # Cada receipt é um Timestamp serializado
        sub_ts = Timestamp.deserialize(ctx, FILE_HASH)
        # Merge no timestamp principal
        detached.timestamp.merge(sub_ts)
        print(f"  Merged {name} OK")
    except Exception as e:
        print(f"  Merge {name} erro: {e}")

# Salvar o .ots
ots_path = os.path.join(DOCS_DIR, "autoria-prova.txt.ots")
with open(ots_path, "wb") as f:
    ctx = StreamSerializationContext(f)
    detached.serialize(ctx)

print(f"\nOTS salvo em: {ots_path}")
print(f"Tamanho: {os.path.getsize(ots_path)} bytes")
print()
print("Próximo passo:")
print("  Aguardar ~1h para confirmação Bitcoin, depois verificar em:")
print("  https://opentimestamps.org/  (arraste o .txt + o .ots)")
print("  ou: ots verify autoria-prova.txt (quando bitcoin-lib for compatível)")
