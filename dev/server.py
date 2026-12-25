# For testing only. Serves the project on http://127.0.0.1:8801 and saves pictures that dev/sheet.html posts back.
import http.server, os, base64, urllib.parse
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s, *a, **k): super().__init__(*a, directory=ROOT, **k)
    def end_headers(s): s.send_header('Cache-Control', 'no-store'); super().end_headers()
    def do_POST(s):                                                # /__save?name=x.jpg goes to dev/shots, &to=thumbs to thumbs/
        body, q = s.rfile.read(int(s.headers.get('Content-Length', 0))), urllib.parse.parse_qs(urllib.parse.urlparse(s.path).query)
        out = os.path.join(ROOT, 'thumbs' if q.get('to') == ['thumbs'] else os.path.join('dev', 'shots')); os.makedirs(out, exist_ok=True)
        with open(os.path.join(out, os.path.basename(q['name'][0])), 'wb') as f: f.write(base64.b64decode(body.split(b',', 1)[1]))
        s.send_response(200); s.end_headers(); s.wfile.write(b'ok')
    def log_message(s, *a): pass

if __name__ == '__main__': http.server.ThreadingHTTPServer(('127.0.0.1', 8801), H).serve_forever()
