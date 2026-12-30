import base64
import json
import re
import sys
from itertools import islice


def decode(line):
    return base64.b64decode(line).decode()


flags = input()
try:
    pattern = re.compile(decode(input()), sum(getattr(re, c.upper()) for c in flags if c in 'imsx'))
    names = {v: k for k, v in pattern.groupindex.items()}
    print(json.dumps([names.get(i, str(i)) for i in range(pattern.groups + 1)]))
    for line in sys.stdin:
        text = decode(line)
        offsets = [0]
        for char in text:
            offsets.append(offsets[-1] + 1 + (ord(char) > 65535))
        print(json.dumps([[[offsets[a], offsets[b]] if a >= 0 else None for a, b in m.regs]
                          for m in islice(pattern.finditer(text), 1 if 'L' in flags else 10001)]))
except (ValueError, OverflowError, re.error) as error:
    print(json.dumps(str(error)))
