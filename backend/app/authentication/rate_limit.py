from collections import defaultdict, deque
from threading import Lock
from time import monotonic


class AuthRateLimiter:
    def __init__(self) -> None:
        self._events: dict[str, deque[float]] = defaultdict(deque)
        self._lock = Lock()

    def check_and_record(
        self,
        keys: tuple[str, ...],
        *,
        limit: int,
        window_seconds: int,
    ) -> int:
        now = monotonic()
        with self._lock:
            retry_after = 0

            for key in keys:
                events = self._events[key]
                while events and now - events[0] >= window_seconds:
                    events.popleft()

                if len(events) >= limit:
                    retry_after = max(
                        retry_after,
                        int(window_seconds - (now - events[0])) + 1,
                    )

            if retry_after:
                return retry_after

            for key in keys:
                self._events[key].append(now)

            return 0

    def clear(self) -> None:
        with self._lock:
            self._events.clear()
