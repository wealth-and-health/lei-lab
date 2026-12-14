"""Local preview server that never lets the browser cache, so every refresh shows the latest edits.

    python scripts/serve.py [port] [host]
    python scripts/serve.py 8766 0.0.0.0     # also reachable from a phone on the same Wi-Fi
"""
import sys, http.server, functools, pathlib

class NoCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, must-revalidate')
        self.send_header('Expires', '0')
        super().end_headers()

port = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
root = pathlib.Path(__file__).resolve().parent.parent
host = sys.argv[2] if len(sys.argv) > 2 else '127.0.0.1'
http.server.ThreadingHTTPServer((host, port), functools.partial(NoCache, directory=str(root))).serve_forever()
