from __future__ import annotations

import time

_START = time.time()


def uptime_seconds() -> int:
    return int(time.time() - _START)

